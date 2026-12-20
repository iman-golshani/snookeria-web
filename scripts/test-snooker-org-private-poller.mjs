import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pollOnce } from "./snooker-org-private-poller.mjs";

const row = { ID: 12, EventID: 1, Round: 15, Number: 1, Status: 1, Player1ID: 25, Player2ID: 51, Score1: 0, Score2: 1, FrameScores: "" };
const header = { headerName: "X-Requested-By", headerValue: "mock-value" };
test("shared lock rejects concurrency, rate gate survives sequential invocations, failed payload preserves snapshot", async () => {
  const dir = await mkdtemp(join(tmpdir(), "scores-"));
  let release, enter;
  const entered = new Promise(resolve => { enter = resolve; });
  const barrier = new Promise(resolve => { release = resolve; });
  let time = 1_000_000, calls = 0;
  try {
    const success = pollOnce(dir, { ...header, now: () => time, transport: async (url, opts) => {
      calls++;
      assert.equal(url, "https://api.snooker.org/?t=7&tr=main");
      assert.equal(opts.redirect, "error");
      assert.equal(opts.headers["X-Requested-By"], "mock-value");
      enter();
      await barrier;
      return { ok: true, json: async () => [row] };
    } });
    await entered;
    const never = () => { calls++; throw Error("unexpected upstream request"); };
    assert.equal(await pollOnce(dir,{...header, now: () => time, transport: never}), "locked");
    release();
    assert.equal(await success, "updated");
    const before = await readFile(join(dir,"snapshot.json"),"utf8");
    assert.equal(JSON.parse(before).rows[0].Score1, 0);
    assert.ok(!before.includes("mock-value"));
    assert.ok(!before.includes("FrameScores"));
    time += 60_000;
    assert.equal(await pollOnce(dir,{...header, now: () => time, transport: never}), "rate-limited");
    time += 5_000;
    assert.equal(await pollOnce(dir,{...header, now: () => time, transport: async () => { calls++; return { ok: true, json: async () => [null] }; }}), "invalid-payload");
    assert.equal(await readFile(join(dir,"snapshot.json"),"utf8"), before);
    assert.equal(await pollOnce(dir,{...header, now: () => time, transport: never}), "rate-limited");
    assert.equal(calls, 2);
  } finally { release(); await rm(dir, { recursive: true, force: true }); }
});
