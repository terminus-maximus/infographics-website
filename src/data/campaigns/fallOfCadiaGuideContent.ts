import type { HeroGuide } from "./indomitusGuideContent";
import { getRequiredRecommendationsForCampaign } from "./requiredRecommendations";

const recommendationRows = getRequiredRecommendationsForCampaign("/campaigns/fall-of-cadia");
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
    callout: "Start with Angrax, Archimatos and Haarken. Aim for Thaddeus Noble on Normal 45.",
    paragraphs: [
      "Open the first three boss farms if you want Fall of Cadia Mirror. Normal 15 drops Kut Skoden, 30 drops Sibyll Devine and 45 drops Thaddeus Noble.",
      "Already past 45? Try Normal 60 before you spend more. Celestine rewards keeping the team together for a counterattack.",
    ],
  },
  progression: {
    callout: "Read the rank badge before you spend an XP book.",
    introduction: "Suppose Haarken dies on the way to a Lascannon Team.",
    steps: [
      "Check his gear rank. Iron I and Gold I are different ranks. His XP level and stars are separate.",
      "Try another route. Let Angrax take a single Overwatch shot before Haarken flies in.",
      "If Haarken still dies to one hit, move a defensive item onto him and work on his next health upgrade. The Normal plan aims for Bronze III on Haarken.",
    ],
    paragraphs: [
      "Stop when he can finish an exposed target and survive the reply. Keep the next Chaos badges for Archimatos’s Bloodletters if they are failing to finish a gun crew.",
    ],
  },
  normalInvestment: investmentRows.map((row) => ({ characterId: row.characterId, rankId: row.normal.rankId, abilityIconName: row.abilityIconName, active: row.normal.active, passive: row.normal.passive })),
  eliteInvestment: investmentRows.map((row) => ({ characterId: row.characterId, rankId: row.elite.rankId, abilityIconName: row.abilityIconName, active: row.elite.active, passive: row.elite.passive })),
  strategyTips: [
    ["Cross one firing line at a time", "A Lascannon Team can cover four hexes. Check every gun before you move. A single Angrax can soak one shot much more safely than three."],
    ["Watch the red smoke", "A Vox-caster marks a hex for an air strike one round later. Move off it and clear its neighbours too. Two nearby hexes get hit."],
    ["Pick the right summon", "A ranged kill by Archimatos leaves a Blue Horror. A melee kill leaves a Bloodletter. Both give the next Guardsman another target."],
  ] as Array<[string, string]>,
};

export const requiredHeroContent: HeroGuide[] = [
  {
    heading: "Angrax",
    role: "First contact with a gun crew",
    ...targetsFor("Angrax"),
    paragraphs: ["Terminator Armour softens the first ordinary attack each turn. Walk into melee if you can. Deep Strike can land on a free hex away from enemies, never directly beside the crew."],
    callout: "Place him by a busy route. His passive hits enemies moving away from an adjacent hex.",
    featured: true,
  },
  {
    heading: "Archimatos",
    role: "Summons and Psychic damage",
    ...targetsFor("Archi"),
    paragraphs: ["Use Daemonic Incursion on a tough target with several free neighbouring hexes. The Bloodletters stop arriving when the enemy dies, space runs out or the ability reaches its limit."],
    callout: "Give him the last hit on a wounded Guardsman to leave a summon behind.",
  },
  {
    heading: "Haarken Worldclaimer",
    role: "Flying finisher",
    ...targetsFor("Haarken"),
    paragraphs: ["A kill increases his damage for the rest of the battle. Start with a weakened Guardsman once the guns covering it have fired."],
    callout: "Line up two enemies for his active when you can. Nearby Guardsmen may flee.",
  },
];

export const primarySupportingHeroes: HeroGuide[] = [
  {
    characterId: "thousInfernalMaster", heading: "Abraxas", role: "Summons over a wide area", featured: true,
    paragraphs: ["Place him where the Pink Horror has a target. Follow Malefic Maelstrom with a Psychic attack from Archimatos while Abraxas still has free adjacent hexes."],
    callout: "Bring him if the guns are safe to cross but the reinforcements keep piling up.",
  },
  {
    characterId: "deathRotbone", heading: "Rotbone", role: "A chance to rescue the third medal", featured: true,
    paragraphs: ["Keep him beside a vulnerable Chaos ally. He can revive one adjacent non-mechanical Chaos ally per turn with a 75% chance, even after Overkill."],
    callout: "A flying Haarken can easily leave that protection behind.",
  },
];

export const otherSupportingHeroes: HeroGuide[] = [
  { characterId: "thousTzaangor", heading: "Yazaghor", role: "Reposition a Psyker", paragraphs: ["Give Yazaghor a target, then swap with a Psyker who needs a better angle. Check the hex the Psyker will leave for him."], callout: "Save the move for a position outside fresh Overwatch." },
  { characterId: "thousTerminator", heading: "Toth", role: "Suppress a distant gun crew", paragraphs: ["Use a normal ranged attack to suppress a gun within two hexes. Stand beside Abraxas for the extra Psychic hit if you are running both."], callout: "Leave Toth’s previous hex free for his time ghost." },
  { characterId: "deathBlightlord", heading: "Maladus", role: "Clear a knot of Guardsmen", paragraphs: ["When he finishes an enemy, spare damage can carry to another enemy touching both him and the first target."], callout: "Start with the weakest enemy in a tight group." },
  { characterId: "blackObliterator", heading: "Volk", role: "Suppression from three hexes", paragraphs: ["A Lascannon Team outranges him by one hex. Avoid crossing its firing line until it has spent its shot."], callout: "Once in position, let him stand still for stronger ranged attacks." },
  { characterId: "blackAbaddon", heading: "Abaddon", role: "Support for a close formation", paragraphs: ["Keep allies within two hexes for extra damage. His attacks build that bonus, so have him act early when the shot is safe."], callout: "Break formation if a Vox-caster marks the ground under you." },
  { characterId: "worldKharn", heading: "Khârn", role: "Clear several enemies in reach", paragraphs: ["His active can move on to other nearby enemies after a kill. On later turns he may attack an ally if no enemy is close enough."], callout: "Use a different support if the fight ends with your heroes gathered around him." },
];

export const difficultStageGroups = [
  {
    id: "difficult-normal-stages",
    modeId: "normal",
    title: "Normal",
    stages: [
      {
        number: 26,
        title: "Five guns and three Vox-casters",
        why: "Only the required trio can enter. A straight flight at a Vox-caster can trigger several Lascannon Teams.",
        strategy: [
          "Pick the side covered by the fewest guns. Let Angrax take one shot, then check which crews still have Overwatch.",
          "Use a ranged kill from Archimatos to put a Blue Horror up front. Send Haarken after an exposed Vox-caster when the path is safe.",
        ],
        closing: "With three medals you can raid for Metal Joints.",
      },
      {
        number: 45,
        title: "Reach Thaddeus Noble",
        why: "Two Lascannon Teams cover the ground while Thaddeus can hit anywhere with his barrage.",
        strategy: [
          "Spread out before he fires. Close on one gun crew, then check the second line before moving Haarken.",
          "Use Bloodletters on Thaddeus if they have room. Keep an eye on the Vox-caster’s red smoke.",
        ],
        closing: "Three medals open the Thaddeus shard farm for Fall of Cadia Mirror.",
      },
      {
        number: 60,
        title: "Get past Celestine’s guards",
        why: "After the opening round she can jump to a hero with a free neighbouring hex. Her Geminae can intercept attacks twice.",
        strategy: [
          "Use the first turn to deal with a gun crew. Leave your vulnerable hero somewhere the rest of the team can reach.",
          "Once she lands, check for a Gemina before spending your strongest attack. Occupy open spaces beside Celestine with summons if possible.",
        ],
        closing: "If she keeps picking off Haarken, change his landing hex before spending more on his rank.",
      },
      {
        number: 61,
        title: "No support after Celestine",
        why: "The trio faces a single Lascannon Team and two enemies calling in Guardsmen.",
        strategy: [
          "Reach or draw fire from the gun with Angrax. Leave Archimatos in range of a wounded Guardsman for a summon.",
          "Use Haarken to finish a Vox-caster. Check the marked hexes before ending beside the next one.",
        ],
        closing: "If a fourth hero carried 60, this is the place to test the trio’s defence.",
      },
      {
        number: 69,
        title: "Three air strikes to watch",
        why: "Three Vox-casters can keep adding Guardsmen and marking the ground while two guns cover your advance.",
        strategy: [
          "Pick a gun that only one hero has to approach. Finish it with Bloodletters if there is room.",
          "Clear the first Vox-caster as soon as Haarken can reach it. Give marked positions a full hex of space.",
        ],
        closing: "Keep the trio alive to raid for Bionic Eyes.",
      },
      {
        number: 75,
        title: "Break Creed’s escort",
        why: "Creed can activate Guardsmen around him and Kell can take his place when attacked.",
        strategy: [
          "Stop the two Vox-casters from adding to the seven starting Guardsmen. Watch both Lascannon Teams before moving Haarken.",
          "Use a smaller attack to bring out Kell. Finish him or separate the pair before committing your strongest attacks to Creed.",
        ],
        closing: "Complete any missing Normal medals to open Elite.",
      },
    ],
  },
  {
    id: "difficult-elite-stages",
    modeId: "elite",
    title: "Elite",
    stages: [
      {
        number: 23,
        title: "One support for three guns",
        why: "Three Lascannon Teams overlap and two Vox-casters add reinforcements. Only one more hero fits.",
        strategy: [
          "Take Rotbone if the third medal keeps slipping away. Try Abraxas if the team lives but struggles with Guardsmen.",
          "Approach from one side with Angrax. Use a normal move to reach a gun or land short with Deep Strike. Recheck every gun before Haarken flies.",
        ],
        closing: "If a single shot still kills Haarken after a gear swap, upgrade his defence. Elite 24 is the next Thaddeus farm.",
      },
      {
        number: 26,
        title: "The trio against reinforcements",
        why: "No Lascannon Teams here. Two Vox-casters can turn five starting Guardsmen into a crowd.",
        strategy: [
          "Use Haarken’s active on a line near the Guardsmen to test their Battle Fatigue.",
          "Put Angrax beside the route from the edge. Give Archimatos a finishing shot on a Guardsman while Haarken reaches a Vox-caster.",
        ],
        closing: "Three medals here open a Nano Swarm farm.",
      },
      {
        number: 32,
        title: "Celestine with four guns",
        why: "Attacking into several Lascannon Teams gives Celestine an isolated target after her first round.",
        strategy: [
          "Cross one firing line with Angrax. Keep the other heroes close enough to respond to Sky Strike, away from any red smoke.",
          "When she arrives, let summons occupy the hexes beside her. Save a second attack for a surviving Gemina.",
        ],
        closing: "If the guns kill your team before she moves, change flanks and leave Haarken behind for the opening turn.",
      },
      {
        number: 33,
        title: "Four Vox-casters with no spare slot",
        why: "The trio can fall behind quickly if every attack goes into the five starting Guardsmen.",
        strategy: [
          "Send Haarken after an exposed Vox-caster. There are no Lascannon Teams guarding this approach.",
          "Use Archimatos to turn a Guardsman into a Blue Horror. Keep the trio off marked hexes and their neighbours.",
        ],
        closing: "The last medal gives one Creed shard. Repeatable shards come from Normal 75 or Elite 40.",
      },
      {
        number: 35,
        title: "Four Lascannon Teams",
        why: "The main danger is crossing several guns to get at the lone Vox-caster.",
        strategy: [
          "Check the outside edge of each firing line. Use Angrax to approach the first gun while the rest hold back.",
          "If you have Volk, suppress another gun after its Overwatch is spent. Otherwise send Bloodletters once Archimatos reaches two hexes.",
        ],
        closing: "Only fly Haarken to the Vox-caster once the route is clear.",
      },
      {
        number: 40,
        title: "Creed behind two mortars",
        why: "Mortars can reach five hexes and hit nearby units. Three Vox-casters can keep Creed supplied with Guardsmen.",
        strategy: [
          "Spread out and locate the lone Lascannon Team. Get Haarken to a mortar after that gun fires.",
          "Use the summons to occupy spaces around Creed. When Kell appears, separate or finish him before using your best attack.",
        ],
        closing: "Check every red marker before ending the turn. Keep everyone alive to raid for Creed shards.",
      },
    ],
  },
];

export const bossContent = [
  {
    characterId: "astraBullgryn",
    heading: "Kut Skoden",
    appearances: ["Normal 15", "Elite 8"],
    paragraphs: [
      "A charge makes Kut hit harder. Let him come to a sturdy hero and keep other allies away from that hero to limit Frag Bomb.",
      "Normal has six Lascannon Teams. Elite replaces them with two mortars, so space out before their first shots.",
    ],
  },
  {
    characterId: "astraPrimarisPsy",
    heading: "Sibyll Devine",
    appearances: ["Normal 30", "Elite 16"],
    paragraphs: [
      "Her Psychic attack bypasses Angrax’s first-hit protection. Keep him outside her two-hex reach while you approach.",
      "Both battles have four Vox-casters. Focus on Sibyll when she is exposed, then stop the reinforcements.",
    ],
  },
  {
    characterId: "astraOrdnance",
    heading: "Thaddeus Noble",
    appearances: ["Normal 45", "Elite 24"],
    paragraphs: [
      "His normal attack reaches three hexes. If he stays still, he can barrage any tile, and the barrage becomes more accurate each round.",
      "Two gun crews guard him in both versions. In Elite, leave room to escape the three Vox-casters’ strikes.",
    ],
  },
  {
    characterId: "adeptCelestine",
    heading: "Celestine",
    appearances: ["Normal 60", "Elite 32"],
    paragraphs: [
      "Sky Strike becomes available after one round. An ally with a free neighbouring hex can be targeted even at the far end of the map.",
      "Twice per battle a Gemina can appear beside Celestine and intercept a hit. Clear the guard or occupy the space before using your biggest attack.",
    ],
  },
  {
    characterId: "astraCreed",
    heading: "Castellan Creed",
    appearances: ["Normal 75", "Elite 40"],
    paragraphs: [
      "When you first target Creed, Kell can appear beside him. As long as they are adjacent, Kell can swap places and take the damage.",
      "Keep the Guardsmen around Creed under control. His active lets nearby Guardsmen take another turn, with a wider reach while Kell is present.",
    ],
  },
];
