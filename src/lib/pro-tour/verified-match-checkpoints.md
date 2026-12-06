# Verified professional match observations

Source-check an observation before editing `verified-match-checkpoints.json`. This is a deployment-backed checkpoint, **not** an automatic live feed. An empty value changes no score and displays no live badge.

For `ukFinal`, use the exact fixture ID `uk26-final` and player IDs in source order: `["judd-trump","wu-yize"]`. Include `status` only if a source directly confirms `live` or `interval`, and `statusUpdatedAt` as the UTC ISO observation time (ending in `Z`). Record factual provenance in `source`; it is not included in the public API. Do not copy secrets into this file. The final's official WST page is https://www.wst.tv/match-centre/3f975703-2e6a-4b6a-a00f-fb6ce9c32379 .

`score` is optional and contains only the completed-frame win tally. Omit it if no completed tally has been checked; never use current points or infer nil. Optional `frames` is a contiguous prefix of verified completed final-frame points, ordered Trump/Yize and not padded with zeros. Optional `breaks` is a same-length frame-by-frame list of published breaks. Use [] for a frame with no published break, not numeric zero. A winning tally for the final belongs in the permanent official result/archival path, not this partial observation.

Live or interval display expires after 15 minutes. A valid expired nonzero tally is retained as **آخرین نتیجهٔ ثبت‌شده**, with no live badge. An official final result always takes precedence.
