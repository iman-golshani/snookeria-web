# Preview-only Sportradar UK diagnostic

This is not a homepage feature or live proxy. It does not alter production, display raw provider values, send external communications, or enable any scheduled polling. GET /api/internal/sportradar-uk-coverage exists only on Preview branch preview/sportradar-snooker-check; it expires automatically at 2026-12-07 04:00 UTC. Do not invoke until the deployment is confirmed protected by Vercel Authentication. The route uses the already configured Preview-only secret SPORTRADAR_SNOOKER_API_KEY in x-api-key over TLS and never outputs it.

One check first reads the official trial Snooker v2 live summaries, optionally checks the December 5 daily summaries, then reads at most one matching public sport event's timeline. It identifies the 2026 event through competition name, date and exact pairs of WST-confirmed player names, ignoring order. No generic proxy, arguments, secret in URL, or raw trial payload. At most three requests per invocation and each pair of calls is spaced approximately 1.1 s. Warm instances share one ten-minute single-flight cache; this is not a public route or production polling strategy.

See [authentication](https://developer.sportradar.com/getting-started/docs/authentication), [live summaries](https://developer.sportradar.com/snooker/reference/snooker-live-summaries), [daily summaries](https://developer.sportradar.com/snooker/reference/snooker-daily-summaries), and [timeline](https://developer.sportradar.com/snooker/reference/snooker-sport-event-timeline).

A returned field flag confirms presence on the checked match only; live coverage and data redistribution rights must be established separately before production.
