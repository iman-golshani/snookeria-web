import test from "node:test";
import assert from "node:assert/strict";
import {selectHomeTournament,tehranTourDay} from "../src/lib/pro-tour/home-tournament.mjs";

const ms=Date.parse;
const match=(at,names=["بردن","کویین"],fields={})=>({at,names,status:"scheduled",...fields});
const events=[{id:"uk", rounds:[{label:"فینال",matches:[match("2026-12-06T16:00:00Z",["ترامپ","وو"],{status:"finished",score:[10,6]})]}]},
{id:"shootout",rounds:[{label:"دور اول",matches:[match("2026-12-09T12:50:00Z",["ناشناس",null]),match("2026-12-09T13:00:00Z"),match("2026-12-09T13:15:00Z",["آلن","اوشوئیسکی"])]}]}];
const select=(now)=>selectHomeTournament(events,ms(now),e=>e.id==="shootout");
test("uses shootout from the start of Tehran day even before the first match",()=>{
 const picked=select("2026-12-09T10:00:00Z");
 assert.equal(picked.event.id,"shootout");assert.deepEqual(picked.fixture.match.names,["بردن","کویین"]);
 assert.equal(picked.fixture.state,"scheduled");
});
test("next future fixture is preferred over an overdue schedule; never infer live",()=>{
 assert.equal(select("2026-12-09T13:04:00Z").fixture.match.names[0],"آلن");
 assert.equal(select("2026-12-09T13:20:00Z").fixture.state,"awaiting");
});
test("fresh verified play overrides next fixture and expired play doesn't",()=>{
 const round=events[1].rounds[0],m=round.matches[1];
 try{
  Object.assign(m,{status:"live",statusUpdatedAt:"2026-12-09T13:01:00Z"});
  assert.equal(select("2026-12-09T13:03:00Z").fixture.state,"live");
  assert.notEqual(select("2026-12-09T13:17:00Z").fixture.state,"live");
 }finally{m.status="scheduled";delete m.statusUpdatedAt;}
});
test("active meeting without a fixture does not fall back to UK's champion",()=>{
 assert.equal(select("2026-12-10T10:00:00Z").event.id,"shootout");
 assert.equal(select("2026-12-10T10:00:00Z").fixture,null);
 assert.equal(selectHomeTournament(events,0,()=>false),undefined);
 assert.equal(tehranTourDay(ms("2026-12-08T20:30:00Z")),"2026-12-09");
});
