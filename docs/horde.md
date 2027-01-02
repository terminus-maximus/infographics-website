# Horde guides

The landing page at `/horde/` links to Survival, Onslaught and the existing LRE section. The archive at `/horde/survival/` lists events newest first. The general Survival board lives at `/horde/survival/tiers/` and the Onslaught board at `/horde/onslaught/`.

## Maintain an event

1. Add an entry to `src/data/horde/archive.json` in descending order by UTC start date. Use a unique event slug and the featured hero's Hero Guide slug. The 2025 Gobbo entry has event art only.
2. Keep each creator's tier labels, rows, portrait order and video timestamp. Use the same time in seconds for `at` and the video link. Only include identified portraits. A blank indicates no grade. Machines of War have their own list. An ungraded starting team belongs in `starters`.
3. Use `src/data/news/machine-spirit-resurgent.ts` for the Terminus Maximus Actus placements and notes. The shared helper joins these by unit ID at build time. Keep the News guide, full PNG, viewer title and three artwork entry points together. The artwork date comes from the site's infographic revision manifest.
4. Check the featured hero crop, archive search, individual lists, comparison and cross-event hero history. The dynamic route, search index and sitemap use the same event records. Check reporting coverage for new routes before release.

## Separate the January preview from published ratings

`src/data/horde/tiers.json` holds the December Hero Guide snapshot, including the original Onslaught recommendations. Match heroes by `unitId` and slug. Keep the reviewed Survival, LRE and Onslaught numbers with the published Horde average, rounded once to the nearest half point. General Survival tiers group the original Survival numbers. Individual event lists reflect the map and creator. Preserve this snapshot for comparison.

The hub at `/horde/#scores` uses `src/lib/horde-preview.mjs` for the January trial. The preview orders rated heroes by Onslaught tier, then by their standing on the January scale for their role. Convert each position to the 1–10 scale with `1 + 9 × (heroes below + half of other tied heroes) / (rated heroes − 1)`. This keeps the extra Support threshold in effect. Use 60% of that unrounded rating, 20% of December’s LRE rating and 20% of December’s Survival rating. Keep the full weighted result for ranking and subsequent calculations. Only format values for display. The picker shows Horde to two decimals. The sortable comparison at `/horde/#compare-horde` shows all four values to three decimals and sorts on their original numbers. LRE and Survival are still authored in half-point steps. Pending heroes stay visible on the boards and outside the numeric preview until all three inputs are available. Neither this preview nor the tier board changes the published Hero Guide or monthly Top 10.

### Onslaught tiers

Each rated hero has one role. `src/lib/onslaught-tiers.mjs` uses the current role rankings for S and a fixed reference for the remaining grades. Within a role, a hero’s current percentile is the number below them plus half the number tied, including the hero, divided by the number rated.

- For S, pool the current percentiles and take at most 15% of rated heroes, rounded down. Stop before a tie that would exceed the cap. A Support hero also needs at least 95% of the highest raw Support score. Unfilled places can go to alliance leaders in the top fifth of their role, with the same Support requirement and tie rule.
- For A through F, use the January reference in `src/data/horde/january-2027.json`. Each sorted reference score at zero-based position i maps to (i + 0.5) / n. Interpolate between these points and the endpoints (0, 0) and (10, 1). Convert each boundary to a minimum raw score for its role and compare at full precision. The curves contain anonymous raw scores from the first January review. Display the role score and its cutoff to three decimals so readers can see close calls.
- Apply the minimum tier for a hero’s assigned role after checking the higher grades. Heal & repair starts at B, Summons at C and Support at D. Only Wave Clear can reach F. The minimum changes the grade only. Keep the raw score, role ranking and standing intact so heroes in the same tier remain distinguishable. Heroes awaiting a role stay pending.
- January keeps the S rules and A thresholds. Wave Clear uses the 64th, 54th and 40th percentiles of its fixed January curve to enter B, C and D. These cutoffs move low-scoring Wave Clear heroes into D and F. Fix the thresholds for this edition. Changes to abilities can move heroes across those thresholds. Neither future roster changes nor filters should force a number of heroes into a tier.
- On the January roster the result is 16 S, 20 A, 26 B, 19 C, 20 D and 18 F with four heroes pending. For the next edition, review the reference population and grade boundaries together.
- The board and the four jobs on the hub read the same computed grades. Each job shows every S hero for that role in board order and links to their Hero Guides. Alliance and role filters only change visibility.
- Refresh `scripts/onslaught-tiers.test.mjs` only after reviewing a new month’s outcomes. Its January expectations are regression checks. No hero names determine grades in the calculator.

## Maintain the Onslaught comparison

The board links to `/horde/onslaught/scoring/`. The four role sections use `#wave-clear`, `#healing`, `#summons` and `#support`. Append `/<slug>` to highlight a hero’s row. Use `#healing/turns` for HP per turn and `#healing/revives` for the four heroes who can bring allies back. The hero matrix at `#matrix/<slug>` includes the rules at `#tiers`. The final tab at `#a3/<slug>` starts with the three enemies, followed by all 17 profiles at `#a3/<slug>/enemies`. Preserve older links using `matchups/`, `#test/<slug>` and `#enemies`.

The build joins the reviewed board to the Hero Guide reference and rank 10 relics by unit ID in `src/lib/onslaught-data.mjs`. The regular site build needs no access to LocalDatabase. After refreshing the matching Hero Guide inputs, regenerate the extra game data with the command below. Set `DB` to the LocalDatabase checkout and `ART` to the directory of original round PNGs.

```sh
python3 scripts/onslaught-reference.py --local-database "$DB" --sprites "$ART" --check
```

Remove `--check` to write a deliberate refresh. Omit `--sprites` to keep the portraits already in the site. Review changes to the config version, NPC suffixes, three target profiles, progression cap, hero traits, ability IDs, triggers and reset conditions. The generator reads the game tables. Hero behaviour in `src/lib/onslaught.mjs` needs explicit review when abilities change.

The single-turn reference comes from `createModel(data).baseline(hero)` in `src/lib/onslaught.mjs`. Attack averages the share of HP removed in three tests, a cluster of three Hormagaunts, a shield-down Warrior and a Guard with Guardian Organism off. Cap each target at its own health. Only explicit extra targets, follow-up attacks and transfers can reach a second enemy. Maladus carries the excess after armour plus a separate Toxic hit. For each test use the better of the normal turn and a ready repeatable active. This measures a ready turn and can overstate sustained output for long cooldowns or difficult resets.

The comparison can test five lasting personal effects from one-use actives. Use the earlier activation only to establish the hero’s condition. Leave out the opening attack, any one-time change to current HP and temporary bonuses. Other counters start without earlier kills or stored bonuses. Each hero's control uses the same default as the baseline. A value of zero in the individual examples removes the benefit.

| Hero | Earlier event | Effect on a fresh target |
| --- | --- | --- |
| Abaddon | Drach’nyen on turn one | Three Piercing hits after normal melee can target a survivor. The Talon of Horus splashes both neighbours once. |
| Obael | Mark a Hormagaunt on turn one and attack Hormagaunts three times, including that opening attack | Three Damage and Armour bonuses apply against all three enemies. The first Gaunt adds one Damage bonus for the redirected hits. From the centre of the line the two neighbours do not touch, so the chain ends at the second Gaunt. |
| Adamatar | Overkill one wounded Hormagaunt with Doom Siren | One extra normal hit. At the midpoint 6,267 Direct damage exceeds twice the HP of a half-health Gaunt. A full-health Gaunt would need a crit or extra damage for an Overkill. |
| Lucien | Use Black Rage and later charge into melee | Add the bonus to the normal melee weapon. Stationary and ranged attacks and the Bolter follow-up get no charge bonus. At full HP he gets no extra pierce. |
| Thoread | Start with the team intact. For the optional reinforcement test, use Unbreakable Duty after two Imperial deaths | Keep the extra Damage and maximum HP. The one-round damage reduction has expired. |

The level 60 values come from the shared ability records. The number of previous attacks, Overkills and deaths are scenario choices. Model Obael's [redirected hits](https://tacticus.wiki.gg/wiki/HDTW_UltimateWarrior) with the starting weapon profile. Apply the [Overkill rule](https://tacticus.wiki.gg/wiki/HDTW_Overkill) to the complete attack.

The matrix uses the Attack and Toughness factors that feed each role. Pending heroes use the single-turn reference. The chart splits at full-roster medians even when filtered. Changing the controls in an individual test leaves the rankings unchanged.

### Six waves and Wave Clear

`src/lib/onslaught-run.mjs` takes the A3 waves on rounds 1, 3, 4, 5, 6 and 8. Wave Clear uses 50% Toughness, 20% prepared Attack and 30% average Attack across these waves. In `src/lib/onslaught-wave-clear.mjs`, check the actual cooldown, setup, splash, fire and Overwatch conditions. Assume half the attacks qualify for stationary bonuses. A one-use active can contribute only once during the run. The Gaunt kill count explains a turn and earns no additional points.

`src/lib/onslaught-reactions.mjs` keeps the prepared attack unchanged. On each of the six waves, resolve the player's action first. Up to two surviving Gaunts or one surviving Warrior or Guard can respond, with fresh enemies first. Each can trigger one reaction, capped at its remaining HP. These tests assume favourable positioning. Actual trigger rates depend on the map and team. Toughness still uses its own separate incoming attacks.

- Angrax holds an exit. Each survivor moving away from an adjacent hex triggers Hateful Assault. Each direct target and each swipe advances Daemonflesh Plate once. Track the [relic reset](https://tacticus.wiki.gg/wiki/HDTW_ActiveReset) separately for each of the three tests. A recharge becomes usable on the next player turn.
- Jaeger counters every adjacent melee attacker before it swings. Calandis can only counter the first. Tyrith needs to survive each hit. Judh replies once after surviving, with a free adjacent hex within range two. None of the 17 starting A3 profiles has the Summon trait. Ulf can interrupt adjacent active abilities or strike Summons, including units created later. Neither trigger occurs in the standard melee tests.
- Imospekh can wait for [Overwatch](https://tacticus.wiki.gg/wiki/Imospekh) every wave instead of making a normal attack. Assume a clear lane with up to two Gaunts or one larger enemy. Lose one weapon hit per kill and stop at the first survivor. Re’vas needs her active and receives the DW-02 Pierce bonus on each attack before checking for a reset.
- For Ahriman, keep three hexes on Fire and two Doombolt casts including one recharge from a ranged kill. Average two scenarios, one with the targets on Fire and one with Fire elsewhere. Apply [Psychic Stalk](https://tacticus.wiki.gg/wiki/Ahriman) to normal shots and Doombolt on burning targets. Add the flat Chaos bonus per hit before the percentage bonus. Cap damage on each target before averaging.

`src/lib/onslaught-faith.mjs` assumes three Imperial kills by teammates before each attack, including the first. Kills can replenish Act of Faith after a critical hit consumes it. Start a new hit chain on each target. Subtract the critical damage that the same equipment would add without the trait. These are scenario assumptions, and acting earlier or facing a dispersed wave can reduce the benefit.

Toughness starts with the average HP retained after a fresh melee attack from each enemy. For Wave Clear, Heal & repair and Summons, `src/lib/onslaught-endurance.mjs` adds the change in damage prevented by first-hit effects and recovery across the run, expressed as a fraction of three health bars. Average the six attack orders. Only survivors recover, with no credit after the final wave. Support keeps the original Toughness and evaluates extra waves survived in its own test.

### Heal & repair

`src/lib/onslaught-healing.mjs` takes everyone in the board’s Heal & repair role. `src/components/horde/Healing.astro` groups them by the kind of ally they can help and lists them by HP restored with one ordinary action. Review the triggers when new heroes join this role. The role score in `src/lib/onslaught-healing-score.mjs` uses 50% Healing, 25% Toughness, 20% Revive and 5% Attack. Convert the combat percentages to a ten-point scale. The turn table still explains who can attack while healing. This earns no separate points.

Use four adjacent eligible allies with unlimited missing HP. Give each one damaging attack from each of the three enemies by default. The selector varies surviving attacks across the group, from zero to twelve. On this test Isabella’s passive applies once per attack and the same ally can trigger it repeatedly. Aleph-Null still repairs only one neighbour. No hero gets four manual actions. Average one stronger group action, when available, with five normal actions across the six A3 waves. Keep the automatic HP on all six waves. Exclude the healer’s own HP and temporary increases in maximum HP.

Use `src/lib/onslaught-healer-actions.mjs` to account for the action spent on a summon, attack or delayed heal. Track actual HP restored separately. Credit the HP removed by additional allied attacks and the HP restored by summoned mechanics at equal value in the Healing factor. Aleph-Null spends one repair on two Scarabs. Each swarm has a 50% chance to split per turn until it succeeds, with room for five swarms and one enemy reply per wave. A split takes the parent’s action. Baldr gets five manual and five delayed heals. His helm has a melee target on half the eligible turns and contributes to Attack. Reserve his active for the final wave.

By default an enemy dies next to Nicodemus once per wave. [Chalice of Baal](https://tacticus.wiki.gg/wiki/Chalice_of_Baal) heals all four eligible allies on the first adjacent death that turn. Add 4 × the relic’s HP value × qualifying waves / total waves to average healing. The selector varies qualifying waves from zero to six, independently of Isabella’s attack count. Count no self-healing, melee damage or extra deaths in that turn.

Healing earns ten points for a combined contribution equal to the three enemies’ total melee damage against four allies with median Wave Clear armour. The reference stays fixed as the attack count changes. Only the score is capped. The earlier capped one-ally and three-ally draft is saved as revision 05 in the local research.

For Revive, model one full run with one eligible lethal attack each wave and one Overkill before the final wave. Allow one to four different allies to face lethal attacks in the last wave. Apply each passive at most once per enemy turn. Limit active abilities to one use in the entire run. Isabella resurrects once and Baldr protects the final group once. Expected saves depend on the assumed threats and chance per eligible opportunity. These estimates describe a scenario, with no claim of measured player averages. Divide expected saves by the lethal threats and multiply by five times one plus the returned fraction of median Wave Clear HP, capping that fraction at one. Averages with one final threat are 4.5 saves for Rotbone and one for Baldr. Summons are excluded.

Use [the normal healing rule](https://tacticus.wiki.gg/wiki/HDTW_Heal) for one eligible adjacent ally. Multiply the max A2 Damage stat by the larger normal weapon hit count. Cap actual recovery at the HP missing when the effect triggers. Attack bonuses, crits, normal damage variance and teammate buffs stay out. Makhotep has no repair action. The passive column shows what can still happen when a hero spends the action attacking. Keep an ally’s triggered attack distinct from Baldr’s own melee attack with [Wyrdmaker’s Helm](https://tacticus.wiki.gg/wiki/Wyrdmaker%27s_Helm).

For repeated triggers use separate events. Three hits in one attack give Isabella one opportunity to heal a surviving neighbour. Three attacks can give her three. Account separately for Baldr’s next-turn healing, Hollan’s one-time HP gain and Vynn’s E-COGs. A revive prevents death on the spot. Record chance, eligibility, timing and Overkill for each save. Isabella spends her action to resurrect fallen units in free adjacent hexes. Anuphet remains in Summons. Never add these return amounts to routine per-turn HP.

### Summons

`src/lib/onslaught-summons.mjs` uses 27.5% Replacement, 27.5% Total summons, 20% Attack, 20% Toughness and 5% Extra damage. Review `src/lib/onslaught-summon-kits.mjs` for deployment requirements and `src/lib/onslaught-field.mjs` for the six-wave test. Give kill triggers equal opportunities against a fresh Gaunt and one at 25% HP. Respect one-use limits and available space.

- Replacement gives 40% to the share of waves with new or returning fighters and 60% to time on the field. Count one point for each fighter present each wave, up to 12. Carry survivors through one melee reply and remove temporary units when they expire.
- Total summons measures production if losses free up space. Include new fighters from splits and conversions. A returning Gemina helps Replacement only. Average the two target setups before applying the cap of 12. Allow five spaces for a normal group, with 18 for Corrodius on round five. Bellator waits until round four. Parasite has two landing spaces for the push and a 35% chance to finish a fresh Gaunt with the relic.
- Extra damage uses a separate round-three test with three open hexes. Give the summons one target, a melee reply and a fresh target of the same type next turn. Average the fraction of both targets’ HP removed across the three enemy types. Exclude personal damage and attacks already in the hero’s baseline.

### Support

The comparison in `src/lib/onslaught-support.mjs` uses 20% Attack, 20% Toughness and 60% Support. The Support factor gives 25% to an ideal team and 75% to a mixed team. For each, take the stronger of extra damage and HP saved, add half the weaker and cap at ten. Keep full precision until display.

For the mixed team, allow for eligible recipients, positioning and the time the hero can stay in range under attack. Use the better of the adjusted damage bonus and the gain in waves survived from recovery or a second life. Apply reach limits such as Doom’s two-hex requirement. Show both team scores and the relevant assumptions under the hero’s name.

Compare each hero with four compatible allies. Give both sides the same attacks. Test melee using the median normal hit count, Damage and pierce of the Wave Clear roster. For ranged use Morvenn Vahl’s normal weapon, which currently has the same Damage stat and hit count. These are standardized allies with the traits required for each effect. They are not intended as team recommendations.

- **Extra damage** measures additional enemy HP removed divided by the HP the four allies leave behind without help, scaled to ten. Test a fresh target of each type for each ally. The Gaunt can earn no bonus when the unaided attack already kills it. For a setup attack subtract its damage on both sides. For a mark lasting two rounds track the surviving target’s HP independently on both sides. Keep any negative difference on the second turn. Choose one complete eligible attack profile across all waves. Compare alternative stances separately.
- **HP saved** measures the net reduction in incoming damage against four allies, on a scale of ten. Each takes one melee attack from each dummy. Average the six possible orders equally so shields and first-attack effects do not always face the same enemy first. Start each new wave fresh. Charge the redirecting hero’s loss against a taunt. A single control normally affects one surviving Warrior. Two adjacent enemies can fit beside a hero with four adjacent allies. Model a Warrior and Guard for that case.
- **Timing and coverage** come from `src/lib/onslaught-support-plans.mjs`. Use rounds 1, 3, 4, 5, 6 and 8. Preserve one-use limits, cooldowns and the actual faction and weapon requirements. The roster limits Âmmuk’s ranged Votann bonus to Kîmm and Ûthar in the current version. List every assumption under the hero. Movement value, allied actives that require a particular team, summons, crit equipment and healing are outside the test. A passive that needs a Flying enemy or Psyker can earn zero against these three dummies.

For checks, use the [damage rules](https://tacticus.wiki.gg/wiki/HDTW_Damage), [additional hits](https://tacticus.wiki.gg/wiki/HDTW_AddHits), [shields](https://tacticus.wiki.gg/wiki/HDTW_Shields), [damage penalties and Guardian Organism](https://tacticus.wiki.gg/wiki/HDTW_DamPen#Tyrant_Guard) and [Contagion range](https://tacticus.wiki.gg/wiki/Contagions_of_Nurgle). Apply the friendly Guard’s capped reduction to the original and piercing amounts on their respective branches. The enemy Guard’s passive stays off. Reassess any new abilities or changed effects against their descriptions before refreshing these scores.

## Verify a build

Use the site's normal UTC build and local checks, then run the following against that same build directory.

```sh
node --test scripts/onslaught*.test.mjs
node scripts/check-horde.mjs --outDir "$OUT"
```

The check covers discovery, both static boards, component averages, event order, source timestamps, hero and machine placements, the original Actus guide and artwork links. Review changes to the Actus comparison totals in the check if adding a creator.

Use the drawer to find the hub, each mode and the score preview. Check the illustrated leaders against the highest Horde scores matching the alliance, role and search. Keep full-roster ranks visible. Sorting a different column changes only the table order. Check Chaos with Heal & repair for a two-hero result, search by alias or faction, and clear the filters. Test the January sort order and hero picker against the previous ratings. Follow a hero from the Onslaught board to the highlighted role row, A3 test and back. Check Boss Gulgortz with one prior kill, Kariyan at both damage limits, Ûthar at two and three qualifying attacks, and a pending hero. Check the matrix filters, keyboard sorting and empty states, then open a Warrior profile from both the test and the enemy list. From Heal & repair, compare eight, nine and twelve attacks. Set the number of waves triggering Chalice of Baal to zero, two and six. Check the rank and HP updates, jump to revives and follow Isabella to her three targets. Verify that the manual amount and the attack condition are both legible on a phone. Open Support, confirm the team conditions, check the example in the scoring notes and follow Ûthar to his three targets.

For a browser check, search the archive for Bellator. Compare Vindicta across the three Actus lists. Open a hero and follow the link to a second event. Expand and collapse all four jobs on the hub and compare each list with the Onslaught board. Check alliance filters, score sorting and a pending hero. On a narrow phone, check the reminder, the viewer and keyboard focus after closing a dialog. Use the analytics-free preview for interaction checks.
