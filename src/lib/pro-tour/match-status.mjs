/** Keep a short shared expiry so an unattended observation does not appear live. */
export const liveObservationMs = 15 * 60 * 1000;
const utcPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const finalId = "uk26-final";

function utcMillis(/** @type {unknown} */ value) {
  if (typeof value !== "string" || !utcPattern.test(value)) return NaN;
  const ms = Date.parse(value);
  // Date.parse rolls a nonexistent date to the following month; reject it.
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,19) !== value.slice(0,19)) return NaN;
  return ms;
}

/** @param {unknown} updatedAt @param {number} now */
export function isFreshTourObservation(updatedAt, now) {
  const age = now - utcMillis(updatedAt);
  return age >= 0 && age < liveObservationMs;
}

function isPair(/** @type {unknown} */ value, /** @type {number} */ limit) {
  return Array.isArray(value) && value.length === 2 &&
    value.every(n => Number.isInteger(n) && n >= 0 && n <= limit);
}

/**
 * A checked snapshot is explicitly tied to the fixture and the player order.
 * Never infer live status from schedule, frame counts, or wall-clock time.
 * This UK final is best of 19. Final results still use the permanent archive.
 * @param {unknown} input
 * @param {number} now
 * @returns {{status:"live"|"interval", statusUpdatedAt:string, score?:readonly [number,number], frames?:readonly (readonly [number,number])[], breaks?:readonly (readonly number[])[]} | undefined}
 */
export function verifiedUkFinalProgress(input, now) {
  if (!input || typeof input !== "object") return undefined;
  const checkpoint = /** @type {Record<string, any>} */ (input);
  if (checkpoint.fixtureId !== finalId ||
      !Array.isArray(checkpoint.playerIds) || checkpoint.playerIds.length !== 2 ||
      checkpoint.playerIds[0] !== "judd-trump" || checkpoint.playerIds[1] !== "wu-yize" ||
      (checkpoint.status !== "live" && checkpoint.status !== "interval") ||
      typeof checkpoint.source !== "string" || !checkpoint.source.trim() ||
      !(utcMillis(checkpoint.statusUpdatedAt) <= now)) return undefined;

  const verified = {status:checkpoint.status, statusUpdatedAt:checkpoint.statusUpdatedAt};
  if (!isPair(checkpoint.score, 9) ||
      (!isFreshTourObservation(checkpoint.statusUpdatedAt, now) && checkpoint.score[0] + checkpoint.score[1] === 0)) return verified;
  verified.score = checkpoint.score;
  if (!Array.isArray(checkpoint.frames) || !checkpoint.frames.length ||
      checkpoint.frames.length > checkpoint.score[0] + checkpoint.score[1] ||
      !checkpoint.frames.every(pair => isPair(pair, 999) && pair[0] !== pair[1])) return verified;
  const firstWins = checkpoint.frames.filter(([a,b]) => a>b).length;
  if (firstWins > checkpoint.score[0] || checkpoint.frames.length - firstWins > checkpoint.score[1]) return verified;
  verified.frames = checkpoint.frames;
  if (Array.isArray(checkpoint.breaks) && checkpoint.breaks.length === checkpoint.frames.length &&
      checkpoint.breaks.every(frame => Array.isArray(frame) && frame.every(n => Number.isInteger(n) && n > 0 && n <= 200))) {
    verified.breaks = checkpoint.breaks;
  }
  return verified;
}

/**
 * Display state is independent of the timetable except for the scheduled/
 * awaiting distinction; source-confirmed finished results do not expire.
 * @param {{status?: string, statusUpdatedAt?:string, score?:readonly [number,number], at?:string, sessions?:readonly {at:string}[]}} match
 * @param {number} now
 * @returns {"scheduled"|"live"|"interval"|"finished"|"awaiting"|"stale"|"unknown"}
 */
export function tourMatchPresentation(match, now) {
  if (match.status === "finished" || (!match.status && match.score)) return "finished";
  if (match.status === "live" || match.status === "interval") {
    if (isFreshTourObservation(match.statusUpdatedAt, now)) return match.status;
    if (utcMillis(match.statusUpdatedAt) <= now) return "stale";
  }
  const times = [...(match.sessions ?? []).map(session => utcMillis(session.at)), utcMillis(match.at)].filter(Number.isFinite);
  if (!times.length) return match.status === "scheduled" ? "scheduled" : "unknown";
  return Math.min(...times) <= now ? "awaiting" : "scheduled";
}

/** Find the latest round with evidence that a match started. A stale
 * observation is evidence of a past start, not of a match still being live.
 * @param {readonly {label?:string, matches: readonly Parameters<typeof tourMatchPresentation>[0][]}[]} rounds
 * @param {number} now
 */
export function defaultTourRoundIndex(rounds, now) {
  const hasStarted = (/** @type {typeof rounds[number]} */ round) => round.matches.some(match => {
    const status = tourMatchPresentation(match, now);
    return status === "finished" || status === "live" || status === "interval" || status === "stale";
  });
  // Some archives (including the UK Championship) list rounds final-first.
  const finalFirst = /^(?:فینال|final)$/i.test(rounds[0]?.label?.trim() ?? "");
  const confirmed = finalFirst ? rounds.findIndex(hasStarted) : rounds.findLastIndex(hasStarted);
  return confirmed >= 0 ? confirmed : finalFirst ? rounds.length - 1 : 0;
}

/** @type {Record<ReturnType<typeof tourMatchPresentation>, string>} */
export const tourMatchLabels = {
  scheduled:"برنامه‌ریزی‌شده",
  live:"در حال برگزاری",
  interval:"وقفهٔ تأییدشدهٔ مسابقه",
  finished:"پایان‌یافته",
  awaiting:"در انتظار تأیید شروع",
  stale:"وضعیت فعلی تأیید نشده",
  unknown:"زمان شروع تأیید نشده",
};
