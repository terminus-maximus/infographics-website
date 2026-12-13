# Replay Library measurement version 2

`replay_results_view` records a rendered result state, including an empty state. It is not a video impression. It emits once when the effective filter state or ordered replay IDs change, and carries `measurement_version=2`, an ephemeral `result_view_id`, `result_count`, `active_filter_count` and `page_path`.

A deliberate rendered-row link click emits `replay_open` with that same view ID, a one-based `result_position`, `result_count`, `replay_id`, `replay_source`, boss, tier, team, creator, map, MoW and destination. YouTube opens also emit the overlapping compatibility event `replay_youtube_click` with `video_id`. Raidman opens have no YouTube event or video ID. Never add these two event counts. The page-local view ID is not persisted or shared across sessions.

Committed filter changes remain debounced and emit `replay_filter_apply` with `filter_action` (`apply` or `clear`), result context and active filters. A deliberate filtered state with no rows also emits `replay_zero_results`. Initial rendering is not a filter action. Tracking availability must not prevent rendering or navigation.

Analytics matches opens to exactly one earlier rendered state from the same pseudonymous browser, page and result-view ID. Result counts and positions must agree. Invalid payloads, duplicate views or unmatched opens withhold rates. A full complete, reconciled reporting window after the verified deployment cutover is required. The resulting rate is the share of nonempty rendered result states with at least one open; it does not measure impression CTR or watching.

Existing Guild Raid pages retain their separate legacy event. Pre-cutover generic-click matching and its missing-view evidence are preserved. Historical events are not rewritten. Source-specific open counts are aggregate only; raw browser identifiers and ephemeral view IDs are not saved in reporting output.

Validation: `node --test scripts/replay-measurement.test.mjs`, included in the existing prebuild checks. The exact verified deployment timestamp and warehouse evidence live in the analytics workspace under `reporting/metadata/replay-measurement-cutover.json` and `reporting/repairs/2026-12-01/`.

## Boss destinations and open identity

The follow-up retains measurement version 2. `replay_results_view.boss` carries the Replay Library filter key (such as `Hive Tyrant`), `all` or `unknown`, including zero-match states. An unknown requested boss has an explicit empty state. Default entry and Clear continue to select Avatar. The deliberate `replay_open` has a per-action `replay_open_id` shared only with its optional YouTube compatibility event. Deduplicate delivery retries by this key with the existing browser and result identity. A deliberate repeat gets another ID. Middle-button activation also counts, so keep the release boundary visible in comparisons. Neither the view nor the open ID is stored in persistent browser storage.

Keep `boss_meta_action` with `action_type=team_examples_open` or `replay_example_click` separate from library actions. For `replay_library_click`, compare the selected boss slug to the first subsequent library result in the same session. Normalize catalog names to lowercase with spaces replaced by hyphens. A later filter change cannot repair a mismatched landing. Report absent state, missing key and different boss separately. Pre-release result events lack this key. Distinguish aggregate receipt in the export from local event emission and from full warehouse reconciliation.

For opens per browser, include all eligible observed library browsers, even those without opens. Also report the share with at least one canonical open and source-specific outcomes. Report data gaps separately and retain the existing version 2 validation gates. A deliberate open provides no evidence of playback.
