# Raid Meta and the four team guides

The Boss Meta page, team comparison and four team guides share the existing Boss Meta export and public replay records. The export retains its `META` and `ALTERNATE` slots. The extra map check retains `VIABLE`. Use `raidRoleNames` in `src/lib/raidTeams.ts` for player-facing labels and `src/styles/raid-roles.css` for their colors. Keep existing fragment identifiers so saved lineup and scoring links still work. A team without a guide keeps its original Boss Meta card and replay links.

## Navigation and reading order

Guild Raid links to all four pages and to the comparison at `/guild-raid/raid-meta/`. The site menu places that comparison beside Boss Meta. The individual URLs are `/guild-raid/laviscus/`, `/guild-raid/battlesuits/`, `/guild-raid/neuro/` and `/guild-raid/admech/`. All four are standalone static pages, each with its own canonical URL, search record and breadcrumb. The shared `teamHref` function also generates links for the boss cards and comparison grid.

The covers on Raid Meta and the four team guides have two actions. Raid Meta links to the two-team planner and the full infographic. Each team guide links to Core Heroes and its infographic.

On Raid Meta, show the full-width infographic, Team Guides, Boss Matchups, What Does a Second Team Add? and Related Guides in that order. Use the four team cards, Boss Meta and Scoring for the six closing links. Scoring uses Âmmuk. Keep the artwork date with the graphic and the replay window beside Boss Matchups.

In each team guide show the infographic, Core Heroes, any flex groups, Abilities and Relics where available, How to Play the Team, Lineups by Boss, Related Guides and More to Explore. Keep the short role and ability targets visible. Put details, exceptions and replay links inside the expandable cards.

Neuro and AdMech use the optional `upgrades` section in `raidTeamBuilds.ts`. Supply the relic ability ID and every recommended wearer. `TeamUpgrades.astro` checks each wearer against the hero catalogue and links to that hero’s relics. Investment advice is separate from team selection.

For Laviscus, keep the Szarekh walkthrough and its Skill Academy link together. Link to Mawg only in the Mortarion example at `#mortarion-example`. His turn-six damage log and the replay illustrating the setup come from different runs.

| Team | Core | Partners |
| --- | --- | --- |
| Laviscus | Laviscus, Kariyan, Trajann | Best 2 Flex Heroes, then Other Flex Heroes |
| Battlesuits | Re’vas, Farsight, Lhykhis | Best 2 Flex Heroes, then Other Flex Heroes |
| AdMech | Exitor-Rho, Tan Gi’da | Best 3 Flex Heroes, then Other Flex Heroes |
| Neuro | Neurothrope, Abraxas, Ahriman, Archimatos, Abaddon | Five fixed heroes with Z’Kar. Omit flex sections and rankings. |

Show a Machine of War beside the core when the guide recommends one across its fights. Link each flex hero to the relevant boss and map. Use the rectangular GuildBoss BattlePreviewPopUp portraits from the December 2026 Laviscus Keynote. The two historical Tyranids use the matching Gorgon portraits from the December Boss Meta master. The WebP files in `public/images/raid-boss-portraits/` retain the full image at 192px high. A boss added between editions can use its round Replay Library icon until the next portrait arrives.

### Interactive lineups

Start with one row per current boss. Show all five heroes and the machine for the selected lineup. Opening a row reveals the replays, leading team and qualifying swaps. Show stats adds runs, score, average and maximum damage. A limited recommendation can still have runs on other maps. Mark those totals “All maps”.

1. Gold Meta and silver Secondary use the two published boss-wide picks. Secondary is the highest-ranked different team type.
2. When neither applies, use purple Situational for the highest-scoring qualifying map lineup. Show the qualifying tier and map for that exact five and machine. Keep these picks outside boss-wide coverage.
3. A Gap has no qualifying recommendation. Show the best recorded lineup with that core. Leave the slots empty if no matching lineup exists.

The Situational filter counts swaps. It includes additional lineups on bosses that already have a Meta or Secondary choice. Each filtered row shows the exact tier and map, machine, recordings, median, mean and maximum. For example, the December Battlesuits sheet gives Magnus one Secondary row and has two additional Situational swaps.

Use the shared Boss Meta replay panel for up to ten examples per lineup. Meta and Secondary follow the published Boss Meta order, including any marked lower-tier examples. For a specific tier and map, take the ten highest damage runs on that fight for each side. Other recorded lineups use their own top ten. Sorting changes only the displayed examples. Keep counts and damage statistics based on the full qualifying sample. Link to all replays for the boss below the panels and retain the filtered Replay Library link on detailed lineup comparisons.

Direct links to the roster, historical fights and map comparisons open the requested section. Related Guides links to Raid Meta, Boss Meta and the other three teams. More to Explore excludes these five destinations and the guide itself.

## Two teams and the scoring guide

Boss Matchups opens on one Meta lineup per current boss. Secondary shows the other ranked team type. Situational counts each qualifying swap on its own tier and map. All counts lineups. Open a boss for the other five-hero lineups, machines, guide links, replays and damage by tier and map. Show stats uses the same values and rounding as the team sheets. Label the metric on each row when scores and medians appear together.

The two-team planner and Boss Matchups share a season. Changing the pair leaves the table independent. Selecting a boss portrait opens the best match for that pair first, including its specific map swap. A gap opens the boss's leading lineup. Preserve `#choose-team`, `#matchups`, `#fight-…` and `#compare` links.

Both sections show the status first and the team name next. Keep the team colors in `raid-comparison.css` so the same team stays recognizable across selectors, boss portraits and pair rankings. Laviscus is purple, Battlesuits blue, Neuro pink, AdMech orange and Custodes teal. Keep Solo and gaps neutral. The status colors come from `raid-roles.css`.

The two selectors in Raid Meta accept the four guides and any additional team in a recent boss-wide pick. A team without a guide leads to its Boss Meta entry. The second team can be left empty. A link can specify both choices, for example `/guild-raid/raid-meta/?team=Laviscus&partner=Battlesuits#compare`. Set `partner=none` for a single team.

A fresh visit opens the highest-ranked pair across all available teams, including archetypes without a dedicated guide. Every site build recomputes this from the current Boss Meta export. A season-only link uses the ranking for that loop. With one team specified, the page finds its best partner. A link naming both teams or Solo keeps that selection. Changing the season while comparing teams keeps the selected pair so players can see what changes.

For each boss, show the strongest match across the selected teams. Use gold for Meta, silver for Secondary, purple for Situational and gray for gaps. In a season, a Situational match requires the exact tier and map. An upgrade from silver to gold keeps the same boss. Rank pairs by Meta total, then Secondary total, then guide order. Older fallback picks and map swaps add no points to that ranking.

Keep the vocabulary, animated explanation, ranking examples, Situational test and detailed method at `/guild-raid/scoring/`. The examples read the same scoring export, policy file and Situational comparisons as the team pages. The optional tier table shows the points contributed by each tier with a recent baseline. It appears only when both totals reconcile to the published scores within half a hundredth of a point. A test median or a reduced sample changes only the on-screen example. Check the equal-to-cutoff case before rounding. The team glossary is closed on ordinary visits and opens for the existing `#viable-rule` and `#viable-title` links. Old scoring bookmarks in Boss Meta should still open their corresponding sections on the shared guide. Keep a visible link for players without JavaScript.

## Infographics

The Overall Raid Meta image belongs above Team Guides on `/guild-raid/raid-meta/`. Each team page uses its own landscape image beside the core heroes on desktop and first on phones. The Infographic control and inline preview open the same full-resolution PNG. The caption links directly to the PNG even without JavaScript.

The replay date printed on the graphic is the cutoff of the Keynote edition. Keep that date in `src/data/raidMetaGraphics.ts` until the artwork changes. The HTML uses the rolling replay window. The separate artwork update label follows the PNG commit as described in [Infographic dates](infographic-dates.md). A replay-only import leaves both artwork dates alone.

For a new edition, check that each printed URL matches the guide. Refresh its 700px and 1600px WebPs and full-frame thumbnail from the same PNG. Use the normal thumbnail, artwork verification and sharing-image workflow. Check the first visible column on a phone. The viewer uses the table offset in the artwork definition to start on the boss names, with the illustration available by swiping back.

Run `node --experimental-strip-types scripts/raid-labels.mjs` for the current Overall slide. Each populated cell lists the snapshot date, boss, team, label, average, run count and exact lineup. Use gold for Meta, silver for Secondary and purple only for Situational picks with the exact tier and map printed. Include “all maps” when the overall average includes more recordings than the qualifying fight. Use pale yellow above neutral averages, with “1 run” taking priority. When the boss has multiple tiers but the lineup has only one, print the tier with “only”. When the lineup covers multiple Legendary tiers and the boss also has Mythic evidence, print “Legendary only”. Leave other neutral averages unlabelled. Verify the dated alt text against the new slide.

The Guild Raids directory has one Raid Meta entry. The four team guides also appear in search, the Guild Raid team picker and relevant Boss Meta lineups. Keep the Boss Meta infographic independent and Situational comparisons on the web.

## Comparing teams

The hub and team links use the same illustrated cards as the comparison. Season cards derive their M3 subject from the Ready guide. The seasonal comparison follows those same L4–M3 slots. A boss may have no matching recent picks. Keep such a slot visible and link to Boss Meta for the wider evidence window.

A second team can add a new boss or upgrade the first team’s Secondary pick to META. Show both separately. Count unique current META and Secondary bosses, excluding older and map-only picks. Preserve recommendations outside the four guides by linking them to the corresponding Boss Meta section. The damage average uses all qualifying runs for the exact lineup. It stays the same when a season is selected. Count exact season replays separately against the boss, tier and map.

Test the scenario links with and without a selected season. The roster receives the season and retains its own hero and machine controls. No player roster is sent to the server. Test the four team switches, all available loops, gaps, inline pairs, each flex choice and the direct links to recorded lineups. Check the three artwork entry points with external analytics blocked.

## Flex ranking

For teams with open slots, use the current published META and Secondary selections plus the qualifying Situational rows. Count the distinct bosses a flex hero appears against. The total is the union across roles. Each role also has its own distinct boss count, so a boss can occur in multiple columns. A second map on Avatar cannot add another boss. Exclude core heroes, older fallback rows and examples without a qualifying role.

Order first by distinct bosses, then by more META bosses, then by more Secondary bosses. The last preference rewards coverage without a tier or map restriction. Use the editorial order in `raidTeamTactics.ts` for any remaining ties. Explain the gameplay reason when the top two tie. A hero outside that list still ranks by coverage. If fully tied and absent from the list, the token gives reproducible ordering until reviewed.

The numbers printed on hero and machine portraits count distinct bosses, including qualifying map swaps. The core total counts all recent runs with that core. Individual table rows count runs for the displayed exact lineup. Completing one requires the other heroes and the right machine. The first five and the optional roster use complete combinations. The roster favors fewer upgrades and more added bosses, using the guide order for otherwise equal choices. Recheck first picks, mechanics, starter machines and named upgrades as the selection changes.

## Evidence

Use the current scoring window and the exact replay IDs in the scoring audit. The replay examples on existing cards are capped and can include supplemental tiers. Do not calculate medians from those examples. Keep older fallback selections in a separate disclosure. The roster tool counts only the current selections.

Under Average damage by tier and map, show the rolling arithmetic mean and count for each exact fight. Use `src/lib/raidDamage.ts` for both this comparison and the slide inventory. Keep each published pick intact. For other teams, prefer a qualifying map lineup, then the highest-scoring eligible lineup containing the team core, falling back to a single recorded run if necessary. A dash means no matching replay. Keep map averages separate from the Situational medians and from the score. The L4 map 06 AdMech note on Dorn explains the Skitarii interaction.

Group the scoring records by boss, eligible tier and known map. Use the scorer’s exact five-hero and machine identity. Reordering the five does not create another team. Changing the machine does. Compare an additional lineup from a supported archetype to the exact current META on that fight. Exclude the two selected identities. A different archetype can qualify for Situational even when the Secondary remains a different lineup.

Both sides need three recordings and two distinct named credits. Normalize case and whitespace, skip unknown names and do not assume uploader and player identities are independent. Take the ordinary median of each side. Also take the ordinary median of all qualifying records on that fight, including singletons and unclassified lineups. A lineup is Situational at or above 80% of the higher of the META and full-fight medians. Apply the threshold before rounding and show exact source counts. A source split warrants a caveat. It does not veto the label.

Keep the full Situational calculations and replay comparisons on the website. Print the scope beside a Situational pick in the Overall and team graphics. Boss Meta shows the two boss-wide picks. The ranking policy, portrait manifest, guide appearance scores and dated illustration have separate release cycles. Rerun the comparison when new rankings arrive. A high single hit can be a teaching example without being a recommendation.

## Maintenance

- The approved team cores, qualification and row builders live in `src/lib/raidTeams.ts`. The replay joins and current and next season filters live in `src/lib/raidGuideData.ts`. The browser receives only the inputs needed for local roster choices. The current roster never leaves the page.
- Keep the core fixed in the roster, then require any listed partners and the exact machine. For Neuro the only roster choice is the machine. A boss can be counted once. Show map-only coverage separately and distinguish a broader match on an existing boss from a new boss. When one choice cannot complete a team, show the shortest combinations.
- The season filters read ready loop slots from the website publication state. In Raid Meta, the portrait strip and the boss matchups follow the same encounter order as the selected season guide. All bosses restores the order from the scoring export. Overall picks can match the boss with zero matching runs. A Situational row requires the exact tier and map. The season-specific watch link requires an exact recorded fight. A library link may include other machines, so exact recordings are also linked on each row.
- The static routes, shared rendering and editor-written advice are under `src/pages/guild-raid/`, `src/components/raid-teams/`, `src/data/raidTeamBuilds.ts` and `src/data/raidTeamTactics.ts`. Check the tactical examples and starter roster when a published team changes. Verify key interactions against the hero references and linked gameplay.
- The reviewed Magnus correction is in the adjacent ReplayLibrary source catalogue. Accepted Raidman rows retain their original heroes, order, damage, sources, date and IDs. Subsequent recordings can reuse a confirmed five on Magnus. Conflicting classification or source metadata still requires review. The YouTube master and the two existing ranking roles keep their own approval rules.

## Verification

Use the existing supervised import and release workflow in `docs/raidman-integration.md`. The importer reads the latest adjacent catalogues. A generated snapshot from review can go stale before release. Reconcile new records and recompute before comparing the selections. Avoid applying old generated data over a newer import.

Run `npm run check:raidman`, `npm run check:replays`, `npm run check:raid-season`, `npm run check:heroes` and `npm run check`. The replay test command covers the Situational threshold, per-map labels, routes, fixed core, flex ranking and roster. Compare the desktop Score and Median headings with their mobile labels. Check the five links in Related Guides and follow each Skill Academy link to the right path. Use a fresh UTC build with a unique output directory and run the local site-health audit against that directory. Open both directions of the boss and team links, the older disclosures, a qualifying map, an exact season match and a season with no matching replay. Check at phone and desktop widths.
