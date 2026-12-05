import {NextResponse} from "next/server";
export const runtime="nodejs";
export const dynamic="force-dynamic";

const branch="preview/sportradar-snooker-check";
const path="https://api.sportradar.com/snooker/trial/v2/en/";
const expiry=Date.parse("2026-12-07T04:00:00Z");
const names=[["chang bingyu","judd trump"],["wu yize","zhang anda"]];
const clean=(x:unknown)=>typeof x==="string"?x.normalize("NFKC").toLowerCase().replace(/,/g," ").trim().split(/\s+/).sort().join(" "):"";
const expected=names.map(pair=>pair.map(clean).sort().join("|"));
const sid=/^sr:sport_event:\d+$/;
const permittedStates=new Set(["not_started","live","ended","closed","cancelled","postponed","suspended","interrupted","delayed"]);
const permittedMatchStates=new Set(["not_started","ended","postponed","started","cancelled","interrupted","in_progress","session_break","walkover","retired","start_delayed"]);
const isScore=(x:unknown)=>typeof x==="string"&&/^\d{1,4}:\d{1,4}$/.test(x);
const isInt=(x:unknown)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
type Recordish=Record<string,unknown>;
const obj=(x:unknown):Recordish=>x&&typeof x==="object"&&!Array.isArray(x)?x as Recordish:{};
const rows=(x:unknown):Recordish[]=>Array.isArray(x)?x.map(obj):[];
async function read(relative:string,key:string) {
  try {
    const r=await fetch(path+relative,{headers:{"x-api-key":key,Accept:"application/json"},signal:AbortSignal.timeout(6500),redirect:"error",cache:"no-store"});
    if(!r.ok) return {http:r.status,body:null};
    try{return {http:r.status,body:obj(await r.json())};}catch{return {http:r.status,body:null};}
  }catch{return {http:0,body:null};}
}
type Call=Awaited<ReturnType<typeof read>>;
function tournament(item:Recordish){
  const e=obj(item.sport_event), competitors=rows(e.competitors), context=obj(e.sport_event_context);
  const competition=String(obj(context.competition).name??"");
  const start=String(e.start_time??"");
  return competitors.length===2&&expected.includes(competitors.map(x=>clean(x.name)).sort().join("|"))
    && typeof e.id==="string"&&sid.test(e.id)&&/\b(?:uk|united kingdom) championship\b/i.test(competition)&&start.startsWith("2026-12-05T");
}
function report(row:Recordish){
  const e=obj(row.sport_event), st=obj(row.sport_event_status);
  const events=rows(row.timeline); const periodScores=rows(st.period_scores);
  const looseName=rows(e.competitors).map(c=>clean(c.name)).sort().join("|"), pairIndex=expected.indexOf(looseName);
  const coverage=obj(e.coverage);
  return {
    eventId:e.id, competitors:pairIndex>=0?names[pairIndex]:[],
    competition:"UK Championship", date:"2026-12-05",
    coverageLive:typeof coverage.live==="boolean"?coverage.live:coverage.live==="true"?true:coverage.live==="false"?false:null,
    status:typeof st.status==="string"&&permittedStates.has(st.status)?st.status:null,
    matchStatus:typeof st.match_status==="string"&&permittedMatchStates.has(st.match_status)?st.match_status:null,
    hasHomeAwayFrameTotals:isInt(st.home_score)&&isInt(st.away_score),
    hasPeriodScores:periodScores.some(x=>isInt(x.number)&&isInt(x.home_score)&&isInt(x.away_score)),
    hasFrameNumber:events.some(x=>isInt(x.frame_number)),
    hasShotLevelFrameScore:events.some(x=>isInt(x.frame_number)&&isScore(x.frame_score)),
    hasBreakField:events.some(x=>isScore(x.break)),
    hasHighestBreakStat:rows(obj(row.statistics).competitors).some(x=>isInt(obj(x.statistics).highest_break))
      || rows(obj(row.statistics).periods).some(p=>rows(p.competitors).some(x=>isInt(obj(x.statistics).highest_break))),
    hasSessionBreakMarker:st.match_status==="session_break"||events.some(x=>x.period_name==="snooker_session_break"),
    hasFrameEndedEvent:events.some(x=>x.type==="frame_ended"),
  };
}
async function diagnose(key:string){
  const used:{endpoint:string,http:number}[]=[];
  async function once(endpoint:string,relative:string):Promise<Call>{
    if(used.length)await new Promise(r=>setTimeout(r,1100));
    const response=await read(relative,key);used.push({endpoint,http:response.http});return response;
  }
  const live=await once("live-summaries","schedules/live/summaries.json");
  const accepted=live.http>=200&&live.http<300;
  const first={access:"trial",credentialAccepted:accepted?true:[401,403].includes(live.http)?false:null};
  if(!accepted)return {...first,requests:used,matched:false};
  let candidate=rows(live.body?.summaries).find(tournament);
  let matchedVia="live-summaries";
  if(!candidate){
    const daily=await once("daily-summaries","schedules/2026-12-05/summaries.json");
    candidate=rows(daily.body?.summaries).find(tournament);
    matchedVia="daily-summaries";
  }
  if(!candidate)return {...first,requests:used,matched:false};
  const candidateId=String(obj(candidate.sport_event).id);
  const timeline=await once("sport-event-timeline","sport_events/"+candidateId+"/timeline.json");
  const timelineMatched=Boolean(timeline.body&&tournament(timeline.body)&&obj(timeline.body.sport_event).id===candidateId);
  const diagnostic=report(timelineMatched?timeline.body as Recordish:candidate);
  return {...first,requests:used,matched:true,matchedVia,timelineMatched,...diagnostic};
}
// Preview SSO is an additional prerequisite, verified separately before testing.
// Fixed branch/date and one short memoized, single-flight diagnostic per warm instance.
let cached:Promise<Awaited<ReturnType<typeof diagnose>>>|null=null;
let until=0;
export async function GET(){
  if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!==branch||Date.now()>=expiry)
    return new NextResponse(null,{status:404,headers:{"Cache-Control":"private, no-store"}});
  const secret=process.env.SPORTRADAR_SNOOKER_API_KEY?.trim();
  if(!secret)return NextResponse.json({configured:false},{headers:{"Cache-Control":"private, no-store"}});
  if(!cached||Date.now()>=until){
    until=Date.now()+10*60*1000;
    cached=diagnose(secret);
  }
  return NextResponse.json({configured:true,...await cached},{headers:{"Cache-Control":"private, no-store"}});
}
