# Horde guides

The landing page at `/horde/` links to Survival, Onslaught and the existing LRE section. The archive at `/horde/survival/` lists events newest first. The general Survival board lives at `/horde/survival/tiers/` and the Onslaught board at `/horde/onslaught/`.

## Maintain an event

1. Add an entry to `src/data/horde/archive.json` in descending order by UTC start date. Use a unique event slug and the featured hero's Hero Guide slug. The 2025 Gobbo entry has event art only.
2. Keep each creator's tier labels, rows, portrait order and video timestamp. Use the same time in seconds for `at` and the video link. Only include identified portraits. A blank indicates no grade. Machines of War have their own list. An ungraded starting team belongs in `starters`.
3. Use `src/data/news/machine-spirit-resurgent.ts` for the Terminus Maximus Actus placements and notes. The shared helper joins these by unit ID at build time. Keep the News guide, full PNG, viewer title and three artwork entry points together. The artwork date comes from the site's infographic revision manifest.
4. Check the featured hero crop, archive search, individual lists, comparison and cross-event hero history. The dynamic route, search index and sitemap use the same event records. Check reporting coverage for new routes before release.

## Separate the January preview from published ratings

`src/data/horde/tiers.json` holds the December Hero Guide snapshot, including the original Onslaught recommendations. Match heroes by `unitId` and slug. Keep the reviewed Survival, LRE and Onslaught numbers with the published Horde average, rounded once to the nearest half point. General Survival tiers group the original Survival numbers. Individual event lists reflect the map and creator. Preserve this snapshot for comparison.

The hub at `/horde/#scores` uses `src/lib/horde-preview.mjs` for the January trial. The preview orders rated heroes by Onslaught tier, then by their percentile in their role. Convert each position to the 1–10 scale with `1 + 9 × (heroes below + half of other tied heroes) / (rated heroes − 1)`. This keeps the extra Support threshold in effect. Use 60% of that unrounded rating, 20% of December’s LRE rating and 20% of December’s Survival rating. Keep the full weighted result for ranking and subsequent calculations. Only format values for display. The picker shows Horde to two decimals. The sortable comparison at `/horde/#compare-horde` shows all four values to three decimals and sorts on their original numbers. LRE and Survival are still authored in half-point steps. Pending heroes stay visible on the boards and outside the numeric preview until all three inputs are available. Neither this preview nor the tier board changes the published Hero Guide or monthly Top 10.

### Onslaught tiers

`src/lib/onslaught-tiers.mjs` runs four independent role tests. Within each role, take the number of heroes below each score plus half the number tied there, including the hero. Divide by the number rated in the role. Pool the resulting percentiles at full precision. A change to one hero’s role or score can affect other ranks.

- S can include at most 15% of rated heroes, rounding down and keeping tied percentiles together. Support heroes on that shortlist must earn at least 95% of their role leader’s raw score. Send those who miss the threshold back to the A–F pool without filling their places.
- Target 17.5% of rated heroes for F, staying within 15–20% when possible. Divide the remainder as evenly as ties allow among A, B, C and D. The January review produced 14 S and 21 each in A through F, with four pending.
- The board and the four jobs on the hub read the same computed grades. Each job shows every S hero for that role in board order and links to their Hero Guides. Alliance and role filters only change visibility.
- Refresh `scripts/onslaught-tiers.test.mjs` only after reviewing a new month’s outcomes. Its January expectations are regression checks. No hero names determine grades in the calculator.

## Maintain the Onslaught comparison

The board links to `/horde/onslaught/scoring/`. The four role sections use `#wave-clear`, `#healing`, `#summons` and `#support`. Append `/<slug>` to highlight a hero’s row. Use `#healing/turns` for HP per turn and `#healing/revives` for the four heroes who can bring allies back. The hero matrix at `#matrix/<slug>` includes the rules at `#tiers`. The final tab at `#a3/<slug>` starts with the three enemies, followed by all 17 profiles at `#a3/<slug>/enemies`. Preserve older links using `matchups/`, `#test/<slug>` and `#enemies`.

The build joins the reviewed board to the Hero Guide reference and rank 10 relics by unit ID in `src/lib/onslaught-data.mjs`. The regular site build needs no access to LocalDatabase. After refreshing the matching Hero Guide inputs, regenerate the extra game data with the command below. Set `DB` to the LocalDatabase checkout and `ART` to the directory of original round PNGs.

```sh
python3 scripts/onslaught-reference.py --local-database "$DB" --sprites "$ART" --check
```

Remove `--check` to write a deliberate refresh. Omit `--sprites` to keep the portraits already in the site. Review changes to the config version, NPC suffixes, three target profiles, progression cap, hero traits, ability IDs, triggers and reset conditions. The generator reads the game tables. Hero behaviour in `src/lib/onslaught.mjs` needs explicit review when abilities change.

The underlying score comes from `createModel(data).baseline(hero)`. Attack averages the share of HP removed in three tests, a cluster of three Hormagaunts, a shield-down Warrior and a Guard with Guardian Organism off. Cap each target at its own health. Only explicit extra targets, follow-up attacks and transfers can reach a second enemy. Maladus carries the excess after armour plus a separate Toxic hit. For each test use the better of the normal turn and a ready repeatable active. This measures a ready turn and can overstate sustained output for long cooldowns or difficult resets.

The comparison includes five lasting personal effects from one-use actives. Use the earlier activation only to establish the hero’s condition. Leave out the opening attack, any one-time change to current HP and temporary bonuses. Other counters start without earlier kills or stored bonuses. Each hero's control uses the same default as the baseline. A value of zero in the individual examples removes the benefit.

| Hero | Earlier event | Effect on a fresh target |
| --- | --- | --- |
| Abaddon | Drach’nyen on turn one | Three Piercing hits after normal melee can target a survivor. The Talon of Horus splashes both neighbours once. |
| Obael | Mark a Hormagaunt on turn one and attack Hormagaunts three times, including that opening attack | Three Damage and Armour bonuses apply against all three enemies. The first Gaunt adds one Damage bonus for the redirected hits. From the centre of the line the two neighbours do not touch, so the chain ends at the second Gaunt. |
| Adamatar | Overkill one wounded Hormagaunt with Doom Siren | One extra normal hit. At the midpoint 6,267 Direct damage exceeds twice the HP of a half-health Gaunt. A full-health Gaunt would need a crit or extra damage for an Overkill. |
| Lucien | Use Black Rage and later charge into melee | Add the bonus to the normal melee weapon. Stationary and ranged attacks and the Bolter follow-up get no charge bonus. At full HP he gets no extra pierce. |
| Thoread | Reinforce an Imperial team after two character deaths and use Unbreakable Duty | Keep the extra Damage and maximum HP. The one-round damage reduction has expired. |

The level 60 values come from the shared ability records. The number of previous attacks, Overkills and deaths are scenario choices. Model Obael's [redirected hits](https://tacticus.wiki.gg/wiki/HDTW_UltimateWarrior) with the starting weapon profile. Apply the [Overkill rule](https://tacticus.wiki.gg/wiki/HDTW_Overkill) to the complete attack.

Toughness averages the share of hero HP retained after one complete melee attack from one of each enemy. Start fresh each time. The baseline is the mean of Attack and Toughness on a ten-point scale. Round only for display. The chart splits at the full roster medians even when filtered. The Wave Clear score uses 50% Attack and 50% Toughness. The Gaunt kill count explains the result and adds no extra points. The other roles combine combat with their own tests. User settings on the individual tests do not alter this fixed comparison.

### Heal & repair

`src/lib/onslaught-healing.mjs` takes everyone in the board’s Heal & repair role. `src/components/horde/Healing.astro` groups them by the kind of ally they can help and lists them by HP restored with one ordinary action. Review the triggers when new heroes join this role. The role score in `src/lib/onslaught-healing-score.mjs` uses 50% Healing, 25% Toughness, 20% Revive and 5% Attack. Convert the combat percentages to a ten-point scale. The turn table still explains who can attack while healing. This earns no separate points.

Use four adjacent eligible allies with unlimited missing HP. Give each one damaging attack from each of the three enemies by default. The selector varies surviving attacks across the group, from zero to twelve. On this test Isabella’s passive applies once per attack and the same ally can trigger it repeatedly. Aleph-Null still repairs only one neighbour. No hero gets four manual actions. Average one stronger group action, when available, with five normal actions across the six A3 waves. Keep the automatic HP on all six waves. Exclude the healer’s own HP, temporary increases in maximum HP, next-turn benefits and summons.

By default an enemy dies next to Nicodemus once per wave. [Chalice of Baal](https://tacticus.wiki.gg/wiki/Chalice_of_Baal) heals all four eligible allies on the first adjacent death that turn. Add 4 × the relic’s HP value × qualifying waves / total waves to average healing. The selector varies qualifying waves from zero to six, independently of Isabella’s attack count. Count no self-healing, melee damage or extra deaths in that turn.

Healing earns ten points for restoring the equivalent of the three enemies’ total melee damage against four allies with median Wave Clear armour. The reference stays fixed as the attack count changes. Only the score is capped. The earlier capped one-ally and three-ally draft is saved as revision 05 in the local research.

For Revive, model one full run with one eligible lethal attack each wave and one Overkill before the final wave. Allow one to four different allies to face lethal attacks in the last wave. Apply each passive at most once per enemy turn. Limit active abilities to one use in the entire run. Isabella resurrects once and Baldr protects the final group once. Expected saves depend on the assumed threats and chance per eligible opportunity. These estimates describe a scenario, with no claim of measured player averages. Divide expected saves by the lethal threats and multiply by five times one plus the returned fraction of median Wave Clear HP, capping that fraction at one. Averages with one final threat are 4.5 saves for Rotbone and one for Baldr. Summons are excluded.

Use [the normal healing rule](https://tacticus.wiki.gg/wiki/HDTW_Heal) for one eligible adjacent ally. Multiply the max A2 Damage stat by the larger normal weapon hit count. Cap actual recovery at the HP missing when the effect triggers. Attack bonuses, crits, normal damage variance and teammate buffs stay out. Makhotep has no repair action. The passive column shows what can still happen when a hero spends the action attacking. Keep an ally’s triggered attack distinct from Baldr’s own melee attack with [Wyrdmaker’s Helm](https://tacticus.wiki.gg/wiki/Wyrdmaker%27s_Helm).

For repeated triggers use separate events. Three hits in one attack give Isabella one opportunity to heal a surviving neighbour. Three attacks can give her three. Account separately for Baldr’s next-turn healing, Hollan’s one-time HP gain and Vynn’s E-COGs. A revive prevents death on the spot. Record chance, eligibility, timing and Overkill for each save. Isabella spends her action to resurrect fallen units in free adjacent hexes. Anuphet remains in Summons. Never add these return amounts to routine per-turn HP.

### Summons

`src/lib/onslaught-summons.mjs` uses 27.5% Replacement, 27.5% Total summons, 20% Attack, 20% Toughness and 5% Extra damage. `src/lib/onslaught-summon-kits.mjs` records per-hero conditions. Give one chance to deploy each wave in rounds 1, 3, 4, 5, 6 and 8, with three available hexes and no previous fighters left. Respect one-use limits. Average the results with a fresh extra Hormagaunt and one at 25% HP for kill triggers.

Count waves with a new or returning fighter for Replacement. Total summons counts new fighters up to 12 per run. A returning Gemina helps Replacement only. A decoy needs to produce an actual fighter. Use a Warrior for the round-three deployment test. Measure damage to each of the three targets over two turns with a fresh second target and one enemy melee attack between turns. Keep personal damage and attacks already in the hero’s baseline out of that total.

### Support

The comparison in `src/lib/onslaught-support.mjs` uses 20% Attack, 20% Toughness and 60% Support. Use the stronger score out of Extra damage and HP saved, add half the weaker and cap the result at ten. Keep both inputs visible. Rank at full precision. Use the same allies and three targets as the other roles. The baseline for every Support hero stays unchanged.

Compare each hero with four compatible allies. Give both sides the same attacks. Test melee using the median normal hit count, Damage and pierce of the Wave Clear roster. For ranged use Morvenn Vahl’s normal weapon, which currently has the same Damage stat and hit count. These are standardized allies with the traits required for each effect. They are not intended as team recommendations.

- **Extra damage** measures additional enemy HP removed divided by the HP the four allies leave behind without help, scaled to ten. Test a fresh target of each type for each ally. The Gaunt can earn no bonus when the unaided attack already kills it. For a setup attack subtract its damage on both sides. For a mark lasting two rounds track the surviving target’s HP independently on both sides. Keep any negative difference on the second turn. Choose one complete eligible attack profile across all waves. Compare alternative stances separately.
- **HP saved** measures the net reduction in incoming damage against four allies, on a scale of ten. Each takes one melee attack from each dummy. Average the six possible orders equally so shields and first-attack effects do not always face the same enemy first. Start each new wave fresh. Charge the redirecting hero’s loss against a taunt. A single control normally affects one surviving Warrior. Two adjacent enemies can fit beside a hero with four adjacent allies. Model a Warrior and Guard for that case.
- **Timing and coverage** come from `src/lib/onslaught-support-plans.mjs`. Use rounds 1, 3, 4, 5, 6 and 8. Preserve one-use limits, cooldowns and the actual faction and weapon requirements. The roster limits Âmmuk’s ranged Votann bonus to Kîmm and Ûthar in the current version. List every assumption under the hero. Movement value, allied actives that require a particular team, summons, crit equipment and healing are outside the test. A passive that needs a Flying enemy or Psyker can earn zero against these three dummies.

For checks, use the [damage rules](https://tacticus.wiki.gg/wiki/HDTW_Damage), [additional hits](https://tacticus.wiki.gg/wiki/HDTW_AddHits), [shields](https://tacticus.wiki.gg/wiki/HDTW_Shields), [damage penalties and Guardian Organism](https://tacticus.wiki.gg/wiki/HDTW_DamPen#Tyrant_Guard) and [Contagion range](https://tacticus.wiki.gg/wiki/Contagions_of_Nurgle). Apply the friendly Guard’s capped reduction to the original and piercing amounts on their respective branches. The enemy Guard’s passive stays off. Reassess any new abilities or changed effects against their descriptions before refreshing this draft.

## Verify a build

Use the site's normal UTC build and local checks, then run the following against that same build directory.

```sh
node --test scripts/onslaught*.test.mjs
node scripts/check-horde.mjs --outDir "$OUT"
```

The check covers discovery, both static boards, component averages, event order, source timestamps, hero and machine placements, the original Actus guide and artwork links. Review changes to the Actus comparison totals in the check if adding a creator.

Use the drawer to find the hub, each mode and the score preview. Check the illustrated leaders against the highest Horde scores matching the alliance, role and search. Keep full-roster ranks visible. Sorting a different column changes only the table order. Check Chaos with Heal & repair for a two-hero result, search by alias or faction, and clear the filters. Test the January sort order and hero picker against the previous ratings. Follow a hero from the Onslaught board to the highlighted role row, A3 test and back. Check Boss Gulgortz with one prior kill, Kariyan at both damage limits, Ûthar at two and three qualifying attacks, and a pending hero. Check the matrix filters, keyboard sorting and empty states, then open a Warrior profile from both the test and the enemy list. From Heal & repair, compare eight, nine and twelve attacks. Set the number of waves triggering Chalice of Baal to zero, two and six. Check the rank and HP updates, jump to revives and follow Isabella to her three targets. Verify that the manual amount and the attack condition are both legible on a phone. Open Support, confirm the team conditions, check the example in the scoring notes and follow Ûthar to his three targets.

For a browser check, search the archive for Bellator. Compare Vindicta across the three Actus lists. Open a hero and follow the link to a second event. Expand and collapse all four jobs on the hub and compare each list with the Onslaught board. Check alliance filters, score sorting and a pending hero. On a narrow phone, check the reminder, the viewer and keyboard focus after closing a dialog. Use the analytics-free preview for interaction checks.
