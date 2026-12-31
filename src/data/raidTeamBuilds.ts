import icons from './heroes/profile-icons.json';
import { getReplayIconPath } from '../lib/replayLibrary';
import type { TeamName } from '../lib/raidTeams';

// Advice is specific to the team. A shared hero can have different targets and jobs.
const skill = icons.abilities;
export type HeroAdvice = {
  role: string;
  abilities: { icon: { src: string }; name: string; target?: string }[];
  tip: string;
};
export type TeamBuild = {
  lead: string;
  description: string;
  advice: Record<string, HeroAdvice>;
  upgrades?: {
    steps: { label: string; text: string }[];
    relics: { ability: string; wearers: [string, ...string[]]; tip: string }[];
  };
  machine?: { token: 'Reanimator' | 'Zkar'; role: string; tip: string };
  intro: string;
  example: string;
  sequence: { name: string; action: string; icon: string }[];
  summary: string;
  notes: { label?: string; text: string }[];
} & ({ video: string; watch: string } | { video?: never; watch?: never });

export const teamBuilds: Record<TeamName, TeamBuild> = {
  Laviscus: {
    lead: 'Use Kariyan’s Piercing hit to build Outrage. Swing last with Laviscus.',
    description: 'Build your Tacticus Laviscus raid team. Learn how Laviscus, Kariyan and Trajann work together, choose two flex heroes and set up the final turn.',
    advice: {
      Lav: {
        role: 'Turns each ally’s hardest hit into one huge finishing blow.',
        abilities: [{ icon:skill.RefusalToBeOutdone, name:'Refusal to be Outdone', target:'Passive 36' }],
        tip: 'Get Laviscus next to the boss before your allies attack. Only the biggest non-Psychic hit from each ally builds Outrage. At level 36 his passive adds 120% of Outrage to his Damage. Higher levels improve the crit bonus, so you can save your Chaos badges here.',
      },
      Kari: {
        role: 'His Piercing follow-up feeds Laviscus and hits hard on its own.',
        abilities: [
          { icon:skill.MartialInspiration, name:'Martial Inspiration', target:'Active 60' },
          { icon:skill.LegacyOfCombat, name:'Legacy of Combat', target:'Passive 60' },
        ],
        tip: 'Legacy of Combat gives Kariyan a heavy Piercing hit after his first attack against an adjacent Big Target. Martial Inspiration boosts it for every turn he’s attacked. Aim for 36 on both abilities first, then keep raising them together.',
      },
      Traj: {
        role: 'Gives Kariyan two more hits on that Piercing attack.',
        abilities: [{ icon:skill.LegendaryCommander, name:'Legendary Commander', target:'Passive 60' }],
        tip: 'Put Trajann next to the boss and fire an active from an adjacent hex. Each hero gets extra hits on their first non-normal attack. Legendary Commander adds the second extra hit at level 27. Keep going for the damage bonus.',
      },
      Boss: {
        role: 'Gives Laviscus a second swing with the full Outrage bonus.',
        abilities: [{ icon:skill.Waaagh, name:'Waaagh!' }],
        tip: 'Already built Boss for Octarius? Bring him along. He needs to be next to Laviscus when he calls Waaagh! The extra hit works on normal melee attacks, so standing beside Kariyan won’t boost his Piercing follow-up.',
      },
      Aesoth: {
        role: 'Boosts Kariyan’s follow-up, so Laviscus gets more Outrage.',
        abilities: [{ icon:skill.StandVigil, name:'Stand Vigil' }],
        tip: 'Invest in Stand Vigil first. Keep Kariyan beside Aesoth for the damage bonus on non-normal attacks. When a Custodes hero uses an active, the banner reaches two hexes for one round.',
      },
      Vit: {
        role: 'Marks the boss for an extra hit.',
        abilities: [{ icon:skill.MasterAnnihilator, name:'Master Annihilator' }],
        tip: 'Use a normal attack to mark the boss. Your team gets an extra hit on non-Psychic attacks until Vitruvius dies or attacks a different target with a normal attack. Raise his passive to increase the damage cap on that hit.',
      },
      Dante: {
        role: 'Boosts Kariyan and Khârn in melee.',
        abilities: [{ icon:skill.LordOfTheHost, name:'Lord of the Host' }],
        tip: 'Keep Dante within two hexes of Kariyan or Khârn. Both have Rapid Assault, so both get his melee damage bonus. At half health or less, they also get an extra melee hit.',
      },
      Atla: {
        role: 'Makes Psyker bosses take more damage.',
        abilities: [{ icon:skill.DaughterOfTheAbyss, name:'Daughter of the Abyss' }],
        tip: 'Keep Atlacoya within two hexes of the Psyker. Her passive helps everyone hitting the boss. Save her active until late in the fight. Every friendly active used before hers adds damage.',
      },
      Kharn: {
        role: 'Opens with a big Piercing hit of his own.',
        abilities: [{ icon:skill.KillMaimBurn, name:'Kill! Maim! Burn!' }],
        tip: 'Use Khârn’s active after Kariyan’s. The first strike can add a lot of Outrage. Keep an eye on him after he kills a summon. If no enemy is in reach, his automatic attack can hit an ally.',
      },
      Helb: {
        role: 'Adds melee damage against Psykers.',
        abilities: [{ icon:skill.DestroyTheWitch, name:'Destroy the Witch' }],
        tip: 'Put Helbrecht beside your melee attackers to boost their hits against a Psyker. Use Crusade of Wrath on the penultimate turn to cover the last two rounds and leave Kariyan free to open the final turn.',
      },
    },
    intro: 'Get the core three next to the boss. Open your big turn with Kariyan’s active and save Laviscus’s normal attack for last.',
    example: 'Turn 6 on Szarekh',
    sequence: [
      { name: 'Kariyan', action: 'Active', icon: skill.MartialInspiration.src },
      { name: 'Laviscus', action: 'Active', icon: skill.EuphoricStrikes.src },
      { name: 'Boss', action: 'Waaagh!', icon: skill.Waaagh.src },
      { name: 'Allies', action: 'Attack', icon: getReplayIconPath('heroes','Traj') },
      { name: 'Laviscus', action: 'Normal hit', icon: getReplayIconPath('heroes','Lav') },
    ],
    summary: 'How to set up the final turn',
    notes: [
      { label: 'Turns 1–3.', text: 'Attack every turn with Kariyan. Even hitting a summon builds Martial Inspiration. Use it on turn 3 so it’s ready again on turn 6.' },
      { label: 'Turns 4–5.', text: 'Use Trajann’s active on turn 4 and Aesoth’s on turn 5. End turn 5 with Boss next to Laviscus.' },
      { label: 'Turn 6.', text: 'Open with Martial Inspiration so Trajann’s extra hits go to Kariyan’s Piercing follow-up. Another active first can give them to the weaker opening strikes.' },
      { text: 'Use Euphoric Strikes just before Waaagh! to give Boss a better chance to crit. Laviscus can still attack. Let the others build up his Outrage, then take the final swing.' },
    ],
  },
  Battlesuits: {
    lead: 'Get Re’vas into melee. Farsight gives her a follow-up shot, and Actus lets her do it all again.',
    description: 'Build your Tacticus Battlesuits raid team around Re’vas, Farsight and Lhykhis. Learn where to stand, when to repair and which two flex heroes to bring for each boss.',
    advice: {
      Revas: {
        role: 'Hits nine times in melee and nine more with Farsight nearby.',
        abilities: [
          { icon: skill.CyclicIonBlaster, name: 'Cyclic Ion Blaster', target: 'Passive 60' },
          { icon: skill.EarlyWarningOverride, name: 'Early Warning Override', target: 'Active 60' },
        ],
        tip: 'Raise Cyclic Ion Blaster first. It adds three Particle hits to every attack, even in melee. Those hits deal extra damage against a Mechanical boss or one with a Markerlight. Level her active later for stronger Overwatch and Shield Drones.',
      },
      Farsight: {
        role: 'Lets Re’vas shoot after melee and boosts the shot.',
        abilities: [
          { icon: skill.WayOfTheShortBlade, name: 'Way of the Short Blade', target: 'Passive 60' },
          { icon: skill.ExemplarOfTheMontka, name: 'Exemplar of the Mont’ka', target: 'Active 60' },
        ],
        tip: 'Stay within two hexes of Re’vas. When an ally is next to the boss, Way of the Short Blade also helps nearby shooters punch through armour. Use Mont’ka before the team attacks. It boosts both halves of Re’vas’s attack and Farsight still gets to act.',
      },
      Lhykis: {
        role: 'Makes each hit in Re’vas’s attack stronger than the last.',
        abilities: [{ icon: skill.WhisperingWeb, name: 'Whispering Web', target: 'Passive 60' }],
        tip: 'Open with a normal ranged attack on the boss to apply Whispering Web. The damage builds with each hit, then starts over on the next attack. Keep Lhykhis alive and use melee on summons. A normal shot at another enemy moves the web off the boss.',
      },
      Darkstrider: {
        role: 'Marks the boss for extra damage on Re’vas’s shots and Particle hits.',
        abilities: [{ icon: skill.StructuralAnalyser, name: 'Structural Analyser', target: 'Passive 60' }],
        tip: 'Shoot the boss before Re’vas attacks. The Markerlight lasts one round. Keep Re’vas within two hexes of Darkstrider for Structural Analyser. Lhykhis has to stand right next to him for the same ranged damage bonus.',
      },
      Actus: {
        role: 'Repairs Re’vas for another melee attack and follow-up shot.',
        abilities: [
          { icon: skill.GalvanicField, name: 'Galvanic Field', target: 'Passive 36' },
          { icon: skill.DefendTheDivineWork, name: 'Defend The Divine Work', target: 'Active 50' },
        ],
        tip: 'Leave a hex beside Re’vas for Actus. Repair her after she attacks, even at full health. Start Galvanic Field at 36. If Re’vas reaches its damage cap per hit, work toward 47. His active can repair several adjacent allies at once.',
      },
      Anu: {
        role: 'Replaces Actus on Magnus for another attack from Re’vas.',
        abilities: [{ icon: skill.MyWillBeDoneOverlord, name: 'My Will Be Done', target: 'Passive 36' }],
        tip: 'Start with My Will Be Done at 36. End Anuphet’s turn next to Re’vas. Keep other Mechanical allies out of the adjacent hexes or Farsight could take her extra attack. Save Resurrection Orb to bring back a fallen Mechanical hero.',
      },
      Aethana: {
        role: 'Replaces Darkstrider on Rogal Dorn to help Re’vas land crits.',
        abilities: [{ icon: skill.PathOfCommand, name: 'Path of Command' }],
        tip: 'Keep Re’vas within two hexes of Aethana for the damage and crit chance from Path of Command. Crits help get through Ablative Armour on turns when you can’t reach the rear of the tank. Build the other six heroes first.',
      },
    },
    intro: 'Put Whispering Web on the boss once. Refresh Markerlight each round, attack with Re’vas, then repair her with Actus.',
    example: 'Setting up the big turn on Ghazghkull',
    sequence: [
      { name: 'Lhykhis', action: 'Web', icon: skill.WhisperingWeb.src },
      { name: 'Farsight', action: 'Mont’ka', icon: skill.ExemplarOfTheMontka.src },
      { name: 'Darkstrider', action: 'Mark', icon: skill.StructuralAnalyser.src },
      { name: 'Re’vas', action: 'Melee', icon: getReplayIconPath('heroes','Revas') },
      { name: 'Actus', action: 'Repair', icon: skill.GalvanicField.src },
    ],
    summary: 'Where to stand and when to use Mont’ka',
    notes: [
      { label: 'Turn 1.', text: 'Give Lhykhis a clear shot at Ghazghkull. Aim for a high hex beside the boss for Re’vas, with room for Actus next to her. Keep Farsight and Darkstrider within two hexes of Re’vas.' },
      { label: 'Before the first hit.', text: 'Save Mont’ka for a turn when Re’vas can attack twice. If she started next to Ghazghkull, move Darkstrider beside her and use Fighting Retreat to restore her Ranged Specialist bonus.' },
      { label: 'Attack twice.', text: 'Make sure Ghazghkull has a Markerlight. Hit him in melee with Re’vas and watch for the follow-up shot. Repair her while she’s still beside him to repeat both attacks.' },
    ],
    video: '48gBqlc6lqg&t=30s',
    watch: 'Watch the M3 Ghazghkull opening',
  },
  AdMech: {
    lead: 'Get Exitor-Rho next to the boss. Every Mechanical ally that attacks it gives Rho another chance to strike.',
    description: 'Build your Tacticus AdMech raid team around Exitor-Rho and Tan Gi’da. Choose three partners, keep the Skitarii alive and learn when to switch to Conqueror.',
    upgrades: {
      steps: [
        { label: 'Start with Exitor-Rho.', text: 'Raise Optimised Gait first, then Chordclaw. For Riptide, add Anuphet to Rho and Tan Gi’da.' },
        { label: 'Take both support passives to 36.', text: 'Control Edict lets Tan field a fifth Skitarius. My Will Be Done lets Tan use 100% of his Damage on the extra attack, up to Anuphet’s ability cap.' },
        { label: 'Check which summons survive.', text: 'If they die before Tan can order another attack, raise Control Edict for the Skitarii, Resurrection Orb for the Warriors it summons or Ironkin Steeljack for Âmmuk’s summon.' },
        { label: 'Then boost Rho’s damage.', text: 'Raise the passives of the partners you use most. Start with Âmmuk and Trajann for Riptide. Invest in Vitruvius’s passive if you use him to mark the boss.' },
      ],
      relics: [
        {
          ability: 'PhasalSubjugator', wearers: ['Anu'],
          tip: 'Leave a hex free beside Anuphet. If you have no Necron Warriors, he summons one after moving or at the end of his turn if he stays put. Upgrade the relic to strengthen this Warrior. After My Will Be Done triggers, an adjacent Warrior that missed the first order can attack too. Keep the boss in range for another hit from Rho.',
        },
      ],
    },
    advice: {
      Rho: {
        role: 'Strikes when another Mechanical ally hits the boss beside him.',
        abilities: [
          { icon: skill.OptimizedGait, name: 'Optimised Gait', target: 'Passive 60' },
          { icon: skill.CordClaw, name: 'Chordclaw', target: 'Active 60' },
        ],
        tip: 'Claim a hex next to the boss before the summons crowd in. Raise Optimised Gait first. Save Chordclaw for two busy turns in a row. It adds two Direct hits to every further attack through the end of Rho’s next turn.',
      },
      Tan: {
        role: 'Summons Skitarii, then orders them to attack again.',
        abilities: [{ icon: skill.ControlEdict, name: 'Control Edict', target: 'Passive 36' }],
        tip: 'Control Edict lets you field a fifth Skitarius at 36. Keep raising it for tougher summons on Mythic. Use Protector to build the squad. Switch to Conqueror when the Mechanical summons beside Tan Gi’da can reach his target.',
      },
      Anu: {
        role: 'Gives Tan Gi’da another attack and another round of orders.',
        abilities: [
          { icon: skill.MyWillBeDoneOverlord, name: 'My Will Be Done', target: 'Passive 36' },
          { icon: skill.ResurrectionOrb, name: 'Resurrection Orb' },
        ],
        tip: 'End Anuphet’s turn beside Tan Gi’da. Keep Rho and other Mechanical heroes out of the adjacent hexes so they don’t take Tan’s extra attack. Raise Resurrection Orb to keep the Warriors from his active alive longer.',
      },
      Ammuk: {
        role: 'Boosts Rho’s melee hits when the boss stands still.',
        abilities: [
          { icon: skill.PredictiveGuidance, name: 'Predictive Guidance', target: 'Passive 60' },
          { icon: skill.IronkinSteeljack, name: 'Ironkin Steeljack' },
        ],
        tip: 'Keep Âmmuk within two hexes of the boss. If it moved last turn, his buff shifts from melee to ranged attacks. Raise his active to keep the Steeljack alive on Mythic. Leave it a hex beside Âmmuk where it can attack without moving.',
      },
      Traj: {
        role: 'Gives Rho extra hits on his first follow-up.',
        abilities: [{ icon: skill.LegendaryCommander, name: 'Legendary Commander', target: 'Passive 60' }],
        tip: 'Stand Trajann next to the boss. Use an active beside it before a Mechanical ally triggers Optimised Gait. Legendary Commander gives two extra hits at level 27. Keep upgrading for the damage bonus.',
      },
      Vit: {
        role: 'Marks the boss so Rho gets an extra hit on each follow-up.',
        abilities: [{ icon: skill.MasterAnnihilator, name: 'Master Annihilator' }],
        tip: 'Use a normal attack before Rho starts his follow-ups. Master Annihilator adds a hit to each non-Psychic attack. The Rogal Dorn lineup here is specific to L4 map 06. On Mythic, losing Skitarii early costs Rho those follow-ups.',
      },
      Actus: {
        role: 'Repairs Tan Gi’da to repeat his orders on Mortarion.',
        abilities: [{ icon: skill.GalvanicField, name: 'Galvanic Field' }],
        tip: 'Leave Actus a hex beside Tan Gi’da. Repair him after he attacks, even at full health. A second attack can summon another Skitarius in Protector or trigger nearby summons in Conqueror.',
      },
      Helb: {
        role: 'Boosts melee damage against Mortarion.',
        abilities: [{ icon: skill.DestroyTheWitch, name: 'Destroy the Witch' }],
        tip: 'Mortarion is a Psyker. Keep Helbrecht beside Rho for Destroy the Witch, then use Crusade of Wrath when Rho is ready for two turns of follow-up attacks.',
      },
      Aleph: {
        role: 'Adds two Scarab Swarms and repairs nearby Mechanical allies.',
        abilities: [{ icon: skill.ScarabHive, name: 'Scarab Hive' }],
        tip: 'Give Rho his spot beside Mortarion first. Leave two free hexes for Scarab Hive. Both swarms attack as soon as they appear, so each can trigger another strike from Rho.',
      },
    },
    machine: {
      token: 'Reanimator',
      role: 'Keeps Rho alive and gives marked summons another action.',
      tip: 'Start with Nanoscarab Repair Protocols on Rho. Protect Tan Gi’da if he’s taking damage, then mark a summon. Reanimation Beam repairs the marked units and lets the marked summons act again.',
    },
    intro: 'Build a squad in Protector. Once Rho is beside the boss and the Skitarii are in range, switch to Conqueror and repeat Tan Gi’da’s attack.',
    example: 'The attack chain on Riptide',
    sequence: [
      { name: 'Rho', action: 'Get close', icon: getReplayIconPath('heroes','Rho') },
      { name: 'Tan Gi’da', action: 'Switch', icon: skill.DoctrinaImperatives.src },
      { name: 'Skitarii', action: 'Attack', icon: skill.ControlEdict.src },
      { name: 'Anuphet', action: 'Repeat', icon: skill.MyWillBeDoneOverlord.src },
      { name: 'Rho', action: 'Follow up', icon: skill.OptimizedGait.src },
    ],
    summary: 'How to set up the chain and recover after a jump',
    notes: [
      { label: 'Before Riptide jumps.', text: 'Keep summoning in Protector while you close in. Look for a high hex where Rho can stand beside Riptide after it lands. Move Rho into place before spending your other attacks.' },
      { label: 'Once Riptide lands.', text: 'Keep the Skitarii beside Tan Gi’da. Switch to Conqueror and shoot Riptide. Each summon in range takes a shot, and Rho follows up after each attack. Finish Anuphet’s turn beside Tan to repeat the chain.' },
      { label: 'If the Skitarii die.', text: 'Switch back to Protector while there’s time to rebuild. If you have just one turn left, use the summons that can still hit the boss.' },
    ],
    video: 'pWz67KNChKs&t=1350s',
    watch: 'Watch the Riptide positioning',
  },
  Neuro: {
    lead: 'Infect the boss with Neurothrope. Build to 15 stacks, or 16 with Norn Crown, then give Neurothrope the last shot.',
    description: 'Build the five-hero Tacticus Neuro raid team. Learn how to stack Neuroparasite, position Z’Kar and use the same lineup against Avatar, Cawl, the Lion and Riptide.',
    upgrades: {
      steps: [
        { label: 'Take Neuroparasite to 36 first.', text: 'The cap goes from 14 stacks to 15. Keep raising it for more damage per stack.' },
        { label: 'Build Abaddon as your fifth hero.', text: 'His passive boosts Abraxas, Ahriman, Archimatos and Z’Kar within two hexes. Invest in the core five and Z’Kar before you build a substitute for one fight.' },
      ],
      relics: [
        {
          ability: 'NornCrown', wearers: ['Neuro'],
          tip: 'Norn Crown adds one stack to the cap, taking it to 16 at passive 36. Your other Psykers and summons in Synapse range deal extra damage to infected targets, even before you reach the cap.',
        },
        {
          ability: 'BookOfFate', wearers: ['Abrax', 'Archi'],
          tip: 'The holder’s normal attack lets an adjacent summon attack. With a book on each hero, land Z’Kar beside both of them with the boss in range. Shoot with Abraxas and Archimatos before summoning anything else. That gives Z’Kar two extra shots.',
        },
      ],
    },
    advice: {
      Neuro: {
        role: 'Hits harder with each stack of Neuroparasite.',
        abilities: [{ icon: skill.Neuroparasite, name: 'Neuroparasite', target: 'Passive 60' }],
        tip: 'Hit the boss first to infect it. At level 36 you can reach 15 stacks, or 16 with Norn Crown. On later turns, let the others build stacks before Neurothrope shoots. If the boss heals, you’ll need to infect it again.',
      },
      Abrax: {
        role: 'Adds Psychic hits to adjacent Chaos allies’ shots.',
        abilities: [{ icon: skill.InfernalPacts, name: 'Infernal Pacts', target: 'Passive 60' }],
        tip: 'Stand Abraxas beside your Chaos shooters. Infernal Pacts adds a Psychic hit to their normal ranged attacks and also works in melee for Daemons. Use Malefic Maelstrom when the new summons can attack without moving.',
      },
      Ahri: {
        role: 'Sets the boss’s hex on fire to boost Psychic damage.',
        abilities: [{ icon: skill.PsychicStalk, name: 'Psychic Stalk', target: 'Passive 36' }],
        tip: 'Use a normal ranged attack to light the hex. At level 36, Psychic Stalk gives Psychic and Flame attacks against enemies on fire a 33% damage bonus. Higher levels keep adding damage for Chaos units. If the boss moves off the fire, light the new hex.',
      },
      Archi: {
        role: 'Builds stacks at range and traps the boss with Bloodletters.',
        abilities: [{ icon: skill.Incursion, name: 'Daemonic Incursion' }],
        tip: 'Shoot from beside Abraxas while the team is building stacks. Save Daemonic Incursion until Z’Kar has room to land. Each Bloodletter needs a free hex beside its target, so check the space before using it.',
      },
      Abaddon: {
        role: 'Protects the opening and boosts nearby Chaos allies.',
        abilities: [{ icon: skill.FirstAmongTraitors, name: 'First Among Traitors', target: 'Passive 60' }],
        tip: 'Keep the Chaos heroes within two hexes of Abaddon. Each attack he makes builds their damage bonus. Use Drach’nyen early for the extra attacks, but check his health first. The active sets his health to a fixed value and can leave him worse off.',
      },
    },
    machine: {
      token: 'Zkar',
      role: 'Leave three hexes open beside a Psyker so Z’Kar can attack on arrival.',
      tip: 'Aether Stride costs one munition and is available from turn 2. Place Z’Kar next to a friendly Psyker with the boss in range. He can’t move after landing. Put Abraxas beside him for the extra Psychic hit from Infernal Pacts.',
    },
    intro: 'Apply Neuroparasite before your other Psykers fire. Psychic damage and attacks that would Suppress the boss build stacks. From turn 2, shoot with Neurothrope last.',
    example: 'Opening against M3 Riptide',
    sequence: [
      { name: 'Abaddon', action: 'Lead', icon: getReplayIconPath('heroes','Abaddon') },
      { name: 'Neuro', action: 'Infect', icon: skill.Neuroparasite.src },
      { name: 'Ahriman', action: 'Light fire', icon: skill.PsychicStalk.src },
      { name: 'Psykers', action: 'Stack', icon: skill.InfernalPacts.src },
      { name: 'Z’Kar', action: 'Turn 2', icon: getReplayIconPath('mow','Zkar') },
    ],
    summary: 'How to survive the opening and make room for Z’Kar',
    notes: [
      { label: 'Turn 1.', text: 'Let Abaddon take the first Overwatch shot. Hit Riptide with Neurothrope, then use Ahriman’s normal ranged attack. Clear the enemies threatening your Psykers before they can break up the formation.' },
      { label: 'Turn 2.', text: 'Check where Riptide can move. Leave three hexes for Z’Kar beside Abraxas or Archimatos. If either has Book of Fate, use their normal attack after Z’Kar lands. Save Bloodletters and Screamers until he’s in place.' },
      { label: 'Once the stacks are up.', text: 'Keep Riptide on a burning hex. Take the high ground with Neurothrope and use a normal ranged attack. Spirit Leech ignores elevation and can’t crit.' },
    ],
    video: 'dbnGdlMgY0U&t=60s',
    watch: 'Watch the M3 Riptide opening',
  },
};
