import data from '../data/campaigns/battles.json' with { type: 'json' };
import { characterReferences as characters } from './campaigns.ts';

export type Battle = {
  slots: number;
  enemies: Record<string, number | undefined>;
  boss?: string;
  shards?: string;
  required?: string[];
  cost?: number;
};
export type Reference = {
  name: string;
  alliance: string;
  trio: string[];
  optional: string[];
  normal: Battle[];
  elite: Battle[];
};
export const battles: Record<string, Reference> = data.campaigns;
export const names: Record<string, string> = {
  thousInfernalMaster: 'Abraxas',
  thousTerminator: 'Toth',
  necroPlasmancer: 'Thutmose',
  necroOverlord: 'Anuphet',
  ultraTigurius: 'Varro',
  ultraEliminatorSgt: 'Certus',
  ultraInceptorSgt: 'Bellator',
  thousTzaangor: 'Yazaghor',
  blackHaarken: 'Haarken',
  orksWarboss: 'Gulgortz',
  orksBigMek: 'Gibbascrapz',
  astraBullgryn: 'Kut',
  astraPrimarisPsy: 'Sibyll',
  astraOrdnance: 'Thaddeus',
  templAggressor: 'Burchard',
  templSwordBrother: 'Godswyl',
  templAncient: 'Thoread',
  ultraCalgar: 'Calgar',
};
export const nameOf = (id: string) => names[id] ?? characters[id].name;
export const orders: Record<string, [string, string, string]> = {
  indomitus: [
    'Start here',
    'Build Bellator’s summons. Keep Certus safe and save his upgrades once he can survive.',
    'Farm Necrons on 15, 30 and 45 to open the mirror.',
  ],
  'indomitus-mirror': [
    'After Indomitus',
    'Let Aleph-Null take the first hits and repair. Spend on the back line only if a hit is unavoidable.',
    'Need Vindicta? Farm 15. Bellator is on 30.',
  ],
  'fall-of-cadia': [
    'Chaos',
    'Start with Archimatos’s summons. Hold Haarken back until he has a safe finish.',
    'Farm Kut, Sibyll and Thaddeus on 15, 30 and 45.',
  ],
  'fall-of-cadia-mirror': [
    'Imperial',
    'Reuse your Imperial heroes where they fit. Protect Sibyll before raising her damage.',
    'Farm Angrax on 15 and Archimatos on 30.',
  ],
  octarius: [
    'Orks',
    'Lead with Gulgortz. Use Gibbascrapz to repair before buying another upgrade for Snappa.',
    'Burchard, Godswyl and Thoread are on 15, 30 and 45.',
  ],
  'octarius-mirror': [
    'Imperial',
    'Put Burchard in front. Back Thoread away once his banner can help from safety.',
    'Farm Snappawrecka on 15 and Gibbascrapz on 30.',
  ],
  'saim-hann': [
    'Aeldari',
    'Place Eldryon two hexes from the enemy. Test Doom before spending on another attacker.',
    'Toth, Abraxas and Yazaghor are on 15, 30 and 45.',
  ],
  'saim-hann-mirror': [
    'Chaos',
    'Start with Abraxas’s summons. Check where Yazaghor finishes the swap before raising his rank.',
    'Farm Calandis on 15, Aethana on 30 and Eldryon on 45.',
  ],
};

// The team's legal options and the enemy counts come from the shipped mission.
// Each entry is an editorial suggestion for a threat, not a claim about a video.
type Tip = [priority: number, danger: string, opening: string, mistake: string];
type Catalog = Record<string, Tip>;
const common: Catalog = {
  'Cadian Guardsman': [
    1,
    'A Guardsman can shoot from two hexes away. Several can focus on the same hero.',
    'Stay on one side and finish the nearest Guardsman before advancing.',
    'Moving a wounded hero into range for a last shot gives the next Guardsman a target.',
  ],
  'Cadian Lascannon Team': [
    9,
    'A Lascannon can fire on movement from four hexes away.',
    'Check each Overwatch lane. Test one at a time with a durable hero or a summon if you have one.',
    'After one shot, check the lane again before moving a weaker hero.',
  ],
  'Cadian Vox-caster': [
    6,
    'A Vox-caster can call in more Guardsmen and mark hexes for a bombardment.',
    'Reach a Vox-caster before chasing its reinforcements. Stay off the red smoke and neighbouring hexes.',
    'Waiting in the same corner lets reinforcements block the way to the Vox-caster.',
  ],
  'Cadian Mortar Team': [
    7,
    'A mortar can suppress your team from five hexes away, even behind cover.',
    'Spread out and find the mortar that can reach your back line. Close on that one first.',
    'Ending behind a wall still leaves you in range of indirect fire.',
  ],
  'Traitor Guardsman': [
    2,
    'Traitor Guardsmen can shoot from two hexes away.',
    'Check whether two enemies can hit the same hex. Force the closest Guardsman to come to you.',
    'Splitting attacks leaves the wounded shooters free to fire again.',
  ],
  Grot: [
    1,
    'A Grot needs to get next to a hero to attack.',
    'Keep an escape route and finish an exposed Grot before more crowd around you.',
    'Chasing a lone Grot can leave a gap in front of your weakest hero.',
  ],
  'Grot Tank': [
    7,
    'A Grot Tank can hit a hero from three hexes away.',
    'Approach on one side and close on the nearest tank. Move fragile heroes last.',
    'Leaving two tanks in range of one hero can cost the third medal.',
  ],
  'Ork Boy': [
    2,
    'Ork Boyz can shoot from two hexes away.',
    'Let the nearest Ork come forward. Keep your back line out of range.',
    'A safe melee gap can still leave you open to a shot.',
  ],
  Initiate: [
    2,
    'Initiates need to get into melee.',
    'Block the shortest path to the back line. Strike the front Initiate while the rest are out of reach.',
    'Pushing both front heroes forward at once can leave an open path behind them.',
  ],
  'Initiate with Pyreblaster': [
    6,
    'A Pyreblaster can leave fire across your route.',
    'Split your approach. Check that your last hero will still have a way around the flames.',
    'Fire can close off a narrow escape route. Leave a gap for the slowest hero.',
  ],
  Neophyte: [
    2,
    'Neophytes can fire from two hexes away.',
    'Check which Neophyte can reach the back line. Close on it without giving the others a shot.',
    'Hiding behind the front hero can still leave a clear firing angle.',
  ],
  Hormagaunt: [
    3,
    'Adrenal Glands lets a Hormagaunt reach melee from four hexes away.',
    'Count open paths to your weakest hero. Block one approach and attack from the other.',
    'Leaving one end of the line open can give them a path to the back.',
  ],
  Termagant: [
    3,
    'Termagants can shoot over a gap of two hexes.',
    'Choose one side and focus on the shooters with the clearest line to your weakest hero.',
    'Giving up a safe hex for a single melee hit invites several shots in return.',
  ],
  'Ripper Swarm': [
    4,
    'A Ripper Swarm can take several hits to clear.',
    'Use multiple hits and leave an attack in reserve to finish the swarm.',
    'A single hard hit may leave enough of the swarm alive to pin a shooter.',
  ],
  Guardian: [
    2,
    'Guardians have a two-hex shot and can threaten a cluster with a grenade.',
    'Spread out and draw the closest Guardian forward. Check the space the others could move into.',
    'Reaching for a second kill can put two wounded allies in the same blast.',
  ],
};
const campaign: Record<string, Catalog> = {
  indomitus: {
    Deathmark: [
      6,
      'A Deathmark shoots from three hexes away and hits harder if it stays still.',
      'Start Certus outside the firing lane. Make the sniper move, then close with Bellator.',
      'Stepping out for one shot lets a stationary Deathmark hit Certus at full strength.',
    ],
    'Necron Warrior': [
      1,
      'Wounded Warriors recover health.',
      'Concentrate on one Warrior until it falls. Save Certus for a finishing shot from cover.',
      'Splitting the damage lets several Warriors heal before the next attack.',
    ],
    'Flayed One': [
      3,
      'Flayed Ones can reach an exposed shooter in melee after moving three hexes.',
      'Use Bellator to block the shortest path to Certus. Shoot the closest Flayed One.',
      'A diagonal gap beside Bellator can leave a path to Varro.',
    ],
    'Scarab Swarm': [
      7,
      'A surviving swarm can multiply.',
      'Keep Bellator’s multiple hits for the first swarm. Finish it before starting on another.',
      'One big hit can leave a swarm alive. Save a second attack to finish it.',
    ],
    'Ophydian Destroyer': [
      8,
      'An Ophydian Destroyer moves four hexes and attacks in melee.',
      'Move Certus and Varro away from the tunnel exit. Keep Bellator close enough to help.',
      'Standing on the exit can get a hero pushed aside. Check the hexes around it too.',
    ],
  },
  'indomitus-mirror': {
    Eliminator: [
      7,
      'An Eliminator can take an Overwatch shot at three hexes.',
      'Check the firing lanes before moving Imospekh. Let Aleph-Null take the safer route and stay close enough to repair.',
      'Crossing a firing lane can cost a medal before a repair is possible.',
    ],
    Inceptor: [
      5,
      'Inceptors fly four hexes and make six melee hits.',
      'Check empty landing spots behind Makhotep. Put Imospekh close to Aleph-Null and keep his Overwatch ready.',
      'A front line cannot block a flight path. Check the free landing spaces behind it.',
    ],
    'Heavy Intercessor': [
      6,
      'A Heavy Intercessor can suppress a Necron from three hexes away.',
      'Close on one shooter with Aleph-Null and keep Imospekh outside the next firing lane.',
      'Dividing hits between armoured enemies leaves both able to shoot.',
    ],
    Incisus: [
      5,
      'Incisus can heal a wounded Imperial.',
      'Focus on one enemy. If Incisus keeps undoing the damage, take him out first.',
      'Damaging several enemies without finishing one gives Incisus another turn to heal.',
    ],
  },
  'fall-of-cadia': {
    'Cadian Guardsman': [
      2,
      'Guardsmen can focus their two-hex shots on Haarken.',
      'Let Angrax stand beside enemies that need to move. Finish a Guardsman with Archimatos. A ranged kill gives a Blue Horror and a melee kill gives a Bloodletter.',
      'Flying Haarken in for a single kill can give the other Guardsmen a clear shot.',
    ],
    'Cadian Lascannon Team': [
      9,
      'A Lascannon can fire on movement from four hexes away.',
      'Check which lane Haarken needs to cross. If possible, use Archimatos to summon into that lane before committing him.',
      'After Angrax takes a shot, check for any other Lascannons before crossing.',
    ],
  },
  'fall-of-cadia-mirror': {
    Bloodletter: [
      4,
      'Bloodletters can close three hexes before a melee attack.',
      'Keep Kut in the shortest path to Sibyll. Shoot the nearest Bloodletter before it can charge.',
      'Moving Sibyll up to finish one enemy can leave her in reach of the next.',
    ],
    'Chaos Terminator': [
      5,
      'A Terminator can threaten Sibyll at two hexes.',
      'Keep Kut in front. Try Sibyll’s Psychic attack on the Terminator before committing Thaddeus.',
      'Keeping Sibyll behind Kut still leaves her exposed if she is within two hexes of a Terminator.',
    ],
    Havoc: [
      9,
      'A Havoc can suppress a hero entering its Overwatch lane.',
      'Start the crossing hero beside Sibyll to gain Infiltrate. Use Thaddeus to suppress the Havoc if he can reach it.',
      'A hero with Infiltrate avoids the shot. The Havoc can still fire at the next hero.',
    ],
    Inceptor: [
      5,
      'Inceptors can fly over Kut and hit Sibyll in melee.',
      'Count their landing spaces. Put Kut beside a vulnerable shooter to take away one approach.',
      'A line of ground troops leaves a gap behind it for a flying enemy.',
    ],
    'Cadian Lascannon Team': [
      9,
      'A Lascannon watches a four-hex lane.',
      'Start the first crossing hero beside Sibyll. Use Infiltrate to approach, then suppress the gun with Thaddeus.',
      'Avoiding the first shot leaves the Lascannon ready for a second hero.',
    ],
  },
  octarius: {
    Initiate: [
      3,
      'Initiates can reach Gibbascrapz in melee if you leave a gap.',
      'Block the path with Gulgortz and keep Gibba close enough to repair Snappa.',
      'Following the first enemy too far can separate Snappa from his repair.',
    ],
    'Initiate with Pyreblaster': [
      6,
      'A Pyreblaster can block Gibba’s approach with fire.',
      'Check both routes to Snappa. Close on the Pyreblaster with Gulgortz before committing the other two.',
      'Moving down a single lane can leave Gibba on the wrong side of a burning hex.',
    ],
    Aggressor: [
      7,
      'An Aggressor can suppress at two hexes with six ranged hits.',
      'Choose one Aggressor. Check Snappa’s health and repair him before firing a normal shot at full health.',
      'Shooting before the repair loses the chance to lower armour for the next attacker.',
    ],
    'Grot Tank': [
      7,
      'A Grot Tank can reach Gibba from three hexes.',
      'Check which tank can shoot Gibba. Use Gulgortz to close on that one while Snappa stays in repair range.',
      'A repair may come too late if Snappa and Gibba are both exposed.',
    ],
  },
  'octarius-mirror': {
    'Ork Boy': [
      3,
      'Boyz can shoot from two hexes away.',
      'Look for a group Burchard can reach. Aim a normal ranged shot at the middle Ork to spread suppression.',
      'An Ork beside the target can still be outside Burchard’s range. Check each one.',
    ],
    'Grot Tank': [
      7,
      'Grot Tanks can reach Thoread from three hexes.',
      'Let Burchard take the exposed position. Suppress the nearest tank before moving Thoread.',
      'A tank outside Burchard’s two-hex reach can still shoot the back line.',
    ],
    Stormboy: [
      6,
      'Stormboyz can land on a free hex on entry. After that they fly four hexes.',
      'Check the landing spots beside Thoread before moving Godswyl. Keep Burchard in reach of the gap.',
      'Leaving a space behind Burchard lets a Stormboy bypass him.',
    ],
    'Tyranid Warrior': [
      6,
      'A Warrior can attack at two hexes or go into melee.',
      'Separate the back line. Let Burchard take the nearest approach and concentrate on the Warrior.',
      'Clustering allies close to a Warrior can expose several to its melee attack.',
    ],
    'Ripper Swarm': [
      4,
      'A Ripper Swarm can absorb several hits.',
      'Use Burchard’s multiple hits before spending Godswyl’s single heavy blow on the swarm.',
      'Leaving one swarm alive can tie up Godswyl and block the next push.',
    ],
  },
  'saim-hann': {
    'Pink Horror': [
      5,
      'A Pink Horror can split into two Blue Horrors upon death.',
      'Try to Overkill a wounded Horror. Position Eldryon exactly two hexes away before Calandis takes the finishing shot.',
      'Finishing several Horrors gently can fill the approach with extra enemies.',
    ],
    Screamer: [
      6,
      'Screamers fly four hexes and can reach past the front line.',
      'Cover a landing spot near Eldryon with Aethana. Check which Screamer can still reach him, then focus on that one.',
      'A line of heroes cannot stop a flying enemy if it can land behind them.',
    ],
    'Rubric Marine': [
      4,
      'A Rubric Marine can attack with Flame from two hexes away.',
      'Place Eldryon two hexes from the closest Marine for Doom. Try Aethana’s Piercing hits if Calandis struggles.',
      'Flying Aethana forward for one hit can leave her exposed to the remaining shooters.',
    ],
    'Scarab Occult Terminator': [
      8,
      'A Scarab Occult Terminator can return to its time ghost after it falls.',
      'Watch where the Terminator starts. If it moves, cover the ghost with Aethana before the finishing hit.',
      'Even a strong finishing blow can leave the ghost available. Check that it is covered first.',
    ],
  },
  'saim-hann-mirror': {
    Wraithguard: [
      9,
      'A Wraithguard can take an Overwatch shot at two hexes.',
      'Draw the shot with a summon or suppress the Wraithguard. Keep Yazaghor back until you have checked the second position.',
      'Swapping without checking where Yazaghor ends up can leave him alone beside the enemy.',
    ],
    'Harlequin Player': [
      6,
      'A Harlequin can move four hexes and bypass Overwatch.',
      'Spread out. Check whether a Harlequin can reach the spot Yazaghor will inherit after his swap.',
      'Bunching your heroes together can give a spinning attack more targets.',
    ],
    Warlock: [
      5,
      'A Warlock can hit with Psychic damage at two hexes.',
      'Keep Yazaghor out of its reach. Leave a free hex beside the Warlock for a Screamer before triggering Psychic damage.',
      'Swapping after the last Psychic hit moves Abraxas but gives him no new trigger.',
    ],
    Guardian: [
      2,
      'Guardians can shoot or hit a group with a grenade.',
      'Look for a target with an open hex beside it. Cast Maelstrom close enough for a new Screamer to attack.',
      'An early kill can remove the only target next to a free summon hex.',
    ],
  },
};

export function rankThreats(slug: string, b: Battle) {
  return Object.entries(b.enemies)
    .flatMap(([name, count]) => {
      const tip = campaign[slug][name] ?? common[name];
      return tip && count ? [{ name, count, tip, priority: tip[0] + Math.min(count - 1, 4) }] : [];
    })
    .sort((a, z) => z.priority - a.priority || z.count - a.count);
}

export function advice(
  slug: string,
  mode: string,
  n: number,
  b: Battle,
  bossTip?: string,
): [string, string, string] {
  if (slug === 'indomitus' && mode === 'normal' && n <= 4)
    return [
      'The tutorial limits who you control.',
      'Use the marked move. Focus on a single Warrior where the game gives you a choice.',
      'A missing hero here is part of the tutorial. The regular trio starts at battle 5.',
    ];
  const lines = rankThreats(slug, b);
  const lead = lines[0];
  if (!lead) throw new Error('Check the enemy roster for ' + slug + ' ' + mode + ' ' + n);
  const [, danger, opening, mistake] = lead.tip;
  const count = lead.count > 1 ? ' × ' + lead.count : '';
  const watch = lead.name + count;
  if (b.boss && bossTip) return [bossTip, opening, mistake];
  const second = lines[1];
  // Counts describe the mission, independent of any chosen clear.
  if (second && second.priority >= lead.priority - 3) {
    return [watch + ' and ' + second.name + ' × ' + second.count + '. ' + danger, opening, second.tip[3]];
  }
  return [(count ? watch + '. ' : '') + danger, opening, mistake];
}
