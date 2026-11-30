# cpunerd Raidman evidence across Incursions — November 29, 2026

## Result and search scope

Recovered **two working Raidman victories for Reanimator Mythic II, battle 12**.
Both use Rotbone / Maladus / Khârn / Abaddon / Laviscus. This is one distinct
battle with two attempts. The previously checked September finale screenshot
uses Archimatos instead of Laviscus. The complete Reanimator replay route
remains unavailable.

Searched the official Tacticus Discord using its visible search UI, across
channels accessible to the signed-in account. Author filter:
`from:cpunerd_11076`. Reviewed all results for:

| Search term | Results | Scope/result |
| --- | ---: | --- |
| incursion | 135, all six pages | Mechanics, creator announcements and YouTube leads across tracks. |
| raidman | 11 | Mostly replay-tool, quest and CE discussions; domain search was necessary to find direct links. |
| tacticus-raidman.com | 19 | 14 distinct individual replay URLs, three distinct quest libraries and tool-use references. |
| netlify.app | 4 | Reanimator announcement, two later Death Guard posts, Nubari quest. |
| drive.google.com | 8 | Original inaccessible Reanimator folder, quest/CE/Onslaught folders and older videos. |
| reanimator | 19 | Original guide announcement, finale, advice and unrelated Guild Raid discussion. |
| storm / speeder | 11 / 2 | No cpunerd replay clear found. |
| boudicari | 2 | Guild Raid demonstration and comparison comment; no Incursion clear. |

Server-wide `tacticus-raidman.com incursion` and `raidman incursion` returned
no results. The positive replay posts do not contain the word Incursion,
demonstrating why that search alone is insufficient. The public Raidman
Infinite Archive and cpunerd's 223-entry YouTube videos listing / playlist
listing were also checked during this task. This is a bounded search of these
sources, not proof that no unindexed, deleted or privately shared replay exists.

## Reanimator: direct playable evidence

| Evidence | Date | Verified scope |
| --- | --- | --- |
| [First Raidman run](https://tacticus-raidman.com/public/replays/da5e2a159c14684fcc49cab2ab8b3dc9d1f83d62c7709b11214b3a95065c934c) | Posted Nov 2, 11:58 PM | MachinesOfWar mode, map C1_44, five named heroes, final action ends in victory. |
| [Second Raidman run](https://tacticus-raidman.com/public/replays/141a5a8388bef1577f73fc24c3139447f4a4c19a0fce92124fced04fc8b41273) | Posted Nov 2, 11:59 PM | Same map and five; final Khârn active kills the last Ophydian and the log reports victory. Starting unit panels reviewed. |
| [cpunerd's second-run post and explanation](https://discord.com/channels/874393406531596419/1407286496318459984/1567085682629804202) | Nov 2 | Says the second run uses fewer Khârn crits; the next message says the extra crits were unnecessary. |
| [Earlier discussion at the same battle](https://discord.com/channels/874393406531596419/1407286496318459984/1567075318408159266) | Nov 2, 11:17 PM onward | LiveOnEvil explicitly names Reanimator, asks about Mythic I node 12, then says they are stuck on Mythic II. cpunerd subsequently supplies the two wins. |

**Classification basis:** Raidman displays `MachinesOfWar nodeOrBattleIndex`,
not a usable tier/stage label. It displays map `C1_44` and game version
`1.43.94.5464`. The surrounding Discord discussion identifies Mythic II.
The stored production 1.44.88 configuration independently maps Reanimator
battle ID `12` to `C1_44`, five deployment slots and four
`necroNpc4Destroyer:30` enemies at Tier 14. Configuration path:
`clientGameConfig.liveEvents.idunLiveEventConfigs[2231].mows[2].tiers[13].battles[11]`
in the stored `cff60410…ad8011/source/embedded-gameconfig.json` snapshot.
The map is also reused elsewhere, so the map name alone would not identify
the Incursion or tier; the replay mode, enemy roster and conversation are
needed together.

### Second replay: observed starting roster

| Character | Rank displayed | Active / passive | Relevant starting effects |
| --- | --- | --- | --- |
| Rotbone (Raidman labels him Nauseous) | Diamond 3 | 50 / 35 | Rapid Assault / Enhancement Add Trait. |
| Maladus | Diamond 3 | 50 / 44 | Enhancement Hit Boost. |
| Khârn | Adamantium 2 (site style: Adamantine II) | 60 / 60 | Enhancement Hit Boost and Enhancement Crit Boost. |
| Abaddon | Diamond 3 | 50 / 50 | Drach'nyen and Terminator Armour shown. |
| Laviscus | Adamantium 2 (site style: Adamantine II) | 50 / 44 | Crushing Strike and Intoxicating Elixir shown. |

All are displayed as Mythic. These are observations of one recorded loadout,
not minimum requirements or a recommendation to raise every hero to that rank.
Starting effects do not establish when or in what order the enhancements were
chosen. The viewer does not identify the player in these two headings; credit
them as replays shared by cpunerd without inventing account provenance.

### Useful battle lesson

In the second run Abaddon moves to (5,3) and uses Drach'nyen on an Ophydian;
Khârn moves to (4,1) and attacks the immediate threat. Maladus moves to (2,0),
Rotbone to (5,2), Laviscus to (5,1). Rotbone moves with the damaged group and
uses his active on the second player turn. On the third player turn Maladus
uses Flail Swing, Abaddon attacks and Khârn's active finishes the last enemy.
The final log explicitly records victory.

The first replay ends with Laviscus using his active and then killing the
last Ophydian with a normal attack; it also records victory. cpunerd describes
the movement plan as the same, but the displayed action lists contain later
movement/healing differences. Describe them as the same broad opening plan,
not identical action sequences. The second replay still contains crits,
including its finishing attack: it is **not** a no-crit or guaranteed clear.

**Draft application:** retain Rotbone / Maladus / Khârn as the melee core;
add Abaddon, then choose Laviscus for the demonstrated destroyer plan or
Archimatos for the separately documented finale. Link both Raidman runs at
battle 12, retain Caoryn's Legendary chapter and explain their different
coverage. Do not imply a fully recovered Mythic route or three-slot solution.

## Coverage across all 12 Incursions

“Not found” below means within this source search. Previously reviewed videos
remain distinct from newly recovered Raidman evidence.

| Incursion | cpunerd Raidman evidence | Other cpunerd Incursion evidence found |
| --- | --- | --- |
| Biovore | No direct Incursion replay/library found. | Existing reviewed videos: [Rare/Silver I](https://youtu.be/AAXe3KLclM8), [Tier 10/Gold I](https://youtu.be/YI66ISIfgm8), [Tier 12/Diamond I](https://youtu.be/1yFYrkoSlBM), [Mythic playlist](https://www.youtube.com/watch?v=xLHhLaEoo7g&list=PLWVqMM2lP1JFrBkHpCG9YcJuPWiMPWoAu). These already underpin the Biovore guide. |
| Z'Kar | No direct Incursion replay/library found. | Existing reviewed [Mythic II playlist](https://youtube.com/playlist?list=PLWVqMM2lP1JFYIvCKv44ymJP3WhdRKaGt); prior review handles duplicate/mislabeled stages. |
| Forgefiend | No direct Incursion replay/library found. | [Epic](https://youtu.be/RQ-NsEZLFxg) and [Legendary I / Tier 10](https://youtu.be/2yBMacjYICE) video leads and creator announcements; no new full-video review in this pass. |
| Galatian | No direct Incursion replay/library found. | [Tier 12 video](https://youtu.be/5TpsvUD7DY0) and [Tier 12 battle-3 short](https://www.youtube.com/shorts/rMD4Kr6DpZQ); no new full-video review in this pass. |
| Reanimator | **Two reviewed battle-12 victories**, plus original full-guide announcement and blocked folder. | Previously checked Mythic II battle-15 victory screenshot; direct Extra Hits on Maladus advice. |
| Plagueburst Crawler | No direct Incursion replay/library found. | April 21, 2025 Common-tier self-report with Eldryon, Aethana and Stone I Isaak/Xybia/Hollan for missions/XP. Not high-tier team or minimum-investment evidence. |
| Storm Speeder | No direct Incursion replay/library found. | Mentions/questions only; no cpunerd clear recovered. Existing draft remains based on other written reports and marked inference. |
| Boudicari | No Incursion replay/library found; release is Dec 7. | [Nov 10 Screamer-Killer demo](https://youtube.com/shorts/NB-eA2CmSX8) concerns Boudicari as a Guild Raid support machine, not unlocking it. Excluded from Incursion-clear evidence. |
| Exorcist | No direct Incursion replay/library found. | No substantive cpunerd clear found in the reviewed listings/results. |
| Malleus Rocket Launcher | No direct Incursion replay/library found. | No substantive cpunerd clear found in the reviewed listings/results. |
| Rukkatrukk | No direct Incursion replay/library found. | No substantive cpunerd clear found in the reviewed listings/results. |
| Tson'ji | No direct Incursion replay/library found. | No substantive cpunerd clear found in the reviewed listings/results. |

## Excluded direct replay links

All were found in cpunerd's domain-search results. Modes below were read in the
public Raidman viewer except the first, whose original message explicitly
identifies its campaign battle. These must not inflate Incursion evidence.

| Replay | Classification |
| --- | --- |
| [003a980…](https://tacticus-raidman.com/public/replays/003a980e3713cc533af34b31ce82ed5ba56f08f3bcfb3ec4cbb7e52feef4cf9d) | Octarius Mirror Elite 33 for an Azrael mission, per creator's Nov 20 post. |
| [10aa106…](https://tacticus-raidman.com/public/replays/10aa10623b0e8a6d4ffc3e2867ae5c08af699b7638204394ad947d788fb2a22a) | CampaignEvent_Extremis_28. |
| [a27cfbe…](https://tacticus-raidman.com/public/replays/a27cfbef632e235d540d90202a82124f6875e74d576b43d4677429f10d44bbbf) | Legendary Release Event, Gamma 13. |
| [f4dfcb4…](https://tacticus-raidman.com/public/replays/f4dfcb4f2073ceb4fd67cb07b47289b0ac1f93c7a82fc0505bcaba1c49de8006) | Linear Hero Event, Legendary 2; creator identifies Kimm. |
| [d6fc218…](https://tacticus-raidman.com/public/replays/d6fc218d275b9f5503ce962ff684dd724f4f235fef0e184f67f6ac7b23654291) | Legendary Release Event, Gamma 3. |
| [027adac…](https://tacticus-raidman.com/public/replays/027adac411e04f53344bbe93c772449d405ba82fdbf60ec3bb6c19cf6303aded) | Boosts_Infested / synchronous PvP map. |
| [bc7f6ae…](https://tacticus-raidman.com/public/replays/bc7f6aee0ac73bdb5591035720df930610553652092482bc4b9a1b5405a27770) | Sekhetar Robot's Quest, Legendary 2. |
| [fc894cf…](https://tacticus-raidman.com/public/replays/fc894cfd093821580b96717952e62bf9a74fdeeb26a6992f163ce4ee30a28234) | Sekhetar Robot's Quest, Legendary 2. |
| [5a47992…](https://tacticus-raidman.com/public/replays/5a47992ff9034936846b220750d924550281c004f36582cc843aee3aea62fe66) | Sekhetar Robot's Quest, Mythic 1. |
| [df9adeb…](https://tacticus-raidman.com/public/replays/df9adeb716f28ebe502278b8b7ba817863345434f87ba42f1e067a5544bc1721) | Sekhetar Robot's Quest, Mythic 1. |
| [ad1344b…](https://tacticus-raidman.com/public/replays/ad1344b960ecaedccb689f114951300237f402cf93195f8faf2ed38adc88dc9f) | Ramus' Quest, Mythic 1. |
| [801dd3c…](https://tacticus-raidman.com/public/replays/801dd3cbc4a0bbd4b7ca87378df7e0ad38c179a9b4ab63e9eeef2d76444e4475) | Ramus' Quest, Mythic 1. |

## Landing pages and Drive follow-through

- The [Sep 28 Reanimator announcement](https://discord.com/channels/874393406531596419/874403921743970366/1554216107244527668)
  links `starlit-blini-47a3c3.netlify.app`. The [Oct 14 Death Guard announcement](https://discord.com/channels/874393406531596419/874403921743970366/1560001049324953685)
  reuses the same URL, explaining why it now serves Death Guard Extremis.
  Its current replay collection is excluded from Incursion evidence.
- `nubari-quest-bp143.netlify.app` is explicitly a Nubari quest guide.
- The original [Reanimator folder](https://drive.google.com/drive/folders/1-2aiOPtlQi2IofSU5X8qicJOKf7X4Hf0)
  still has the earlier verified access barrier; no access request was sent.
- Drive connector metadata resolves the other ambiguous folders to
  [robochicken quest](https://drive.google.com/drive/folders/10bkHNLTtSpdCp7-AhD2ulxdWT73bBMml),
  [cezare replays](https://drive.google.com/drive/folders/1JmPIAi1g0rOkLPbdSCfTWXCdyZsAGm62),
  [sisters CE](https://drive.google.com/drive/folders/1QhdD-lp1BsS1trMzU_QJAJDT8FhSXLGj),
  and [onslaught](https://drive.google.com/drive/folders/1oPDR6cZ2rp95osNGqTijKjC-zO2AW9s2).
  Folder names were checked, not their full contents; these are not Incursion
  leads on the evidence available.
- A July 2025 Drive post explicitly concerns Kariyan / Trajann demonstrations.
  The remaining February 2025 `IMG_2081.MOV` is an unclassified video lead,
  not a Raidman source; its gameplay was not reviewed in this pass.

## Remaining gaps

The two recovered replays cover one battle, not the missing September full
guide. No other direct cpunerd Incursion Raidman collection was located in
these searches. No new Storm Speeder clear or Boudicari unlock evidence was
found. Existing Biovore/Z'Kar conclusions are unchanged; Forgefiend/Galatian
videos are retained as leads for their own future guide work. No production
Replay Library ingestion, external message, access request or publication is
part of this research pass.

## Draft validation

After the evidence update, `npm run check` passed with zero errors, warnings
or hints; `npm run build` passed its prebuild checks and built 197 pages.
Built HTML checks passed for all six Unlock Guides: unique IDs, local section
anchors and draft metadata. Reanimator contains both Raidman URLs in its
battle-12 and creator sections, with the Laviscus Hero Guide link intact.
The refreshed browser preview shows the added links with readable wrapping,
no horizontal overflow and no broken images. Changes remain local and
unpublished.
