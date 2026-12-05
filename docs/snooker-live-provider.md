# Snookeria UK live-score provider experiment

This branch wires the homepage to read a private snapshot only when configured. No cron is enabled and no live provider calls are made on deploy. It preserves the current fixture/final display. All tests are offline and use synthetic response examples, not current match results.

## What this actually supports

- SnookerAPI.net's documented per-match endpoint reports scheduled/live/finished, frames won and any recorded individual frame points. It does **not** document ball-by-ball points for the current frame or a separate session-break status, so do not claim either. Unrecognized statuses are ignored instead of guessed.
- The provider checks for changes roughly every five minutes; site update delay depends on its collection and our refresh interval. Do not equate this with the WST feed. Live coverage for these specific UK matches has not been verified without a key.
- The free key is capped at 50 calls per day. The adapter reserves only 45 scheduled calls per UTC day to leave headroom and checks no more than once per fixture per five minutes. It respects Retry-After (or pauses until UTC rollover if the header cannot be understood). If the provider performs an earlier quota reset or other usage consumes calls, HTTP 429 remains authoritative.
- Source/terms: [live guide](https://snookerapi.net/documentation/live), [match live](https://snookerapi.net/documentation/match-live), [plans](https://snookerapi.net/documentation/plans), [terms](https://snookerapi.net/terms/). Only the few selected display values should be shown to visitors, never bulk/raw provider responses or a re-export feed.

## Setup still required: preview first

1. Obtain one free key with the account owner's agreement. Enter it via Vercel Preview Settings → Environment Variables, under **SNOOKER_LIVE_API_KEY**, server-only, scoped narrowly to this preview branch. Do not send it in chat, add a NEXT_PUBLIC prefix, paste it into source control, or log request headers. Don't opt into paid plans as part of this test.
2. With the key, use GET /v1/events?q=UK+Championship&year=2026&tour=professional to resolve the exact official tournament edition. Cross-check name, venue, dates and season against WST. Use its actual stable ev_ id in `GET /v1/matches?event_id=…&stage=main&round=semi_final` (or final). Reject ambiguity; use `findMatchId` to resolve IDs in local display order (not guessed IDs or a global English-name join). For the final, cross-check both participants when official names are available; never bind TBD placeholders.
3. Provision a shared server-side key/value store with a transactional reservation (for example Postgres or Redis), normalized result storage, and a private scheduler/worker. This branch does not provision infrastructure. Use one transactional shared counter across every deployment/region using the same API key, or separate keys per environment intentionally. A per-instance Map or browser-side fetch cannot enforce the limit.
4. Schedule only during actual fixture windows, not by each visitor. Five minutes is a minimum gap, not a guaranteed polling interval; one key may need 7–10 minute slots across long match days. Render by reading the normalized shared snapshot; the browser can refresh the site's own rendered UI without hitting the provider. Keep the static verified final as fallback. Show the data timestamp, no live badge on stale values, and a clear unknown/official match link when no data come through. Check transitions and scores against WST before enabling production. Keep the short UK manual fallback separate until live coverage and delay are confirmed.

## Required store interface

- read(siteId): get the saved narrow result or null. No visitor-triggered provider call.
- reserve({utcDay,now,fixtureId,minGapMs,dailyBudget}): atomically check provider-wide pause, global UTC call budget, and the per-fixture gap; on success increment budget and reserve time before the HTTP request. A reserved call remains spent even on timeout. Serialize across processes and regions.
- pauseUntil(epochMs): monotonically extend the shared provider-wide cooldown.
- writeIfNewer(siteId,snapshot): atomically reject older observational timestamps, any transition from confirmed final back to a live/scheduled state, and in-play to scheduled regression. Reject an older receipt for otherwise equal observations; only return true if stored. Retain the last accepted snapshot through temporary outages. Do not store raw responses, account details, or bearer keys.
- Include match id, round, event id, the two ordered player ids, and explicit opensAt and closesAt timestamps when calling the worker. The scheduler must stop when the user ends coverage.

## Tests

`node --test src/lib/snooker/snooker-live-provider.test.mjs`

Tests cover identity/round disambiguation, scheduled/live/final state, display order including individual frame points, rejection of undocumented break payloads, stale display, disabled/no-key and off-window behavior, shared reservation, 429 cooldown and preserving a completed score.


## UK closed-frame prototype wiring in this branch

- The homepage can import plain server module `src/lib/snooker/getClosedFrames.ts` and optionally call it during its own server refresh. It accepts only `uk26-semi-2` or `uk26-final` and reads a narrow snapshot; no visitor can trigger the provider. Nothing is published as a score API. Unknown or unavailable state returns null.
- Draft storage migration: `supabase/migrations/20261205212000_uk26_closed_frames.sql`. Run only on the intended staging Supabase project first. Uses RLS plus service-role-only permissions. The singleton budget row totals both fixtures and all instances sharing that database. Use a dedicated Supabase project/key for preview when possible, since a service-role key is privileged and snapshots/budgets need deliberate environment isolation. Set `SNOOKER_SYNC_SUPABASE_KEY` sensitively, and never log it; URL is taken from `NEXT_PUBLIC_CMS_SUPABASE_URL`.
- Set the free `SNOOKER_LIVE_API_KEY` and a random `CRON_SECRET` (at least 24 characters) on the authorized deployment; never put either in a URL. Set `SNOOKER_UK26_FIXTURE_IDS` to a JSON object keyed by the two local fixture IDs, each value with `eventId`, `matchId`, and ordered `playerIds`; leave any unresolved fixture absent. Verify against the actual completed draw before populating the final. Example shape (placeholder text, nonfunctional): `{"uk26-final":{"eventId":"ev_<verified>","matchId":"mt_<verified>","playerIds":["pl_<side-one>","pl_<side-two>"]}}`.
- A private scheduler can GET `/api/internal/snooker-uk-sync` with the authorization header `Bearer <CRON_SECRET>` during the published session windows; it never receives provider data. Nothing in this repo registers a schedule or upgrades a plan. Choose an already authorized scheduler if available. Consider a ten-minute cadence for the final to preserve the 45-call UTC budget; the SQL will enforce a five-minute floor and 45/day regardless of scheduler frequency. Provider 429 is authoritative; confirmed final and window end stop upstream checks automatically.
- Official live schema documents cumulative completed `frames_won` and historical `frames` (frame number, both point totals, breaks of 50+), not a per-frame completed flag. Ignore frame numbers above the cumulative completed count; ignore unverified or contradictory detail. Live refresh averages minutes, not by shot. License allows site display, not redistribution through a separate API/feed.
- No key requested or tried, schema not applied, no scheduler registered, no production modification. Provider coverage for the specific UK fixtures remains unverified until a permitted key and exact IDs are configured.
