import type { HeroGuide } from "./indomitusGuideContent";
import { getRequiredRecommendationsForCampaign } from "./requiredRecommendations";

const recommendationRows = getRequiredRecommendationsForCampaign("/campaigns/octarius");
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
    callout: "Bring Boss Gulgortz, Gibbascrapz and Snappawrecka. Improve Boss first if the Boyz cannot hold the line.",
    paragraphs: [
      "If another campaign needs Metal Joints, Normal 6 gives you an early farm. For Octarius Mirror, the three Black Templars you need are on Normal 15, 30 and 45.",
    ],
  },
  progression: {
    callout: "Make the first Waaagh! count.",
    introduction: "If no Boyz appear, check the space and the order of your moves before spending badges.",
    steps: [
      "Leave two free hexes beside Boss at deployment. Keep Gibbascrapz off the line directly behind him when you see Pyreblasters.",
      "Choose a turn when Boss can reach an enemy. Use Waaagh! before moving him. Other Orks get extra movement and stronger normal melee attacks for that turn.",
      "If the Boyz appear but die too soon to help, raise the active. If Boss falls, try a repair or a defensive item first.",
    ],
    paragraphs: [
      "Normal 62 allows only the required trio. Use it to decide whether Snappawrecka needs more protection. You can bring a fourth Ork again on 66 and 67.",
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
    ["Repair before firing", "At full health Snappawrecka gets an extra hit and lowers the enemy’s armour with a normal attack. That costs him 5% of his maximum health. Repair him first if you need the effect again."],
    ["Give the tank a target", "Gibbascrapz’s Grot Tank can fire as soon as it arrives but cannot move that turn. Check the range from the empty hex where it will appear."],
    ["Step out of line", "A Pyreblaster also burns the hex directly behind its target. Put Gibbascrapz to one side of the Ork he needs to repair."],
  ] as Array<[string, string]>,
};

export const requiredHeroContent: HeroGuide[] = [
  {
    heading: "Boss Gulgortz",
    role: "First upgrade and leader of the charge",
    ...targetsFor("Boss"),
    paragraphs: ["Use Waaagh! while Boss is still standing where he began the turn. He calls in two Boyz if there is room, then charges. Your Boyz take a turn too."],
    callout: "Use a normal ranged attack from three hexes if charging would leave him cut off.",
    featured: true,
  },
  {
    heading: "Gibbascrapz",
    role: "Repair Boss or Snappawrecka",
    ...targetsFor("Gibba"),
    paragraphs: ["Stand beside the Ork who needs the extra armour. If both are healthy, look for an open hex where your Grot Tank can fire immediately."],
    callout: "A delayed tank gets more health. Take the early shot if it saves a hero.",
  },
  {
    heading: "Snappawrecka",
    role: "Armour reduction and ranged support",
    ...targetsFor("Snappa"),
    paragraphs: ["A normal attack at full health lowers the target’s armour. Let Boss attack that enemy afterward. Each repair also adds hits to Snappawrecka’s active up to its limit."],
    callout: "His active costs 15% of his maximum health. Check who can hit him next.",
  },
];

export const bestSupportingHero: HeroGuide = {
  characterId: "orksRuntherd",
  heading: "Snotflogga",
  role: "First extra Ork for crowded battles",
  paragraphs: ["Choose a position with empty hexes touching both Snotflogga and the enemy. Grots summoned by his active can attack and Taunt those enemies."],
  callout: "If you lack him, keep Gibbascrapz safe and use the tank to cover a flank.",
  featured: true,
};

export const optionalSupportingHero: HeroGuide = {
  characterId: "orksNob",
  heading: "Tanksmasha",
  role: "A charge through a line of enemies",
  paragraphs: ["After the first round, look for a straight line through several enemies. The charge stops at an obstacle or Big Target and can push allies out of formation."],
  callout: "Use a normal attack after moving two hexes when a long charge would leave him isolated.",
};

export const zapspitta: HeroGuide = {
  characterId: "orksWeirdboy",
  heading: "Zapspitta",
  role: "Clear a line without catching a friendly Ork",
  paragraphs: ["Attack after nearby units to build Waaagh! energy. Power Vomit hits along a straight line of three hexes, including your own heroes. Check the whole line first."],
  callout: "A normal attack halves his stored energy. Too much at the end of your turn costs him 25% of his maximum health.",
};

const helbrechtPsyker = "Bringing Zapspitta? Helbrecht gains one movement against a Psyker. He and adjacent allies hit Psykers harder in melee.";

export const difficultStageGroups = [
  {
    id: "difficult-normal-stages",
    modeId: "normal",
    title: "Normal",
    stages: [
      {
        number: 62,
        title: "The trio against two Lascannon Teams",
        why: "Eight Guardsmen stand between your three Orks and two guns with four-hex Overwatch.",
        strategy: [
          "Trace the overlap. Approach on a side where only one crew can fire. Keep Gibbascrapz in reach for a repair.",
          "If Boss can charge safely, use Waaagh! before moving him. Otherwise shoot the closest target and wait for a better opening.",
        ],
        closing: "Spend on the Ork who cannot survive a single shot only after trying a safer side.",
      },
      {
        number: 66,
        title: "Two enemy Grot Tanks",
        why: "The tanks can fire from three hexes while six Boyz keep you busy. You have one extra slot.",
        strategy: [
          "Use Snotflogga if available. Have his Grots draw attacks from the Boyz while Boss moves toward a tank.",
          "Keep Snappawrecka healthy for his armour reduction. Follow with Boss in melee when you can.",
        ],
        closing: "Keep a repair ready for the return shot from the second tank.",
      },
      {
        number: 67,
        title: "Templars and Termagants",
        why: "Six Termagants and three Neophytes can all shoot. Chasing the three Initiates can put your whole team in range.",
        strategy: [
          "Pick one side for the four Orks. Keep your Grot Tank close enough to fire on the first turn it appears.",
          "Send Boss and the Boyz at the shooters on that side. Leave Snappawrecka a target within three hexes.",
        ],
        closing: "Once one flank is safe, repair before advancing into the other.",
      },
      {
        number: 75,
        title: "Reach Helbrecht past two guns",
        why: "Two Lascannon Teams cover the approach and two Pyreblasters punish a straight line behind Boss.",
        strategy: [
          "Pick a flank with less Overwatch. Stagger Gibbascrapz beside Boss and leave empty hexes for the Boyz.",
          "Hit the nearest gun crew before charging Helbrecht. Pull the Initiates away from him if they are benefiting from his melee bonus.",
          helbrechtPsyker,
        ],
        closing: "Keep the supports alive too. When all 225 medals are yours, try Elite 1.",
      },
    ],
  },
  {
    id: "difficult-elite-stages",
    modeId: "elite",
    title: "Elite",
    stages: [
      {
        number: 5,
        title: "Two Aggressors and no fourth Ork",
        why: "Aggressors can suppress at two hexes and hit nearby tiles with Fragstorm.",
        strategy: [
          "Aim at one from three hexes with Snappawrecka. Keep Gibbascrapz away from the likely blast.",
          "Commit Boss to the wounded Aggressor and give his Boyz room before activating Waaagh!",
        ],
        closing: "If a shot hits two Orks, change the formation before upgrading both.",
      },
      {
        number: 10,
        title: "A Pyreblaster behind the front line",
        why: "The trio risks both a burning tile and an Aggressor’s blast.",
        strategy: [
          "Keep Snappawrecka to one side. Check the hex behind whoever will take the first attack.",
          "Use his full-health shot to soften the Aggressor, then finish it before spreading damage across the Neophytes.",
        ],
        closing: "Keep an open route back to Gibbascrapz for the survivor.",
      },
      {
        number: 24,
        title: "Thoread behind a Lascannon Team",
        why: "One gun covers the push and two Pyreblasters can burn the tile behind Boss.",
        strategy: [
          "Check the gun’s four-hex reach. Leave two spaces beside Boss before calling the Boyz. Put Gibbascrapz to one side.",
          "If you brought Snotflogga, use his Grots to occupy the Initiates. If Thoread has just used his protection, spend your next attacks on an enemy outside it.",
        ],
        closing: "Raid for Thoread shards after three medals. Normal 45 is another route to Octarius Mirror.",
      },
      {
        number: 34,
        title: "Ripper Swarms behind you",
        why: "Two swarms can burrow and surface beside a vulnerable Ork. Four Hormagaunts also want to reach melee.",
        strategy: [
          "Keep Gibbascrapz near the group if a swarm disappears. Hold a multi-hit attack for its return.",
          "Use Boss and the Boyz on the closest Hormagaunts while the fourth Ork keeps a path open to the Termagants.",
        ],
        closing: "Before chasing a lone shooter, check for a buried swarm.",
      },
      {
        number: 35,
        title: "One Aggressor with four Initiates",
        why: "Only a fourth Ork can join the trio. Fragstorm can hit a tightly packed deployment.",
        strategy: [
          "Start Snappawrecka where he can shoot the Aggressor from three hexes. Follow with Boss on the same target.",
          "Keep Gibbascrapz out of reach when an Initiate can attack and then move another hex.",
        ],
        closing: "If the Neophytes keep reaching your repairer, try Snotflogga’s Taunts.",
      },
      {
        number: 36,
        title: "Two groups closing in",
        why: "Four Hormagaunts can pin the Orks while two Aggressors get into range.",
        strategy: [
          "Deal with the nearest melee threat from a flank. Keep Snappawrecka a step away from the main group.",
          "Use your strongest attacks on one Aggressor when it closes. Hold the Grot Tank until it can fire at a useful target.",
        ],
        closing: "Try four Orks if your fifth keeps falling to splash damage.",
      },
      {
        number: 40,
        title: "Helbrecht with five Initiates",
        why: "Two Lascannon Teams can stop the charge before it begins. One Pyreblaster threatens the repairer.",
        strategy: [
          "Approach a single gun first. Compare the firing lines again before moving Snappawrecka or committing the Boyz.",
          "If you brought Snotflogga, use his Grots to occupy Initiates near Helbrecht. Repair Snappawrecka to full, then use his normal attack to soften Helbrecht for Boss.",
          helbrechtPsyker,
        ],
        closing: "Keep Gibbascrapz off the tile behind Boss until the Pyreblaster is gone. Three medals open the Helbrecht farm.",
      },
    ],
  },
];

export const bossContent = [
  {
    characterId: "templAggressor",
    heading: "Brother Burchard",
    appearances: ["Normal 15", "Elite 8"],
    paragraphs: [
      "His normal shot can also hit neighbours within two hexes. Shoot him from three hexes or spread out before closing.",
      "Normal allows a fourth Ork. Elite allows five and adds two Aggressors, so keep the repairer away from the first blast.",
    ],
  },
  {
    characterId: "templSwordBrother",
    heading: "Sword Brother Godswyl",
    appearances: ["Normal 30", "Elite 16"],
    paragraphs: [
      "His active can push a target, stun it and let him step into the vacated tile. Keep the repairer away from that landing spot.",
      "Both battles have three Pyreblasters. A staggered approach protects the Ork behind the first target.",
    ],
  },
  {
    characterId: "templAncient",
    heading: "Ancient Thoread",
    appearances: ["Normal 45", "Elite 24"],
    paragraphs: [
      "He adds a melee hit to allies within two hexes and can protect them for a turn. Pull an Initiate away from the group before attacking it.",
      "In Normal, keep a multi-hit answer for two Ripper Swarms. In Elite, check the Lascannon Team before charging.",
    ],
  },
  {
    characterId: "templChampion",
    heading: "Brother Jaeger",
    appearances: ["Normal 60", "Elite 32"],
    paragraphs: [
      "Jaeger strikes before an incoming melee attack. Use Boss and Snappawrecka at range when a counterattack would finish them.",
      "Keep Gibbascrapz away from his duel. Elite adds two Aggressors, so avoid standing everyone together.",
    ],
  },
  {
    characterId: "templHelbrecht",
    heading: "High Marshal Helbrecht",
    appearances: ["Normal 75", "Elite 40"],
    paragraphs: [
      "His active gives nearby allies stronger melee attacks for two rounds. Separate the Initiates from him or let summons take the first contact.",
      helbrechtPsyker,
      "Both versions have two Lascannon Teams. Normal has two Pyreblasters and Elite has one. Check the tile behind the Ork taking the shot.",
    ],
  },
];
