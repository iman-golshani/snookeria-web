// Fixture-only: no provider transport, environment key, or writes.
export const MAX_AGE_MS = 120_000;
const statuses = ["scheduled", "live", "paused", "finished"];
const positive = v => Number.isSafeInteger(v) && v > 0;

export function normalizeProviderMatches(rows) {
  if (!Array.isArray(rows)) return null;
  const byKey = new Map();
  for (const row of rows) {
    if (!row || ![row.EventID, row.Round, row.Number, row.Player1ID, row.Player2ID].every(positive)
      || row.Player1ID === row.Player2ID || !Number.isInteger(row.Status)
      || !statuses[row.Status]) return null;
    const key = [row.EventID, row.Round, row.Number].join(":");
    if (byKey.has(key)) return null; // Do not pick a conflicting row.
    const hasScore = row.Status !== 0;
    if (hasScore && ![row.Score1, row.Score2].every(v => Number.isSafeInteger(v) && v >= 0)) return null;
    byKey.set(key, {
      key, player1Id: row.Player1ID, player2Id: row.Player2ID,
      status: statuses[row.Status], score1: hasScore ? row.Score1 : null,
      score2: hasScore ? row.Score2 : null,
    });
  }
  return [...byKey.values()];
}

export function describeSnapshot(snapshot, now) {
  if (!Number.isSafeInteger(now) || !Number.isSafeInteger(snapshot?.checkedAt)
    || snapshot.checkedAt <= 0 || snapshot.checkedAt > now) {
    return { state: "unavailable", checkedAt: null, matches: [] };
  }
  const matches = normalizeProviderMatches(snapshot.rows);
  if (!matches) return { state: "unavailable", checkedAt: null, matches: [] };
  return {
    state: now - snapshot.checkedAt > MAX_AGE_MS ? "stale" : "fresh",
    checkedAt: snapshot.checkedAt, matches,
  };
}

export function isPreviewEnvironment(value) {
  return value === "preview";
}

export const FIXTURE_NOW = Date.UTC(2026, 11, 20, 20, 0);
const example = Object.freeze({
  ID: 98, EventID: 999901, Round: 15, Number: 1,
  Player1ID: 999902, Player2ID: 999903, Status: 1, Score1: 0, Score2: 1,
  FrameScores: "",
});
export function fixtureScenario(scenario) {
  if (scenario === "unavailable") return describeSnapshot(null, FIXTURE_NOW);
  return describeSnapshot({
    rows: [example], checkedAt: FIXTURE_NOW - (scenario === "stale" ? 300_000 : 30_000),
  }, FIXTURE_NOW);
}
