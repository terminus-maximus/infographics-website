# Guild Wars guide maintenance

## Paired Attack and Defend guides

Both routes use `RankedGuide.astro`. `EvidenceSummary.astro` combines the ranking and team links. Search matches the published team and core hero names. The All battles / Meds Up control changes the displayed numerator, denominator and rate together. It keeps the published order, overall usage shares and support labels. A hold is an attack failure against the exact five defenders and selected Machine of War. Use Full results for the other team metrics.

On Attack, **Top 10 flex options** shows the first ten observed heroes in the importer’s usage order. For five-hero cores, **Top 10 replacement lineups** applies the same limit independently to actual lineups. Both lists rank by attack count and keep the existing tie order. Apply these limits only when rendering the evidence tables. Keep the full samples for usage, clear rates and source checks. The separate featured picks and Hero Guide relationships continue to use `visibleFlexOptions`.

**Observed Teams** and **Observed Defenses** keep the existing top ten by win rate or hold rate among lineups with at least ten attempts. Within each list, show only rows with 20 or more attempts by default. The team’s **Include limited samples** checkbox reveals the 10–19 attempt rows in their original positions. Preserve the sample flags and the full rows in the HTML. Keep this control independent of Meds Up. Link directly to `#<team>-observed` on either guide.

**Hard Maps** on Attack compares the map and Medicae conditions by clear rate and clears / attempts. Keep all recorded scenarios in source order and use the entire core. The source retains the full breakdown of outcomes. The direct link is `#<team>-hard-maps`.

`src/lib/guildWarMatchups.ts` reads the accepted defender counters for both pages. Match the exact attack core ID, including when two team names or fragments coincide. A counter requires every core attacker and at least three of the five defenders, with any Machines. Related defenses can share observations. Order the lists by total clears. The picker starts on the pairing with the most recorded attempts. Only the overall pairing has a support grade. Keep a missing rate distinct from a measured zero.

The original team and subsection fragments work directly. `src/scripts/guild-war-matchups.ts` carries the public `attack` and `defend` slugs and optional `meds=up` in the URL. A counter link records its source row so Back can reopen the disclosure. Keep the original fragments and the historical counter roster when refreshing a single side. Check both guides after either report changes.

From the site root, use the same unsynced UTC output directory for both checks. The accepted report is an optional positional argument for each built check. The independent lineup audit reads the frozen battles.

```sh
node scripts/check-guild-wars.mjs --outDir "$OUT" "$ATTACK_REPORT"
node scripts/check-guild-wars-defend.mjs --outDir "$OUT" "$DEFEND_REPORT"
node scripts/check-guild-wars-observed.mjs "$ATTACKS_GZ"
node --test scripts/hero-team-links.test.mjs
```

## December 28, 2026 — Seasons 27–29 on BF4 and BF5

The accepted reports are in `TacticusXYZ/analysis/attacker_core_discovery/2026-12-28-s27-s29/exports/report-data.json` and `TacticusXYZ/analysis/defender_core_discovery/2026-12-28-s27-s29/exports/report_data.json`. They share the same frozen battle records. The December 26 capture contains 109,475 attacks from 202 of 207 indexed wars. Five wars supplied no battle records. Removing 21,373 cleanup and 4,673 incomplete records leaves 83,429 eligible attacks.

Use **FLEX** on all ten Attack cards and **Flex options** for every team’s website heading. Explain below the heading whether a player can fill open slots or swap one hero. Keep the two usage calculations separate.

Ten returning attack cores account for 14,086 attempts. The four replacement pools include full fives and single swaps. Winged Prime appeared in 952 of 5,325 GSC attacks and Cezare in 899 of 4,278 Blood Angels attacks in those pools.

Eight defenses return. The ten teams account for 4,224 attempts against the exact defenders and selected Machine of War. They have ten supported single swaps. All 100 matchups have observations and 49 meet the support thresholds. The remaining 51 keep the low support label. The 9,159 observations across all cells represent 7,139 distinct battles with a ranked attack core. The website orders counters by total clears. The infographic lists five per team, supported first, then by clear rate. Eight of the 50 picks have limited evidence.

The name **Z’kar Bomb** applies to both teams and the counter roster. The published fragment `#zkar-psykers` still works. Each new Death Guard lineup inherits the bookmark of the November team with four shared heroes. **Death Guard · Volk** uses `#death-guard-v2`. **Death Guard · Typhus** uses `#death-guard` and retains Toth in the fifth slot. Both keep Maladus first. Hero Guide relationships follow the displayed teams and featured flex options. All hero scores and other guide relationships are unchanged.

Both source checks, the independent observed-lineup audit, the Hero Guide link tests and the UTC build passed. Browser checks at 1,440, 1,024, 390 and 320 pixels covered the ordered lineups, search, sample toggles, all 100 pairings, cross-guide links, return navigation and full-size graphics. Use [the site maintenance workflow](site-maintenance.md) for the artwork and [the PNG revision history](infographic-dates.md) for the date shown under each image.

## Companion-guide switch (November 30, 2026)

Both guide titles now have a shared Attackers / Defenders navigation switch (`GuideSwitch.astro`). The current guide is marked with `aria-current="page"`; only the companion guide is a link. The switch works without JavaScript and uses the existing `nav_click` listener with `nav_location=guild_war_guide_switch`, `nav_section=guild_wars`, and the companion route as `destination`. GA4's page location identifies the source guide. Existing infographic image, full-size and download links retain `full_resolution_infographic_open` tracking.

After publication, record the launch date and compare two complete, comparable weeks with the pre-launch period. Measure the share of sessions entering each guide that later reach its companion, plus switch clicks as a separate diagnostic. Check the share of guide-entry sessions with a full-resolution infographic open as a guardrail, split by entry guide and device. Count sessions, not raw event totals; the infographic event includes downloads and does not measure passive inline image viewing. Account for weekdays, Guild War timing and traffic mix before interpreting movement.

The supplied November 22–28 baseline is 290 / 1,241 defender-entry sessions reaching Attackers (23%) and 142 / 648 attacker-entry sessions reaching Defenders (22%). It establishes demand, not guaranteed uplift, and should not be treated as a two-week baseline or a controlled experiment.

## November 22, 2026 — Defender S26–28 refresh

The Defender page now uses the accepted revision-2 November report at `/Users/danfoster01/Documents/Websites/TacticusXYZ/analysis/defender_core_discovery/2026-11-21-s26-s28-r2/exports/report_data.json`. It covers 105,806 recorded attacks, 81,960 eligible attacks across 194 observed wars, and 3,747 exact selected-defense attempts. Ten defenses use 36 distinct heroes; the 100-attempt / 10-war / 5-guild starting support threshold allows ten under the existing overlap and concentration caps.

The approved display names are **Death Guard v1** (#1), **Mech Medley** (#3), and **Death Guard v2** (#9). `sourceTitle` binds each renamed entry to its frozen report identity without modifying the source. Unchanged team identities retain their anchors; the stronger Death Guard keeps `#death-guard`. The full hero orders, all headline/Meds Up rates, 20 Battlefield breakdowns, MoW frequencies, 13 supported swaps, and exploratory Observed Defenses are refreshed. MoW popularity still includes excluded outcomes and unknown Machines in its denominator; headline performance remains exact five plus selected MoW.

`counterTeams` now pins the November attacker roster, including Necrons/Thothmek and Dark Angels/Ramus. All 100 counter cells reconcile to the report. The website retains its previously requested total-clears-first ordering and four metrics, distinct from the report's supported-first top-five recommendations. There are 46 Supported, 53 Low support and one No data cells; sparse results remain labelled. Counter matching continues to require the whole attacking core and at least three of the five defenders, with any Machines.

Only Defender team relationships were refreshed in the Hero Guides; all scores, Attack relationships and non-War links remain unchanged. Dan supplied updated PNG/WebP/thumbnail artwork while the statistics update was in progress. Those files are preserved as supplied; display dimensions now match the 700×397 WebP and 600×340 thumbnail. The header uses the PNG revision date, 2026-11-22, from artwork commit `a449074688eb5ebdc43c8011c8e64ebf07b065f0`. No pending-graphic text was added. Dan approved committing and pushing the November Defender page and final graphic on November 22, 2026.

Validation: the 197-page production build, Astro checks, source reconciliation, Hero Guide memberships/anchors and independent observed-configuration audit pass. Responsive review covers 1440/1024/390 widths, all ordered portraits, 100 counters, disclosures, links, image loading and page overflow. Evidence lives in the research review's `defender-website-update/` directory. The October and Attack-only notes below are historical.


## November 22, 2026 — Attack S26–28 refresh

Accepted Attack source: `/Users/danfoster01/Documents/Websites/TacticusXYZ/analysis/attacker_core_discovery/2026-11-21-s26-s28-r2/exports/report-data.json`. The importer supports its `exports/` layout and uses sibling `assets/`. Scope is S26–28/BF4–5, 81,960 eligible attacks, 194 observed wars; 42 exclusive core heroes. Necrons/Thothmek and Dark Angels/Ramus replace Orks and AdMech. Main metrics, MoW lists, exact observed teams and map/Medicae results all come from the same frozen report.

Conditional summaries always feature Winged Prime for GSC and Cezare for Blood Angels; other teams show five most-used options without the previous 3.8% visibility cutoff. Each summary separates usage numerator/denominator from clears/attempts, rate and wars. All flex evidence retains every option with limited-sample and historical cross-core labels. Five-core teams additionally show all actual replacement lineups and omitted heroes. Full-core headline and MoW denominators stay separate. `visibleFlexOptions` is shared with Hero Guide relationships; this update changes War guide links only, preserving scores and all non-War relationships.

Defense remains October. `defend-editorial.json.counterTeams` pins its historical counter labels and ordered heroes; refresh this mapping with its accepted source when updating Defense. Still-current cores link to Attack sections; removed cores remain identified without dead fragment links. Defender counts and rankings are unchanged.

Dan finalized the November artwork in the existing PNG/WebP/thumbnail paths. The header uses the shared `InfographicUpdated` component and the PNG's committed revision date from `infographicRevisions.json`. Statistics provenance remains in `statsUpdatedOn`; the seasonal scope and edition appear in Methods & Definitions.

Validation: production prebuild checks and all 197 pages pass; Astro reports zero errors/warnings; both source reconciliation checks pass, including unchanged October Defender counts. Hero guide relationships and built anchors pass. Responsive checks at 1440/1024/390 verify all ten visible summaries, full flex/replacement evidence, portrait order, images and no page overflow. Hash-bound evidence is in the research review’s `website-update/validation.json`. Earlier sections document historical behavior and are superseded for Attack.


The local dataset builds independently of the analysis project. Normal `npm run dev` and `npm run build` never read or refresh the research source. No new package is required.

## October 24, 2026 — Observed Teams and Observed Defenses

The website now has one collapsed **Observed Teams** disclosure per Attack section and one **Observed Defenses** disclosure per Defense section. These replace the two exact-lineup tables, the separate Attack four-of-five evidence disclosure and Defense Flex choices. Existing styling, popular flex/MoW lists, headline metrics, ranked team order, counters, Hard Maps/Battlefield results and artwork dates are preserved. The October 19 accepted research reports remain read-only.

Each row is an exact five-hero lineup plus a recorded MoW category. Attack requires all named core heroes for three-/four-hero cores; five-hero cores include the deduplicated four-of-five replacement cohort. Defense includes every observed lineup sharing at least four of the displayed five heroes, with each MoW kept separate. This is exploratory evidence and does not change the stricter rules for ranked representatives. Swaps show the outgoing/incoming names; portraits show only heroes actually present, preserving the approved order for retained core heroes.

A combination qualifies with **10 attempts**, with no minimum war count. Show **up to 10**, sorted by unrounded Win Rate (Attack clears/attempts) or Hold Rate (Defense failures/attempts), then attempts descending, wars descending and canonical hero/MoW identity. A row gets **Limited sample** when attempts <20, regardless of war count; that label never overrides rate order. The visible copy simply says “Sorted by highest win rate” (or hold rate). Missing support is **MoW not recorded**, not proof that no MoW was deployed. The **Complete Team** column combines the five heroes and MoW in one two-column, three-row portrait grid. Only rate and wins/holds over attempts appear alongside it; war counts remain in the data for reconciliation and tie-breaking. No padding with sparse observations and no transfer of headline rates or counter probabilities to swaps.

Schema v2 adds `observed: { total, rows }` to each team. The Attack importer selects from the full accepted `exact` arrays (using `flex_analysis.exact` for five-hero cores), before the legacy usage-based 25-row truncation. The Defense importer reconstructs all qualifying exact-five/MoW groups from the same frozen battle records, retaining failures and counting each observation once per matching defense family. The existing `flex`, `combinations`, `teamMows` and replacement-cohort fields remain in the local datasets for reconciliation; they are no longer separate evidence tables on the page. Normal builds still use only the local JSON.

`ObservedTeams.astro` renders both variants using the existing disclosure, portrait, dark table and gold-accent styling. `guild-wars-observed.mjs` performs full-population filtering/ranking. The two focused checks verify the rendered rows and retained page behavior. An additional independent audit reconstructs all Attack and Defense candidate groups directly from frozen records:

```sh
node scripts/check-guild-wars-observed.mjs '/path/to/accepted/inputs/attacks.jsonl.gz'
```

The October snapshot yields **575 qualifying configurations across 20 sections** at the 10-attempt minimum; only the best ten per section are displayed. Revas OW has two and Imperial Summons has six; the other sections each display ten. These are observations, not evidence that a particular substitution or MoW caused better performance.

The September and October 19/21 descriptions below document the previous UI; this section supersedes their disclosure names, displayed flex choices, evidence row limits and usage-first table order.

## Current release — October 19, 2026

Accepted sources, including the October 19 community names and captain-first portrait orders:

- Attack: `/Users/danfoster01/Documents/Websites/TacticusXYZ/analysis/attacker_core_discovery/2026-10-18-v9-win-rate/index.html`
- Defend: `/Users/danfoster01/Documents/Websites/TacticusXYZ/analysis/defender_core_discovery/2026-10-18-s25-s27/index.html`
- Defender reconciliation input: the latter report's `inputs/attacks.jsonl.gz`. The importer also recognizes the older `extraction/exports/attacks.jsonl.gz` layout.

Both pages now use S25–27 / BF4–5, with 69,521 eligible attacks and 162 wars containing observations (163 indexed, one source-empty). Attack has 41 distinct core heroes, ranked by unrounded clear rate. GSC, Blood Angels and Orks each retain a separate four-of-five replacement cohort; main metrics still require the whole core. Existing attack anchors, tips, display cutoffs and five-row evidence tables are retained. Tips mentioning Ahriman or Shadowsun now identify them as flex where appropriate.

Defend has ten ranked exact-five representatives using 35 distinct heroes. Each hero appears at most twice; pairs share at most two heroes. The evidence floor is 89 attempts / 10 wars / 5 guilds, with 20% war and 50% guild concentration caps. There are 2,275 exact-defense attempts. Counter populations can overlap: the importer counts each observation once in **every** matching defense/core cell and reconciles all 100 cells against the report. The website preserves its total-clears-first order, all ten counters, four counter metrics, 5% MoW cutoff, and Battlefield disclosure (now BF4 and BF5).

October 21 addition: six defenders now have a collapsed **Flex choices** disclosure, containing all 20 supported single-hero swaps from the accepted report. Each card names and pictures the outgoing hero, incoming hero and alternative's own modal MoW, with its exact failure rate, failures/attempts and wars. Swaps keep the other four heroes and sort by unrounded failure rate, attempts, wars and stable ID. The importer independently reconciles every alternative's performance and modal-MoW occurrence counts against the frozen records; main metrics and counters remain unchanged. No rate is pooled or inherited, and swaps can change conflicts with other defenses. Teams with no supported swaps omit the disclosure. The artwork and its October 19 header date remain unchanged.

The supplied PNGs, WebPs and thumbnails are used unchanged; display dimensions match the new derivatives. PBC naming is consistent across both pages. Full source reconciliation covers 39 attacker tables and 20 defender Battlefield/Medicae rows, plus captain icons, ordered core/counter portraits and links. Source reports are read-only.

Validation: all 56 static pages build. Both focused checks pass with their accepted source HTMLs. Browser checks at 1280px, 390px and 320px find no broken images, page-level overflow or JavaScript errors, including all expanded disclosures; keyboard toggling and horizontal evidence-table scrolling work. The local date audit verifies all 22 dated pages, including both October 19 Guild Wars headers. The repository-wide Astro check reports 65 errors, with no Guild Wars diagnostics. The separate LRE check stops at `farsight: missing Other Resources`; no LRE files changed in this refresh.

The October artwork is committed as `0b12402`. Both header dates use `2026-10-19`, the content commit's date in America/Los_Angeles, with its full SHA recorded in `src/data/infographicRevisions.json`. Future artwork updates must refresh those entries after committing the PNGs. The data edition is October 2026; the import/build workflow itself does not commit, push or deploy.

The September sections below describe prior releases; the current scope and roster above supersede their fixed counts and team memberships.

## Files

- `src/pages/guild-wars/index.astro`: paired Attack and Defend landing cards, following the LRE guide layout.
- `src/pages/guild-wars/attack.astro`: infographic, Methods & Definitions disclosure with an overview sentence and four nested disclosures (Criteria, Data Sources, Metrics Explained, and Methodology), jump links, teams, and existing Explore recommendations. Criteria explains the core selection and eligible records. Repeated explanations live in Methodology; the separate methodology placeholder is removed. Each team jump link uses the first character portrait from its editorial core order.
- `src/components/guild-wars/`: portraits, usage options, evidence tables, team sections, and a floating Team list link that appears after scrolling past the list. The shared layout stacks it above the referral widget whenever that widget is visible, including its expanded state; hidden or dismissed referral widgets leave no empty space. On short screens, referral instructions scroll within the available height.
- `src/data/guild-wars/editorial.json`: public titles, landing introduction, card description, stable anchors, ordered canonical core IDs, edition, infographic paths/dimensions, and ten independent tips. Tips use Markdown for bullet lists and community-discussion links, and empty tips show a coming-soon placeholder. The legacy methodology field is no longer displayed; methodology bullets live in the page.
- `src/data/guild-wars/attackers.json`: sanitized generated statistics and identity/portrait references.
- `scripts/import-guild-wars.mjs`: explicit, read-only source adaptation; validates before writing the website dataset and required portraits.
- `scripts/check-guild-wars.mjs`: focused checks against the built pages, optionally with full source reconciliation.
- `src/components/Header.astro`: Menu has six expandable groups: New Player, Campaign Guides, Guild Raid, Guild Wars, Events, and LRE. Guild Wars links to its landing page with Attackers first and Defenders second.
- `src/pages/index.astro`: the Guild Wars card section sits between Guild Raids and Legendary Guides and uses active `guild-war` entries from the shared discovery catalog.
- `src/data/graphics.ts`: discovery/recommendation registration. Attack and Defend are eligible for More to Explore on other pages via their WebP recommendation images. Their catalog order also puts Defend second in the home-page Guild Wars section. This repository has no sitemap generator or sitemap file to extend.

## Import a future accepted report

1. Obtain an accepted report using the same `report-data` schema. Do not run discovery or extraction from this website. The importer accepts the report HTML or a JSON export of that complete object, with `assets/` beside it. Individual research CSVs and `selected_ten.json` are not complete import inputs.
2. Run from the website root, quoting the explicit report path:

   ```sh
   node scripts/import-guild-wars.mjs '/path/to/accepted-report/index.html'
   ```

   An optional second argument selects an output JSON path inside this repository. All input access is read-only. The script does not fetch data. Missing, added, duplicate, or changed core IDs stop import for editorial review; it never silently drops teams. Resolve intentional roster changes in `editorial.json`, preserving anchors where identities remain the same, before rerunning.
3. Update `edition`, infographic paths and true image dimensions in `editorial.json`; update tips there and methodology bullets in the page independently. Seasons, tiers, wars, and eligible attacks come from the new report audit. Check the edition, scope, title mapping, and infographic together before publishing. The card array supports future actual guides; don't add speculative cards.
4. Existing character portraits are joined through the website's canonical character registry. The importer has explicit canonical MoW aliases for reused local artwork and copies only otherwise-needed source portraits into `public/images/guild-wars/`. An unmapped/ambiguous category stops import instead of being labeled absent support. Review any new identities/artwork. Four known Mac Roman decoding artifacts in source display names are repaired without changing IDs; Rotbone uses his registry-grounded surname.
5. Build and check:

   ```sh
   npm run build
   node scripts/check-guild-wars.mjs '/path/to/accepted-report/index.html'
   npm run dev
   ```

   Without a source argument, the check uses only committed local data and built HTML. September 2026 regression assertions apply only to that edition. Review desktop/mobile layouts, expanded tables, keyboard disclosure operation, the no-support icon, and full-resolution links after changes. Review the diff and include the infographic files and any new portraits when committing. Import does not push or deploy.

## Data semantics

All team statistics are inclusive: complete-core eligible non-cleanup attacks, including failures. `perfect` counts Perfect clears and `withDeaths` counts other clears. Main Perfect share is Perfect / clears; `perfectPerAttempt` remains in the local dataset but is not displayed. Meds Up metrics use the joint recorded context, never inferred marginal totals. Undefined rates remain `null` and display an em dash. Counts and rates retain source precision; display percentages use one decimal place.

`combinations` represents the source `variants`: actual five-character teams, with MoWs combined. `teamMows` represents source `exact`: full team plus recorded support. `mows` represents actual support categories. The local dataset retains up to 25 rows per evidence table sorted by attacks descending, clear rate descending, then canonical unit/team/support ascending, plus its original category count. The page displays only the first five rows of `combinations` and `teamMows`, under “Heroes exactly” and “Complete Team exactly”. Usage always divides by all matching core attempts, not the displayed rows. Individual flex counts remain in local data. The page displays up to five flex options with at least 3.8% usage and up to three MoW options with at least 10% usage, without a separate support-results table. Cutoffs use unrounded shares, include the exact threshold, and omit undefined shares. The importer checks full partitions before truncation. Blood Angels has the separate four-of-five flex cohort described below; the default semantics still apply to every main core result.

Evidence category counts appear in the explanation beneath each disclosure, not in its heading. Map × Medicae rows remain secondary context under “Hard Maps”, with Clear rate as the first column. “Team Tips” uses the same collapsed disclosure styling. The source 95% interval stays in the local dataset but is not displayed.

`missing_unknown` remains the identity key; “No MoW deployed” is only its display label. It has a neutral CSS support slot rather than a portrait. `down_provisional` displays “No Meds Buff”; `up` displays “Meds Up”. Source keys remain unchanged, and any future `unknown` category stays separate. The standalone outcome totals and breadcrumbs are omitted from the pages. No raw battle examples, player identifiers, local source paths, assigned-family data, or research exports enter the public dataset.

## Initial verification

The full static build succeeds. The repository-wide Astro check reports 60 errors in pre-existing infographic, Guild Raid, replay-library, and feedback files; no diagnostics reference the new Guild Wars files. Existing errors were left outside this change's scope.

Focused source-to-built-page checks cover all ten mapped cores and 30 tables, including full-team co-occurrence, counts, denominators, usage-first order, five-row display limits, portrait references, zero-denominator formatting, and private-field exclusion. They also check the revised landing copy and removal of breadcrumbs, outcome totals, additional flex options, and support-results disclosures. Both supplied regression examples match. The source report SHA-256 still matches its accepted fingerprint; no research files were modified.

Browser review covered the landing page and attacker guide, the infographic, 1280px desktop evidence tables, 390px mobile team/evidence layouts, and a 320px guide viewport. No page-level horizontal overflow was observed. The menu and landing card navigate correctly, all ten anchor targets exist, keyboard Enter operates disclosures with visible focus, and ArrowRight scrolls a focused evidence table. Full-team + support and map × Medicae disclosures were inspected, including the neutral no-support icon. Every image reference resolves locally. The final review used the built site (`npm run preview -- --host 127.0.0.1 --port 4321`), avoiding a stale stylesheet in the earlier development preview.

Local routes: `http://127.0.0.1:4321/guild-wars/` and `http://127.0.0.1:4321/guild-wars/attack/`. Restart with the preview command above after a build, or use `npm run dev` while editing. Nothing was pushed or deployed. The pre-existing `.vscode/commands.md` edit and supplied infographic assets were preserved.


## September 12, 2026 roster refresh

Accepted local report: `/Users/danfoster01/Documents/Websites/TacticusXYZ/analysis/attacker_core_discovery/2026-09-12-v4/index.html`.

Genestealers now requires Judh, Isaak, Hollan and Patermine (the request supplied four names despite saying five). Its canonical ID changed from `c_genesBiophagus_genesKelermorph_genesPrimus` to `c_genesBiophagus_genesKelermorph_genesPatriarch_genesPrimus`. Blood Angels now requires Mephiston, Dante, Mataneo, Nicodemus and Lucien; its ID changed from `c_bloodDante_bloodIntercessor_bloodMephiston_bloodSanguinary` to `c_bloodDante_bloodDeathCompany_bloodIntercessor_bloodMephiston_bloodSanguinary`. All ten section anchors and the other eight core mappings are preserved. The 33 named core heroes have no repeats; flex heroes may still occur in another core.

Main counts, main MoW usage, main exact tables and main map context require every core hero. Genestealers uses ordinary fifth-hero flex. Blood Angels additionally imports optional `flex_analysis` as `flexAnalysis`: the deduplicated union of eligible battles containing at least four of its five core heroes. This is 2,930 battles: 2,115 with the entire core and 815 with an external replacement. Each complete-core battle counts once. External flex usage divides by 2,930; named core heroes never become flex. Optional exact rows carry `omittedCore`, and the renderer only displays core heroes actually present in that row.

Blood Angels’ main popular-flex display reads this separate cohort. A separate disclosure presents its exact teams, team plus support, MoW usage, clear/Perfect/Meds Up metrics, and map context. The usual five-row limits and 3.8% flex/10% support cutoffs remain. The other eight normalized website team objects exactly match the pre-refresh dataset.

The independent research check reconstructed outcomes from raw canonical unit death states for all 77,733 scoped records, verified Medicae buff occurrences, MoW identities and map classifications, and retained 60,641 eligible battles including failures. War 6212 and the original V3 hashes reconcile. Website regression expectations now use Genestealers 2,886/3,033 clears and Blood Angels 1,839/2,115, with the exact metric and flex denominators checked against the complete report. The fixed-roster report does not claim a new optimizer run.

The full build and source reconciliation check cover 33 rendered tables, all ten anchors, actual five-hero co-occurrence, support, omitted heroes, counts, usage, metrics, private-field exclusion, and every portrait reference. Existing editorial tips and unrelated edits were retained; Lucien’s tip now calls him a core hero.

The existing infographic and both derivatives still show the older rosters. Required master-artwork changes are documented in `docs/guild-wars-infographic-updates.md`; source details also live in the V4 report’s `INFOGRAPHIC_UPDATES.md`. Local import/build does not deploy or rewrite the artwork.

## September 13, 2026 Defend page

`src/pages/guild-wars/defend.astro` pairs with Attack, using the same site shell, guide styles, portraits, usage cards, floating team-list control, infographic actions and nested Methods & Definitions format. `DefendTeamSection.astro` renders the full five-hero teams, three headline metrics, MoW usage, Counters, Battlefield Tiers and the Team Tips placeholder. `defend-editorial.json` keeps the accepted team IDs, community names, hero order, stable anchors and supplied infographic paths separate from the generated `defenders.json`. `guildWarsDefend.ts` resolves counter names, hero presentation and links from the existing Attack editorial metadata.

Accepted sources:

- `/Users/danfoster01/Documents/Websites/TacticusXYZ/analysis/defender_core_discovery/2026-09-12-v4-full-teams/index.html`
- The same folder's `CONTEXT_AND_REFRESH_GUIDE.md` (V4.5 presentation, V4.2 analytics).
- The same folder's `extraction/exports/attacks.jsonl.gz`, needed for the joint Battlefield × Medicae counts missing from the report's marginal context tables.

The explicit importer reads the saved report and all 190,656 normalized battle records. It reconciles exact-defense overall, Meds Up and Battlefield metrics, all 100 counter matchups, support labels and complete MoW occurrence frequencies before writing the sanitized local dataset. It calculates the 50 Battlefield-specific Meds Up subsets directly from the exact-defense records. Normal site builds read only local website data. No research script, discovery, extraction or live collection runs from the website.

```sh
node scripts/import-guild-wars-defend.mjs '/path/to/accepted-report/index.html'
npm run build
node scripts/check-guild-wars.mjs
node scripts/check-guild-wars-defend.mjs '/path/to/accepted-report/index.html'
```

The importer also accepts the full `exports/report_data.json` at its normal location; the frozen extraction remains required. Omitting the optional report argument to the checker validates local data and built pages only. An optional second importer argument writes another JSON file inside the website. Missing or changed accepted hero memberships stop import for editorial mapping; data refreshes do not redefine teams. Source files remain read-only.

Defense metrics use the exact five heroes and their modal recorded MoW; ten teams total 3,494 eligible attempts across S24–26 / BF1–5. Team order is descending unrounded failure rate, then attempts and stable ID. The third headline metric is the most common Battlefield's share of that exact-defense sample. Battlefield rows always run BF1 through BF5, including zeros; their display order does not change the most-common-tier headline. Joint Meds Up counts sum back to each team's overall Meds Up sample.

Counters require every named Attack hero and at least three of the target defender heroes, with arbitrary other heroes and MoWs. They use BF1–5, independently of the Attack page's BF4–5 aggregate rates. As requested for this website, counter order is **total clears descending**, then attempts, wars and core ID, with support labels retained. This overrides the source report's support-first sort. All 100 cells remain visible, including low support and no data. The four displayed percentages use clears/attempts, Meds Up clears/Meds Up attempts, Perfect/attempts and Perfect/clears respectively. Zero denominators display an em dash, consistent with Attack; zero observed rates display 0.0%.

MoW usage includes every recorded exact-five appearance, including excluded outcomes and unknown MoWs in the denominator. Only Machines at or above 5% unrounded occurrence share appear; shares are not renormalized to the displayed options. The selected Machine is named beside the defense metrics. The canonical `mow:death_crawler_01` displays as PBC throughout Defend. No fourth headline box, popular flex, exact-lineup tables or Hard Maps disclosure appears on Defend.

Verification: all 44 static pages build; existing Attack regression checks pass; Defend checks reconcile source data and every displayed counter/Battlefield rate, anchor, cutoff, image and all four navigation placements. Chrome review covers 1280px desktop and 390px/320px mobile, keyboard disclosures and horizontal table scrolling, counter-to-Attack links, landing navigation and the floating team list, with no page overflow or JavaScript errors. The repository-wide Astro check still reports the same 60 existing errors outside the changed Guild Wars files. The supplied master, WebP and thumbnail are used as provided. This change does not push or deploy.
