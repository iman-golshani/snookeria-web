import assert from "node:assert/strict";
import {test} from "node:test";
import {findMatchId, normalizeLive, displayState, syncFixture, LIVE_POLICY} from "./snooker-live-provider.mjs";

const current=Date.UTC(2026,11,5,14);
const fixture={siteId:"uk26-semi-1",eventId:"ev_ukt2026a",matchId:"mt_ukt2026a",round:"semi_final",
  playerIds:["pl_player01","pl_player02"],opensAt:current-60000,closesAt:current+86400000};
const packet=(status="live",behind=7)=>({data:{id:fixture.matchId,event:{id:fixture.eventId},stage:"main",round:fixture.round,
  status,player_one:{name:"Judd Trump",id:"pl_player02"},player_two:{name:"Chang Bingyu",id:"pl_player01"},
  frames_won:status==="finished"?[6,4]:[3,1],winner_id:status==="finished"?"pl_player02":null,
  frames:[{number:1,points_one:89,points_two:12}]},meta:{seconds_behind:behind,poll_seconds:300}});

test("list identification uses stable IDs, event, main draw and exact unambiguous English player names",()=>{
  const item=packet().data;
  const filter={eventId:fixture.eventId,round:fixture.round,names:[" Chang   Bingyu ","Judd Trump"]};
  assert.deepEqual(findMatchId({data:[item,{...item,stage:"qualifying"}]},filter),
    {matchId:fixture.matchId,playerIds:fixture.playerIds});
  assert.equal(findMatchId({data:[item,item]},filter),null);
  assert.equal(findMatchId({data:[{...item,event:{id:"ev_others01"}}]},filter),null);
});
test("scheduled suppresses scores; live and finished scores follow the site's player ordering",()=>{
  assert.equal(normalizeLive(packet("scheduled"),fixture,current).score,null);
  const live=normalizeLive(packet(),fixture,current);
  assert.equal(live.status,"in_play");
  assert.deepEqual(live.score,[1,3]);
  assert.deepEqual(live.frames,[{number:1,points:[12,89]}]);
  assert.equal(live.observedAt,current-7000);
  assert.deepEqual(normalizeLive(packet("finished"),fixture,current).score,[4,6]);
});
test("unrecognized break status, changed identity, or false winner fail closed",()=>{
  assert.equal(normalizeLive(packet("on_break"),fixture,current),null);
  const other=packet("finished");other.data.winner_id="pl_player01";
  assert.equal(normalizeLive(other,fixture,current),null);
  assert.equal(normalizeLive(packet(),{...fixture,playerIds:["pl_player01","pl_others01"]},current),null);
  assert.equal(normalizeLive(packet(),undefined,current),null);
});
test("verified final wins; locally retained outdated in-play score is never marked live",()=>{
  const live=normalizeLive(packet(),fixture,current);
  assert.equal(displayState(null,live,current).status,"in_play");
  assert.deepEqual(displayState(null,live,current+720001).score,[1,3]);
  assert.equal(displayState(null,live,current+720001).status,"last_confirmed");
  assert.deepEqual(displayState([5,6],live,current).score,[5,6]);
  assert.equal(displayState(null,null,current).score,null);
});
test("no key or outside window does not query upstream; shared store gates calls and preserves final",async()=>{
  const original=process.env.SNOOKER_LIVE_API_KEY;
  const snapshots=new Map(), slots=new Map();let called=0, allowance=0, paused=0;
  let time=current, mode="live";
  const store={
    async read(id){return snapshots.get(id);},
    async reserve({fixtureId,utcDay,now,minGapMs,dailyBudget}){
      assert.equal(minGapMs,LIVE_POLICY.minGapMs);assert.equal(dailyBudget,45);
      assert.equal(utcDay,"2026-12-05");
      if(now<paused || allowance>=dailyBudget || now<(slots.get(fixtureId)??0)) return false;
      slots.set(fixtureId,now+minGapMs); allowance++;return true;
    },
    async writeIfNewer(id,data){snapshots.set(id,data);return true;},
    async pauseUntil(until){paused=until;},
  };
  const fetcher=async (url,options)=>{
    called++;
    assert.equal(url,"https://api.snookerapi.net/v1/matches/mt_ukt2026a/live");
    assert.equal(options.headers.Authorization,"Bearer offline-example-key");
    assert.equal(options.redirect,"error");
    if(mode==="limited") return new Response(null,{status:429,headers:{"Retry-After":"1200"}});
    return Response.json(packet(mode));
  };
  const deps={store,fetcher,now:()=>time};
  try {
    delete process.env.SNOOKER_LIVE_API_KEY;
    assert.equal((await syncFixture(fixture,deps)).outcome,"not-configured");
    process.env.SNOOKER_LIVE_API_KEY="offline-example-key";
    assert.equal((await syncFixture({...fixture,opensAt:time+1},deps)).outcome,"off-window");
    assert.equal(called,0);
    const outcomes=await Promise.all([syncFixture(fixture,deps),syncFixture(fixture,deps)]);
    assert.deepEqual(outcomes.map(x=>x.outcome).sort(),["limited","stored"]);
    assert.equal(called,1);
    time+=300001;mode="limited";
    assert.equal((await syncFixture(fixture,deps)).outcome,"limited");
    assert.deepEqual(snapshots.get(fixture.siteId).score,[1,3]);
    time+=300001;
    assert.equal((await syncFixture(fixture,deps)).outcome,"limited");
    assert.equal(called,2);
    time+=901000;mode="finished";
    assert.equal((await syncFixture(fixture,deps)).outcome,"stored");
    assert.equal((await syncFixture(fixture,deps)).outcome,"finished");
    assert.deepEqual(snapshots.get(fixture.siteId).score,[4,6]);
    assert.equal(called,3);
  } finally {if(original===undefined)delete process.env.SNOOKER_LIVE_API_KEY;else process.env.SNOOKER_LIVE_API_KEY=original;}
});

test("a numbered but still open frame is never exposed; breaks follow display order",()=>{
  const p=packet();
  p.data.frames[0].breaks_one=[75];
  p.data.frames[0].breaks_two=[49];
  p.data.frames.push({number:5,points_one:20,points_two:3});
  assert.deepEqual(normalizeLive(p,fixture,current).frames,[{number:1,points:[12,89],breaks:[75],breaksByPlayer:[[],[75]]}]);
  p.data.frames.push({number:2,points_one:4,points_two:60},{number:3,points_one:9,points_two:70});
  assert.deepEqual(normalizeLive(p,fixture,current).frames,[]);
});
