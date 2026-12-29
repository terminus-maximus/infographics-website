# Skill Academy expansion

Reviewed 29 December 2026 against the [hero reference](../src/data/heroes/reference.json) and [Machines of War reference](../src/data/incursion/machine-reference.json) for game build 1.45.68. The historical Last Stand exercises also use the [Machine Spirit Resurgent event rules and wave table](../src/data/news/machine-spirit-resurgent.json) from 1.44.88.

## What players can practise

The Academy contains **1,531 games**. It combines 131 earlier games with 1,400 additions. A game has one stable key, one position, a question, a specific success condition and feedback on each choice. The count includes authored tactical situations and repeatable variations that change the position or conditions. A retry, a mirrored replay, a second link or the same game under another hero adds nothing to the count.

| New games | Count | Examples |
| --- | ---: | --- |
| Campaigns | 640 | Preserve a medal, screen the back line, stop a split, prepare a summon and survive a boss active |
| Guild Raid | 85 | Set up Rho, pick an extra attacker, build Neuroparasite and time the last Laviscus hit |
| Guild War | 300 | Choose an opening attack, keep an ally inside an aura, cover a defence and counter a rescue |
| Survival | 85 | Protect Strategic Points, spend a refresh and play through twenty historical waves |
| Machines of War | 48 | Tap one hex, predict the other two and check who touches the base, or aim the Plagueburst secondary |
| Movement | 121 | Find a legal walk or flight that still allows a shot, heal, repair or melee attack |
| Teamwork | 121 | Combine a hero’s ability or positioning requirement with a second constraint |

Each of the 121 heroes cleared for the Academy has at least five games as a lead. The first three featured games are available directly on each Hero Guide. Featuring a hero as an opponent or helper is recorded separately. All 24 required campaign heroes have a suggested next game involving that hero in a different mode after a campaign success.

| Campaign | New games | Battles with practice | Lead games across the Academy |
| --- | ---: | ---: | --- |
| Indomitus | 80 | 111 | Varro 31, Certus 34, Bellator 34 |
| Indomitus Mirror | 86 | 115 | Makhotep 27, Imospekh 29, Aleph-Null 31 |
| Fall of Cadia | 73 | 115 | Angrax 29, Archimatos 40, Haarken 30 |
| Fall of Cadia Mirror | 75 | 115 | Kut 32, Sibyll 32, Thaddeus 31 |
| Octarius | 83 | 115 | Gulgortz 38, Gibbascrapz 29, Snappawrecka 32 |
| Octarius Mirror | 81 | 115 | Godswyl 31, Burchard 33, Thoread 29 |
| Saim-Hann | 74 | 115 | Calandis 35, Aethana 25, Eldryon 26 |
| Saim-Hann Mirror | 88 | 115 | Yazaghor 37, Abraxas 47, Toth 31 |

The finder under **Campaign battles** and the eight guides point to the same recommendations. The 916 playable Normal and Elite entries share 250 games. The first four fixed Indomitus tutorials are omitted. All [90 difficult stages](../src/data/campaigns/difficult-failures.json) have individually selected games. Other battles use the boss or the highest-priority enemy in the [stage plan](../src/lib/battle-help.ts). Each of the 40 boss cards has a dedicated game. These are small exercises in one decision, with assumptions such as guaranteed lethal damage stated in the setup. The original battleground, exact damage rolls and enemy AI are outside the simulation.

### Finding a game

**Play now** opens Bellator’s first Inceptor game. **Continue** resumes an unfinished game or picks up where **Next** would take you. Pick a machine, mode, campaign or skill to start its recommended game. Use the set name beside the game title to choose a different one. Each campaign has an eight-game introduction with a link to its full collection. A shared game keeps the same progress across every route.

**Next** takes you straight from Indomitus 19 to 20, even when you have seen the same puzzle elsewhere. After 75, choose Elite or the bosses. In a hero set or a search, play through the remaining games without returning to the results. Finish Kariyan’s 17 lead games and you can try his supporting appearances or the Laviscus raid team. If you started in the middle, you can catch up on earlier games. One **Back** returns to your starting point.

Use the three selectors or type a battle into **Find a game**. “Fall of Cadia Elite 38” and “FoC E38” reach the same Haarken exercise. “SHM Elite 39” opens the swap and rescue game. Without a difficulty, a typed number selects Normal. The link back to the guide remembers which stage was requested even if several stages share the same board.

## How the examples were selected

Campaign clear records, creator timestamps and recurring player questions determined which decisions to teach. The effect, target, range and eligibility come from the game references. The examples below show the editorial connection. Some use the same rule in a different situation from the original clear.

| Evidence | Practice decision |
| --- | --- |
| [Caoryn’s Indomitus Elite 35](https://www.youtube.com/watch?v=57HLuLu5AiM) and the [Indomitus Mirror Elite discussion](https://www.reddit.com/r/WH40KTacticus/comments/1kzfx2f) | Count the landing hexes around a target. On the other side, stop a dangerous landing and preserve space for Scarabs. |
| [Caoryn’s Cadia Elite 38](https://www.youtube.com/watch?v=HOYclfFqn38) and the [campaign enemy list](../src/data/campaigns/battles.json) | Close Haarken on a mortar crew while keeping him away from Archimatos. Other stages distinguish overlapping Lascannon arcs from the smoke warning. |
| [Octarius Mirror Elite 36](https://www.youtube.com/watch?v=ziHzjM7PKVo) and [players working on Elite 40](https://www.reddit.com/r/WH40KTacticus/comments/1pwxftu/octarius_mirror_elite_lvl40/) | Deny a Tyranid Warrior its second hit, then practise suppressing a threat before an extra turn. |
| [Saim-Hann Mirror 38 discussion](https://www.reddit.com/r/WH40KTacticus/comments/1j73dlb), [Caoryn’s Elite 39 setup](https://www.youtube.com/watch?v=G8dyqpkmJJ0&t=752s) and [the swap and follow-up](https://www.youtube.com/watch?v=G8dyqpkmJJ0&t=774s) | Separate the ranged hit that triggers Infernal Pacts from the swap. In the optional Rotbone exercise, position him beside Yazaghor’s destination. |
| [Sorcerous on Actus](https://www.youtube.com/watch?v=48gBqlc6lqg&t=50s), [Zwaard’s positioning example](https://www.youtube.com/watch?v=goLsnRgU1gM&t=720s) and [the Anuphet setup](https://www.youtube.com/watch?v=pWz67KNChKs&t=630s) | Identify which Mechanical ally attacks after a repair. Leave Rho next to the target and eliminate an unwanted extra-attack candidate. |
| [Sorcerous on Neuro](https://www.youtube.com/watch?v=qc5Dv41Nses&t=720s), [Zwaard’s final hit](https://www.youtube.com/watch?v=y18L4IbEiq4&t=720s) and the [team guide notes](../src/data/raidTeamTactics.ts) | Decide when to seed Neuroparasite and which normal attack should come last. |
| [Re’vas counterplay](https://www.reddit.com/r/WH40KTacticus/comments/1my0qvu) and the ranked [attack](../src/data/guild-wars/editorial.json) and [defence](../src/data/guild-wars/defend-editorial.json) formations | Choose who can cross Overwatch, leave space for drones and practise a specific decision for each of the twenty ranked teams. |
| [Machine Spirit Resurgent coverage](https://www.youtube.com/watch?v=_lP9G2YyLks) and the [archived event](../src/pages/news/machine-spirit-resurgent.astro) | Play one game per wave. Distinguish the wave 13 Mythic book from the wave 14 cap increase. The wave game links back to its own table row. |
| [Boudicari discussion](https://www.reddit.com/r/WH40KTacticus/comments/1xt4q71/new_mow_guide_does_boudicari_feldorus_fit_on_your/) and [machine ability definitions](../src/data/incursion/machine-reference.json) | Twelve exercises per machine. Z’Kar needs a friendly Psyker, Galatian can shelter two allies and Boudicari needs a character for the opening attack. For Plagueburst, count eligible targets at the centre and in all six neighbours before Contamination spreads. |

A private review of recurring beginner questions also raised the priority of protecting a lightly built required hero, working with a limited roster and checking where a hero starts or finishes. Only these themes inform the exercises. The public material contains no private posts, links or identities.

## How the three-hex primaries land

The player chooses **one hex**. On open, level ground, the machine occupies that hex and the two immediately north and northeast of it. All directions are relative to the tap. On the [deployment boards](../src/components/skill-academy/training/deployments.ts), north is straight up. Units, rocks and the edge of the visible board determine available space. Other letters remain free ground. The exercises use one elevation and omit special terrain.

For Galatian and Z’Kar, try north with northeast, then north with northwest. If neither fits, try south with southeast, then south with southwest. When the tap cannot form a vertical pair, check the column to the right and then the left. The [Duty Eternal placement examples](https://tacticus.wiki.gg/wiki/HDTW_DutyEternal) explain Galatian’s vertical preference. [Players discussing Riptide](https://www.reddit.com/r/WH40KTacticus/comments/1q21ci5/) describe the same lower tap on open ground.

The check used 141 actual deployments in 37 public Raidman battles across game versions 1.40–1.44. These include 133 Aether Stride casts and eight Duty Eternal casts. For each cast, match the ability’s initial target to the summoned unit’s three recorded foot tiles. Read the column and row from the board’s tile events, track unit additions, moves and removals before the cast, and check terrain and elevation. Of the 141 taps, 59 allowed multiple triangles and three had all six neighbours free. The [regression tests](../scripts/academy-expansion.test.mjs) cover all 36 distinct patterns of available neighbours observed. The game’s current ability text covers triggers and bonuses. The placement evidence comes from gameplay.

| Public example | Recorded tap | Occupied hex IDs | What it checks |
| --- | ---: | --- | --- |
| [Galatian against Riptide](https://tacticus-raidman.com/public/replays/d21d7617fc3f710f10f2c27a07db2947a87b390d9da19c594aba346839701ce3) | 44 | 44, 45, 54 | North and northeast with all six neighbours free |
| [Z’Kar against the Lion](https://tacticus-raidman.com/public/replays/5b164166e48b39d5c48bdf0f8769f3693676de1c3418b9493f8ae0a44d22fd9c) | 27 | 27, 28, 37 | The same open landing |
| [Z’Kar against Mortarion](https://tacticus-raidman.com/public/replays/d4edc5ab379163ed2dc6aa02d786615cf0900e3c5f06182dc9a660f88f67485a) | 28 | 28, 29, 18 | Northeast occupied. North and northwest win over south and southeast |
| [Z’Kar between two columns](https://tacticus-raidman.com/public/replays/ef2179c0f9c8cd44b894a470a6e392aee0b53978ab991a64e583bf411e933acc) | 45 | 45, 54, 55 | Both vertical neighbours occupied. The right column wins |

For **Boudicari**, [NoxTempest’s demonstration at 2:20–2:27](https://www.youtube.com/watch?v=isZrgmdWMV0&t=140s) shows the cursor, the landing and Galatian’s subsequent targeting overlay. The tap and the two hexes to its north and northeast become unavailable. [Wrathful Advance](https://tacticus.wiki.gg/wiki/Boudicari) requires a friendly character for the immediate attack. No Boudicari replay was available in the three public libraries checked on 29 December. The lessons allow the first pair when clear and otherwise require exactly one legal triangle. The build rejects a blocked Boudicari tap with multiple possible landings.

The two reported cases retain the relative unit positions. In **Attack beside Abraxas**, A now misses both contacts and B succeeds. In **Screen Bellator beside the gun crew**, Bellator blocks B’s northeast hex. Galatian extends north and northwest and misses the gun crew. C succeeds. Replays reflect the units and resolve a fresh set of taps with the same compass. The 36 updated lessons use fresh `-deploy-` IDs. Previous `-beside-` links lead to the new questions and the old answers stay separate. The 12 Plagueburst secondary games keep their original results.

## Review and maintenance

- [Stage choices](../src/components/skill-academy/stages.ts) and [learning paths](../src/components/skill-academy/courses.ts) refer to stable keys. Keep the mode, stage number or boss identifier on return links. Preserve the original daily pool and prior first attempts.
- [Training](../src/components/skill-academy/training/index.ts) builds games on the server. [Formation rules](../src/components/skill-academy/training/field.ts) select one valid placement and two choices that fail different constraints. Generated formations use a seed tied to the key. The three-hex primaries use authored units and taps, with the actual landings and contacts calculated for each board. The browser fetches a single game when play begins.
- [Expansion tests](../scripts/academy-expansion.test.mjs) check relative positions across rotations and reflections, team eligibility, slots, legal paths, summon space, line and splash effects, repairs, deployments and wave order. The [built review](../scripts/academy-review.mjs) checks the rendered guide links against the catalog and board payloads.
- [Pending release checks](../src/data/academy-pending.json) still cover Reszan and Grimaldus. The [release notes](https://apps.apple.com/pl/app/warhammer-40-000-tacticus/id1599937506) give event dates. A [creator overview of the unlock](https://www.youtube.com/watch?v=3odS2LEAh8E&t=149s) also explains how the new character is obtained. The dates and previews alone do not confirm player availability. Each has a movement exercise and three ability exercises tested outside the published roster. Confirm actual availability before adding the hero to the explicit roster, resolving the pending record and reviewing the resulting snapshot.
- Follow the [authoring and review procedure](skill-academy.md) to compare the candidate with the checked-in record. Preserve the signatures of existing games when adding more. A changed solution requires a fresh key.

## Local verification on 29 December

The 215-page UTC build passed the Academy and Hero Guide checks. The focused Academy and campaign suites passed 104 tests. Separate hero, replay and machine suites passed 29, 32 and 4 tests respectively. The deployment correction replaced 36 lessons and preserved the other 1,495 signatures, including every Plagueburst secondary. Unit and rule signatures stayed unchanged. The strict check still returns the two release questions above.

For the three primaries, the browser check measured the directions of all 216 choices on 36 boards and their replays. It checked each answer against the visible contacts and verified 72 solutions, 144 misses and all 36 previous bookmarks. The updated offline tour includes the Abraxas and Bellator examples.

Chrome followed the in-game controls through 1,531 games across eight skills and 956 numbered campaign and boss entries. All 2,455 transitions opened the expected board. The campaign run included 23 consecutive uses of the same board. Separate checks covered the Kariyan search and both follow-up choices, all eight campaign introductions, Daily Challenge results, keyboard navigation, enlarged text and recovery from a failed request for the next game.

In Chrome, all 1,531 boards loaded at a 320-pixel viewport. Each new game went through a wrong choice, a retry and a correct answer. The check also repeated 153 games in mirrored positions. The four machine sets received a separate touch and mirrored replay pass. The browser checks covered the 916 selector recommendations, 916 typed stage queries, 40 boss return links, 24 guide tips, 24 follow-up suggestions, 20 wave returns and 363 featured Hero Guide placements. These checks verify the interaction and configured answers. The game references and the individual rule tests cover the underlying mechanics.
