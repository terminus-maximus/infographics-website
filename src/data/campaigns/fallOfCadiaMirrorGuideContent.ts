import type { HeroGuide } from "./indomitusGuideContent";
import { getRequiredRecommendationsForCampaign } from "./requiredRecommendations";

const recommendationRows = getRequiredRecommendationsForCampaign("/campaigns/fall-of-cadia-mirror");
const recommendationByName = Object.fromEntries(
  recommendationRows.map((recommendation) => [recommendation.terminusName, recommendation]),
);

const investmentRows = recommendationRows.map((recommendation) => ({
  characterId: recommendation.characterId,
  abilityIconName: recommendation.terminusName,
  normal: recommendation.normal,
  elite: recommendation.elite,
}));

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

export const overviewContent = {
  timing: {
    callout: "Start when you have Kut, Sibyll and Thaddeus. Give Thaddeus the first chance to solve a damage problem.",
    paragraphs: [
      "Farm the trio in Fall of Cadia Normal at 15, 30 and 45 respectively. A strong Bellator or Isabella can help on larger maps. Normal 63 and Elite 29 leave them at home.",
    ],
  },
  progression: {
    callout: "Test the trio on Normal 63 before upgrading five heroes.",
    introduction: "If Sibyll is your only loss, first check which Bloodletter reached her.",
    steps: [
      "Start Kut and Thaddeus beside Sibyll to get Nightshroud. Move Kut into the safest available approach.",
      "Shoot the Bloodletter with a clear charge on Sibyll. Leave her out of melee even if it costs her an attack.",
      "If Kut lives and Sibyll still dies, try another starting hex for her. If Kut falls first, give him a better defensive item.",
    ],
    paragraphs: [
      "Once the trio survives, raid 63 for Artificial Vertebrae or continue to 75 for Abaddon. Save badges until you know whether the next problem is survival or damage.",
    ],
  },
  normalInvestment: investmentRows.map((row) => ({ characterId: row.characterId, rankId: row.normal.rankId, abilityIconName: row.abilityIconName, active: row.normal.active, passive: row.normal.passive })),
  eliteInvestment: investmentRows.map((row) => ({ characterId: row.characterId, rankId: row.elite.rankId, abilityIconName: row.abilityIconName, active: row.elite.active, passive: row.elite.passive })),
  strategyTips: [
    ["Count the hits", "A Bloodletter gets an extra hit for charging and another against a Psyker. A charge into Sibyll can mean three hits instead of one."],
    ["Cross Overwatch with Nightshroud", "An ally who starts the turn beside Sibyll gains Infiltrate for the turn, even if they move apart. Sibyll herself still needs a safe route."],
    ["Aim past the Terminator", "A Chaos Terminator takes half the hits meant for a neighbour, rounded down. A single Psychic hit stays on the target. Use Sibyll when the enemy you need to finish is protected."],
  ] as Array<[string, string]>,
};

export const requiredHeroContent: HeroGuide[] = [
  {
    heading: "Kut Skoden",
    role: "Keep Bloodletters off Sibyll",
    ...targetsFor("Kut"),
    paragraphs: ["Put Kut where the nearest Bloodletter has to go around him to reach her. Frag Bomb hits the target and neighbouring units on both sides, except Kut."],
    callout: "Check for friendly heroes in the blast before throwing.",
  },
  {
    heading: "Sibyll Devine",
    role: "Protection at deployment and Psychic damage",
    ...targetsFor("Sibyll"),
    paragraphs: ["Nightshroud protects allies who start adjacent and helps them cross Overwatch. Psychic Maelstrom can get through Terminator Armour even on the first attack."],
    callout: "Keep a second attacker ready in case her active gets only one hit.",
  },
  {
    heading: "Thaddeus Noble",
    role: "A three-hex shot or a map-wide barrage",
    ...targetsFor("Thad"),
    paragraphs: ["A normal ranged attack can suppress a Havoc outside its two-hex reach. Use Basilisk Barrage before moving if the target is farther away. It grows more accurate with each round."],
    callout: "If a Bloodletter is already within three hexes, take the reliable shot.",
    featured: true,
  },
];

export const bestSupportingHero: HeroGuide = {
  characterId: "adeptHospitaller",
  heading: "Isabella",
  role: "Protect a hero who survives the hit",
  paragraphs: ["Place her beside the hero taking repeated hits. The passive only heals a survivor. Keep an open adjacent hex if you want to resurrect a fallen Imperial."],
  callout: "If Sibyll dies in one charge, change her position first.",
  featured: true,
};

export const supportingHeroGroups: Array<{ id: string; title: string; heroes: HeroGuide[] }> = [
  {
    id: "campaign-comrades",
    title: "Other campaign heroes",
    heroes: [
      { characterId: "ultraInceptorSgt", heading: "Bellator", role: "Fill a gap in front of Sibyll", paragraphs: ["Drop Inceptors between the Bloodletters and the back line. If the charge is coming now, an early summon may save a medal."], callout: "Start him beside Sibyll to cross a Havoc’s range safely." },
      { characterId: "templAggressor", heading: "Brother Burchard", role: "Control a second approach", paragraphs: ["Fire from two hexes at a group of Bloodletters. Boltstorm can catch neighbours that are also within range."], callout: "Aim at the middle one before the group spreads." },
      { characterId: "adeptRetributor", heading: "Vindicta", role: "Clear a crowd from range", paragraphs: ["Fire before Kut closes in. Her ranged splash can hit your heroes and leave Fire on the ground."], callout: "Keep Sibyll off affected tiles when Traitor Guardsmen are in range." },
    ],
  },
  {
    id: "elite-heroes",
    title: "Options for Elite",
    heroes: [
      { characterId: "custoBladeChampion", heading: "Kariyan", role: "Hold a crowded flank", paragraphs: ["If you have him built, let several Bloodletters get beside him. His extra attack can hit every neighbour when no enemy Big Target is adjacent."], callout: "Keep your other heroes out of the route the Bloodletters take." },
      { characterId: "ultraCalgar", heading: "Marneus Calgar", role: "A wide answer to Bloodletters", paragraphs: ["Keep the first line together until several enemies are within two hexes. Then spend his active before another wave reaches Sibyll."], callout: "Give Thaddeus a spot beside him for extra damage." },
      { characterId: "bloodDeathCompany", heading: "Lucien", role: "A second attack for stragglers", paragraphs: ["Use a normal attack where another Bloodletter is within two hexes. Keep control of his next move by saving Black Rage."], callout: "Avoid an automatic charge through a Havoc’s Overwatch." },
      { characterId: "bloodIntercessor", heading: "Mataneo", role: "Reach a Havoc before it fires", paragraphs: ["Use Hammer of Wrath before moving. It gives him Infiltrate for the charge and can strike enemies beside the target."], callout: "Eliminate or occupy the gun before moving Sibyll." },
      { characterId: "astraDreir", heading: "Lord Marshal Varnan Dreir", role: "Ride past Overwatch", paragraphs: ["Leading the Charge gives him Infiltrate and can leave Death Riders next to another target. Check the free hexes before using it."], callout: "Use him if the back row stays out of Kut’s reach." },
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
        title: "Four Bloodletters hunting Sibyll",
        why: "The trio faces four Bloodletters and four Traitor Guardsmen. One charging Bloodletter can hit Sibyll three times.",
        strategy: [
          "Start Kut and Thaddeus beside Sibyll. Put Kut between her and the nearest charge. Shoot the Bloodletter that can go around him.",
          "Before throwing Frag Bomb, check all six hexes around the target for allies. Keep Sibyll away from the blast.",
        ],
        closing: "If Kut holds, keep your defensive upgrades for later. Three medals open the Artificial Vertebrae farm.",
      },
      {
        number: 75,
        title: "Isolate Abaddon",
        why: "Five Bloodletters can get stronger around Abaddon. Two Chaos Terminators can take hits for them.",
        strategy: [
          "Deal with any Bloodletter that can reach Sibyll. Give Kut the approach with the most enemies.",
          "Hit a protected target with Sibyll’s Psychic attack. Pull Abaddon away from the Terminators before spending a multi-hit attack.",
        ],
        closing: "Keep a finisher ready for Abaddon’s Resilient trait.",
      },
    ],
  },
  {
    id: "difficult-elite-stages",
    modeId: "elite",
    title: "Elite",
    stages: [
      {
        number: 2,
        title: "First Havoc with the trio",
        why: "A Havoc can fire again after an Overwatch kill. A Terminator can absorb some of the hits aimed at it.",
        strategy: [
          "Start Kut beside Sibyll, then use his Infiltrate to move into reach. Keep Sibyll outside the Havoc’s two-hex range.",
          "Shoot from three hexes with Thaddeus to suppress the Havoc. Use Sibyll on the Terminator when the way is safe.",
        ],
        closing: "Check that the gun is suppressed before moving Sibyll.",
      },
      {
        number: 12,
        title: "Two Havocs and seven Guardsmen",
        why: "A route past one Havoc can still leave the second covering Sibyll.",
        strategy: [
          "Start both allies beside her. Move Kut toward one Havoc and suppress the other with Thaddeus.",
          "Keep Sibyll off tiles with ground effects. Traitor Guardsmen deal more damage there.",
        ],
        closing: "If she cannot move safely, leave her behind for a turn.",
      },
      {
        number: 29,
        title: "Two Terminators with five Bloodletters",
        why: "Only the trio fits. Draw Fire can split a multi-hit attack and leave the Bloodletter threatening Sibyll alive.",
        strategy: [
          "Choose an isolated Bloodletter for Thaddeus. If the dangerous one is beside a Terminator, try Sibyll’s single Psychic hit from safety.",
          "Let Kut take the charge. Use Frag Bomb only once the team is clear of the target’s neighbours.",
        ],
        closing: "If both heroes live but the Bloodletters keep slipping through, improve Thaddeus’s damage before Kut’s active.",
      },
      {
        number: 36,
        title: "Two Bloodletters among six shooters",
        why: "The Bloodletters are the immediate risk to Sibyll. The Guardsmen punish a retreat onto hazardous ground.",
        strategy: [
          "Check both charges and shoot the one Kut cannot block. Start beside Sibyll for the damage reduction.",
          "Move to clear ground before the Guardsmen fire. Save Frag Bomb for a group away from your team.",
        ],
        closing: "Keep the trio together for another Nightshroud turn if the first volley hurt.",
      },
      {
        number: 39,
        title: "Twelve Bloodletters",
        why: "All twelve enemies are melee threats. You can use two extra Imperial heroes here.",
        strategy: [
          "Put a second sturdy hero on the flank Kut cannot cover. Burchard can hit a group at range or Bellator can occupy the approach with Inceptors.",
          "Keep Sibyll behind them. If a direct route opens, spend the next attack there before chasing a weakened enemy.",
        ],
        closing: "Use Isabella if you need healing between hits. An early summon can prevent the charge entirely.",
      },
      {
        number: 40,
        title: "Seven Terminators and two Havocs",
        why: "The Havocs can be suppressed. The Terminators and Abaddon cannot.",
        strategy: [
          "Use Thaddeus from three hexes against one Havoc. Send an ally who started beside Sibyll to engage the other.",
          "Use Psychic damage on one Terminator at a time. Keep several hits in reserve for Abaddon once his neighbours are gone.",
        ],
        closing: "With both guns quiet, bring Isabella up for a rescue or have Bellator hold the approach to Sibyll.",
      },
    ],
  },
];

export const bossContent = [
  {
    characterId: "blackTerminator",
    heading: "Angrax",
    appearances: ["Normal 15", "Elite 8"],
    paragraphs: [
      "Leaving a hex beside Angrax triggers his passive. Decide who can stay there before moving into melee.",
      "In Elite, suppress the Havoc first. Use Sibyll’s Psychic damage to get through Angrax’s first-attack protection.",
    ],
  },
  {
    characterId: "blackPossession",
    heading: "Archimatos",
    appearances: ["Normal 30", "Elite 16"],
    paragraphs: [
      "His Bloodletters can keep appearing beside a target while it survives and has room around it. Leave Sibyll away from the intended victim.",
      "Normal starts with seven Bloodletters. Elite adds an eighth and two Havocs. Use Nightshroud to get a defender forward.",
    ],
  },
  {
    characterId: "blackObliterator",
    heading: "Volk",
    appearances: ["Normal 45", "Elite 24"],
    paragraphs: [
      "His active can hit a target and nearby units. Keep your vulnerable heroes away from the first hero you send forward.",
      "His range is three. Elite also has three Havocs, so check the overlapping two-hex zones before crossing.",
    ],
  },
  {
    characterId: "blackHaarken",
    heading: "Haarken Worldclaimer",
    appearances: ["Normal 60", "Elite 32"],
    paragraphs: [
      "He flies four hexes and can hit the unit directly behind his first target. Offset Sibyll from Kut by one hex.",
      "Both versions have six Bloodletters. In Elite, check two Havocs before moving a hero who lacks Infiltrate.",
    ],
  },
  {
    characterId: "blackAbaddon",
    heading: "Abaddon the Despoiler",
    appearances: ["Normal 75", "Elite 40"],
    paragraphs: [
      "Nearby Chaos units gain damage as he attacks. Draw the nearest group away or remove the enemies within two hexes of him.",
      "Save a Psychic attack for his armour and another hit in case he survives on one health. He can reset his health with his active.",
    ],
  },
];
