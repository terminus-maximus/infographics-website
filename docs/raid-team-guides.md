# Raid Meta and the four team guides

The Boss Meta page, team comparison and four team guides share the existing Boss Meta export and public replay records. The team pages read the selected META and ALTERNATE slots without changing them. A team without a guide keeps its original Boss Meta card and replay links.

## Navigation and reading order

Guild Raid links to all four pages and to the comparison at `/guild-raid/raid-meta/`. The site menu places that comparison beside Boss Meta. The individual URLs are `/guild-raid/laviscus/`, `/guild-raid/battlesuits/`, `/guild-raid/neuro/` and `/guild-raid/admech/`. All four are standalone static pages, each with its own canonical URL, search record and breadcrumb. The shared `teamHref` function also generates links for the boss cards and comparison grid.

Lead with the first flex pick, build order, role counts and a playable five. Keep the full boss list, map comparisons and tactics visible before the optional roster checker. The checker updates its own results and never hides the main guide.

## Two teams and the scoring guide

The two selectors in Raid Meta accept the four guides and any additional team in a recent boss-wide pick. A team without a guide leads to its Boss Meta entry. The second team can be left empty. A link can specify both choices, for example `/guild-raid/raid-meta/?team=Laviscus&partner=Battlesuits#compare`. Set `partner=none` for a single team.

A fresh visit opens the highest-ranked pair across all available teams, including archetypes without a dedicated guide. Every site build recomputes this from the current Boss Meta export. A season-only link uses the ranking for that loop. With one team specified, the page finds its best partner. A link naming both teams or Solo keeps that selection. Changing the season while comparing teams keeps the selected pair so players can see what changes.

For each boss, show gold if either selection matches the recent META, blue only if the Alternate matches and there is no gold, or a gap otherwise. An upgrade from blue to gold adds a META pick but keeps the same boss. The pair list orders by gold total, then blue total, then guide order. Neither older fallback picks nor Viable swaps add gold. Exact replay counts are separate. Preserve the team choices while switching between all recent bosses and the published season loops.

Keep the vocabulary, animated explanation, ranking examples, Viable test and detailed method at `/guild-raid/scoring/`. The examples read the same scoring export, policy file and Viable comparisons as the team pages. The optional tier table shows the points contributed by each tier with a recent baseline. It appears only when both totals reconcile to the published scores within half a hundredth of a point. A test median or a reduced sample changes only the on-screen example. Check the equal-to-cutoff case before rounding. The team glossary is closed on ordinary visits and opens for the old Viable links. Old scoring bookmarks in Boss Meta should still open their corresponding sections on the shared guide. Keep a visible link for players without JavaScript.

## Infographics

The Overall Raid Meta image belongs on `/guild-raid/raid-meta/`. Each team page uses its own landscape image. The first control in each cover opens the comparison or flex rankings. Keep the uncut sheet beside the team links or starting lineup on desktop and first on phones. The Infographic control and inline preview open the same full-resolution PNG. The caption links directly to the PNG even without JavaScript.

The date beside the graphic is the last replay included in the Keynote edition. Keep that date in `src/data/raidMetaGraphics.ts` until the artwork changes. The HTML uses the rolling replay window. The separate artwork update label follows the PNG commit as described in [Infographic dates](infographic-dates.md). A replay-only import leaves both artwork dates alone.

For a new edition, check that each printed URL matches the guide. Refresh its 700px and 1600px WebPs and full-frame thumbnail from the same PNG. Use the normal thumbnail, artwork verification and sharing-image workflow. Check the first visible column on a phone. The viewer uses the table offset in the artwork definition to start on the boss names, with the illustration available by swiping back.

Run `node --experimental-strip-types scripts/raid-labels.mjs` for the current Overall slide. Each populated cell lists the snapshot date, boss, team, label, average, run count and exact lineup. Keep Meta and Alternate colors. Use pale yellow above neutral averages, with “1 run” taking priority. When the boss has multiple tiers but the lineup has only one, print the tier with “only”. When the lineup covers multiple Legendary tiers and the boss also has Mythic evidence, print “Legendary only”. Leave other neutral averages unlabelled. Verify the dated alt text against the new slide.

The Guild Raids directory has one Raid Meta entry. The four team guides also appear in search, the Guild Raid team picker and relevant Boss Meta lineups. Keep the Boss Meta infographic independent and Viable comparisons on the web.

## Comparing teams

The hub and team links use the same illustrated cards as the comparison. Season cards derive their M3 subject from the Ready guide. The seasonal comparison follows those same L4–M3 slots. A boss may have no matching recent picks. Keep such a slot visible and link to Boss Meta for the wider evidence window.

The comparison starts with the broadest current team. A second team can add a new boss or upgrade the first team’s Alternate pick to META. Show both separately. Count unique current META and Alternate bosses, excluding older and map-only picks. Preserve recommendations outside the four guides by linking them to the corresponding Boss Meta section. The damage average uses all qualifying runs for the exact lineup. It stays the same when a season is selected. Count exact season replays separately against the boss, tier and map.

Test the scenario links with and without a selected season. The roster receives the season and retains its own hero and machine controls. No player roster is sent to the server. Test the four team switches, all available loops, gaps, inline pairs, each flex choice and the direct links to recorded lineups. Check the three artwork entry points with external analytics blocked.

## Flex ranking

For each team use the current published META and Alternate selections plus the qualifying Viable rows. Count the distinct bosses a flex hero appears against. The total is the union across roles. Each role also has its own distinct boss count, so a boss can occur in multiple columns. A second map on Avatar cannot add another boss. Exclude core heroes, older fallback rows and examples without a qualifying role.

Order first by distinct bosses, then by more META bosses, then by more Alternate bosses. The last preference rewards coverage without a tier or map restriction. Use the editorial order in `raidTeamTactics.ts` for any remaining ties. Explain the gameplay reason when the top two tie. A hero outside that list still ranks by coverage. If fully tied and absent from the list, the token gives reproducible ordering until reviewed.

These numbers describe how many recommended lineups use a hero across different bosses. Completing one requires the other heroes and the right machine. The first five and the optional roster use complete combinations. The roster favors fewer upgrades and more added bosses, using the guide order for otherwise equal choices. Recheck first picks, mechanics, starter machines and named upgrades as the selection changes.

## Evidence

Use the current scoring window and the exact replay IDs in the scoring audit. The replay examples on existing cards are capped and can include supplemental tiers. Do not calculate medians from those examples. Keep older fallback selections in a separate disclosure. The roster tool counts only the current selections.

Under Compare lineups, show the rolling arithmetic mean and count for each exact tier and map. Use `src/lib/raidDamage.ts` for both this comparison and the slide inventory. Keep each published pick intact. For other teams, use the highest-scoring eligible lineup containing the team core, falling back to a single recorded run if necessary. A dash means no matching replay. Keep map averages separate from the Viable medians and from the score. The L4 map 06 AdMech note on Dorn explains the Skitarii interaction.

Group the scoring records by boss, eligible tier and known map. Use the scorer’s exact five-hero and machine identity. Reordering the five does not create another team. Changing the machine does. Compare an additional lineup from a supported archetype to the exact current META on that fight. Exclude the two selected identities. A different archetype can qualify for Viable even when the Alternate remains a different lineup.

Both sides need three recordings and two distinct named credits. Normalize case and whitespace, skip unknown names and do not assume uploader and player identities are independent. Take the ordinary median of each side. Also take the ordinary median of all qualifying records on that fight, including singletons and unclassified lineups. A lineup is Viable at or above 80% of the higher of the META and full-fight medians. Apply the threshold before rounding and show exact source counts. A source split warrants a caveat. It does not veto the label.

Keep Viable on the website. The ranking policy, portrait manifest, guide appearance scores and dated illustration have separate release cycles. Rerun the comparison when new rankings arrive. A high single hit can be a teaching example without being a recommendation.

## Maintenance

- The approved team cores, qualification and row builders live in `src/lib/raidTeams.ts`. The replay joins and current and next season filters live in `src/lib/raidGuideData.ts`. The browser receives only the inputs needed for local roster choices. The current roster never leaves the page.
- Keep the core fixed in the roster, then require all listed flex partners and the exact machine. A boss can be counted once. Show map-only coverage separately and distinguish a broader match on an existing boss from a new boss. When one choice cannot complete a team, show the shortest combinations.
- The season filters read ready loop slots from the website publication state. In Raid Meta, the portrait strip and the boss matchups follow the same encounter order as the selected season guide. All bosses restores the order from the scoring export. Overall picks can match the boss with zero matching runs. A Viable row requires the exact tier and map. The season-specific watch link requires an exact recorded fight. A library link may include other machines, so exact recordings are also linked on each row.
- The static routes, shared rendering and editor-written advice are under `src/pages/guild-raid/`, `src/components/raid-teams/` and `src/data/raidTeamTactics.ts`. Check the tactical examples and starter roster when a published team changes. Verify key interactions against the hero references and linked gameplay.
- The reviewed Magnus correction is in the adjacent ReplayLibrary source catalogue. Accepted Raidman rows retain their original heroes, order, damage, sources, date and IDs. Subsequent recordings can reuse a confirmed five on Magnus. Conflicting classification or source metadata still requires review. The YouTube master and the two existing ranking roles keep their own approval rules.

## Verification

Use the existing supervised import and release workflow in `docs/raidman-integration.md`. The importer reads the latest adjacent catalogues. A generated snapshot from review can go stale before release. Reconcile new records and recompute before comparing the selections. Avoid applying old generated data over a newer import.

Run `npm run check:raidman`, `npm run check:replays`, `npm run check:raid-season`, `npm run check:heroes` and `npm run check`. The replay test command includes the Viable threshold, route, flex ranking and roster fixtures. Use a fresh UTC build with a unique output directory and run the local site-health audit against that directory. Open both directions of the boss and team links, the older disclosures, a qualifying map, an exact season match and a season with no matching replay. Check at phone and desktop widths.
