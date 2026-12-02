# Site maintenance

Jorge owns production consistency; Ada owns analytics investigations. Dan authorized this release and a daily maintenance workflow on November 30, 2026. The daily agent's current authority, schedule and run ledger live outside the public repository at `/Users/danfoster01/Documents/Agents_HQ/jorge/`.

## Repeatable checks

- `npm run check:site-policy`: canonical rules, event boundaries, source-backed season transitions and source-backed replay overview counts.
- `npm run check:thumbnails`: verify source/output hashes and completeness of generated thumbnail variants. `npm run prepare:thumbnails` refreshes them.
- `npm run check` and `TZ=UTC npm run build`: type checking, existing source checks and production output. Builds use UTC to match Cloudflare.
- `python3 scripts/site-health.py --build dist --output /absolute/run/local-health.json`: every built page, sitemap membership, canonical, title/description, H1, JSON-LD syntax, local destinations, event state and initial replay evidence.
- Add `--live-base https://terminusmaximus.com` for public HTTP status, canonical and redirect checks, missing-page/missing-asset probes and build byte comparison. A fetch failure is unknown access, never a successful check. Browser-like requests do not verify Googlebot or AI crawler access.
- Use the existing date and Reddit skills for their specialized evidence and exclusions. Do not replace them with the generic checker.

The checker returns nonzero on errors and records warnings separately. After a release, resolve unexpected live/build byte differences before calling deployment verified. A scheduled audit may see legitimate differences from a newer release or a date boundary; reconcile the deployed commit before classifying them.

Cloudflare Pages adds its analytics beacon after the build. The checker records the raw hash and narrowly removes only that empty external script from `static.cloudflareinsights.com/beacon.min.js` with its `data-cf-beacon` attribute before comparing HTML. It records how many were removed and the normalized hash; other scripts and content still must match.

## Sources of truth

`siteMetadata.mjs` defines canonical path identity and title normalization. `sitemap.xml.ts` excludes aliases, redirects and the 404. Cloudflare's `_redirects` is completed at build time for the rolling next-season alias, using the same verified season registry as navigation. Keep this alias temporary; a permanently moved campaign alias uses 301.

`eventLifecycle.mjs` works with published UTC calendar dates, without inventing reset times. The website Current/Next selection uses `guildRaidPublication.mjs` and `guild-raid/website-season.json`, independently of game start dates. Jorge owns the guarded promotion runner: every other Tuesday at 03:00 America/Los_Angeles, anchored December 1, 2026 (114→115) and December 15 (115→116). The December 1 legacy job missed its slot. Dan subsequently authorized an immediate S115 promotion, clearing the one-time migration bootstrap. The next scheduled promotion remains December 15; later game dates cannot advance the website pointer. Each scheduled release advances exactly one Ready guide, with its actual next guide or a validated honest fallback. Missing data, stale state, late starts, contention past the deadline or failed checks hold publication. The deterministic runner and receipts live in Jorge’s local agent directory; the daily maintenance heartbeat audits them. It cannot discover an unrecorded season. Jorge must flag a season beyond its known fortnight and find verified evidence before extending the registry. Event statuses and Reddit age filtering are baked into static HTML: a relevant date boundary requires a verified rebuild/deployment even when replay intake has no additions. Evergreen card copy avoids stale countdown claims.

`thumbnailVariants.json` records the PNG source, derivative hash and dimensions. Generated `.preview.webp` files are separate from existing chosen WebPs. Preserve source PNGs and approved crops, especially the artwork-only Skull Harvest card. PNG changes are not accepted as material artwork revisions merely because a conversion ran.

`ReplayOverview.astro` uses the approved combined dataset. It renders compact boss shortcuts with friendly names and icons, plus three library-wide summary boxes: archived replays, newest replay date and unique maps. These boxes always describe the full dataset. Dan requested removal of the recent-example disclosure and the “Choosing a team?” Boss Meta callout on December 1, 2026; do not restore them as a maintenance repair. Fresh visits default to Avatar. Avatar rows and matching statistics are rendered into the initial HTML, with working source links before JavaScript runs; other valid boss, team or source query filters take precedence once the client reads the URL. Clear Filters returns to Avatar. All Bosses permits a library-wide search and serializes as boss=all when no team/source is selected, so a reload preserves that choice. YouTube upload dates and Raidman battle dates stay distinct; cross-source duplicate footage can remain. No source intake or score changes are authorized by an overview refresh.

The public label **Infographic updated on** means the same Git-backed PNG revision as before. Do not invent a guide-reviewed date, replace it with a build timestamp, or add these dates to time-bound raid seasons. News publication dates remain separate, and Article metadata does not claim unknown modification dates.

## Interaction measurement

From this release, Replay Library emits `replay_open` for a deliberate source-link click, including `replay_source`, `replay_id`, boss, team and tier. YouTube clicks also emit the existing planned `replay_youtube_click`; those two events overlap and must not be added. Raidman clicks are not YouTube clicks. Committed filter changes emit `replay_filter_apply` (debounced), with `replay_zero_results` only for a selected primary filter returning no matches. The initial Avatar view is not a user filter event. An explicit filter with zero matches is a failed search; library-wide boxes remain unchanged.

This rollout covers the Replay Library results. Historical Guild Raid pages retain their legacy click event; campaign pages and global replay conversion remain separate instrumentation work. Clicks do not prove videos were watched, and page views are not result impressions. Ada should use the actual publication time as the cutover and verify incoming parameter coverage before evaluating conversion.

## Release ownership

Use `scripts/with-site-release-lock.py -- COMMAND...` to hold `SupervisorRunLock` on the existing replay lock throughout a transaction. A separate probe that releases it before Git writes is insufficient. A busy lock returns 75; preserve the other worker's lock. `--wait-seconds 1800` permits bounded waiting when useful.

Read Git state and preserve other work. Stage exact reviewed paths. Reconcile remote changes without force/reset/stash, and retain an uncertain local commit for recovery rather than creating duplicate commits. Verify the exact commit's Cloudflare check, public route behavior and affected content/assets. Never publish local `AGENTS.md`, agent state, credentials or research captures.
