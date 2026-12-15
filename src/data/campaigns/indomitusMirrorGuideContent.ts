import type { HeroGuide } from "./indomitusGuideContent";
import { getRequiredRecommendationsForCampaign } from "./requiredRecommendations";

const recommendationRows = getRequiredRecommendationsForCampaign("/campaigns/indomitus-mirror");
const recommendationByName = Object.fromEntries(
  recommendationRows.map((recommendation) => [recommendation.terminusName, recommendation]),
);

const investmentRows = recommendationRows.map((recommendation) => ({
  characterId: recommendation.characterId,
  abilityIconName: recommendation.terminusName,
  normal: recommendation.normal,
  elite: recommendation.elite,
}));

export const overviewContent = {
  timing: {
    callout: "Build around Aleph-Null. Try the first battles with your three required Necrons.",
    paragraphs: [
      "Missing the trio? In Indomitus, farm Makhotep on Normal 15, Imospekh on 30 and Aleph-Null on 45. If you have 75 of 80 Aleph-Null shards, you need five more shards. A raid can miss.",
      "Every Elite battle has room for five Necrons. A fourth hero who dies to the first shot can still cost you the last medal. Try leaving that slot empty.",
    ],
  },
  progression: {
    callout: "Use the Mirror to strengthen your Imperial team.",
    introduction: "Start with the character you actually want to upgrade.",
    steps: [
      "Reach Normal 15 for Vindicta. Keep Necrons apart while her ranged attack can splash between them.",
      "Push to 30 for Bellator. Get Aleph-Null past the Eliminators with enough health to call Scarabs.",
      "At 45, farm Certus if you need his shards. Varro Tigurius follows at 60 and Calgar at 75.",
    ],
    paragraphs: [
      "Incisus helps the enemy on Normal 60 and 75. His repeatable shard battle is Indomitus Normal 27. For Elite, collect all 225 medals in Indomitus Mirror.",
    ],
  },
  normalInvestment: investmentRows.map((row) => ({
    characterId: row.characterId,
    rankId: row.normal.rankId,
    abilityIconName: row.abilityIconName,
    active: row.normal.active,
    passive: row.normal.passive,
  })),
  eliteInvestment: investmentRows.map((row) => ({
    characterId: row.characterId,
    rankId: row.elite.rankId,
    abilityIconName: row.abilityIconName,
    active: row.elite.active,
    passive: row.elite.passive,
  })),
  strategyTips: [
    ["Check every Eliminator", "Each can cover three hexes with Overwatch. Look for one tile that only a single shooter covers. Send a healthy Aleph-Null there before moving Imospekh."],
    ["Choose the repair target", "After moving, Aleph-Null repairs a random adjacent mechanical ally. End beside the injured hero only if that repair needs to land on them."],
    ["Get two attacks from Scarabs", "Leave two empty hexes beside the target before using Scarab Hive. Move Makhotep beside the swarms afterward and use Adaptive Strategy while they still have enemies to attack."],
  ] as Array<[string, string]>,
};

const targetsFor = (terminusName: string) => {
  const recommendation = recommendationByName[terminusName];
  return {
    characterId: recommendation.characterId,
    rankTargets: { normal: recommendation.normal.rankId, elite: recommendation.elite.rankId },
    abilityTargets: {
      iconName: terminusName,
      active: { normal: recommendation.normal.active, elite: recommendation.elite.active },
      passive: { normal: recommendation.normal.passive, elite: recommendation.elite.passive },
    },
  };
};

export const requiredHeroContent: HeroGuide[] = [
  {
    heading: "Makhotep",
    role: "Extra movement and a second turn for summons",
    ...targetsFor("Makho"),
    paragraphs: ["Start Aleph-Null beside Makhotep for one extra hex of movement. After the Scarabs land, move him next to them if he can do so without crossing fresh Overwatch."],
    callout: "His active works on adjacent non-character units. Use it after the summons appear.",
  },
  {
    heading: "Imospekh",
    role: "Overwatch against approaching enemies",
    ...targetsFor("Imo"),
    paragraphs: ["Leave him without an attack when several Guardsmen are about to move within two hexes. Each Overwatch kill lets him fire again with one fewer hit."],
    callout: "If he keeps getting suppressed, handle the Heavy Intercessor first.",
  },
  {
    heading: "Aleph-Null",
    role: "First investment for the approach and the repair",
    ...targetsFor("Aleph"),
    paragraphs: ["Pick a landing spot beside an isolated shooter. The first two Scarab attacks deal Piercing Damage. Use them on an armoured target if you can reach one safely."],
    callout: "If Aleph-Null cannot reach the target alive, improve rank or defence. If the Scarabs land and barely scratch it, raise Scarab Hive.",
    featured: true,
  },
];

export const supportingHeroes: HeroGuide[] = [
  {
    characterId: "necroOverlord",
    heading: "Anuphet",
    role: "Warriors and a second chance",
    paragraphs: ["Resurrection Orb can bring back one random defeated mechanical character and add Warriors. Keep adjacent spaces open for both."],
    callout: "Use the orb before the last enemy falls if it can recover a medal.",
    featured: true,
  },
  {
    characterId: "necroChronomancer",
    heading: "Thothmek",
    role: "First-hit protection and suppression",
    paragraphs: ["Start beside the Necron who must take the first shot. Timesplinter Mantle helps against that first attack. Chronometron can suppress enemies within two hexes."],
    callout: "If you cannot approach safely, let Aleph-Null take the first shot.",
  },
  {
    characterId: "necroPlasmancer",
    heading: "Thutmose",
    role: "Direct Damage against armoured targets",
    paragraphs: ["Move him close enough to hit more than one enemy with his active. Check all three-hex shooting ranges before you fly forward."],
    callout: "Leave him out if a fifth slot keeps costing a medal.",
  },
];

export const difficultStageGroups = [
  {
    id: "difficult-normal-stages",
    modeId: "normal",
    title: "Normal",
    stages: [
      {
        number: 15,
        title: "Vindicta and the first shard farm",
        why: "Her ranged attack hits units beside the target. Two Eliminators can punish an early charge.",
        strategy: [
          "Start Aleph-Null beside Makhotep for movement. Spread out before the enemy turn.",
          "Clear a safe route past the Eliminators, then commit Scarabs to Vindicta before she can fire again.",
        ],
        closing: "Raid here for Vindicta shards. Bellator is the next boss.",
      },
      {
        number: 30,
        title: "Bellator behind four Eliminators",
        why: "One shot can be repairable. Two or three on the way in can kill Imospekh.",
        strategy: [
          "Check each firing line. Let Aleph-Null draw one shot on the side and repair before moving deeper.",
          "Use the Scarabs’ first Piercing attacks against Bellator when he comes close. Give Imospekh a safe shot at the Guardsmen.",
        ],
        closing: "Keep everyone alive and you can raid for Bellator shards.",
      },
      {
        number: 45,
        title: "Certus and five Inceptors",
        why: "Certus can step through Imospekh’s Overwatch. Five flying Inceptors can follow him into melee.",
        strategy: [
          "Set up your own firing line behind Aleph-Null. Keep Makhotep close enough to repair the first Inceptor target next turn.",
          "Wait out or absorb Certus’s shot with a healthy Necron, then close with Scarabs.",
        ],
        closing: "This is the repeatable Certus shard battle.",
      },
      {
        number: 57,
        title: "A safe path for Imospekh",
        why: "Three Eliminators cover the approach while two Inceptors can fly past your front line.",
        strategy: [
          "Check the reach of both Inceptors before picking a flank. Let the Guardsmen come into Imospekh’s Overwatch.",
          "Send Aleph-Null toward a single exposed shooter. Leave a hex open for a repair on the return trip.",
        ],
        closing: "If you need Metal Joints, switch to Fall of Cadia 26 or Octarius 6. This battle drops Minor Bionic Enhancement.",
      },
      {
        number: 60,
        title: "Varro Tigurius and a guest healer",
        why: "Incisus can revive an adjacent ally once per turn, and Varro can hit a cluster with Psychic Damage.",
        strategy: [
          "Keep the injured Necron away from other targets. Clear an Eliminator if it covers your approach to Incisus.",
          "Finish Incisus first if he is beside Varro. If they separate, focus on Varro before he uses Storm of Wrath.",
        ],
        closing: "The shards here belong to Varro. For Incisus use Indomitus Normal 27.",
      },
      {
        number: 74,
        title: "Six Eliminators",
        why: "A full advance gives six shooters a choice of targets. Four Inceptors can catch the Necrons you leave behind.",
        strategy: [
          "Trace the outside edge of the firing ranges. Take a single shot with Aleph-Null, then engage that shooter.",
          "Keep Makhotep within one move of the Scarabs. Use Imospekh to cover the return path against Inceptors.",
        ],
        closing: "If one weak support draws a second shot, try the battle without them.",
      },
      {
        number: 75,
        title: "Calgar and five visiting heroes",
        why: "Calgar hits every enemy within two hexes. Vindicta and Varro can punish a group even before he arrives.",
        strategy: [
          "Pick off an exposed hero outside Incisus’s reach or remove Incisus first. Keep your Necrons separated until the area attacks are spent.",
          "Let the summons take the crowded positions around Calgar. Hold a repair or Resurrection Orb for the final exchange.",
        ],
        closing: "Only Calgar shards repeat here. Collect all missing Normal medals to enter Elite.",
      },
    ],
  },
  {
    id: "difficult-elite-stages",
    modeId: "elite",
    title: "Elite",
    stages: [
      {
        number: 8,
        title: "Vindicta with suppressing fire",
        why: "A Heavy Intercessor can suppress Imospekh before he covers the two Eliminators.",
        strategy: [
          "Use the edge of an Eliminator’s range to take one shot. Avoid stacking your other Necrons around that target.",
          "Engage the Heavy Intercessor in melee if the approach is safe. Focus the next attacks on Vindicta.",
        ],
        closing: "Check that Imospekh is free to shoot before relying on Overwatch.",
      },
      {
        number: 16,
        title: "Bellator without a starting escort of Inceptors",
        why: "The longer Bellator waits, the more Inceptors he can summon if there is room.",
        strategy: [
          "Handle one of the two Eliminators before committing the trio. Keep the weaker Necrons out of Bellator’s flight range.",
          "Send the Scarabs when Bellator is close. Occupying open hexes beside his likely target can limit the drop.",
        ],
        closing: "Use the third medal to open another Bellator shard farm.",
      },
      {
        number: 24,
        title: "Three sources of Overwatch",
        why: "Certus and two Eliminators all reach three hexes. A Heavy Intercessor can suppress the survivor.",
        strategy: [
          "Find the edge of one firing line. Move Aleph-Null first and keep Makhotep a step behind.",
          "Use Scarabs on the shooter covering the widest approach. Leave Imospekh outside Certus’s reach until the shot is gone.",
        ],
        closing: "A support who cannot survive the crossing can sit out.",
      },
      {
        number: 25,
        title: "Keep Imospekh firing",
        why: "Seven Guardsmen give Imospekh plenty of targets if the Heavy Intercessor leaves him unsuppressed.",
        strategy: [
          "Check the lone Eliminator’s range. Let Aleph-Null take that shot if needed.",
          "Tie up the Heavy Intercessor and let the approaching Guardsmen walk into Overwatch. Watch the three flying Inceptors behind them.",
        ],
        closing: "The third medal awards one Varro shard. His repeatable Elite farm is 32.",
      },
      {
        number: 30,
        title: "A gap between two firing lines",
        why: "Three Inceptors can fly past Aleph-Null while the two Eliminators pin Makhotep down.",
        strategy: [
          "Move toward the edge covered by one Eliminator. Leave the other side out of reach.",
          "Let the Inceptors commit before moving your repairer. Send Scarabs after a shooter when the way is clear.",
        ],
        closing: "For repeatable Varro shards, continue to Elite 32.",
      },
      {
        number: 31,
        title: "Two Heavy Intercessors",
        why: "Both can attack twice if they stand still, leaving little time to repair.",
        strategy: [
          "Approach from outside the reach of one of them. Check the two Eliminators separately.",
          "Engage the nearer Heavy Intercessor. If you have Thothmek in range, suppress the other before Imospekh steps forward.",
        ],
        closing: "Try leaving a vulnerable fifth hero out before raising their rank.",
      },
      {
        number: 32,
        title: "Varro with three Eliminators",
        why: "There is no Incisus here. Three Eliminators cover Varro’s approach instead.",
        strategy: [
          "Keep the Necrons spread out so Storm of Wrath reaches fewer of them. Draw one shot on the flank.",
          "Use the Scarabs to occupy the nearest shooter, then take Varro when he comes within reach.",
        ],
        closing: "A three-medal clear adds the Elite farm for Varro shards.",
      },
      {
        number: 37,
        title: "Five shooters and a single Inceptor",
        why: "Three Eliminators cover movement. Two Heavy Intercessors punish you for staying in the open.",
        strategy: [
          "Find a side where Aleph-Null can reach one shooter and avoid the others. Let the Inceptor approach your repairers.",
          "Concentrate on a Heavy Intercessor once you can cross safely. Take one side at a time.",
        ],
        closing: "Keep the last repair for a hero who needs to cross a firing line.",
      },
      {
        number: 39,
        title: "Four Inceptors behind the guns",
        why: "The Inceptors can close on Makhotep while you chase two Eliminators and two Heavy Intercessors.",
        strategy: [
          "Stay within repair range until the first pair of flyers commits. Save the Scarabs’ Piercing attacks for the closer armoured threat.",
          "Use Makhotep’s active beside the swarms. Move forward after the Inceptors can no longer surround him.",
        ],
        closing: "Three medals open a repeatable chance at Master-crafted Ammo.",
      },
      {
        number: 40,
        title: "Calgar with four Inceptors",
        why: "One Eliminator covers movement. Two Heavy Intercessors can fire twice from a standstill. Calgar punishes tight groups.",
        strategy: [
          "Take the Eliminator’s shot with a healthy Necron. Engage one Heavy Intercessor while staying outside Calgar’s two-hex attack if possible.",
          "Keep the repairer to one side. Save an empty hex beside Anuphet if you need to bring a hero back before the fight ends.",
        ],
        closing: "Without Anuphet, keep Aleph-Null close enough to repair after each approach. Three medals let you raid for Calgar shards.",
      },
    ],
  },
];

export const bossContent = [
  {
    characterId: "adeptRetributor",
    heading: "Vindicta",
    appearances: ["Normal 15", "Elite 8"],
    paragraphs: [
      "A ranged hit splashes beside its target. Leave a hex between vulnerable Necrons and watch for her extra attack after Armorium Cherub.",
      "Both battles have two Eliminators. In Elite, check the Heavy Intercessor’s three-hex reach too.",
    ],
  },
  {
    characterId: "ultraInceptorSgt",
    heading: "Bellator",
    appearances: ["Normal 30", "Elite 16"],
    paragraphs: [
      "He can fly four hexes and call more Inceptors each round. Try to give him one sturdy target with little landing room around it.",
      "A Scarab Hive opening deals Piercing Damage. Normal has four Eliminators covering the approach and Elite has two.",
    ],
  },
  {
    characterId: "ultraEliminatorSgt",
    heading: "Certus",
    appearances: ["Normal 45", "Elite 24"],
    paragraphs: [
      "His Overwatch reaches three hexes. He also ignores your Overwatch when moving. Use a healthy Necron to take his shot before moving a weaker one.",
      "In Normal, keep an eye on five Inceptors. In Elite, check two additional Eliminators before closing in.",
    ],
  },
  {
    characterId: "ultraTigurius",
    heading: "Varro Tigurius",
    appearances: ["Normal 60", "Elite 32"],
    paragraphs: [
      "Storm of Wrath can hit his target and nearby Necrons. Spread out and commit several attacks when you can finish him.",
      "Incisus is a guest on Normal 60 and can revive a neighbour. He is absent from Elite 32. His own shards drop in Indomitus Normal 27.",
    ],
  },
  {
    characterId: "ultraCalgar",
    heading: "Marneus Calgar",
    appearances: ["Normal 75", "Elite 40"],
    paragraphs: [
      "His active hits every enemy within two hexes and hits adjacent enemies harder. Let summons occupy those positions when you can.",
      "Normal includes Bellator, Certus, Incisus, Varro and Vindicta as guests. In Elite, the danger comes from two Heavy Intercessors, a lone Eliminator and four Inceptors.",
    ],
  },
];
