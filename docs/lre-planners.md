# Shared LRE guides

The four active planners use production **1.45.68** with 123 heroes each. The roster and event rules come from [the imported source manifest](../src/data/lre/sources.json). The schedule is maintained separately.

## Upcoming events

[The shared schedule](../src/data/lreSchedule.ts) orders the menu, homepage cards, event directory, search results, recommendations and hero guide links by start date. The first event also supplies the directory’s featured character and guide link. The Lucius archive remains linked below the active guides.

| Guide | Event | 2027 start in UTC | Basis |
| --- | --- | --- | --- |
| Farsight | Third and final | January 17 | [Game Update 1.45](https://terminusmaximus.com/news/game-update-1-45/#farsight) |
| Uthar | Third and final | February 21 | Expected |
| Fabius Bile | Second | March 28 | Expected |
| Lysander | Third and final | May 2 | Estimated 35 days after the start of Fabius Bile’s second event |

Farsight’s [event window](https://www.reddit.com/r/WH40KTacticus/comments/1y0insa/farsight_legendary_event_megathread/) runs from January 17 at 00:00 UTC until January 24 at 00:00 UTC. The separate Farsight Squad requisition window ends earlier. The [event guide on Tacticus Wiki](https://tacticus.wiki.gg/wiki/LE-Farsight) lists the 400-shard unlock.

When a date is confirmed, update the schedule and its forecast flag. Set `artworkRun` when the matching infographic is available. The guide labels earlier editions independently of the forecast. The [infographic update date](infographic-dates.md) comes from the PNG’s Git revision. The roster version comes from the planner’s `characterBuild`.

## Guide layout

All four guides use `LreGuidePage.astro` and `LrePlanner.astro`. The infographic and overview come first, followed by More Event Details, High Points Combinations, Tracks & Filters, then related guides. The Farsight infographic has a 700-pixel preview, a 1600-pixel preview for wide or high-density displays and a 3200-pixel download. The shared LRE image uses the same artwork.

`FarsightTeams.astro` lists the 11 lineups and their pictured alternates in the order shown on the third-event slide. The page checks their eligibility and derives the bonus totals from the planner. Update the list alongside the artwork. Each team opens the corresponding track with its requirements selected. The reader can return to that lineup, and the names remain readable without JavaScript.

Both track selectors stay synchronized. Each track retains its own AND filters; Clear only resets the active track. Combinations use at least two requirements and three eligible characters, sort by bonus points then pool size, and show at most 12 results. Applying a combination selects its filters and moves focus to its track. Requirements sort by descending points. Pools show portraits in a two-row scrolling area; combinations with at most ten characters show portraits too. The initial HTML includes Alpha combinations and all track rosters, with unavailable controls hidden or disabled until JavaScript loads.

## Backend import

Run from the site repository. For verification alone, skip the import and point both checks at the same build output.

```sh
npm run import:lre -- /path/to/LocalDatabase/data/processed/lre/index.json
export TM_BUILD_DIR="$(mktemp -d "$HOME/Library/Caches/TerminusMaximus/jorge/lre.XXXXXX")"
TZ=UTC npm run build -- --outDir "$TM_BUILD_DIR"
npm run check:lre -- /path/to/LocalDatabase/data/processed/lre/index.json
node scripts/check-fabius-lre.mjs
```

The importer reads the schema-version-2 index once, resolves paths relative to it, and verifies each event JSON against both the index and its generation manifest. It validates all four events before writing. The resulting compact files in `src/data/lre/` contain only the local production roster's regular eligibility, requirement scores, enemy labels and restriction summaries. Builds and browsers use these committed files and need no LocalDatabase checkout or runtime fetch.

This is a build-time adapter to Fabius's existing compact planner contract, rather than a public mirror of the full export. The SQLite database, raw evidence, absolute source paths, alternate ability modes, Marketing roster, battle tables and coverage rankings are not copied to the website. Existing hero portraits are reused by game unit ID; new portraits resolve against the index's `asset_base` and are checked against the generation manifest before copying. `src/data/lre/sources.json` records generation, event and character builds, source status and checksums for maintenance; it is not loaded into the planner.

The November 13, 2026 import uses generation `0b8762223d00ef057331`:

| Guide | Event configuration | Character roster |
| --- | --- | --- |
| Farsight | Production 1.44.88 | Production 1.44.88, 120 characters |
| Uthar | Production 1.44.88 | Production 1.44.88, 120 characters |
| Lysander | Production 1.44.88 | Production 1.44.88, 120 characters |
| Fabius Bile | Production 1.44.88 | Production 1.44.88, 120 characters |

The earlier October 11 refresh used the installed production application's embedded GameConfig and adds Fabius Bile and Zapspitta, including their round portraits, to every planner. Nubari's LRE portrait was also updated after confirming that its previous bytes matched the prior generation. Fabius's requirements and scores are unchanged from the Marketing preview; its event configuration now comes from production. Existing characters retain their Fabius and Lysander eligibility. Azrael no longer qualifies for Farsight Gamma's and Uthar Gamma's “Max 1 hits” requirement, as recorded in the refreshed backend. Regular eligibility includes unlocked active/passive abilities and excludes relic effects. Event dates are not imported or inferred from this snapshot.

Faction bans come from `banned_faction_ids` and are checked against each character's precomputed `allowed` flag. Restriction text combines `excluded_alliances` with the localized names of `additional_banned_faction_ids`. Farsight Gamma therefore says “No Chaos or Orks characters,” and excludes both groups even when no filters are checked. Do not use the nullable legacy `excluded_alliance` field or infer bans from lane order.

The current interface shows requirement bonuses per battle, excluding kill/clear bonuses. Import validates `scores_by_battle` against each stage's actual `requirement_points`, without assuming a battle count, objective count or total score. If a future export varies a requirement's score by battle, import stops with a request to update the UI; it must not silently show the first score as universal. Full-event rankings are outside this interface and would need `event_coverage_points` if added later.

## Verification

`check:lre` checks all four built layouts, collapsed details, descending requirement order, portraits, restriction text, scores and combination ordering. With the index argument it also compares all 384 current filter states and every qualifying intersection against the backend, including Farsight's additional Ork ban. It checks that a variable score schedule cannot silently import. The Fabius check covers pool sizes through 1.45.68, the four event dates, search and the order of links across the built site. Its optional frozen HTML-report argument is only for a matching historical dataset; use `import:lre` for current imports.

## Historical validation

October 11 refresh validation: all 49 pages build, all 384 filter states and qualifying intersections reconcile to the new backend, and the Fabius fixture and navigation checks pass. The Fabius, Zapspitta and Nubari portrait files in both `public/` and `dist/` match the new generation byte for byte. These changes are prepared locally; this refresh did not deploy the site.

The October 7 production build generates 49 pages. Repository-wide `astro check` still reports 61 existing errors in other/shared site code; the LRE routes, shared guide, planner and planner types have no diagnostics.

Browser checks passed for all four guides: collapsed details, combination application and heading focus, synchronized track selectors, retained per-track selections, and Clear. Farsight additionally verifies keyboard checkbox activation, an empty result, and the combined Chaos/Orks restriction. All three updated guides were checked at 390px width with a single column of combinations and no horizontal overflow. Selected portraits load and no browser console errors were observed.
