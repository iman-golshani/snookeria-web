import assert from "node:assert/strict";
import test from "node:test";
import checkpoint from "../src/lib/pro-tour/verified-match-checkpoints.json" with {type:"json"};
import {defaultTourRoundIndex,isFreshTourObservation,liveObservationMs,tourMatchPresentation,verifiedUkFinalProgress} from "../src/lib/pro-tour/match-status.mjs";

const now=Date.parse("2026-12-06T14:01:00Z");
const base={
  fixtureId:"uk26-final",playerIds:["judd-trump","wu-yize"],
  status:"live",statusUpdatedAt:"2026-12-06T13:59:30Z",
  source:"WST match centre example: test observation only",
};
const schedule={at:"2026-12-06T13:00:00Z",sessions:[{at:"2026-12-06T13:00:00Z"},{at:"2026-12-06T19:00:00Z"}]};

test("a time slot is never proof a match started, including between planned sessions",()=>{
  assert.equal(tourMatchPresentation(schedule,now),"awaiting");
  assert.equal(tourMatchPresentation(schedule,Date.parse("2026-12-06T12:59:00Z")),"scheduled");
  assert.equal(tourMatchPresentation({...schedule,status:"live"},now),"awaiting");
  assert.equal(tourMatchPresentation({...schedule,status:"interval",statusUpdatedAt:"2026-12-06T15:00:00Z"},now),"awaiting");
  assert.equal(tourMatchPresentation({score:[6,4]},now),"finished");
  assert.equal(tourMatchPresentation({status:"finished"},now),"finished");
});

test("only source-confirmed observations with exact fixture and player order are public",()=>{
  assert.equal(verifiedUkFinalProgress({...base,source:""},now),undefined);
  assert.equal(verifiedUkFinalProgress({...base,fixtureId:"uk26-semi-2"},now),undefined);
  assert.equal(verifiedUkFinalProgress({...base,playerIds:["wu-yize","judd-trump"]},now),undefined);
  assert.equal(verifiedUkFinalProgress({...base,statusUpdatedAt:"2026-12-06T13:59:30+00:00"},now),undefined);
  assert.equal(verifiedUkFinalProgress({...base,statusUpdatedAt:"2026-11-31T12:00:00Z"},now),undefined);
  const started=verifiedUkFinalProgress(base,now);
  assert.deepEqual(started,{status:"live",statusUpdatedAt:base.statusUpdatedAt});
  assert.equal(tourMatchPresentation({...schedule,...started},now),"live");
  assert.equal(tourMatchPresentation({...schedule,...verifiedUkFinalProgress({...base,status:"interval"},now)},now),"interval");
  assert.equal(isFreshTourObservation(base.statusUpdatedAt,Date.parse(base.statusUpdatedAt)+liveObservationMs),false);
  assert.equal(tourMatchPresentation({...schedule,...started},Date.parse(base.statusUpdatedAt)+liveObservationMs),"stale");
});

test("partial totals and completed frame points are distinct, and stale nonzero totals survive",()=>{
  const partial={...base,score:[2,1],frames:[[54,61],[91,32]],breaks:[[],[65]]};
  const verified=verifiedUkFinalProgress(partial,now);
  assert.deepEqual(verified.score,[2,1]);
  assert.deepEqual(verified.frames,partial.frames);
  assert.deepEqual(verified.breaks,partial.breaks);
  const stale=verifiedUkFinalProgress(partial,now+liveObservationMs);
  assert.equal(tourMatchPresentation({...schedule,...stale},now+liveObservationMs),"stale");
  assert.deepEqual(stale.score,[2,1]);
  assert.deepEqual(stale.frames,partial.frames);
  assert.equal(verifiedUkFinalProgress({...partial,score:[10,1]},now).score,undefined);
  assert.equal(verifiedUkFinalProgress({...partial,frames:[[0,0]]},now).frames,undefined);
  assert.equal(verifiedUkFinalProgress({...partial,frames:[[8,90],[20,85]]},now).frames,undefined);
  assert.equal(verifiedUkFinalProgress({...partial,breaks:[[65]]},now).breaks,undefined);
  assert.equal(verifiedUkFinalProgress({...partial,score:[0,0]},now+liveObservationMs).score,undefined);
});

test("an empty observation is inert; a checked public snapshot keeps its private source field out",()=>{
  assert.equal(verifiedUkFinalProgress(null,now),undefined);
  const live=checkpoint.ukFinal;
  if(live) {
    const projected=verifiedUkFinalProgress(live,Date.parse(live.statusUpdatedAt));
    assert.ok(projected);
    assert.ok(!("source" in projected));
    assert.ok(!("playerIds" in projected));
  }
});

test("opens only the latest started round, including an archived final",()=>{
  const past={at:"2026-12-06T13:00:00Z"};
  const round=(...matches)=>({matches});
  const first=round({score:[6,5]});
  const quarter=round({score:[13,7]});
  const semi=round({...past,status:"interval",statusUpdatedAt:base.statusUpdatedAt});
  const final=round({status:"finished",score:[66,14]});
  assert.equal(defaultTourRoundIndex([round(past),round({status:"scheduled"}),round()],now),0);
  assert.equal(defaultTourRoundIndex([first,quarter,round({...past,status:"live"}),round(past)],now),1);
  assert.equal(defaultTourRoundIndex([first,quarter,semi,round(past)],now),2);
  assert.equal(defaultTourRoundIndex([first,quarter,semi,round(past)],now+liveObservationMs),2);
  assert.equal(defaultTourRoundIndex([first,quarter,semi,final],now+liveObservationMs),3);
  assert.equal(defaultTourRoundIndex([],now),0);
});

test("final-first tournament archives are not mistaken for oldest-first tables",()=>{
  const past={at:"2026-12-06T13:00:00Z"};
  const result={score:[6,5]};
  const round=(label,matches)=>({label,matches});
  const rounds=[
    round("فینال",[past]),round("نیمه‌نهایی",[past]),round("یک‌چهارم نهایی",[result]),
    round("مرحلهٔ ۱۶ نفره",[result]),round("مرحلهٔ ۳۲ نفره",[result]),
  ];
  assert.equal(defaultTourRoundIndex(rounds.map(r=>({...r,matches:[past]})),now),4);
  assert.equal(defaultTourRoundIndex(rounds,now),2);
  rounds[0]=round("فینال",[{status:"finished",score:[10,6]}]);
  assert.equal(defaultTourRoundIndex(rounds,now),0);
});
