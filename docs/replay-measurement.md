# Replay Library measurement version 2

`replay_results_view` records a rendered result state, including an empty state. It is not a video impression. It emits once when the effective filter state or ordered replay IDs change, and carries `measurement_version=2`, an ephemeral `result_view_id`, `result_count`, `active_filter_count` and `page_path`.

A deliberate rendered-row link click emits `replay_open` with that same view ID, a one-based `result_position`, `result_count`, `replay_id`, `replay_source`, boss, tier, team, creator, map, MoW and destination. YouTube opens also emit the overlapping compatibility event `replay_youtube_click` with `video_id`. Raidman opens have no YouTube event or video ID. Never add these two event counts. The page-local view ID is not persisted or shared across sessions.

Committed filter changes remain debounced and emit `replay_filter_apply` with `filter_action` (`apply` or `clear`), result context and active filters. A deliberate filtered state with no rows also emits `replay_zero_results`. Initial rendering is not a filter action. Tracking availability must not prevent rendering or navigation.

Analytics matches opens to exactly one earlier rendered state from the same pseudonymous browser, page and result-view ID. Result counts and positions must agree. Invalid payloads, duplicate views or unmatched opens withhold rates. A full complete, reconciled reporting window after the verified deployment cutover is required. The resulting rate is the share of nonempty rendered result states with at least one open; it does not measure impression CTR or watching.

Existing Guild Raid pages retain their separate legacy event. Pre-cutover generic-click matching and its missing-view evidence are preserved. Historical events are not rewritten. Source-specific open counts are aggregate only; raw browser identifiers and ephemeral view IDs are not saved in reporting output.

Validation: `node --test scripts/replay-measurement.test.mjs`, included in the existing prebuild checks. The exact verified deployment timestamp and warehouse evidence live in the analytics workspace under `reporting/metadata/replay-measurement-cutover.json` and `reporting/repairs/2026-12-01/`.
