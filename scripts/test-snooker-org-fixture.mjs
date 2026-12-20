import test from "node:test";
import assert from "node:assert/strict";
import { describeSnapshot, fixtureScenario, isPreviewEnvironment, normalizeProviderMatches, FIXTURE_NOW, MAX_AGE_MS } from "../src/lib/pro-tour/snooker-org-fixture.mjs";
const row = { ID: 1, EventID: 10, Round: 15, Number: 1, Player1ID: 101, Player2ID: 202, Score1: 0, Score2: 1, Status: 1, FrameScores: "" };
test("provider-generated ID changes do not affect identity; score stays with its player", () => {
  const a = normalizeProviderMatches([row])[0];
  assert.deepEqual(a, normalizeProviderMatches([{ ...row, ID: 2 }])[0]);
  assert.deepEqual(a, { key: "10:15:1", player1Id: 101, player2Id: 202, status: "live", score1: 0, score2: 1 });
});
test("ambiguous, malformed, future-dated and unknown status snapshots fail closed", () => {
  for (const rows of [[row, {...row, ID: 3}], [{...row, Status: 8}], [{...row, Score1: null}], [null]]) {
    assert.equal(describeSnapshot({ rows, checkedAt: FIXTURE_NOW }, FIXTURE_NOW).state, "unavailable");
  }
  assert.equal(describeSnapshot({ rows: [row], checkedAt: FIXTURE_NOW + 1 }, FIXTURE_NOW).state, "unavailable");
});
test("only explicit provider status is used, scheduled placeholders are suppressed", () => {
  for (const [status, expected] of [[0, "scheduled"], [1, "live"], [2, "paused"], [3, "finished"]]) {
    const [match] = normalizeProviderMatches([{ ...row, Status: status }]);
    assert.equal(match.status, expected);
    assert.equal(match.score1, status ? 0 : null);
  }
});
test("fixture renders fresh, stale last-known and unavailable modes; threshold is stable", () => {
  assert.equal(fixtureScenario("fresh").state, "fresh");
  assert.equal(describeSnapshot({ rows: [row], checkedAt: FIXTURE_NOW - MAX_AGE_MS }, FIXTURE_NOW).state, "fresh");
  assert.equal(fixtureScenario("stale").matches[0].score2, 1);
  assert.equal(fixtureScenario("stale").state, "stale");
  assert.deepEqual(fixtureScenario("unavailable").matches, []);
});
test("production, development and missing target are all denied", () => {
  for (const target of ["production", "development", "", undefined]) assert.equal(isPreviewEnvironment(target), false);
  assert.equal(isPreviewEnvironment("preview"), true);
});
