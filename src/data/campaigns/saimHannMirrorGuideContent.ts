import type { HeroGuide } from "./indomitusGuideContent";
import { getRequiredRecommendationsForCampaign } from "./requiredRecommendations";

const recommendationRows = getRequiredRecommendationsForCampaign("/campaigns/saim-hann-mirror");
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
    callout: "Start once you have Yazaghor, Abraxas and Toth. Save your first Chaos badges for Abraxas.",
    paragraphs: [
      "Missing one? Saim-Hann Normal 15 drops Toth shards, 30 drops Abraxas and 45 drops Yazaghor. Compare your shard counts before you start farming.",
      "Use the three-hero battles to practise making a second group of summons. That is the skill you will need on Elite 38.",
    ],
  },
  progression: {
    callout: "Plan where Abraxas will finish before you summon.",
    introduction: "Find two places with empty hexes beside enemies. Check that Yazaghor can reach the second and still have an enemy in range.",
    steps: [
      "Cast Malefic Maelstrom at the first spot. It starts with a Pink Horror. Each time an enemy takes Psychic Damage this turn, a Screamer can appear beside Abraxas if there is space.",
      "Take Yazaghor to the second spot and choose Abraxas for Sorcerous Facade. Yazaghor attacks the nearest enemy before they swap.",
      "After the swap, stand Toth beside Abraxas and use his normal ranged attack. Try it first against a sturdy target. Watch the free space beside Abraxas for a Screamer when the bonus Psychic hit lands.",
    ],
    paragraphs: [
      "If nothing appears, check the hexes around Abraxas and whether the enemy took Psychic Damage this turn. A move by itself does nothing. A new summon needs an enemy in range to attack immediately.",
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
    ["Check where Yazaghor lands", "Yazaghor inherits Abraxas’s first position. If a Harlequin can reach it, clear that side first or use a safer starting hex."],
    ["Choose the right Toth attack", "Infernal Pacts adds Psychic Damage to Toth’s normal ranged attack beside Abraxas. His melee attack and Hellfyre Missile Rack do not qualify. Use the missiles to finish already damaged enemies instead."],
    ["Plan for a block", "A Harlequin’s first block each turn ends the rest of that attack and can bring it one hex closer. Keep a second attacker in reach."],
  ] as Array<[string, string]>,
};

export const requiredHeroContent: HeroGuide[] = [
  {
    heading: "Yazaghor",
    role: "Swap Abraxas into open space",
    ...targetsFor("Yaz"),
    paragraphs: ["Sorcerous Facade needs an enemy within Yazaghor’s reach. Check the nearest target before you use it. If his shot kills the only enemy at the destination, new summons may have nobody to hit."],
    callout: "A low ability level still buys the swap. Spend on his survival if he dies where Abraxas started.",
  },
  {
    heading: "Abraxas",
    role: "Summons and the extra Psychic hit",
    ...targetsFor("Abrax"),
    paragraphs: ["Gold II with both abilities at 35 or higher is the Elite target. Two creators who cleared Elite 38 with Gold I Abraxas report his active and passive levels as 38/38 and 41/41. Both invested more heavily in abilities than the 35/35 starting point.", "Malefic Maelstrom sets the strength of the summons. Infernal Pacts adds a Psychic hit to adjacent Chaos allies’ normal ranged attacks and to adjacent Daemons’ normal melee attacks."],
    callout: "If summons appear and die too soon, raise the active. If none appear, check the attack and the space first.",
    featured: true,
  },
  {
    heading: "Toth",
    role: "A protected first move and a follow-up shot",
    ...targetsFor("Toth"),
    paragraphs: ["Move off a safe hex to leave a time ghost. If the hex stays free, Toth can revive there once. Psychic and Direct Damage bypass his first-attack protection."],
    callout: "Save his shot for after the swap on a three-hero map.",
  },
];

export const bestSupportingHero: HeroGuide = {
  characterId: "deathRotbone",
  heading: "Rotbone",
  role: "First support for a missing medal",
  paragraphs: ["On Elite 39, stand him beside the hero most likely to fall. He has a 75% chance to revive an adjacent non-mechanical Chaos ally, even after Overkill, once per turn."],
  callout: "If both heroes keep taking the same chain attack, move the pair away from the rest of the team.",
  featured: true,
};

export const alsoGoodSupportingHero: HeroGuide = {
  characterId: "blackPossession",
  heading: "Archimatos",
  role: "Another way to trigger a Screamer",
  paragraphs: ["Use a normal Psychic attack after the swap. Keep free space beside Abraxas if you also plan to call Bloodletters."],
  callout: "Bring him fourth when the trio can survive and the problem is finishing enemies.",
  featured: true,
};

export const otherSupportingHeroes: HeroGuide[] = [
  {
    characterId: "blackTerminator", heading: "Angrax", role: "A durable alternative beside a narrow approach",
    paragraphs: ["Use a normal move to engage an enemy. Deep Strike can get him close, but he must land away from enemies. His passive hits a foe that leaves an adjacent hex."],
    callout: "Bring him when the Harlequins keep getting past Toth.",
  },
  {
    characterId: "blackObliterator", heading: "Volk", role: "Long-range suppression",
    paragraphs: ["A shot from three hexes away can reach a Wraithguard beyond its normal range. Stand beside Abraxas to add a Psychic hit to an ordinary ranged attack."],
    callout: "Keep him out of melee so he can shoot.",
  },
  {
    characterId: "thousAhriman", heading: "Ahriman", role: "Psychic attacks against several enemies",
    paragraphs: ["Use Doombolt after the swap when several enemies are within two hexes. Each enemy taking Psychic Damage gives Abraxas another opportunity to summon."],
    callout: "A normal ranged kill lets Ahriman use Doombolt again.",
  },
  {
    characterId: "worldKharn", heading: "Khârn", role: "Melee attacks for an exposed flank",
    paragraphs: ["His active can finish several nearby enemies. After his first kill, he can strike an ally on a later turn if no enemy is in reach."],
    callout: "Leave him out if that risk keeps costing a medal.",
  },
];

export const difficultStageGroups = [
  {
    id: "difficult-normal-stages",
    modeId: "normal",
    title: "Normal",
    stages: [
      {
        number: 67,
        title: "Practise with just the trio",
        why: "Four Guardians can scatter after an attack. A Warlock keeps nearby Guardians from fleeing.",
        strategy: [
          "Pick a first summon spot beside a Guardian. Leave a second spot open near the Warlock.",
          "Swap Abraxas with Yazaghor and save Toth’s normal ranged attack for after the move. Keep Toth adjacent to Abraxas.",
        ],
        closing: "Check whether a Screamer appears at the second spot before you spend more badges.",
      },
      {
        number: 75,
        title: "Getting past Maugan Ra",
        why: "Maugan Ra covers three hexes with Overwatch. Four Harlequins can reach your first summon spot while you handle him.",
        strategy: [
          "Check his range before moving Yazaghor. Let the nearest Harlequin come to a position where the Pink Horror can attack.",
          "Keep a second attack for a Harlequin that blocks. Close on Maugan Ra once you can get past his shot safely.",
        ],
        closing: "Take Rotbone if you keep losing one hero. If everyone survives, Archimatos can help finish the Warlocks.",
      },
    ],
  },
  {
    id: "difficult-elite-stages",
    modeId: "elite",
    title: "Elite",
    stages: [
      {
        number: 1,
        title: "A safe place to test the swap",
        why: "Two Warlocks protect four Guardians and you can field only the trio.",
        strategy: [
          "Choose the Guardian nearest a Warlock. Watch where it steps after the first attack before you move Yazaghor.",
          "Move Toth off a safe hex and keep that hex empty. Take his shot beside Abraxas after the swap.",
        ],
        closing: "If Guardians keep escaping your summons, aim the second group at a Warlock.",
      },
      {
        number: 11,
        title: "The Wraithguard’s second target",
        why: "A Wraithguard’s ranged attack can hit the hero directly behind its target too.",
        strategy: [
          "Check its two-hex Overwatch range. Move the vulnerable heroes to the side of Toth, outside the line of fire.",
          "If War Construct is active, avoid shooting it or an adjacent ally from within reach until a friendly unit engages it in melee.",
        ],
        closing: "Once it is tied up, clear the Warlock so the Guardians can flee.",
      },
      {
        number: 17,
        title: "Two Harlequins on the approach",
        why: "Both Harlequins can move four hexes. A block can pull one closer than you planned.",
        strategy: [
          "Select each one to check how far it can move. Choose an initial position for Abraxas that will be safe for Yazaghor after the swap.",
          "Keep an attack in reserve if the first Harlequin blocks. Put the new summons between the second and your trio.",
        ],
        closing: "A surviving Yazaghor is worth more than one extra attack on a Guardian.",
      },
      {
        number: 28,
        title: "A Warlock behind two Harlequins",
        why: "The Warlock can Reveal an enemy that has killed an Aeldari, making further attacks more dangerous.",
        strategy: [
          "Give the closest Harlequin to your first summons. Leave Toth a safe hex to move from.",
          "Try to put the second group beside the Warlock. If a hero is Revealed, move them out of the Guardians’ reach.",
        ],
        closing: "A safer second landing can save the third medal without a rank upgrade.",
      },
      {
        number: 38,
        title: "Three heroes and a second wave",
        why: "One Wraithguard can stop Yazaghor before he swaps. Two Harlequins threaten the hex he will swap into.",
        strategy: [
          "Check both landing spots. Stay out of the Wraithguard’s two-hex Overwatch and avoid lining up two heroes in its shot.",
          "Cast Malefic Maelstrom, then swap with Yazaghor. His attack happens before the move. At the new spot, leave a free adjacent hex and have Toth fire a normal ranged shot beside Abraxas.",
          "The bonus Psychic hit from Infernal Pacts can bring in the next Screamer. The missile active cannot do this.",
        ],
        closing: "Gold I Abraxas has cleared this battle. Before chasing Gold II, check whether his summons actually land and survive.",
      },
      {
        number: 39,
        title: "Four heroes against four Harlequins",
        why: "You gain one support slot. The Wraithguard is gone, but there are twice as many Harlequins and two Warlocks.",
        strategy: [
          "Take Rotbone first for the third medal. Keep him beside the hero in danger and away from the other pair to limit chained hits.",
          "Without Rotbone, try Angrax to guard the approach. If survival is already fine, take Archimatos and save his Psychic attack for after the swap.",
        ],
        closing: "You only need one support here. Choose the next upgrade based on who still falls.",
      },
      {
        number: 40,
        title: "Five heroes against Maugan Ra",
        why: "The Wraithguard returns. Maugan Ra covers three hexes and can hit neighbours of his target. Three Warlocks back them up.",
        strategy: [
          "Take both Rotbone and Archimatos if available. Keep Rotbone beside the vulnerable hero and put the rest outside the same firing line.",
          "Use a safer flank for the first summon. Check both Overwatch ranges before moving Yazaghor. Save Archimatos’s Psychic attack for the second spot.",
          "If you need another shooter, Volk can reach the Wraithguard from three hexes when Maugan Ra cannot cover that tile.",
        ],
        closing: "Keep all five alive to raid for Maugan Ra shards.",
      },
    ],
  },
];

export const bossContent = [
  {
    characterId: "eldarRanger",
    heading: "Calandis",
    appearances: ["Normal 15", "Elite 8"],
    paragraphs: [
      "She can shoot from three hexes and strike back before the first normal melee attack. Try Psychic damage or a summon before sending in Yazaghor.",
      "Elite adds a Wraithguard. Check where its shorter Overwatch range overlaps hers.",
    ],
  },
  {
    characterId: "eldarAutarch",
    heading: "Aethana",
    appearances: ["Normal 30", "Elite 16"],
    paragraphs: [
      "She can fly five hexes and hit a line of enemies. Avoid leaving the trio in a row.",
      "Her allies deal more damage within two hexes of her. Pull a Harlequin away in Normal or separate a Wraithguard in Elite.",
    ],
  },
  {
    characterId: "eldarFarseer",
    heading: "Eldryon",
    appearances: ["Normal 45", "Elite 24"],
    paragraphs: [
      "Count two hexes from Eldryon. Heroes on that ring take extra damage from his allies. Step off it before ending the turn.",
      "Both versions have three Harlequins. In Elite, check the two Wraithguards before stepping forward.",
    ],
  },
  {
    characterId: "eldarJainZar",
    heading: "Jain Zar",
    appearances: ["Normal 60", "Elite 32"],
    paragraphs: [
      "She weakens melee attacks from adjacent enemies and can chain her active through a connected group. Attack from range and keep your heroes separated.",
      "Let the summons occupy her while you clear the four Harlequins. In Elite, leave Yazaghor a path outside the two Wraithguards’ fire.",
    ],
  },
  {
    characterId: "eldarMauganRa",
    heading: "Maugan Ra",
    appearances: ["Normal 75", "Elite 40"],
    paragraphs: [
      "His ranged attacks are stronger when he stays put. Approach outside his three-hex Overwatch and close once he has fired.",
      "On Elite, check the Wraithguard separately. Keep your heroes staggered so one shot cannot hit two of them.",
    ],
  },
];
