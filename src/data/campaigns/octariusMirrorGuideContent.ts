import type { HeroGuide } from "./indomitusGuideContent";
import { getRequiredRecommendationsForCampaign } from "./requiredRecommendations";

const recommendationRows = getRequiredRecommendationsForCampaign("/campaigns/octarius-mirror");
const recommendationByName = Object.fromEntries(recommendationRows.map((recommendation) => [recommendation.terminusName, recommendation]));
const investmentRows = recommendationRows.map((recommendation) => ({ characterId: recommendation.characterId, abilityIconName: recommendation.terminusName, normal: recommendation.normal, elite: recommendation.elite }));
const targetsFor = (terminusName: string) => {
  const recommendation = recommendationByName[terminusName];
  return {
    characterId: recommendation.characterId,
    rankTargets: { normal: recommendation.normal.rankId, elite: recommendation.elite.rankId },
    abilityTargets: { iconName: terminusName, active: { normal: recommendation.normal.active, elite: recommendation.elite.active }, passive: { normal: recommendation.normal.passive, elite: recommendation.elite.passive } },
  };
};

export const overviewContent = {
  timing: {
    callout: "Start with Burchard in front and Thoread two hexes back.",
    paragraphs: [
      "Missing a Black Templar? Octarius Normal 15 drops Brother Burchard shards, 30 drops Sword Brother Godswyl and 45 drops Ancient Thoread.",
      "Test the trio on Normal 63. When you have room for a fourth, bring an Imperial you already use in Indomitus.",
    ],
  },
  progression: {
    callout: "Protect Thoread without spending on him first.",
    introduction: "He can support the fight from two hexes away. If the last medal keeps slipping away, check the route to his hex.",
    steps: [
      "Select each Grot Tank. Move Thoread outside their three-hex reach and let Burchard approach from one side.",
      "Time Unbreakable Duty for the turn several enemies can reach the trio. Keep the heroes within two hexes of Thoread when you use it.",
      "If Thoread still falls to one shot, lend him a defensive item. If Burchard falls first, build his rank so he can keep holding the approach.",
    ],
    paragraphs: [
      "For Metal Joints, try Normal 35 or Elite 27 if you have it open. For Boss Gulgortz shards, head to Normal 75 or Elite 40.",
    ],
  },
  normalInvestment: investmentRows.map((row) => ({ characterId: row.characterId, rankId: row.normal.rankId, abilityIconName: row.abilityIconName, active: row.normal.active, passive: row.normal.passive })),
  eliteInvestment: investmentRows.map((row) => ({ characterId: row.characterId, rankId: row.elite.rankId, abilityIconName: row.abilityIconName, active: row.elite.active, passive: row.elite.passive })),
  strategyTips: [
    ["Use the right attack on a tank", "Grot Tanks take less damage from attacks with 30% pierce or less. Use Godswyl’s Power attack or Burchard’s melee attack when the approach is safe."],
    ["Keep Grots from multiplying", "A Grot at full health can call another one at the end of its turn. Burchard can wound several at once with a normal ranged attack."],
    ["Preview Godswyl’s landing", "His active can push and stun an enemy and move him into its old position. Check that position against every tank before using it."],
  ] as Array<[string, string]>,
};

export const requiredHeroContent: HeroGuide[] = [
  {
    heading: "Sword Brother Godswyl", role: "Stun a threat and weaken its armour", ...targetsFor("Godswyl"),
    paragraphs: ["Move beside the target to trigger his passive. If it survives, use the lower armour to help the next attacker finish it."],
    callout: "Push a dangerous enemy away from Thoread if the landing is safe for Godswyl.",
  },
  {
    heading: "Brother Burchard", role: "Hold the approach and suppress groups", ...targetsFor("Burchard"),
    paragraphs: ["At two hexes, use a normal ranged attack against a target with neighbours also in reach. Boltstorm can hit and suppress the group."],
    callout: "If a Grot Tank shrugs off his bolters, try his Power attack in melee.", featured: true,
  },
  {
    heading: "Ancient Thoread", role: "Extra melee hits and protection for a turn", ...targetsFor("Thoread"),
    paragraphs: ["Other allies within two hexes get an extra melee hit. He can stay behind Godswyl and Burchard and still help them both."],
    callout: "Use Unbreakable Duty before the enemy attack that would cost a medal.",
  },
];

export const bestSupportingHero: HeroGuide = {
  characterId: "adeptHospitaller", heading: "Isabella", role: "Healing through repeated shots",
  paragraphs: ["Stand beside the hero getting hit. If a Tyranid Warrior is coming, keep Isabella away from any hex touching both it and that hero."],
  callout: "Leave room beside her for a resurrection if you lose a Black Templar.", featured: true,
};

export const supportingHeroGroups: Array<{ id: string; title: string; heroes: HeroGuide[] }> = [
  {
    id: "campaign-comrades", title: "Other campaign heroes", heroes: [
      { characterId: "ultraInceptorSgt", heading: "Bellator", role: "Extra targets for Grot Tanks", paragraphs: ["Drop Inceptors where they can reach a tank or occupy a path to Thoread. A Tyranid Warrior’s active gets double hits against summons."], callout: "Use the Inceptors on the Ork side of a mixed battle." },
      { characterId: "astraOrdnance", heading: "Thaddeus Noble", role: "Suppress a distant Grot Tank", paragraphs: ["A regular shot reaches as far as the tank. Use the barrage before moving when you need to disrupt a group farther away."], callout: "Keep him close enough to follow up if the shells scatter." },
      { characterId: "adeptRetributor", heading: "Vindicta", role: "Stop a group of Grots spreading", paragraphs: ["Use Armorium Cherub and an ordinary attack on separate groups if you can. Avoid targets beside your own heroes."], callout: "Shoot before Godswyl steps into the group." },
    ],
  },
  {
    id: "elite-heroes", title: "Options for Elite", heroes: [
      { characterId: "custoBladeChampion", heading: "Kariyan", role: "An extra hit against a Warrior", paragraphs: ["His follow-up attack changes when he is beside a Big Target. Against a Tyranid Warrior he gets a Piercing hit instead of a sweep of nearby enemies."], callout: "Pick a different landing spot if your goal is to clear Grots." },
      { characterId: "ultraCalgar", heading: "Marneus Calgar", role: "Clear a crowd around the front line", paragraphs: ["Let the Boyz approach before using his two-hex attack. Put Burchard beside him if the extra damage will help finish a group."], callout: "Offset Thoread from them so a grenade cannot hit everyone." },
      { characterId: "bloodDeathCompany", heading: "Lucien", role: "Thin out small groups", paragraphs: ["A normal attack gives him another shot at a nearby enemy. Keep control of where he finishes while Grot Tanks still have clear shots."], callout: "Save Black Rage until you can afford to lose control of his movement." },
      { characterId: "bloodIntercessor", heading: "Mataneo", role: "Jump to a distant shooting position", paragraphs: ["Pick a Grot Tank with neighbours for Hammer of Wrath. Check which other tanks can still shoot his landing spot."], callout: "His Intercessors leave on his next turn if he survives, so plan an escape." },
      { characterId: "astraDreir", heading: "Lord Marshal Varnan Dreir", role: "Reach a tank across open ground", paragraphs: ["Check for a landing spot before moving him. Leave room for Death Riders beside him at the end of the charge."], callout: "Aim at a tank close enough for the riders to occupy another shooter." },
    ],
  },
];

export const difficultStageGroups = [
  {
    id: "difficult-normal-stages",
    modeId: "normal",
    title: "Normal",
    stages: [
      {
        number: 63,
        title: "A tank beyond three Boyz",
        why: "Only three Black Templars deploy. A Grot Tank can shoot past Burchard to reach Thoread.",
        strategy: [
          "Check the tank’s three-hex range. Put Burchard in front and keep Thoread within two hexes of him if safe.",
          "Use Burchard’s bolters on the Boyz. Save Godswyl’s stun for the tank once he has a safe approach.",
        ],
        closing: "When the trio survives, raid here for Righteous Candles.",
      },
      {
        number: 75,
        title: "Boss Gulgortz and the charge",
        why: "Two tanks cover Boss while Waaagh! can give the four starting Boyz another turn.",
        strategy: [
          "Keep Thoread out of tank range. Suppress the nearest group of Boyz with Burchard before they surround him.",
          "Use Godswyl’s stun on Boss when safe. His size prevents a push, so do not count on an empty tile.",
        ],
        closing: "After the third medal, raid here for Boss Gulgortz shards.",
      },
    ],
  },
  {
    id: "difficult-elite-stages",
    modeId: "elite",
    title: "Elite",
    stages: [
      {
        number: 24,
        title: "Snotflogga with six Grots",
        why: "Grots ignore Battle Fatigue while Snotflogga is helping them. Full-health Grots can multiply.",
        strategy: [
          "Use a normal shot from Burchard to wound as many as possible. Keep Thoread out of the two tanks’ reach.",
          "Give Godswyl a route to Snotflogga before the Grots fill the gap.",
        ],
        closing: "If your attacks get diverted by Taunt, focus on Snotflogga earlier.",
      },
      {
        number: 30,
        title: "Three burrowing swarms",
        why: "Two Warriors can hold the front while Ripper Swarms surface next to Thoread. Four Hormagaunts gain hits when they pile onto one target.",
        strategy: [
          "Hold a multi-hit attack for the swarms. Stop two Hormagaunts from gathering beside one hero.",
          "The Warriors gain armour every other round, starting on their first. Take an exposed one in the gap.",
        ],
        closing: "The third medal gives one Tanksmasha shard. For more, try Normal 60 or Elite 32.",
      },
      {
        number: 32,
        title: "Stay out of Tanksmasha’s line",
        why: "After a round he can charge straight through several heroes. Two Grot Tanks can finish anyone left exposed.",
        strategy: [
          "Move Thoread off the line through Burchard. Keep Godswyl close enough to stun Tanksmasha after the charge.",
          "Use a normal ranged attack from Burchard to catch the Boyz and Grots together.",
        ],
        closing: "If he displaces your front line, check the tanks’ reach again before moving Thoread.",
      },
      {
        number: 36,
        title: "Three tanks and two Warriors",
        why: "A Warrior can hit an ally touching both it and the melee target. The tanks can finish a wounded Thoread from three hexes away.",
        strategy: [
          "Keep Thoread outside the tank ranges. Leave the spaces beside the Warrior’s likely target clear on its side.",
          "Use Burchard’s normal shot on a group. Time Thoread’s protection for the turn the two sides can both reach you.",
          "Isabella can heal a survivor. Without her, use Thaddeus to suppress a tank or Bellator to occupy the Orks.",
        ],
        closing: "The third medal gives a single Boss Gulgortz shard. This battle also offers ’ard Plate.",
      },
      {
        number: 39,
        title: "A fourth Grot Tank",
        why: "Four tanks make a broad firing line. Two Warriors and two Hormagaunts can punish a retreat to the other side.",
        strategy: [
          "Find the flank where only one tank can shoot Burchard. Send Godswyl after it when the Warrior’s armour bonus is up.",
          "Keep Thoread clear of the two Warriors. Use his protection before the turn when both sides are in reach.",
        ],
        closing: "Once a tank is down, move the damaged hero into the space outside the remaining firing lines.",
      },
      {
        number: 40,
        title: "Boss and three tanks",
        why: "Five Boyz can act during Waaagh! and three tanks can target Thoread from behind them.",
        strategy: [
          "Suppress the closest group with Burchard and have Thaddeus cover a distant tank if available. Keep a gap between heroes for the Boyz’ grenades.",
          "Time Thoread’s protection for the charge. Use Godswyl to stun Boss if he comes within reach.",
        ],
        closing: "Check for a fallen hero before finishing. A resurrection can secure the third medal and the Elite Boss shard farm.",
      },
    ],
  },
];

export const bossContent = [
  {
    characterId: "orksKillaKan",
    heading: "Snappawrecka",
    appearances: ["Normal 15", "Elite 8"],
    paragraphs: [
      "Wound him before he fires. His normal attack gets an extra hit and strips armour while he is at full health.",
      "Both battles include three Grot Tanks. Normal has one support slot. In Elite there is a second slot, but three Stormboyz can land near the back row.",
    ],
  },
  {
    characterId: "orksBigMek",
    heading: "Gibbascrapz",
    appearances: ["Normal 30", "Elite 16"],
    paragraphs: [
      "He can repair the tanks and call in another one. A fresh tank can shoot immediately from its landing hex.",
      "Normal starts with four tanks. Elite starts with two and adds three Grots. Use Burchard to keep the Grots from multiplying.",
    ],
  },
  {
    characterId: "orksRuntherd",
    heading: "Snotflogga",
    appearances: ["Normal 45", "Elite 24"],
    paragraphs: [
      "His Grots ignore Battle Fatigue and can Taunt on arrival. Attack him before they surround your closest hero.",
      "Normal starts with eight Grots and Elite with six. Wound the group first if you cannot reach him right away.",
    ],
  },
  {
    characterId: "orksNob",
    heading: "Tanksmasha",
    appearances: ["Normal 60", "Elite 32"],
    paragraphs: [
      "His charge becomes available after one round. He can hit and displace several heroes in a straight line, dealing more damage farther along it.",
      "Spread to the sides and check the tanks behind him. Normal has three and Elite has two.",
    ],
  },
  {
    characterId: "orksWarboss",
    heading: "Boss Gulgortz",
    appearances: ["Normal 75", "Elite 40"],
    paragraphs: [
      "He needs to start his active before moving. Check the reach of his charge and the Boyz who can act alongside him.",
      "Boss is a Big Target. Godswyl can stun him but cannot push him away. Leave Thoread outside the tanks’ range while you close in.",
    ],
  },
];
