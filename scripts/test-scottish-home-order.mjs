import test from "node:test";
import assert from "node:assert/strict";
import {selectHomeTournament} from "../src/lib/pro-tour/home-tournament.mjs";

const at = (hours, minutes = "00") => `2026-12-14T${hours}:${minutes}:00Z`;
const match = (number, time, status, extra = {}) => ({
  names: [`player-${number}`, "other player"], number, at: time, status, ...extra
});
const pick = (matches, now, id = "scottish") =>
  selectHomeTournament([{id,rounds:[{label:"Round 1",matches}]}],Date.parse(now),()=>true).fixture;
const first = match(1,at("10"),"scheduled");
const concurrent = match(20,at("10"),"scheduled");
const later = match(2,at("13"),"scheduled");

test("Scottish Open starts at the confirmed earliest slot and orders ties by fixture number",()=>{
  assert.equal(pick([concurrent,later,first],at("09")).match.number,1);
  assert.equal(pick([concurrent,later,first],at("10","32")).match.number,1);
  assert.equal(pick([concurrent,later,first],at("12","48")).state,"awaiting");
});
test("Scottish Open waits for all earlier same-slot fixtures to resolve",()=>{
  const finished = match(1,at("10"),"finished",{score:[4,0]});
  assert.equal(pick([finished,later,concurrent],at("13","15")).match.number,20);
  assert.equal(pick([finished,later,{...concurrent,status:"finished",score:[4,2]}],at("13","15")).match.number,2);
});
test("Scottish Open highlights confirmed simultaneous play without skipping an earlier slot",()=>{
  const liveConcurrent = {...concurrent,status:"live",statusUpdatedAt:at("10","12")};
  const liveLater = {...later,status:"live",statusUpdatedAt:at("13","03")};
  assert.equal(pick([later,first,liveConcurrent],at("10","14")).match.number,20);
  assert.equal(pick([liveLater,first],at("13","05")).match.number,1);
  assert.equal(pick([later,first],at("10","14"),"other-event").match.number,2);
});
