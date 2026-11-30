// Event-specific editorial tiers; independent of HeroDatabase scores.
export type SurvivalTier = 'S' | 'A' | 'B' | 'C';
export interface SurvivalPick {
  id: string;
  tier: SurvivalTier;
  role: string;
  note: string;
  detail?: string;
}

export const tiers: { tier: SurvivalTier; title: string; description: string }[] = [
  {
    "tier": "S",
    "title": "Build the team around them",
    "description": "The first heroes I would build this team around."
  },
  {
    "tier": "A",
    "title": "Strong with the right job",
    "description": "Give each one a clear job and the support to do it."
  },
  {
    "tier": "B",
    "title": "Useful alternatives",
    "description": "Options for a specific job, or a roster where they are already stronger."
  },
  {
    "tier": "C",
    "title": "Lower priority for this event",
    "description": "Fallbacks for a limited roster. Do not rush their upgrades for this event."
  }
];

export const picks: SurvivalPick[] = [
  {
    "id": "admecMarshall",
    "tier": "S",
    "role": "Mechanical carry & repeat summons",
    "note": "Start with Tan. Actus gives him extra attacks, and he keeps replacing Skitarii as the rarity cap rises.",
    "detail": "Give him hits, Health and Armour if he is your main carry. Keep Actus close enough to repair him, with an enemy in Tan’s range. Fresh Skitarii take attacks for the team and help set up Exitor-Rho’s follow-ups. They buy time even when their own damage falls behind."
  },
  {
    "id": "custoBladeChampion",
    "tier": "S",
    "role": "Melee wave clear",
    "note": "Kariyan thrives when enemies bunch up. Give him melee hits and save his active for the wave you need to break.",
    "detail": "Repair him with Actus before his normal action when he has an enemy beside him. That gets another attack out of him before he moves. His active grows with the number of turns in which he attacked, so an extra attack in the same turn does not add another stack."
  },
  {
    "id": "astraDreir",
    "tier": "S",
    "role": "Repeat Death Rider deployment",
    "note": "Death Riders take hits that would otherwise land on your characters. Dreir’s self-healing helps him stay in the fight.",
    "detail": "Give him an active refresh when you need another batch of riders. If a rarity increase is close, clear that wave first so the new summons arrive at the higher cap. Leave them room to deploy."
  },
  {
    "id": "adeptRetributor",
    "tier": "A",
    "role": "Ranged multi-kills & fire control",
    "note": "Bring her to clear enemies from the raised walkways. Keep your own units out of the blast.",
    "detail": "She can do S-tier work when you build the team around her, but fire and a crowded field of summons are an awkward mix. Attack late in the turn to build Act of Faith, and check the firing line before Actus triggers another shot."
  },
  {
    "id": "custoKyrus",
    "tier": "A",
    "role": "Strategic Point defender",
    "note": "Put her on a Strategic Point and let retaliation punish enemies that attack her.",
    "detail": "The southwest point gives her a clear job. She needs enough damage and protection to turn those return shots into kills, which means fewer upgrades for Tan or Kariyan. An adjacent enemy reduces her retaliation range to 1; watch for ranged attackers once she is tied up in melee."
  },
  {
    "id": "admecRuststalker",
    "tier": "A",
    "role": "Mechanical follow-up kills",
    "note": "Rho can work through a packed wave when Mechanical allies keep triggering his follow-ups.",
    "detail": "Keep him beside the enemies your Mechanical units will attack. Give him melee hits and protect him from concentrated fire. Tan’s summons and Vynn’s E-COGs help this team work; without that support, Rho is a much harder pick to justify."
  },
  {
    "id": "votanIronmaster",
    "tier": "A",
    "role": "Repairs & E-COG support",
    "note": "Vynn repairs the team and adds E-COGs. Hold both points and he can repair living allies too.",
    "detail": "He fits well beside Tan and Rho, where the extra Mechanical bodies help. His relic adds a useful self-heal in later waves, but the basic repair-and-summon job does not require it. Remember that Vynn’s repairs do not trigger attacks: that is Actus’s passive."
  },
  {
    "id": "custoVexilusPraetor",
    "tier": "A",
    "role": "Armour support & repeat control",
    "note": "Keep him near the group for Armour support. His reusable active can hit and stun two enemies while protecting him from return damage.",
    "detail": "Use the active to stop a dangerous pair from attacking, then keep your other heroes close enough to benefit from his support. He can earn his place without taking the damage pickups your main killers need."
  },
  {
    "id": "adeptHospitaller",
    "tier": "A",
    "role": "Living-team healing & recovery",
    "note": "Bring Isabella if keeping your living heroes alive is the problem, especially when you lose a point.",
    "detail": "Actus already covers a lot of healing while both points are yours. Isabella gives you more room for mistakes when that repair effect drops. If Actus is keeping everyone healthy, use the slot for another attacker instead."
  },
  {
    "id": "ultraCalgar",
    "tier": "A",
    "role": "Nearby damage support",
    "note": "Calgar’s damage buff is easy to use on a small map. Keep your attackers close enough to benefit.",
    "detail": "He is a sensible option if you already have him built. The event’s more specialised supports may fit your team better, so I would not rush his upgrades just for this Survival."
  },
  {
    "id": "ultraInceptorSgt",
    "tier": "B",
    "role": "Summons & active refresh",
    "note": "An alternative to Dreir when you need bodies on the board. His summons can absorb attacks, but weak summons also clog the small map without clearing much."
  },
  {
    "id": "ultraTitus",
    "tier": "B",
    "role": "Conditional melee fighter",
    "note": "Keep him away from exposed firing lanes. His melee damage can help, but ranged kills can leave him unable to revive."
  },
  {
    "id": "ultraApothecary",
    "tier": "B",
    "role": "Backup healer",
    "note": "A useful backup healer if yours is already built. Bring him when you need the healing, rather than automatically filling a second healer slot."
  },
  {
    "id": "admecDestroyer",
    "tier": "B",
    "role": "Ranged answer to armoured enemies",
    "note": "Give him a damage pickup to help remove late armoured targets, particularly Death Guard and Black Legion. A useful fifth pick for the Mechanical team."
  },
  {
    "id": "admecDominus",
    "tier": "B",
    "role": "Additional repairs",
    "note": "Another repairer if the team needs one. Actus and Vynn usually give you more reason to spend the slot on them first."
  },
  {
    "id": "astraYarrick",
    "tier": "B",
    "role": "Alternative summoner",
    "note": "A backup summoner if he is already one of your stronger heroes. Tan and Dreir are my first choices for this job."
  },
  {
    "id": "custoTrajann",
    "tier": "B",
    "role": "Alternative if already built",
    "note": "Use him if he is well ahead of your other options. At similar investment, I would fill the starting team from the higher tiers."
  },
  {
    "id": "adeptCelestine",
    "tier": "B",
    "role": "Mobile fighter; relic-dependent upside",
    "note": "Her early summons can fall behind as the caps rise. Her relic gives her more to offer later, but that is an extra investment to account for."
  },
  {
    "id": "ultraTigurius",
    "tier": "B",
    "role": "Alternative if already built",
    "note": "A workable roster option if yours is strong. I would still build the team around the higher-tier picks first."
  },
  {
    "id": "custoAtlacoya",
    "tier": "B",
    "role": "Alternative if already built",
    "note": "Bring her if she is one of your better-built eligible heroes. She is not a priority upgrade for this event."
  },
  {
    "id": "astarLysander",
    "tier": "B",
    "role": "Alternative if already built",
    "note": "An option for an account that already has him built. He does not displace the core picks at comparable investment."
  },
  {
    "id": "votanBeserk",
    "tier": "B",
    "role": "Alternative if already built",
    "note": "Use him if your roster favours him, but Kariyan gets first claim on the melee power-ups."
  },
  {
    "id": "votanMemnyr",
    "tier": "B",
    "role": "Single-summon option",
    "note": "The Ironkin helps early, then falls behind the rising caps. Its attacks can also take a kill you wanted to use for Rho’s next move."
  },
  {
    "id": "votanUthar",
    "tier": "B",
    "role": "Alternative if already built",
    "note": "An already-built Ûthar can fill a slot. I would not hurry his upgrades for this event alone."
  },
  {
    "id": "astraOrdnance",
    "tier": "B",
    "role": "Ranged alternative",
    "note": "A ranged alternative if he is already strong. I prefer Vindicta for repeated group clears or Sy-gex in the Mechanical team."
  },
  {
    "id": "adeptMorvenn",
    "tier": "C",
    "role": "Lower event priority",
    "note": "Low priority here. Use her if she is much stronger than your other eligible options."
  },
  {
    "id": "adeptCanoness",
    "tier": "C",
    "role": "Lower event priority",
    "note": "Her value elsewhere does not make her a priority for this Survival. Spend the event’s upgrades on your main carry."
  },
  {
    "id": "astraCreed",
    "tier": "C",
    "role": "Lower event priority",
    "note": "Tan and Dreir are better places to start when you want summons. Bring Creed only if your roster makes the choice for you."
  },
  {
    "id": "astraPrimarisPsy",
    "tier": "C",
    "role": "Lower event priority",
    "note": "A spare body for a limited roster. I would use the higher-tier options at similar investment."
  },
  {
    "id": "ultraEliminatorSgt",
    "tier": "C",
    "role": "Lower event priority",
    "note": "Repeat summons and multi-kills are more useful here. Keep him as a fallback."
  },
  {
    "id": "astraBullgryn",
    "tier": "C",
    "role": "Lower event priority",
    "note": "Usable if he is already one of your strongest eligible heroes, but not someone I would build for this event."
  },
  {
    "id": "astarCyrus",
    "tier": "C",
    "role": "Reward hero, not featured hero",
    "note": "You earn his shards from the crates, but that does not make him a priority teammate. Actus is the featured hero."
  },
  {
    "id": "votanChampion",
    "tier": "C",
    "role": "Lower event priority",
    "note": "Being in the event’s requisition pool does not make her a strong Survival pick. Choose a higher-tier option if you have one built."
  },
  {
    "id": "astarEradicator",
    "tier": "C",
    "role": "Lower event priority",
    "note": "A fallback for a small roster. Give the main pickups to the hero carrying your run."
  }
];

export const teams = [
  {
    "title": "Mixed wave-clear team",
    "ids": [
      "admecManipulus",
      "admecMarshall",
      "custoBladeChampion",
      "adeptRetributor",
      "astraDreir"
    ],
    "copy": "Tan and Dreir supply summons, Kariyan clears clustered enemies, and Vindicta shoots down the raised walkways. Keep her fire away from your own units. Swap a damage slot for Isabella if losing a point leaves the living team short of healing."
  },
  {
    "title": "Mechanical team",
    "ids": [
      "admecManipulus",
      "admecMarshall",
      "admecRuststalker",
      "votanIronmaster",
      "admecDestroyer"
    ],
    "copy": "Give Tan Health, Armour and hits; Rho takes melee hits, and Sy-gex can use damage. Keep Rho beside the enemies your Mechanical units attack. Vynn’s repairs add E-COGs to help hold the board. Positioning matters: a misplaced Rho gets very little done."
  }
];

export const powerUps: { name: string; icon: 'power-hits' | 'power-melee-hits' | 'power-damage' | 'power-health' | 'power-armour' | 'power-reactivate'; effect: string; priority1: string; priority2: string }[] = [
  { name: '+2 hits', icon: 'power-hits', effect: '+2 hits', priority1: 'admecMarshall', priority2: 'custoKyrus' },
  { name: '+4 melee hits', icon: 'power-melee-hits', effect: '+4 melee hits', priority1: 'custoBladeChampion', priority2: 'admecRuststalker' },
  { name: 'Damage', icon: 'power-damage', effect: '+100% Damage', priority1: 'admecMarshall', priority2: 'admecDestroyer' },
  { name: 'Health', icon: 'power-health', effect: '+200% of max Health', priority1: 'admecMarshall', priority2: 'custoKyrus' },
  { name: 'Armour', icon: 'power-armour', effect: 'Armour equal to 100% of max Health', priority1: 'admecMarshall', priority2: 'custoBladeChampion' },
  { name: 'Reactivate ability', icon: 'power-reactivate', effect: 'Use a spent active again', priority1: 'astraDreir', priority2: 'admecManipulus' },
];

export const waveNotes: Record<number, string> = {
  "6": "First XP checkpoint: 5 Epic books. Clear the remaining enemies before they pile up behind the next wave.",
  "7": "First character enemy. Finish this wave to raise the cap to Epic.",
  "9": "Maladus and Rotbone arrive together. Remove the healer before the wave becomes harder to shift.",
  "11": "3 Legendary books. Clear the Aeldari, then use the new hits and active refresh for the next stretch.",
  "13": "1 Mythic book. Prioritise Snotflogga and the Grot Tanks before summons and ranged fire take over.",
  "14": "The cap rises to Mythic only after this Necron wave is cleared. This is separate from the book at wave 13.",
  "17": "Watch Re’vas and Sho’syl. You gain another active refresh and an Electro-priest after the clear.",
  "19": "Four World Eater characters on a small map. Prepare your important actives before this wave arrives.",
  "16": "The clone wave copies your fighters at 80% Health, without their power-ups.",
  "20": "Six Necron Warriors and six Ophydian Destroyers. Reaching this wave is already a strong run; the final clear is a separate challenge."
};
