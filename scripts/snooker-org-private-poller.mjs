import { mkdir, open, readFile, rename, rmdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeProviderMatches } from "../src/lib/pro-tour/snooker-org-fixture.mjs";

const url = "https://api.snooker.org/?t=7&tr=main";
const interval = 65_000;

async function optional(file) {
  try { return await readFile(file, "utf8"); }
  catch (err) { if (err.code === "ENOENT") return null; throw err; }
}
async function atomic(dir, name, value) {
  const tmp = join(dir, name + ".pending");
  await writeFile(tmp, JSON.stringify(value), { mode: 0o600, flag: "wx", flush: true });
  await rename(tmp, join(dir, name));
  const handle = await open(dir, "r");
  try { await handle.sync(); } finally { await handle.close(); }
}

export async function pollOnce(dir, { headerName, headerValue, transport = fetch, now = Date.now }) {
  if (!/^[A-Za-z0-9-]+$/.test(headerName ?? "") || !headerValue || /[\r\n]/.test(headerValue))
    throw new Error("Credential header missing or invalid");
  const lock = join(dir, "poll.lock");
  try { await mkdir(lock, { mode: 0o700 }); }
  catch (err) { if (err.code === "EEXIST") return "locked"; throw err; }
  try {
    const lastRaw = await optional(join(dir,"last-attempt.json"));
    const last = lastRaw === null ? null : JSON.parse(lastRaw);
    const start = now();
    if (!Number.isSafeInteger(start) || start <= 0 || (lastRaw !== null && !Number.isSafeInteger(last))) return "admission-unavailable";
    if (lastRaw === null && await optional(join(dir, "snapshot.json")) !== null) return "admission-unavailable";
    if (last !== null && start - last < interval) return "rate-limited";
    await atomic(dir, "last-attempt.json", start);
    try {
      const response = await transport(url, { headers: { [headerName]: headerValue, Accept: "application/json" }, redirect: "error", signal: AbortSignal.timeout(10_000) });
      if (!response.ok) return "upstream-rejected";
      const rows = await response.json();
      const matches = normalizeProviderMatches(rows);
      if (!matches) return "invalid-payload";
      const checkedAt = now();
      if (!Number.isSafeInteger(checkedAt) || checkedAt < start) return "clock-invalid";
      await atomic(dir, "snapshot.json", { rows: rows.map(row => ({
        EventID: row.EventID, Round: row.Round, Number: row.Number, Status: row.Status,
        Player1ID: row.Player1ID, Player2ID: row.Player2ID, Score1: row.Score1, Score2: row.Score2,
      })), checkedAt });
      return "updated";
    } catch {
      return "fetch-or-snapshot-failed";
    }
  } finally { await rmdir(lock); }
}
