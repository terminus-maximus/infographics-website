import type { IncursionGuide } from "./types";
import { incursionTierRewards } from "./game-rules";
import { summonCore, meleeCore, hybridCore, chaosRules, chaosReferences, chaosRelated } from "./chaos";

const launch = "https://www.youtube.com/watch?v=rQrzvYBXrZQ";
const postNerf = "https://www.youtube.com/watch?v=6bthQPs2nQg";
const discussion = "https://www.reddit.com/r/WH40KTacticus/comments/1u9owcr/reanimator_incursion_overtuned/";
const cpunerdFinale = "https://discord.com/channels/874393406531596419/1407286496318459984/1554203507622543360";
const cpunerdHits = "https://discord.com/channels/874393406531596419/874393408557420596/1554374775814488107";
const cpunerdAnnouncement = "https://discord.com/channels/874393406531596419/874403921743970366/1554216107244527668";
const cpunerdDestroyers = "https://tacticus-raidman.com/public/replays/141a5a8388bef1577f73fc24c3139447f4a4c19a0fce92124fced04fc8b41273";
const cpunerdDestroyersFirst = "https://tacticus-raidman.com/public/replays/da5e2a159c14684fcc49cab2ab8b3dc9d1f83d62c7709b11214b3a95065c934c";
const cpunerdReplayPost = "https://discord.com/channels/874393406531596419/1407286496318459984/1567085682629804202";

// Provenance: docs/research/incursion-2026-11-29-sources.md.
export const reanimatorGuide: IncursionGuide = {
  slug: "reanimator", machine: "Reanimator", alliance: "Chaos",
  portrait: "/images/machines/portraits/necroReanimator.webp",
  title: "Reanimator Incursion Unlock Guide",
  seoTitle: "Reanimator Incursion Unlock Guide | Tacticus | Terminus Maximus",
  description: "Chaos teams for the Reanimator Incursion: cpunerd’s Mythic II Raidman replays, Caoryn’s summon guides, the three-character battle, power-ups and shard rewards.",
  subtitle: "Chaos teams against Necrons, with cpunerd’s Mythic II Raidman replays and Caoryn’s Legendary summon guides.",
  updatedAt: "2026-11-29", draft: false,
  infographic: {
    src: "/images/web/mow-reanimator.webp",
    fullSizeSrc: "/images/mow-reanimator.png",
    thumbnailSrc: "/images/thumbnails/mow-reanimator-thumb.png",
    width: 700, height: 395,
    alt: "Reanimator Incursion unlock guide with Chaos teams, flex heroes, tier caps and shard rewards",
  },
  overview: {
    headline: "Clear the scarabs. Keep Ophydians off your summoners.",
    text: "If your melee team is already built, start with Rotbone, Maladus, Khârn and Abaddon. cpunerd uses Laviscus as the fifth in two Mythic II battle-12 wins, and Archimatos in his finale screenshot. Give Maladus Extra Hits to help with scarabs. If your psykers are stronger, Caoryn’s Legendary guides cover every numbered battle with Abraxas, Yazaghor, Ahriman, Archimatos and Rotbone.",
    principles: [
      { title: "Let summons take the hits", text: "Put summons between the Ophydians and your characters. Losing a disposable body is easier to recover from than losing a summoner you need for the next fight." },
      { title: "Prepare a three-hero plan", text: "High-tier battle 5 gives you only three slots. Caoryn uses Abraxas / Yazaghor / Ahriman for a stronger summon opening, but that leaves Rotbone out." },
      { title: "Finish the right scarabs", text: "Kill the original swarms and those ready to reproduce. In the reviewed opening, killing the original enemies ends the battle even with summoned scarabs still alive." },
    ],
  },
  strategies: [
    {
      id: "summoner", name: "Summoner", tag: "Recorded Legendary clears",
      fit: "Use this if Abraxas, Yazaghor and your psychic damage dealers are ready.",
      core: summonCore, coreSummary: "Rotbone + Abraxas + Yazaghor",
      flex: ["thousAhriman", "blackPossession", "thousTerminator"],
      flexSummary: "Ahriman + Archimatos complete Caoryn’s five. One player reports using Toth instead of Ahriman: he adds another tanky character with a ranged attack, but changes the psychic combo.",
      principle: "Build the screen before the enemy turn.",
      explanation: "Leave room around Abraxas before using his active. Reposition him with Yazaghor, then use your other psykers to continue the attack. Keep Rotbone close enough to heal without exposing him. When Ophydians can reach the team, give them summons to attack before they get to the summoners.",
      evidence: "Caoryn’s Tier 10 and Tier 12 collections use Abraxas, Yazaghor, Ahriman, Archimatos and Rotbone in 28 full-team result panels. Both three-slot battle-5 examples use Abraxas, Yazaghor and Ahriman.",
      evidenceCreator: "caoryn",
      caveat: "Caoryn’s guides combine different branches. Battle 5 and the Tier 12 finale include lucky survivals, so be ready to change the plan if an enemy targets someone else.",
    },
    {
      id: "melee-sustain", name: "Melee / Sustain", tag: "cpunerd’s Mythic II evidence", recommended: true,
      fit: "Use this if your melee heroes and Rotbone are ready.",
      core: meleeCore, coreSummary: "Rotbone + Maladus + Khârn",
      flex: ["blackAbaddon", "emperExultant", "blackPossession"],
      flexSummary: "Add Abaddon, then choose Laviscus or Archimatos. Laviscus finishes the five in cpunerd’s two November 2 battle-12 wins; Archimatos appears in his September 28 finale screenshot. Each has evidence for that battle, rather than a complete run with the same five.",
      principle: "Stay together long enough to heal.",
      explanation: "Put Maladus in front, use Khârn to kill the dangerous enemies, and keep both within Rotbone’s healing reach. Abaddon opens the destroyer replay with Drach’nyen. Laviscus helps finish the Ophydians; Archimatos gives you summons to take hits on other maps. Extra Hits on Maladus helps clear swarms. Don’t chase scarabs so far that Rotbone can’t reach you, and watch Khârn’s friendly fire.",
      evidence: "cpunerd’s two Raidman wins show Rotbone / Maladus / Khârn / Abaddon / Laviscus beating battle 12’s Ophydians. His separate Mythic II finale screenshot uses Archimatos instead of Laviscus. He also recommends Extra Hits on Maladus against scarabs.",
      evidenceCreator: "cpunerd",
      otherOptions: { label: "Other reported or inferred options", ids: ["deathPutrifier", "deathBlightbringer", "worldTerminator"], note: "Players also recommend Pestillian’s ranged Blast support for scarabs. Corrodius offers movement and Wrask offers shields. Those are options to try; none appears in these two cpunerd lineups." },
      caveat: "This is an expensive example: D3 Rotbone, Maladus and Abaddon, A2 Khârn and Laviscus, with Khârn at 60/60. Those are the ranks shown, not minimum requirements. The recovered evidence doesn’t show the full route or the three-slot solution.",
    },
    {
      id: "summons-sustain", name: "Summons / Sustain", tag: "Inferred alternative",
      fit: "An option to try if you’re missing Ahriman or Khârn.",
      core: hybridCore, coreSummary: "Rotbone + Maladus + Abraxas + Archimatos",
      featuredFlex: { id: "worldTerminator", label: "Leading fifth · shielding" },
      flex: ["thousTzaangor"],
      flexSummary: "Use Wrask for shields. Swap him for Yazaghor when you need a stronger Abraxas opening. With four core heroes, there’s room for only one of them.",
      principle: "Heal the roster. Replace the screen.",
      explanation: "Put Maladus in front while Abraxas and Archimatos summon. Shield exposed allies with Wrask and keep Rotbone out of concentrated fire. The same five work together in Biovore, but here your characters and summons have to supply the damage: Reanimator doesn’t offer Havocs.",
      evidence: "cpunerd demonstrates these four heroes plus Wrask in Biovore. Bringing them to Reanimator is a suggestion based on their healing, shields and summons; this exact five has no reviewed full-run Reanimator clear.",
      caveat: "For three slots, Rotbone / Maladus / Abraxas is a healing-first trio to try. The recorded battle-5 solution is Abraxas / Yazaghor / Ahriman.",
    },
  ],
  powerUps: {
    introduction: "Reanimator offers Extra Hits, Lifesteal, Regeneration, Rapid Assault and a critical-chance boost. The examples below come from different branches, so use them to choose for your team rather than as a fixed pick order. There are no Havocs here.",
    comparisonLabel: "Compare the Reanimator power-ups",
    approaches: [
      { strategyId: "summoner", heading: "Summoner", focus: "Extra Hits on Archimatos",
        text: "Caoryn gives Archimatos Extra Hits in Tier 12 to improve his normal attacks. In Tier 10, he takes Rapid Assault on Yazaghor for movement. Choose the upgrade that gets your next summon setup working.",
        link: { label: "Watch the Extra Hits pick", url: postNerf + "&t=461s" } },
      { strategyId: "melee-sustain", heading: "Melee / Sustain", focus: "Extra Hits on Maladus",
        text: "cpunerd recommends Extra Hits on Maladus for scarabs. His battle-12 replay starts with Hit Boost on Maladus and Khârn, a critical boost on Khârn and Rapid Assault on Rotbone. The replay shows the effects, but not the order he picked them.",
        link: { label: "Read cpunerd’s power-up advice · Discord", url: cpunerdHits } },
      { strategyId: "summons-sustain", heading: "Summons / Sustain", focus: "Regeneration between fights",
        text: "Caoryn takes Regeneration in both tier collections. It helps top the team up between fights alongside Rotbone’s healing, but it won’t save someone from a lethal enemy turn.",
        link: { label: "Watch the Regeneration pick", url: postNerf + "&t=1002s" } },
    ],
    notes: [
      { name: "Extra Hits", text: "Adds two hits to the selected character’s normal attacks. Give it to someone who can use those hits against the next enemies. It doesn’t upgrade every summon." },
      { name: "Lifesteal", text: "The character heals by dealing damage. Put it on someone who attacks and takes hits; it won’t heal a support hero who stays idle or save someone killed before their next attack." },
      { name: "Regeneration", text: "Restores 13% health when entering the next battle. Use it for damage carried over from the last fight; it doesn’t revive anyone or heal during the fight." },
      { name: "Rapid Assault", text: "Caoryn gives this to Yazaghor for movement. Check where he can reach before moving the rest of the team into position." },
      { name: "Critical chance", text: "More crits can help a normal attacker, but you still need enough hits for scarab models and a plan to keep that attacker alive." },
    ],
  },
  rules: [
    ...chaosRules,
    { title: "Check the three-slot branch", text: "Battle 5 allows three heroes at Tiers 12 and 14, but five at Common. Check the deployment screen before choosing your team." },
    { title: "Give Ophydians disposable targets", text: "Check which Ophydians can reach Abraxas or Rotbone before spending every attack on scarabs. Put summons in their way or deal with the destroyer first." },
  ],
  stageTips: {
    introduction: "Caoryn’s Tier 12 / Legendary III chapters cover all 15 numbered battles. Battle 12 also has two cpunerd Mythic II Raidman wins if you’re using melee. The enemy lists and destroyer map match the stored game data.",
    caveat: "The June video combines different branches; you won’t play all 15 battles in one route. It includes the battle-9 casualty. cpunerd’s November replays cover one Mythic battle.",
    stages: [
      { stage: 1, title: "Original scarabs first", highlighted: true, advice: "Focus the original scarabs and any swarms ready to reproduce. Use summons to spread the attacks. Caoryn’s opening ends once the original enemies die, even with summoned scarabs left on the board.", link: { label: "Tier 12 · battle 1", url: postNerf + "&t=70s" } },
      { stage: 2, title: "Warriors and multiplying swarms", advice: "Use summons to split the Warriors’ and scarabs’ attention. Finish a swarm you can kill instead of leaving several damaged swarms alive to keep multiplying.", link: { label: "Tier 12 · battle 2", url: postNerf + "&t=207s" } },
      { stage: 3, title: "Aleph-Null and MoW support", advice: "Kill Aleph-Null when you can reach him safely to stop his summon setup. There are also swarms, ranged enemies and Reanimator support here, so don’t leave your summoners exposed while clearing scarabs.", link: { label: "Tier 12 · battle 3", url: postNerf + "&t=336s" } },
      { stage: 4, title: "Deathmarks behind the swarm", advice: "Check the Deathmarks’ firing positions while dealing with scarabs. Caoryn’s chapter starts around the Extra Hits pick for Archimatos. Put those hits to work without leaving him where several enemies can shoot him.", link: { label: "Tier 12 · battle 4", url: postNerf + "&t=459s" } },
      { stage: 5, title: "Only three heroes", highlighted: true, advice: "Caoryn uses Abraxas, Yazaghor and Ahriman. Plan where the summons will appear and who attacks next before using Abraxas’s active. You have no Rotbone here. The recorded clear gets a lucky surviving target that enables another summon sequence.", link: { label: "Tier 12 · three-character battle", url: postNerf + "&t=600s" } },
      { stage: 6, title: "Restore the five-hero plan", advice: "You’re back to five slots against Warriors, Flayed Ones, Ophydians and swarms. Bring your missing support heroes back in and keep summons between the destroyers and your psykers.", link: { label: "Tier 12 · battle 6", url: postNerf + "&t=692s" } },
      { stage: 7, title: "Destroyers without the scarab distraction", advice: "Check which Warriors, Flayed Ones and Ophydians can reach your characters. Deal with those threats first; don’t move forward just because you have a safe turn now.", link: { label: "Tier 12 · battle 7", url: postNerf + "&t=850s" } },
      { stage: 8, title: "Thotmek and destroyer pressure", advice: "Keep summons between the destroyers and your characters. The chapter starts with a Regeneration pick; consider how much healing the team needs for the rest of the route, then check enemy reach before advancing.", link: { label: "Tier 12 · battle 8", url: postNerf + "&t=999s" } },
      { stage: 9, title: "Makhotep: keep Abraxas covered", highlighted: true, advice: "Don’t leave Abraxas within the enemy’s reach without protection. He dies in this recorded branch. The later chapters show an intact team from a different branch, not a resurrection.", link: { label: "Tier 12 · battle 9", url: postNerf + "&t=1275s" } },
      { stage: 10, title: "Rebuild the screen", advice: "Check the Deathmarks’ firing positions before moving a psyker forward. Warriors, Flayed Ones and swarms are here too. This chapter uses an intact team from another branch; Abraxas’s battle-9 death still happened.", link: { label: "Tier 12 · battle 10", url: postNerf + "&t=1932s" } },
      { stage: 11, title: "Imospekh and mixed pressure", advice: "Check Imospekh’s threat area before moving your summoners. Deathmarks, Ophydians, Flayed Ones and swarms join him, so give them disposable targets to attack while your characters get into position.", link: { label: "Tier 12 · battle 11", url: postNerf + "&t=2096s" } },
      { stage: 12, title: "Four Ophydians: summons or a melee opening", highlighted: true, advice: "You’re facing four Ophydian Destroyers. Caoryn uses summons to draw their attacks. For melee, cpunerd wins Mythic II with Rotbone / Maladus / Khârn / Abaddon / Laviscus: Abaddon opens with Drach’nyen, Khârn attacks the immediate threat and Rotbone stays close enough to heal. Both Raidman links end in victory. The second has fewer early Khârn crits, but still includes crits and a heavily built team. Check your damage and the enemy’s reach before copying the moves.", link: { label: "Caoryn · Tier 12 battle 12", url: postNerf + "&t=2275s" }, additionalLinks: [{ label: "cpunerd · Mythic II replay", url: cpunerdDestroyers }, { label: "cpunerd · first replay", url: cpunerdDestroyersFirst }] },
      { stage: 13, title: "Swarms and destroyers together", advice: "Kill swarms ready to reproduce while keeping Ophydians occupied. If you can’t clear both threats safely, let summons take the next round of attacks rather than exposing your characters.", link: { label: "Tier 12 · battle 13", url: postNerf + "&t=2432s" } },
      { stage: 14, title: "Deathmark firing positions", advice: "Every high-tier enemy here is a Deathmark. Check where they can shoot before advancing and send summons ahead. If the last enemy leaves you a safe healing turn, use it before the finale.", link: { label: "Tier 12 · battle 14", url: postNerf + "&t=2615s" } },
      { stage: 15, title: "Anuphet, Thutmose and the final push", highlighted: true, advice: "Keep a heal available and leave room for summons to take hits. Anuphet and Thutmose have swarms, destroyers and MoW support with them. Caoryn’s Yazaghor opening depends on favourable enemy targeting; protect the same heroes, but change the moves if the board doesn’t cooperate.", link: { label: "Tier 12 · finale", url: postNerf + "&t=2810s" } },
    ],
  },
  tierRewards: incursionTierRewards("necroReanimator"),
  relatedGuides: chaosRelated.filter(link => !link.url.includes("/reanimator/")),
  research: {
    summary: "cpunerd supplies two November 2 Raidman wins for Mythic II battle 12, plus a September finale screenshot and scarab advice. Caoryn’s two June Legendary videos cover every numbered battle with the summon team.",
    evidenceLabel: "2 creators · 2 videos · 2 replays · finale screenshot",
    findings: [
      "All five heroes survive in cpunerd’s Rotbone / Maladus / Khârn / Abaddon / Archimatos finale screenshot. His post identifies Mythic II, battle 15.",
      "Both battle-12 Raidman wins use Laviscus instead of Archimatos against four Ophydians. That gives us two attempts at one stage.",
      "cpunerd recommends Extra Hits on Maladus for scarabs. His documented teams clear without Pestillian, so treat Pestillian as an option rather than a requirement.",
      "Caoryn’s usual five are Rotbone / Abraxas / Yazaghor / Ahriman / Archimatos. Both three-slot examples use Abraxas / Yazaghor / Ahriman.",
      "Caoryn covers all numbered stages across edited branches. cpunerd’s original full replay collection is still inaccessible; the recovered battle-12 team has a different fifth from his finale screenshot.",
    ],
    creators: [{
      id: "cpunerd", name: "cpunerd / kharnage", uploads: 0, evidenceLabel: "2 Raidman wins · 1 stage + finale screenshot",
      tiers: "Mythic II / Tier 14 · battle 12 replays + battle 15 screenshot",
      supports: "Melee / Sustain, Laviscus flex and Extra Hits on Maladus",
      observation: "Both November 2 Raidman logs end in victory with Rotbone / Maladus / Khârn / Abaddon / Laviscus. The map is C1_44, matching Reanimator battle 12; the Discord conversation identifies Mythic II. The lower-crit replay shows D3 Rotbone 50/35, Maladus 50/44 and Abaddon 50/50; A2 Khârn 60/60 and Laviscus 50/44. The separate September 28 finale screenshot uses Archimatos in place of Laviscus.",
      limitation: "The two playable replays cover one battle, and the finale screenshot is from another date. They don’t establish a cheapest team. The original full walkthrough is unavailable: its Netlify page now serves Death Guard content and its Drive folder requires access. The three-slot solution and full power-up route haven’t been reviewed.",
      links: [{ label: "Battle 12 · Raidman", url: cpunerdDestroyers }, { label: "Battle 12 · first run", url: cpunerdDestroyersFirst }, { label: "Replay context · Discord", url: cpunerdReplayPost }, { label: "Finale victory · Discord", url: cpunerdFinale }, { label: "Extra Hits advice · Discord", url: cpunerdHits }, { label: "Original guide announcement · Discord", url: cpunerdAnnouncement }],
    }, {
      id: "caoryn", name: "Caoryn", uploads: 2, tiers: "Tier 10 · Tier 12 · 15 numbered fights each",
      supports: "Summoner, power-ups and three-character battle 5",
      observation: "The June 15 fixed Tier 10 guide and June 17 Tier 12 post-nerf guide show the same full five in 28 result panels, with the offensive psychic trio in the two battle-5 panels.",
      limitation: "These are edited branches from one creator, recorded under June balance. Abraxas dies in the Tier 12 battle-9 alternate branch; battle 5 and the finale include narrow survivals. The videos don’t establish minimum ranks or guarantee a current Mythic clear.",
      links: [{ label: "Tier 10 · fixed upload", url: launch }, { label: "Tier 12 · post-nerf", url: postNerf }],
    }],
    reports: [
      { title: "Toth and Pestillian alternatives", text: "One player reports Archimatos / Yazaghor / Abraxas / Toth / Rotbone. Other replies recommend Pestillian’s Blast support against swarms. These are written accounts, not reviewed clears or a claim that both characters belong in the same five.", link: { label: "Read the team discussion", url: discussion } },
      { title: "Melee with Rotbone behind it", text: "A player reports using Abaddon and Maladus with Rotbone behind them, Khârn for cleanup and Lucius as a distraction across Epic through Mythic I. They describe rotating heroes, rather than keeping the same five through every battle.", link: { label: "Read the melee report", url: discussion } },
    ],
    references: chaosReferences,
    limitations: "Checked November 29, 2026. Rules, deployment limits and rewards use production 1.44.88, verified November 13; the gameplay evidence is older. This revision reviews cpunerd’s two battle-12 replay logs, starting builds, wins, finale screenshot and Discord context. His full collection remains inaccessible. No new full-video review, minimum-cost test or complete Mythic-route review was performed.",
  },
};
