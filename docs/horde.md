# Horde guides

The landing page at `/horde/` links to Survival, Onslaught and the existing LRE section. The archive at `/horde/survival/` lists events newest first. The general Survival board lives at `/horde/survival/tiers/` and the Onslaught board at `/horde/onslaught/`.

## Maintain an event

1. Add an entry to `src/data/horde/archive.json` in descending order by UTC start date. Use a unique event slug and the featured hero's Hero Guide slug. The 2025 Gobbo entry has event art only.
2. Keep each creator's tier labels, rows, portrait order and video timestamp. Use the same time in seconds for `at` and the video link. Only include identified portraits. A blank indicates no grade. Machines of War have their own list. An ungraded starting team belongs in `starters`.
3. Use `src/data/news/machine-spirit-resurgent.ts` for the Terminus Maximus Actus placements and notes. The shared helper joins these by unit ID at build time. Keep the News guide, full PNG, viewer title and three artwork entry points together. The artwork date comes from the site's infographic revision manifest.
4. Check the featured hero crop, archive search, individual lists, comparison and cross-event hero history. The dynamic route, search index and sitemap use the same event records. Check reporting coverage for new routes before release.

## Preserve the two scoring systems

`src/data/horde/tiers.json` holds the reviewed snapshot for the two boards and the score lookup. Match heroes by `unitId` and slug. Keep the original Survival, LRE and Onslaught numbers separate from the displayed letters. The Horde number averages the three components and rounds once to the nearest half. General Survival tiers group the original Survival numbers. Onslaught uses the existing draft impact and reliability grid. Event tiers reflect the individual map and creator. No tier writes back to Hero Guide scoring.

Pending heroes stay visible on the boards without scores. Keep them out of the numeric lookup until all three component scores are available. Reconcile this snapshot with the Hero Guide roster when adding heroes or refreshing scores.

## Verify a build

Use the site's normal UTC build and local checks, then run the following against that same build directory.

```sh
node scripts/check-horde.mjs --outDir "$OUT"
```

The check covers discovery, both static boards, component averages, event order, source timestamps, hero and machine placements, the original Actus guide and artwork links. Review changes to the Actus comparison totals in the check if adding a creator.

For a browser check, search the archive for Bellator. Compare Vindicta across the three Actus lists. Open a hero and follow the link to a second event. Check the four role shortcuts from the hub, alliance filters, score sorting and a pending hero. On a narrow phone, check the reminder, the viewer and keyboard focus after closing a dialog. Use the analytics-free preview for interaction checks.
