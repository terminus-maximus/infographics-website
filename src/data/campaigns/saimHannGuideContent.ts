import type { HeroGuide } from "./indomitusGuideContent";
import { getRequiredRecommendationsForCampaign } from "./requiredRecommendations";

const recommendationRows = getRequiredRecommendationsForCampaign("/campaigns/saim-hann");
const recommendationByName = Object.fromEntries(
  recommendationRows.map((recommendation) => [recommendation.terminusName, recommendation]),
);

const investmentRows = recommendationRows.map((recommendation) => ({
  characterId: recommendation.characterId,
  abilityIconName: recommendation.terminusName,
  normal: recommendation.normal,
  elite: recommendation.elite,
}));

const displayTarget = (target: string | null | undefined) => target || "—";

export const overviewContent = {
  timing: {
    callout: "Start with Calandis, Aethana and Eldryon. Aim for Abraxas on Normal 30 if you also play Chaos.",
    paragraphs: [
      "Eldryon’s Doom and Aethana’s Path of Command benefit the rest of the team. Try their positioning before raising both heroes. You will need the trio on its own again in Elite.",
      "For Saim-Hann Mirror, farm Toth at Normal 15, Abraxas at 30 and Yazaghor at 45.",
    ],
  },
  progression: {
    callout: "Give one target both damage bonuses.",
    introduction: "Try this on a Rubric Marine. Its armour makes Calandis’s ordinary shot a poor opening.",
    steps: [
      "Put Eldryon exactly two hexes from the Marine. His Doom affects enemies at that distance.",
      "Move Aethana within two hexes of the ally you want to strengthen. Her bonus follows your heroes. Doom follows the enemy’s distance from Eldryon.",
      "Use Eldryon’s Psychic shot and Aethana’s Piercing melee attack on the Marine. Give Calandis a softer target when there is one.",
    ],
    paragraphs: [
      "If you are still short on damage, raise Doom for your other attackers or Path of Command for allies near Aethana. If Aethana dies after the attack, shorten her flight before spending more.",
    ],
  },
  normalInvestment: investmentRows.map((row) => ({
    characterId: row.characterId,
    rankId: row.normal.rankId,
    abilityIconName: row.abilityIconName,
    active: displayTarget(row.normal.active),
    passive: displayTarget(row.normal.passive),
  })),
  eliteInvestment: investmentRows.map((row) => ({
    characterId: row.characterId,
    rankId: row.elite.rankId,
    abilityIconName: row.abilityIconName,
    active: displayTarget(row.elite.active),
    passive: displayTarget(row.elite.passive),
  })),
  strategyTips: [
    ["Break the line", "A Screamer can fly four hexes and dive through a target and two more hexes behind it. Offset the next hero from the likely target."],
    ["Choose an Overkill", "Overkilling a Pink Horror prevents two Blue Horrors from appearing. Save a strong single hit for a wounded Pink Horror if you can."],
    ["Cover the time ghost", "A Scarab Occult Terminator leaves a ghost where it started moving. Step onto that tile before the finishing attack or it can return at full health once, even after Overkill."],
  ] as Array<[string, string]>,
};

const targetsFor = (terminusName: string) => {
  const recommendation = recommendationByName[terminusName];
  return {
    characterId: recommendation.characterId,
    rankTargets: { normal: recommendation.normal.rankId, elite: recommendation.elite.rankId },
    abilityTargets: {
      iconName: terminusName,
      active: {
        normal: displayTarget(recommendation.normal.active),
        elite: displayTarget(recommendation.elite.active),
      },
      passive: {
        normal: displayTarget(recommendation.normal.passive),
        elite: displayTarget(recommendation.elite.passive),
      },
    },
  };
};

export const requiredHeroContent: HeroGuide[] = [
  {
    heading: "Calandis",
    role: "A long shot and a way out",
    ...targetsFor("Calandis"),
    paragraphs: ["Her normal shot reaches three hexes. If a Screamer is about to move into range, holding fire lets her use Overwatch. Fire and Reposition can pull her back after a shot."],
    callout: "Use her on Horrors or Screamers while Eldryon handles the Rubric Marines.",
  },
  {
    heading: "Aethana",
    role: "Piercing attacks and stronger allies",
    ...targetsFor("Aethana"),
    paragraphs: ["Her five-hex flight lets her land on a time ghost or beside a Marine. Check the reach of every enemy at the landing spot."],
    callout: "Leave her within two hexes of Calandis when you want a stronger shot.",
  },
  {
    heading: "Eldryon",
    role: "First badge choice for team damage",
    ...targetsFor("Eldy"),
    paragraphs: ["Count exactly two hexes to the enemy before your other heroes attack. Doom improves their damage there. Eldryon’s own Psychic attack is useful against armour."],
    callout: "If he has to expose himself to reach the right hex, bring the enemy closer first.",
    featured: true,
  },
];

export const supportingHeroes: HeroGuide[] = [
  {
    characterId: "eldarMauganRa",
    heading: "Maugan Ra",
    heroName: "Maugan Ra",
    role: "Another three-hex shot",
    paragraphs: ["Leave him still if you already have a target. His attacks improve when stationary and his active can hit neighbouring enemies within range."],
    callout: "Try him against groups of Horrors where the trio needs extra attacks.",
    featured: true,
  },
  {
    characterId: "eldarLhykhis",
    heading: "Lhykhis",
    heroName: "Lhykhis",
    role: "Set up a focused attack",
    paragraphs: ["A normal ranged hit marks a target so later hits in a single allied attack deal more damage. Follow up with Aethana or Maugan Ra."],
    callout: "Use Empyric Ambush after the first round only if she can survive beside the target.",
  },
  {
    characterId: "eldarJainZar",
    heading: "Jain Zar",
    heroName: "Jain Zar",
    role: "Keep nearby melee enemies in check",
    paragraphs: ["Her presence weakens melee attacks by adjacent enemies. Throw Silent Death through a connected group when several Screamers close in."],
    callout: "Use her instead of an extra shooter when melee attacks are costing you a medal.",
  },
];

export const difficultStageGroups = [
  {
    id: "difficult-normal-stages",
    modeId: "normal",
    title: "Normal",
    stages: [
      {
        number: 57,
        title: "Seven Screamers",
        why: "Four heroes can deploy. A straight line gives a Screamer targets beyond the first hero it reaches.",
        strategy: [
          "Fan out and let the nearest Screamer move into Calandis’s Overwatch. Check the two tiles behind her first.",
          "Place Eldryon two hexes from the closest survivor and finish it with Aethana. Use Jain Zar if you need a fourth hero to handle melee.",
        ],
        closing: "If you came here for Metal Joints, switch to Octarius 6 or Fall of Cadia 26. This battle drops Tainted Text.",
      },
      {
        number: 61,
        title: "Four Screamers and four Horrors",
        why: "Spending every attack on Pink Horrors can fill the approach with Blue Horrors while the Screamers close.",
        strategy: [
          "Check the first dive line. Use Calandis on the nearest Screamer and place Eldryon two hexes from the next threat.",
          "Finish one Pink Horror at a time. Save a heavy hit for Overkill when possible.",
        ],
        closing: "If you keep losing a hero to the second dive, offset their starting hex.",
      },
      {
        number: 63,
        title: "Five Rubric Marines",
        why: "All Is Dust treats attacks with 35% pierce or less as 1% pierce. Calandis’s Energy shot falls below that threshold.",
        strategy: [
          "Give Eldryon a Psychic shot from two hexes away. Move Aethana beside the same target for Piercing damage.",
          "Keep Calandis out of the Marines’ two-hex firing range. Use her to finish a wounded enemy if the shot is safe.",
        ],
        closing: "Finish a single Marine before starting another. This battle offers Flawless Terran Gems.",
      },
      {
        number: 65,
        title: "Four slots against four Screamers",
        why: "A fourth hero helps with the divers but can also give them a second target behind Aethana.",
        strategy: [
          "Keep a gap to the side of the first target. Take the closest Screamer with Calandis or Maugan Ra if available.",
          "Move Eldryon into position for the nearest of the two Marines. Bring Aethana in only after checking the next dive.",
        ],
        closing: "A fragile fourth hero can sit out if you are chasing three medals.",
      },
      {
        number: 66,
        title: "Nine Pink Horrors",
        why: "Each ordinary kill can leave two Blue Horrors in adjacent hexes.",
        strategy: [
          "Work from the outside of the group. Put a wounded Horror exactly two hexes from Eldryon before Calandis shoots.",
          "Use a stronger hit for Overkill. If the target splits, clear the two Blues before opening another fight.",
        ],
        closing: "When the group is small enough to manage, keep the weakest hero out of the final exchanges.",
      },
      {
        number: 67,
        title: "Which enemy gets which attack?",
        why: "Four Rubric Marines resist Calandis’s shot. Four Pink Horrors can split if you finish them too gently.",
        strategy: [
          "Use Calandis on a wounded Horror. Have Eldryon take a Psychic shot at a Marine and set up Doom for Aethana.",
          "Keep the flyers near the rest of the team so they can help if a Horror splits.",
        ],
        closing: "If the Marines are the last enemies standing, check Doom’s exact distance before spending badges.",
      },
      {
        number: 72,
        title: "Two Marines guarding four Horrors",
        why: "A dive into the middle can leave Aethana surrounded when a Pink Horror splits.",
        strategy: [
          "Choose a Marine at the edge and land on the side closest to your team. Hit it with Eldryon from two hexes first.",
          "Hold Calandis’s shot until a Horror is weak enough for a possible Overkill. Move her back with Fire and Reposition.",
        ],
        closing: "Three medals open a repeatable chance at Scaly Skin.",
      },
      {
        number: 75,
        title: "Ahriman with Toth",
        why: "Ahriman spreads Doombolt across enemies within two hexes. Fire adds hits. Toth can return to his old position.",
        strategy: [
          "Move off burning tiles and give Calandis a three-hex shot. Let Eldryon and Aethana concentrate on an exposed Rubric Marine.",
          "If you can reach Ahriman together, finish him before a normal ranged kill refreshes Doombolt. Cover Toth’s ghost before finishing him.",
        ],
        closing: "Ahriman is the shard reward. For Toth, return to Normal 15 or try Elite 8.",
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
        title: "Toth, two Terminators and nine Screamers",
        why: "A clear path to Toth can be a trap if several Screamers can dive through the same line.",
        strategy: [
          "Stagger your heroes and let the first group come within range. Keep Aethana available to cover a ghost.",
          "Toth and the two Scarab Occult Terminators each leave their own ghost when they move. Clear one ghost and finish its owner before changing targets.",
        ],
        closing: "If you came for Toth shards, Normal 15 remains an option while you build this team.",
      },
      {
        number: 18,
        title: "The trio faces Cadians",
        why: "Three Vox-casters can call in extra Guardsmen and mark the ground for air strikes.",
        strategy: [
          "Give Calandis a shot at a Vox-caster. Let Aethana reach another only if the landing spot is safe.",
          "Move away from red smoke and the adjacent tiles before the missiles land. Deal with the Vox-casters before chasing the new Guardsmen.",
        ],
        closing: "Once the calls stop, keep the trio alive to raid for Integrated Bolt Feeders.",
      },
      {
        number: 26,
        title: "One time ghost and no support",
        why: "Two Screamers can reach the trio while three Pink Horrors threaten to split.",
        strategy: [
          "Deal with the first dive. Keep the other two heroes out of the line behind the target.",
          "Wait for the Terminator to move. Put Aethana on its time ghost before Eldryon attacks from two hexes.",
        ],
        closing: "An Overkill helps on a Pink Horror. It cannot stop this Terminator’s return.",
      },
      {
        number: 29,
        title: "Two Screamers before four Horrors",
        why: "Only the trio fits. Four Pink Horrors can turn into eight more enemies if they all split.",
        strategy: [
          "Cover the first Screamer with Calandis. Offset Eldryon so the diving attack cannot continue through him.",
          "Once the two flyers are down, set Doom on one Horror at a time. Use your strongest single hit to finish each one.",
        ],
        closing: "If a split still happens, clear the Blues before flying farther forward.",
      },
      {
        number: 30,
        title: "Two time ghosts and a crowded approach",
        why: "Two Terminators can each return at full health. Extra rank alone cannot prevent that.",
        strategy: [
          "Check the tile one Terminator left when it moved. Occupy that ghost with Aethana if the landing is safe.",
          "Use Eldryon’s Psychic attack on that Terminator. Keep Calandis on the Screamers and Horrors, then repeat the ghost check on the second Terminator.",
        ],
        closing: "The third medal gives one Thaumachus shard. For repeatable shards use Normal 60 or Elite 32.",
      },
      {
        number: 36,
        title: "The trio against five armoured enemies",
        why: "Three Rubric Marines blunt low-pierce hits. Two Terminators can each revive once.",
        strategy: [
          "Pick one Terminator and keep Aethana ready for its ghost. Fire from two hexes with Eldryon once that tile is occupied.",
          "Use Calandis to cover an exposed ghost with Fire and Reposition if Aethana has to finish a Marine.",
        ],
        closing: "If the trio can finish a Terminator in one life, move on to the second before adding more gear.",
      },
      {
        number: 39,
        title: "Six diving Screamers",
        why: "Three Marines can keep firing while the Screamers attack through the front of your team.",
        strategy: [
          "Spread the firing line and let Calandis cover the nearest approach. Add Maugan Ra for a second long shot or Jain Zar to weaken nearby melee enemies.",
          "Keep Eldryon and Aethana together on one Marine once the first divers are gone.",
        ],
        closing: "If two heroes fall to the same attack, change the line behind the first target.",
      },
      {
        number: 40,
        title: "Ahriman, Toth and two Terminators",
        why: "Three enemies can return to their own time ghosts. Ahriman can gain extra Doombolt hits from burning hexes.",
        strategy: [
          "Pick an outside Marine to open a route. Sit three hexes away with Calandis and move another hero off burning ground before the enemy turn.",
          "Commit to Ahriman when the team can reach him together. Cover one ghost at a time before finishing Toth and the Terminators.",
        ],
        closing: "Keep your weakest hero clear of the last shots. Three medals unlock the Elite Ahriman farm.",
      },
    ],
  },
];

export const bossContent = [
  {
    characterId: "thousTerminator",
    heading: "Toth",
    appearances: ["Normal 15", "Elite 8"],
    paragraphs: [
      "When Toth moves, his time ghost remains on the tile he left. Occupy it before the finishing blow to stop a revival, even after Overkill.",
      "On Elite, check the two Terminators’ ghosts separately. Normal 15 is the earlier farm if you need Toth for the Mirror.",
    ],
  },
  {
    characterId: "thousInfernalMaster",
    heading: "Abraxas",
    appearances: ["Normal 30", "Elite 16"],
    paragraphs: [
      "His Pink Horror can lead to Screamers whenever an enemy takes Psychic Damage during that turn. Crowd his empty adjacent hexes if you can do it safely.",
      "Normal includes two Rubric Marines. Elite has five Screamers already on the field, so check their dive lines first.",
    ],
  },
  {
    characterId: "thousTzaangor",
    heading: "Yazaghor",
    appearances: ["Normal 45", "Elite 24"],
    paragraphs: [
      "He needs an enemy in range to swap with a friendly Psyker. He attacks before swapping. Watch the Pink Horrors as possible landing spots.",
      "Normal starts with two Screamers. In Elite, watch for a Terminator’s time ghost instead.",
    ],
  },
  {
    characterId: "thousSorcerer",
    heading: "Thaumachus",
    appearances: ["Normal 60", "Elite 32"],
    paragraphs: [
      "He can force a nearby hero to attack an ally. Keep the strongest attacker outside his two-hex reach until you can close safely.",
      "He can also shield a nearby ally. If the shield lands on a Marine, look for an exposed Horror or attack Thaumachus directly.",
    ],
  },
  {
    characterId: "thousAhriman",
    heading: "Ahriman",
    appearances: ["Normal 75", "Elite 40"],
    paragraphs: [
      "Doombolt divides its hits among enemies within two hexes. Every burning hex adds a hit, up to nine total. A kill with his ordinary ranged shot can refresh it.",
      "Both versions include Toth and six Rubric Marines. Elite adds two Terminators. Keep a hero near the tile each one leaves behind.",
    ],
  },
];
