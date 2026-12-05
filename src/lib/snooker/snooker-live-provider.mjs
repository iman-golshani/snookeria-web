// Server-only, deliberately not imported by the public homepage or a visitor route.
import process from "node:process";
if (typeof window !== "undefined") throw new Error("Snooker live provider is server-only");

const API = "https://api.snookerapi.net/v1";
const MIN_GAP_MS = 5 * 60 * 1000;
const STALE_AFTER_MS = 12 * 60 * 1000;
const DAILY_BUDGET = 45; // Free upstream cap: 50/day. Preserve headroom for diagnostics.
const ID = {
  event: /^ev_[a-z0-9]{6,32}$/,
  match: /^mt_[a-z0-9]{6,32}$/,
  player: /^pl_[a-z0-9]{6,32}$/,
};
const ok = (id, kind) => typeof id === "string" && ID[kind].test(id);
const smallInt = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const twoInts = (v, max) => Array.isArray(v) && v.length === 2 && v.every(n => smallInt(n, max));
const nameKey = (name) => typeof name === "string" ? name.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase() : "";
const rounds = new Set(["semi_final","final"]);

// The list is filtered by the verified event id and required main-draw round. Names must match
// exactly after whitespace/case normalization; ambiguity, TBD players or mixed events fail closed.
export function findMatchId(listEnvelope, {eventId, round, names}) {
  if (!ok(eventId,"event") || !rounds.has(round) || !Array.isArray(names) || names.length !== 2) return null;
  const expected = names.map(nameKey).sort();
  if (!expected.every(Boolean) || expected[0] === expected[1] || !Array.isArray(listEnvelope?.data)) return null;
  const matches = listEnvelope.data.filter(x => {
    if (x?.event?.id !== eventId || x.stage !== "main" || x.round !== round || !ok(x.id,"match")) return false;
    const actual = [nameKey(x.player_one?.name), nameKey(x.player_two?.name)].sort();
    return actual[0] === expected[0] && actual[1] === expected[1];
  });
  const selected = matches.length === 1 ? matches[0] : null;
  if (!selected || !ok(selected.player_one?.id,"player") || !ok(selected.player_two?.id,"player")
      || selected.player_one.id === selected.player_two.id) return null;
  return {matchId:selected.id, playerIds:names.map(name => nameKey(selected.player_one.name) === nameKey(name)
    ? selected.player_one.id : selected.player_two.id)};
}

// Only documented fields. The provider does not document a between-sessions field; never infer one.
export function normalizeLive(envelope, fixture, receivedAt=Date.now()) {
  const d=envelope?.data;
  const ids=fixture?.playerIds;
  if (!d || !fixture || d.id!==fixture.matchId || d.event?.id!==fixture.eventId || d.stage!=="main"
      || d.round!==fixture.round || !rounds.has(d.round) || !ok(d.id,"match") || !ok(d.event?.id,"event")
      || !Array.isArray(ids) || ids.length!==2 || ids[0]===ids[1] || !ids.every(v=>ok(v,"player"))
      || !["scheduled","live","finished"].includes(d.status) || !Number.isSafeInteger(receivedAt)) return null;
  const one=d.player_one?.id, two=d.player_two?.id;
  const same=one===ids[0]&&two===ids[1], flipped=one===ids[1]&&two===ids[0];
  if (!same&&!flipped) return null;
  const order=(x,y)=>same?[x,y]:[y,x];
  if (d.status!=="scheduled" && !twoInts(d.frames_won,35)) return null;
  if (d.status==="finished" && (
    ![one,two].includes(d.winner_id) || d.frames_won[0]===d.frames_won[1]
    || (d.winner_id===one ? d.frames_won[0]<d.frames_won[1] : d.frames_won[1]<d.frames_won[0])
  )) return null;
  const behind=envelope.meta?.seconds_behind;
  // No usable freshness metadata means an ongoing result cannot be labeled fresh.
  const observedAt=smallInt(behind,24*60*60) ? receivedAt-behind*1000 : null;
  const seen=new Set(); let frames=[];
  const completedCount=d.status==="scheduled" ? 0 : d.frames_won[0]+d.frames_won[1];
  if(Array.isArray(d.frames)&&d.frames.length<=35){
    for(const frame of d.frames){
      const n=frame?.number;
      if(!smallInt(n,35)||n===0||n>completedCount||seen.has(n)||!smallInt(frame.points_one,2000)||!smallInt(frame.points_two,2000)||frame.points_one===frame.points_two) continue;
      seen.add(n);
      const breaksByPlayer=order(frame.breaks_one,frame.breaks_two).map(list=>Array.isArray(list)
        ? list.filter(v=>smallInt(v,155)&&v>=50).slice(0,4) : []);
      frames.push({number:n,points:order(frame.points_one,frame.points_two), ...(breaksByPlayer.some(a=>a.length) ? {breaks:breaksByPlayer.flat(),breaksByPlayer} : {})});
    }
  }
  frames.sort((a,b)=>a.number-b.number);
  if (d.status!=="scheduled") {
    const wins=frames.reduce((a,f)=>(a[f.points[0]>f.points[1]?0:1]++,a),[0,0]);
    if (order(...d.frames_won).some((v,i)=>wins[i]>v)) frames=[];
  }
  return {
    id:fixture.siteId,
    status:d.status==="live"?"in_play":d.status,
    score:d.status==="scheduled"?null:order(...d.frames_won),
    frames:d.status==="scheduled"?[]:frames,
    observedAt, receivedAt,
  };
}

// Rendering is a local read only. Site score wins over provider state if a final is already
// independently verified. An out-of-date score may remain visible, never as a live badge.
export function displayState(officialScore, saved, now=Date.now()){
  if(twoInts(officialScore,35)) return {status:"finished",score:officialScore,frames:[],stale:false};
  if(!saved || saved.status==="scheduled") return {status:"scheduled",score:null,frames:[],stale:false};
  const stale=saved.status!=="finished" && (saved.observedAt===null || now-saved.observedAt>STALE_AFTER_MS || now<saved.observedAt);
  return {...saved, status:stale?"last_confirmed":saved.status,stale};
}

export const LIVE_POLICY=Object.freeze({minGapMs:MIN_GAP_MS,dailyBudget:DAILY_BUDGET,staleAfterMs:STALE_AFTER_MS});

// A cron/operator worker, never a request from a visitor. The store must atomically implement
// reserve, and all workers/regions/environments using a key must share it. A denied slot,
// provider failure, unknown status, or absent token leaves the saved snapshot in place.
// Required store methods are detailed in docs/snooker-live-provider.md. No raw payload is retained.
export async function syncFixture(fixture,{store, fetcher=fetch, now=Date.now}={}){
  const token=process.env.SNOOKER_LIVE_API_KEY?.trim();
  if(!token) return {outcome:"not-configured"};
  if(!store || !ok(fixture?.matchId,"match") || !ok(fixture?.eventId,"event") || !rounds.has(fixture?.round)) return {outcome:"not-configured"};
  const t=now();
  if(!Number.isSafeInteger(t)||!Number.isSafeInteger(fixture.opensAt)||!Number.isSafeInteger(fixture.closesAt)
      ||t<fixture.opensAt ||t>=fixture.closesAt) return {outcome:"off-window"};
  const previous=await store.read(fixture.siteId);
  if(previous?.status==="finished") return {outcome:"finished"};
  const slot = await store.reserve({
    utcDay:new Date(t).toISOString().slice(0,10), now:t, fixtureId:fixture.siteId,
    minGapMs:MIN_GAP_MS, dailyBudget:DAILY_BUDGET,
  });
  if(!slot) return {outcome:"limited"};
  let normalized;
  try {
    const response=await fetcher(API+"/matches/"+fixture.matchId+"/live",{
      headers:{Accept:"application/json",Authorization:"Bearer "+token},
      redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6000),
    });
    if(!response.ok){
      if(response.status===429) {
        const delay=response.headers.get("Retry-After");
        // On unparseable rate-limit responses, fail closed for the rest of the UTC day.
        const until=delay && /^\d+$/.test(delay) && Number.isSafeInteger(Number(delay))
          ? t+Math.max(300,Math.min(86400,Number(delay)))*1000
          : Date.parse(new Date(t).toISOString().slice(0,10)+"T00:00:00Z")+86400000;
        await store.pauseUntil(until);
      }
      return {outcome:response.status===429?"limited":"unavailable"};
    }
    const raw=await response.text();
    if(raw.length>120000) return {outcome:"unavailable"};
    normalized=normalizeLive(JSON.parse(raw),fixture,now());
  } catch {
    // No exception details or credentials are logged.
    return {outcome:"unavailable"};
  }
  if(!normalized) return {outcome:"unavailable"};
  // No stale, regressed or out-of-order provider payload may close or roll back a fixture.
  if(normalized.observedAt===null || normalized.receivedAt-normalized.observedAt>STALE_AFTER_MS
      || (previous?.observedAt!=null && normalized.observedAt<previous.observedAt)
      || (previous?.status==="in_play" && normalized.status==="scheduled")) return {outcome:"stale"};
  return {outcome:(await store.writeIfNewer(fixture.siteId,normalized))?"stored":"stale"};
}
