import { getRequiredRecommendationsForCampaign } from "./requiredRecommendations";

const recommendationRows = getRequiredRecommendationsForCampaign("/campaigns/indomitus");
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
    callout: "Start here. Bellator can clear a Scarab Swarm in one attack.",
    paragraphs: [
      "Push until a new battle costs you a hero. If you still won, check what the next battle unlocks before replaying for a third medal.",
      "Three medals let you raid that battle for its repeatable reward. Collect all 225 Normal medals when you want to open Elite.",
    ],
  },
  progression: {
    callout: "Pick the upgrade you need, then the battle that drops it.",
    introduction: "Suppose Bellator needs a Purity Seal and your first one is gone.",
    steps: [
      "Check the rewards on Normal 19. The first medal on Normal 6 only gives a seal once.",
      "Win 19 with your whole squad alive. If Certus keeps falling, leave him back and let Bellator take the first hit.",
      "Raid 19 for the seal. Equip it, then go back to the battle that stopped you.",
    ],
    paragraphs: [
      "For the Necron campaign, check your shards for Makhotep, Imospekh and Aleph-Null. Their repeatable battles are Normal 15, 30 and 45. Only farm the characters you still need.",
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
    ["Count hits against Scarabs", "A fresh swarm has five members. Certus can land a huge single hit and leave four. Bellator gets six hits. Give him first choice of swarms that can still multiply."],
    ["Leave room for the drop", "Bellator can bring one Inceptor per round that has started. Each needs a free hex beside the target. On round three, look for three spaces after Bellator lands."],
    ["Read the red area", "Tap a Deathmark to check its reach before you move Certus. A front line keeps melee enemies busy, but a Deathmark can shoot past it."],
  ] as Array<[string, string]>,
};

export type HeroGuide = {
  characterId: string;
  heading: string;
  /** Hero name for links when the heading also includes an editorial label. */
  heroName?: string;
  role: string;
  rankTargets?: { normal: string; elite: string };
  abilityTargets?: {
    iconName: string;
    active: { normal: string; elite: string };
    passive: { normal: string; elite: string };
  };
  paragraphs: string[];
  callout: string;
  featured?: boolean;
};

export const requiredHeroContent: HeroGuide[] = [
  {
    heading: "Varro Tigurius",
    role: "Psychic attacks against groups",
    ...targetsFor("Tiggy"),
    paragraphs: ["Pick a target with several neighbours for Storm of Wrath. If the enemies are still spread out, wait behind Bellator until the Flayed Ones close in."],
    callout: "Use his active before you finish the isolated survivors.",
  },
  {
    heading: "Certus",
    role: "Long shots and a one-hex push",
    ...targetsFor("Certus"),
    paragraphs: ["Check for a shot within three hexes before moving. Standing still gives him the Heavy Weapon bonus. Mortis Round can push a survivor away from Varro."],
    callout: "Skip the shot if the return fire would cost a medal.",
  },
  {
    heading: "Bellator",
    role: "First choice for upgrades and summons",
    ...targetsFor("Bella"),
    paragraphs: ["Use his ordinary attack on Scarabs. Spend Death From Above early if another enemy turn would cost a hero. Otherwise wait for more Inceptors.", "On later turns, attack from beside your Inceptors so Shock Assault lets them attack again if they have targets."],
    callout: "Raise the active when the Inceptors die too quickly. Raise his rank when Bellator himself cannot stay in front.",
    featured: true,
  },
];

export const supportingHeroGroups: Array<{ id: string; title: string; heroes: HeroGuide[] }> = [
  {
    id: "early-game-heroes",
    title: "Early Game",
    heroes: [
      { characterId: "ultraApothecary", heading: "Incisus", role: "Early healing and a chance to save a medal", paragraphs: ["End beside the hero most likely to fall. Incisus can revive one adjacent non-mechanical ally each turn unless the hit causes Overkill."], callout: "If the hit is lethal even with him there, change who takes it." },
      { characterId: "adeptRetributor", heading: "Vindicta", role: "Two attacks against a crowded flank", paragraphs: ["Use Armorium Cherub before her ordinary shot. Her ranged attacks can burn allies around the target too."], callout: "Fire before Bellator and his Inceptors surround the enemy." },
    ],
  },
  {
    id: "mid-game-heroes",
    title: "Mid Game",
    heroes: [
      { characterId: "astraOrdnance", heading: "Thaddeus Noble", role: "Long-range suppression", paragraphs: ["A regular shot reaches three hexes. If a Deathmark is farther away, check his barrage before he moves."], callout: "Keep a second way to finish the target in case the barrage scatters." },
      { characterId: "templAggressor", heading: "Brother Burchard", role: "A second front line", paragraphs: ["Stand him where the Flayed Ones would otherwise reach Varro. From two hexes away his bolters can catch nearby enemies too."], callout: "Take him when Bellator needs to cover the opposite side." },
    ],
  },
  {
    id: "elite-heroes",
    title: "Options for Elite",
    heroes: [
      { characterId: "adeptHospitaller", heading: "Isabella", role: "Healing between hits", paragraphs: ["Put her beside Certus or Varro before the enemy turn. An ally who lives through the hit can recover health immediately."], callout: "Leave her an empty adjacent hex if you need her resurrection.", featured: true },
      { characterId: "ultraCalgar", heading: "Marneus Calgar", role: "Area damage against a crowded approach", paragraphs: ["Let the Necrons come within two hexes before spending his active. Keep Bellator beside him when you want stronger normal attacks."], callout: "Keep a path out for Certus while Calgar holds the middle." },
      { characterId: "custoBladeChampion", heading: "Kariyan", role: "Extra melee attacks", paragraphs: ["Use him if you already have him built. Against a group without a Big Target, his extra attack can hit each adjacent enemy."], callout: "Choose a landing spot beside two Flayed Ones." },
      { characterId: "bloodDeathCompany", heading: "Lucien", role: "Finishing wounded enemies", paragraphs: ["A normal attack can earn him a second hit on another nearby threat. Save Black Rage while you still need to control where he ends his turn."], callout: "Keep him under your control for the medal attempt." },
      { characterId: "bloodIntercessor", heading: "Mataneo", role: "A jump into the firing line", paragraphs: ["His charge can reach a cluster of Deathmarks and bring temporary Intercessors. They leave at the start of his next turn while he is still on the field."], callout: "Make sure he can survive the landing." },
      { characterId: "astraDreir", heading: "Marshal Dreir", role: "A charge with extra bodies", paragraphs: ["Check Leading the Charge before moving. Give the Death Riders open hexes at the far end of the charge."], callout: "Send him where the riders can engage a second shooter." },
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
        number: 19,
        title: "A repeatable Purity Seal",
        why: "Five Warriors can keep shooting while you chase two Flayed Ones.",
        strategy: [
          "Hold Certus back and let the Flayed Ones come to Bellator.",
          "Focus on one Warrior at a time so Living Metal cannot undo several unfinished attacks.",
        ],
        closing: "Finish with all heroes alive to raid here for more seals.",
      },
      {
        number: 45,
        title: "Aleph-Null and four swarms",
        why: "Five Deathmarks can punish anyone who runs straight at Aleph-Null.",
        strategy: [
          "Keep your weakest hero out of overlapping shots. Use Bellator’s six hits on a swarm that can still multiply.",
          "If Vindicta has a clear shot at a group, fire before sending Inceptors into it. Finish Aleph-Null when you can reach it together.",
        ],
        closing: "Three medals let you raid for Aleph-Null shards to open Indomitus Mirror.",
      },
      {
        number: 60,
        title: "Surviving Thutmose",
        why: "Thutmose can deal Direct Damage to several heroes within two hexes. A Deathmark covers a third hex.",
        strategy: [
          "Move Certus out of the overlap. Leave him behind even if he loses his first shot.",
          "Let Bellator handle a nearby swarm. Bring Varro and Certus into range together once they can finish Thutmose.",
        ],
        closing: "If a single unavoidable hit still kills Certus, try health gear before spending badges.",
      },
      {
        number: 74,
        title: "Five Deathmarks behind the swarms",
        why: "A long chase after one swarm can expose your whole team to the other side.",
        strategy: [
          "Look for a flank covered by fewer Deathmarks. Take the nearest swarm with Bellator.",
          "Keep Varro back until his active can reach several Warriors or Deathmarks. Let Inceptors occupy exposed hexes.",
        ],
        closing: "If you keep losing the third medal, remove a shooter before pursuing the second swarm.",
      },
      {
        number: 75,
        title: "Anuphet and the last Normal medal",
        why: "Three Deathmarks get time to shoot if you spend every attack chasing Anuphet’s Warriors.",
        strategy: [
          "Approach from the side where Bellator can engage a Deathmark without leaving Certus in reach of the others.",
          "Use multi-hit attacks on the two starting swarms. When Anuphet is within reach, finish him before you pick off isolated Warriors.",
        ],
        closing: "Once you have all 225 medals, try Elite 1 with this team.",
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
        title: "Two tunnel attacks",
        why: "Two Ophydian Destroyers can displace a hero standing on an exit and strike nearby units.",
        strategy: [
          "Move Certus and Varro away from the emergence hexes. Leave another tile open so they can step back.",
          "Use ranged attacks on an exposed Destroyer. Keep Bellator available to clean up Aleph-Null’s swarms.",
        ],
        closing: "An occupied exit still lets a Destroyer emerge.",
      },
      {
        number: 35,
        title: "The starter trio against six Flayed Ones",
        why: "Only three heroes deploy. Six melee enemies can close both escape routes while two Deathmarks fire.",
        strategy: [
          "Pick one side and keep Certus a step behind Varro. Move your best compatible defensive gear to the first hero you lost.",
          "Give Bellator the swarm, then drop Inceptors where they can slow the Flayed Ones. Save Storm of Wrath for the group.",
        ],
        closing: "When the trio survives the first exchange, try finishing the exposed Deathmark before upgrading anyone.",
      },
      {
        number: 37,
        title: "A tunnel and three Deathmarks",
        why: "A fourth hero can help, but nowhere is safe if you back away from the tunnel into three firing lines.",
        strategy: [
          "Check the exit and all three firing ranges. Put the fourth hero where they can cover the safer side.",
          "Keep a ranged attack for the emerging Destroyer. Use Bellator to occupy a shooter on the other side.",
        ],
        closing: "Bring Burchard to hold a side or Incisus if the first hit leaves a survivor to heal.",
      },
      {
        number: 40,
        title: "Anuphet and two Destroyers",
        why: "Two tunnel exits split your attention while five Warriors advance. This time there are no Deathmarks.",
        strategy: [
          "Keep the vulnerable pair away from both exits. When a Destroyer emerges, focus ranged fire on it before committing more melee heroes.",
          "Save Bellator’s multi-hit attacks for the swarms. Once the tunnels are clear, use Inceptors and the remaining attacks to finish Anuphet.",
        ],
        closing: "If the last medal keeps slipping away, keep a healer beside the endangered hero and leave the exit clear.",
      },
    ],
  },
];

export const bossContent = [
  {
    characterId: "necroWarden",
    heading: "Makhotep",
    appearances: ["Normal 15", "Elite 8"],
    paragraphs: [
      "An ally starting beside Makhotep gets extra movement. Leave an extra hex between an adjacent Flayed One and Certus.",
      "In Elite, watch the tunnel as well. Step away from the exit before you move into range for a kill.",
    ],
  },
  {
    characterId: "necroDestroyer",
    heading: "Imospekh",
    appearances: ["Normal 30", "Elite 16"],
    paragraphs: [
      "His Overwatch can keep firing after a kill. Certus has Infiltrate and can approach without triggering it, but the next hero still risks a shot.",
      "Take a shot from three hexes away if possible. Both battles also have two Deathmarks.",
    ],
  },
  {
    characterId: "necroSpyder",
    heading: "Aleph-Null",
    appearances: ["Normal 45", "Elite 24"],
    paragraphs: [
      "An injured Necron beside Aleph-Null can be repaired. Finish your target in one turn or concentrate on Aleph-Null first.",
      "Normal starts with four swarms. Elite trades two of them for a pair of burrowing Destroyers. Keep a ranged attack in reserve there.",
    ],
  },
  {
    characterId: "necroPlasmancer",
    heading: "Thutmose",
    appearances: ["Normal 60", "Elite 32"],
    paragraphs: [
      "He can deal Direct Damage after moving, then hit several heroes within two hexes. Keep the vulnerable heroes away until they can finish him.",
      "Elite has four Flayed Ones and two Deathmarks. With no starting swarms, Bellator can go straight for a shooter.",
    ],
  },
  {
    characterId: "necroOverlord",
    heading: "Anuphet",
    appearances: ["Normal 75", "Elite 40"],
    paragraphs: [
      "Resurrection Orb can bring Warriors into empty adjacent hexes. More rounds and defeated mechanical allies can mean more Warriors.",
      "Close off a few nearby hexes with Inceptors if you can do so safely. On Elite, check both tunnel exits before moving in.",
    ],
  },
];
