import { ally, avoid, foe, formation, hero, smoke, splash, type Check, type Drill } from './field.ts';
import type { Skill } from '../records.ts';
import type { Guide } from '../../battle-tips/guides.ts';

export const campaigns: Record<Guide, [string, string, string, string]> = {
  indomitus: ['Indomitus', 'bellator', 'certus', 'tigurius'],
  'indomitus-mirror': ['Indomitus Mirror', 'aleph-null', 'imospekh', 'makhotep'],
  'fall-of-cadia': ['Fall of Cadia', 'angrax', 'archimatos', 'haarken'],
  'fall-of-cadia-mirror': ['Fall of Cadia Mirror', 'kut', 'sibyll', 'thaddeus'],
  octarius: ['Octarius', 'gulgortz', 'gibbascrapz', 'snappawrecka'],
  'octarius-mirror': ['Octarius Mirror', 'burchard', 'godswyl', 'thoread'],
  'saim-hann': ['Saim-Hann', 'eldryon', 'aethana', 'calandis'],
  'saim-hann-mirror': ['Saim-Hann Mirror', 'abraxas', 'yazaghor', 'toth'],
};

type Job = [string, string, Check, Skill?];
const protect = (slug: string, rule: string): Check =>
  ally(
    slug,
    1,
    'Give ' +
      hero(slug).name +
      ' the adjacent bonus from ' +
      (
        {
          PsychicFortress: 'Psychic Fortress',
          Nightshroud: 'Nightshroud at the start of the turn',
          RelentlessMarch: 'Relentless March at the start of the turn',
          KustomForceFieldReworked: 'Kustom Force Field',
          InfernalPacts: 'Infernal Pacts on a normal ranged attack',
        } as Record<string, string>
      )[rule] +
      '.',
    'Only neighbours qualify for this bonus.',
    rule,
  );
const melee = (name: string, tag: string, token = 'enemy') =>
  foe(token, name, 1, 1, 'Get into melee with ' + name + '.', 'Melee needs an adjacent target.', tag);
const shoot = (name: string, tag: string, range: number, token = 'enemy', min = 2) =>
  foe(
    token,
    name,
    min,
    range,
    'Line up a normal ranged attack on ' +
      name +
      ' from ' +
      (range === min ? range : min + '–' + range) +
      ' hexes.',
    min === 3
      ? 'The plan calls for a shot from maximum range.'
      : 'The ranged weapon needs a gap and reaches ' + range + ' hexes.',
    tag,
  );
const buffer = (name: string, tag: string) =>
  foe(
    'enemy',
    name,
    2,
    99,
    'Leave at least one empty step between you and ' + name + '.',
    'An adjacent enemy can already engage in melee.',
    tag,
  );
const close = (slug: string) =>
  ally(
    slug,
    1,
    'Form a shoulder-to-shoulder line with ' + hero(slug).name + '.',
    'A gap in the line leaves an opening.',
  );
const split = (slug: string) => ({
  ...splash(slug),
  task: 'Spread out from ' + hero(slug).name + ' by at least two hexes.',
  why: 'Leave a gap between the two heroes.',
});
const tank: Job = ['tank', 'dodge the Grot Tank', avoid('the Grot Tank', 3, 'Tank', 'gun')];
const laser: Job = ['laser', 'avoid the Lascannon', avoid('the Lascannon Team', 4, 'Laser', 'gun')];
const sniper: Job = ['sniper', 'avoid the Deathmark', avoid('the Deathmark', 3, 'Snipe', 'gun')];
const elimination: Job = ['scope', 'leave the Eliminator’s sights', avoid('the Eliminator', 3, 'Scope', 'gun')];
const havoc: Job = ['havoc', 'stay clear of the Havoc', avoid('the Havoc', 2, 'Gun', 'havoc')];
const wraith: Job = ['wraith', 'avoid Wraithguard fire', avoid('the Wraithguard', 2, 'Gun', 'gun')];
const air: Job = ['smoke', 'escape the air strike', smoke()];
const doom = (name: string, tag: string, token: string) =>
  foe(
    token,
    name,
    2,
    2,
    'Put ' + name + ' under Doom for an ally’s attack.',
    'Doom needs exactly two hexes. Closer also loses the bonus.',
    tag,
    'Doom',
  );
const command = (s: string) =>
  ally(
    s,
    2,
    'Boost ' + hero(s).name + ' with Path of Command.',
    'Aethana’s bonus reaches two hexes.',
    'PathOfCommand',
  );
const banner = (s: string) =>
  ally(
    s,
    2,
    'Give ' + hero(s).name + ' the banner’s extra melee hit.',
    'Thoread’s banner reaches two hexes.',
    'AstartesBanner',
  );
const pact: Job = ['pact', 'buff Toth’s shot', protect('toth', 'InfernalPacts'), 'synergy'];
const shade = (s: string): Job => [s, 'start beside ' + hero(s).name, protect(s, 'Nightshroud'), 'overwatch'];
const body = (s: string): Job => [s, 'guard ' + hero(s).name, close(s)];
const space = (s: string): Job => [s, 'spread out from ' + hero(s).name, split(s)];
const safe = (name: string, tag: string): Job => [
  tag.toLowerCase(),
  'avoid ' + name + ' in melee',
  buffer(name, tag),
];
const gun = (name: string, tag: string, r: number, t = 'enemy', min = 2): Job => [
  tag.toLowerCase(),
  'cover ' + name,
  shoot(name, tag, r, t, min),
  'targeting',
];
const engage = (name: string, tag: string, t = 'enemy'): Job => [
  tag.toLowerCase(),
  'engage ' + name,
  melee(name, tag, t),
  'positioning',
];
const shadow = (): Job => [
  'shade',
  'start in Nightshroud',
  ally(
    'sibyll',
    1,
    'Start beside Sibyll for Nightshroud.',
    'Nightshroud checks adjacency at the start of the turn.',
    'Nightshroud',
  ),
  'overwatch',
];
const cover: Job = [
  'field',
  'keep the armour bonus',
  ally(
    'gibbascrapz',
    1,
    'Stay under Kustom Force Field.',
    'The armour bonus needs adjacency to Gibbascrapz.',
    'KustomForceFieldReworked',
  ),
  'synergy',
];
const fort: Job = [
  'fort',
  'keep Varro’s Block chance',
  ally(
    'tigurius',
    1,
    'Stay beside Varro for Psychic Fortress.',
    'Psychic Fortress only covers neighbours.',
    'PsychicFortress',
  ),
  'synergy',
];
const march: Job = [
  'march',
  'gain the extra movement',
  ally(
    'makhotep',
    1,
    'Start next to Makhotep for Relentless March.',
    'Check the starting hex before moving.',
    'RelentlessMarch',
  ),
  'synergy',
];
const shield: Job = [
  'shield',
  'keep Thoread’s protection',
  ally(
    'thoread',
    2,
    'Stay within Unbreakable Duty when Thoread activates it.',
    'The protection reaches two hexes.',
    'UnbreakableDuty',
  ),
  'survival',
];
const field: Job = [
  'aura',
  'keep Aethana’s bonus',
  ally('aethana', 2, 'Stay inside Path of Command.', 'Aethana’s aura extends two hexes.', 'PathOfCommand'),
  'synergy',
];
const pacts: Job = [
  'pacts',
  'add a Psychic hit',
  ally(
    'abraxas',
    1,
    'Set up Infernal Pacts for a normal ranged attack.',
    'The attacker must be adjacent to Abraxas.',
    'InfernalPacts',
  ),
  'synergy',
];
const rush: Job = ['rush', 'avoid the Harlequin', buffer('the Harlequin', 'Mask')];
const ra: Job = ['maugan', 'avoid Maugan Ra', avoid('Maugan Ra', 3, 'Ra', 'maugan-ra')];
const act = (job: Job, rule: string, task: string, why: string): Job => [
  job[0],
  job[1],
  { ...job[2], rule, task, why },
  job[3],
];
const scarab: Job = ['swarm', 'reach the Scarabs', melee('the Scarabs', 'Bugs', 'foeSwarm'), 'targeting'];
const flank: Job = ['flank', 'keep away from the Flayed One', buffer('the Flayed One', 'Flay')];
const heavy: Job = ['heavy', 'avoid suppression', avoid('the Heavy Intercessor', 3, 'Heavy', 'gun')];
const calgar: Job = ['calgar', 'avoid Calgar’s active', avoid('Calgar', 2, '', 'calgar')];
const caster: Job = ['vox', 'pin the Vox-caster', melee('the Vox-caster', 'Vox', 'guard')];
const demon = safe('the Bloodletter', 'Blade');
const charge = safe('the Screamer', 'Dive');
const commandJob = (s: string): Job => [s, 'boost ' + hero(s).name, command(s), 'synergy'];
const honor = (s: string): Job => [s, 'boost ' + hero(s).name, banner(s), 'synergy'];
const trap: Job = [
  'trap',
  'prepare the intercept',
  foe(
    'guard',
    'the departing Guardsman',
    1,
    1,
    'Trigger Hateful Assault when the Guardsman moves away.',
    'Check the hex he leaves, before he moves.',
    'Move',
    'HatefulAssault',
  ),
  'counterplay',
];
const repairs = (s: string): Job => [
  s,
  'reach ' + hero(s).name + ' for repair',
  ally(s, 1, 'Get beside ' + hero(s).name + ' for a repair.', 'The Mechanic needs to be adjacent.', 'Mechanic'),
  'synergy',
];
const bolt = (name: string, tag: string): Job =>
  act(
    gun(name, tag, 2, 'ork'),
    'Boltstorm',
    'Set up a normal Boltstorm shot against ' + name + '.',
    'Burchard needs two hexes for a ranged attack.',
  );
const threat = (name: string, tag: string, n: number): Job => [
  tag.toLowerCase(),
  'avoid ' + name,
  avoid(name, n, tag),
];
const range = (s: string): Job => [
  s,
  'support ' + hero(s).name,
  ally(
    s,
    2,
    'Boost ' + hero(s).name + ' for a ranged attack with Spotter.',
    'Spotter reaches two hexes.',
    'SpotterReworked',
  ),
  'synergy',
];

// The first column is a tactical aim. Pair with a separate constraint, then
// add a third objective that forces a different compromise on an open field.
const plans: Record<string, [Job[], Job[]]> = {
  bellator: [
    [scarab, engage('the Warrior', 'War', 'warrior'), fort],
    [
      sniper,
      body('certus'),
      threat('Thutmose', 'Arc', 2),
      [
        'wing',
        'trigger Shock Assault',
        foe(
          'inceptor',
          'Inceptor',
          1,
          1,
          'Stand beside the friendly Inceptor when Bellator attacks.',
          'Shock Assault checks adjacency to Bellator.',
          'Wing',
          'ShockAssault',
        ),
        'summons',
      ],
    ],
  ],
  certus: [
    [gun('the Warrior', 'War', 3, 'warrior'), fort, gun('the Destroyer', 'Drill', 3, 'enemy', 3)],
    [sniper, space('bellator'), flank, threat('Thutmose', 'Arc', 2)],
  ],
  tigurius: [
    [
      ['block', 'protect Certus', protect('certus', 'PsychicFortress'), 'survival'],
      ['front', 'protect Bellator', protect('bellator', 'PsychicFortress'), 'survival'],
      gun('the Warrior', 'War', 2, 'warrior'),
    ],
    [sniper, flank, threat('Thutmose', 'Arc', 2), safe('the Destroyer', 'Drill')],
  ],
  'aleph-null': [
    [march, repairs('imospekh'), engage('the Guardsman', 'Guard', 'guard')],
    [elimination, heavy, calgar, threat('Vindicta', 'Fire', 2)],
  ],
  imospekh: [
    [march, gun('the Guardsman', 'Guard', 2, 'guard'), body('aleph-null')],
    [elimination, heavy, calgar, safe('the Inceptor', 'Jump')],
  ],
  makhotep: [
    [
      ['spyder', 'extend Aleph-Null’s reach', protect('aleph-null', 'RelentlessMarch'), 'synergy'],
      ['imo', 'repair Imospekh', protect('imospekh', 'RelentlessMarch'), 'synergy'],
      [
        'bugs',
        'activate the Scarabs',
        foe(
          'scarab',
          'friendly Scarabs',
          1,
          1,
          'Give the friendly Scarabs another action.',
          'Adaptive Strategy only activates adjacent non-characters.',
          'Ally',
          'AdaptiveStrategy',
        ),
        'summons',
      ],
    ],
    [elimination, heavy, calgar, gun('the Guardsman', 'Guard', 3, 'guard')],
  ],
  angrax: [
    [trap, caster, engage('the mortar crew', 'Mortar', 'gun')],
    [laser, air, space('archimatos'), body('haarken')],
  ],
  archimatos: [
    [
      act(
        gun('the Guardsman', 'Guard', 2, 'guard'),
        'Possession',
        'Kill the wounded Guardsman at range for a Blue Horror.',
        'A ranged kill at two hexes gives a Blue Horror.',
      ),
      act(
        engage('the Guardsman', 'Blade', 'guard'),
        'Possession',
        'Kill the wounded Guardsman in melee for a Bloodletter.',
        'A melee kill gives a Bloodletter.',
      ),
      [
        'gate',
        'reach the Vox-caster',
        foe(
          'enemy',
          'Vox-caster',
          1,
          2,
          'Get the Vox-caster within Incursion range.',
          'Incursion can target within two hexes.',
          'Vox',
          'Incursion',
        ),
        'summons',
      ],
    ],
    [laser, air, body('angrax'), space('haarken')],
  ],
  haarken: [
    [caster, engage('the mortar crew', 'Mortar', 'gun'), engage('the wounded Guardsman', 'Kill', 'guard')],
    [laser, air, space('archimatos'), body('angrax')],
  ],
  kut: [
    [
      shadow(),
      engage('the Terminator', 'Term'),
      ['daemon', 'engage the Bloodletter', melee('the Bloodletter', 'Blade', 'bloodletter'), 'positioning'],
    ],
    [havoc, space('thaddeus'), threat('Volk', 'Volk', 3), safe('the Traitor Guardsman', 'Guard')],
  ],
  sibyll: [
    [shade('kut'), shade('thaddeus'), gun('the Terminator', 'Term', 2)],
    [havoc, demon, threat('Volk', 'Volk', 3), safe('the Traitor Guardsman', 'Guard')],
  ],
  thaddeus: [
    [
      shadow(),
      gun('the Bloodletter', 'Blade', 3),
      act(
        gun('the Havoc', 'Gun', 3, 'havoc', 3),
        'SuppressiveFire',
        'Suppress the Havoc with a normal shot from three hexes.',
        'Three hexes leaves you outside the Havoc’s two-hex reach.',
      ),
    ],
    [space('kut'), threat('Volk', 'Volk', 3), safe('the Terminator', 'Term'), range('certus')],
  ],
  gulgortz: [
    [cover, gun('the Aggressor', 'Frag', 3, 'enemy', 3), engage('the Initiate', 'Blade')],
    [laser, space('snappawrecka'), tank, safe('the Pyreblaster', 'Pyre')],
  ],
  gibbascrapz: [
    [
      repairs('gulgortz'),
      repairs('snappawrecka'),
      ['cover', 'protect Snotflogga', protect('snotflogga', 'KustomForceFieldReworked'), 'synergy'],
    ],
    [laser, tank, safe('the Initiate', 'Blade'), threat('the Aggressor', 'Frag', 2)],
  ],
  snappawrecka: [
    [cover, gun('the Initiate', 'Blade', 3), gun('the Aggressor', 'Frag', 3, 'enemy', 3)],
    [laser, tank, safe('the Pyreblaster', 'Pyre'), space('gulgortz')],
  ],
  burchard: [
    [shield, bolt('the Boy', 'Boy'), engage('the forward tank', 'Hull', 'gun')],
    [tank, space('godswyl'), safe('the Grot', 'Grot'), safe('the Warrior', 'Claw')],
  ],
  godswyl: [
    [shield, engage('the Boy', 'Boy', 'ork'), engage('the forward tank', 'Hull', 'gun')],
    [tank, space('burchard'), safe('the Grot', 'Grot'), safe('the Warrior', 'Claw')],
  ],
  thoread: [
    [honor('burchard'), honor('godswyl'), engage('the Grot', 'Grot', 'ork')],
    [tank, safe('the Warrior', 'Claw'), safe('the Boy', 'Boy'), threat('the rear tank', 'Rear', 3)],
  ],
  eldryon: [
    [
      ['rubric', 'put the Marine under Doom', doom('the Rubric Marine', 'Rubric', 'rubric'), 'synergy'],
      ['pink', 'mark the Horror', doom('the Pink Horror', 'Pink', 'pink'), 'synergy'],
      field,
    ],
    [charge, space('calandis'), air, threat('Toth’s bolter', 'Toth', 2)],
  ],
  aethana: [
    [commandJob('calandis'), commandJob('eldryon'), engage('the Pink Horror', 'Pink', 'pink')],
    [charge, threat('Toth’s bolter', 'Toth', 2), air, safe('the Rubric Marine', 'Rubric')],
  ],
  calandis: [
    [field, gun('the Rubric Marine', 'Rubric', 3, 'rubric'), gun('the Pink Horror', 'Pink', 3, 'pink', 3)],
    [charge, space('eldryon'), air, threat('Toth’s bolter', 'Toth', 2)],
  ],
  abraxas: [
    [
      pact,
      ['yaz', 'boost Yazaghor’s shot', protect('yazaghor', 'InfernalPacts'), 'synergy'],
      gun('the Warlock', 'Lock', 2),
    ],
    [ra, wraith, rush, safe('the Ranger', 'Bow')],
  ],
  yazaghor: [
    [
      pacts,
      act(
        gun('the Warlock', 'Lock', 2),
        'SorcerousFacade',
        'Have the Warlock in ranged reach to enable a swap.',
        'Yazaghor needs an enemy in range before the swap.',
      ),
      gun('the Ranger', 'Bow', 2),
    ],
    [ra, wraith, rush, space('toth')],
  ],
  toth: [
    [
      pacts,
      act(
        gun('the Warlock', 'Lock', 2),
        'SuppressiveFire',
        'Suppress the Warlock with a normal ranged attack.',
        'The bolter needs a two-hex shot.',
      ),
      gun('the Ranger', 'Bow', 2),
    ],
    [ra, wraith, rush, space('yazaghor')],
  ],
};

export const campaignDrills: Drill[] = [];
for (const [track, ...team] of Object.values(campaigns))
  for (const lead of team) {
    const [aims, risks] = plans[lead];
    for (const [i, [a, goal, first, skill]] of aims.entries()) {
      for (const [j, [b, extra, second]] of risks.entries()) {
        const add = (third?: Job) => {
          const checks = [first, second, ...(third ? [third[2]] : [])];
          const key = [lead, a, b, third?.[0]].filter(Boolean).join('-');
          const label = goal[0].toUpperCase() + goal.slice(1) + ' & ' + extra;
          campaignDrills.push(
            formation({
              key,
              track,
              lead,
              skill: skill ?? (second.low >= 3 ? 'survival' : 'positioning'),
              goal: third ? label + ' · ' + third[1] : label,
              checks,
              title: 'Campaign positioning',
            }),
          );
        };
        add();
        if (j === i) add(risks[(j + 1) % risks.length]);
      }
    }
  }

// Route choices for tricky stages. Keep the threats distinct from the base
// roster combinations and name the specific enemy in the feedback.
const exit = (tag: string) =>
  foe(
    'tunnel',
    'exit ' + tag,
    2,
    99,
    'Leave the hex marked ' + tag + ' and all its neighbours clear.',
    'Standing on the exit cannot block an Ophydian Destroyer. The landing also threatens its neighbours.',
    tag,
  );
const deathmark = sniper[2];
const scope = elimination[2];
const heavyGun = heavy[2];
const warlord = calgar[2];
const disrupt = (name: string, tag: string) => melee(name, tag, 'gun');
const lanes: [string, string, string, string, Check[], Skill?][] = [
  ['Indomitus', 'two-tunnels', 'certus', 'Step clear of two tunnel exits', [exit('I'), exit('II')]],
  [
    'Indomitus',
    'tunnel-into-crossfire',
    'tigurius',
    'Avoid the exit and the Deathmark',
    [exit('Exit'), deathmark],
  ],
  [
    'Indomitus',
    'healer-between-exits',
    'certus',
    'Stay within rescue range between exits',
    [
      exit('I'),
      exit('II'),
      ally(
        'incisus',
        1,
        'Stand beside Incisus for a rescue.',
        'Incisus needs a neighbour and cannot rescue an Overkill.',
        'Narthecium',
      ),
    ],
  ],
  [
    'Indomitus',
    'certus-arc-crossfire',
    'certus',
    'Escape Thutmose and a Deathmark',
    [avoid('Thutmose', 2, 'Arc', 'thutmose'), deathmark],
  ],
  [
    'Indomitus Mirror',
    'no-second-target',
    'imospekh',
    'Spread out before Storm of Wrath',
    [splash('makhotep'), scope],
  ],
  [
    'Indomitus Mirror',
    'engage-one-heavy',
    'aleph-null',
    'Tie up one Heavy and dodge the other',
    [disrupt('the front Heavy Intercessor', 'First'), heavyGun, scope],
  ],
  [
    'Indomitus Mirror',
    'engage-beyond-calgar',
    'aleph-null',
    'Tie up the Heavy outside Calgar’s reach',
    [disrupt('the Heavy Intercessor', 'Heavy'), warlord],
  ],
  [
    'Fall of Cadia',
    'smoke-on-the-flank',
    'haarken',
    'Reach a caller between two strikes',
    [
      caster[2],
      smoke(),
      {
        ...smoke(),
        name: 'second strike',
        tag: 'Strike',
        task: 'Avoid the second strike and its neighbours as well.',
      },
    ],
  ],
  [
    'Fall of Cadia',
    'mortar-between-guns',
    'angrax',
    'Reach a mortar outside both firing lines',
    [melee('the mortar crew', 'Mortar', 'gun'), laser[2], avoid('the second Lascannon', 4, 'Far', 'gun')],
  ],
  [
    'Fall of Cadia Mirror',
    'second-nightshroud',
    'sibyll',
    'Give both allies Nightshroud again',
    [shade('kut')[2], shade('thaddeus')[2], demon[2]],
    'synergy',
  ],
  [
    'Octarius',
    'repair-the-flank',
    'gibbascrapz',
    'Reach Snappawrecka outside two tank ranges',
    [repairs('snappawrecka')[2], tank[2], avoid('the second tank', 3, 'Rear', 'gun')],
  ],
  [
    'Octarius',
    'aggressor-splash',
    'snappawrecka',
    'Open fire without sharing the blast',
    [shoot('the Aggressor', 'Frag', 3, 'enemy', 3), splash('gulgortz')],
    'targeting',
  ],
  [
    'Octarius Mirror',
    'hold-behind-two-guns',
    'thoread',
    'Boost Godswyl outside two tank ranges',
    [banner('godswyl'), tank[2], avoid('the second tank', 3, 'Rear', 'gun')],
  ],
  [
    'Octarius Mirror',
    'boyz-and-grenades',
    'burchard',
    'Suppress a Boy and leave a gap',
    [bolt('the Boy', 'Boy')[2], splash('godswyl'), tank[2]],
    'targeting',
  ],
  [
    'Saim-Hann',
    'marine-safe-shot',
    'calandis',
    'Finish a wounded Marine from outside its range',
    [shoot('the wounded Marine', 'Weak', 3, 'rubric', 3), avoid('the other Rubric Marine', 2, 'Other', 'rubric')],
    'targeting',
  ],
  [
    'Saim-Hann',
    'shoot-through-smoke',
    'calandis',
    'Stop a Vox-caster and dodge the strike',
    [shoot('the Vox-caster', 'Vox', 3, 'guard'), smoke()],
    'targeting',
  ],
  [
    'Saim-Hann Mirror',
    'ra-landing',
    'yazaghor',
    'Prepare a swap outside Maugan Ra’s fire',
    [shoot('the Warlock', 'Lock', 2), ra[2], rush[2]],
    'overwatch',
  ],
  [
    'Saim-Hann Mirror',
    'guard-the-return',
    'abraxas',
    'Keep the return hex away from two Harlequins',
    [
      buffer('the first Harlequin', 'I'),
      buffer('the second Harlequin', 'II'),
      ally(
        'toth',
        1,
        'Stay adjacent to Toth until the swap.',
        'The normal shot needs adjacency for Infernal Pacts.',
        'InfernalPacts',
      ),
    ],
  ],
];
for (const [track, key, lead, goal, checks, skill] of lanes)
  campaignDrills.push(
    formation({
      key,
      track,
      lead,
      goal,
      checks,
      skill: skill ?? 'survival',
      title: 'Difficult stages',
    }),
  );

// Additional matchups for the battle finder. Each one isolates the first
// move suggested by the guide, even in stages with mixed enemy rosters.
const shootingLane = (name: string, tag: string, range = 2) => avoid(name, range, tag);
const intercept = (name: string, tag: string) => melee(name, tag);
const fireFrom = (name: string, tag: string, dist: number) => shoot(name, tag, dist, 'enemy', dist);
const covering = (s: string) =>
  ally(
    s,
    1,
    'Keep a hex next to ' + hero(s).name + '.',
    'Leave the front hero close enough to protect the next approach.',
  );
const front = (s: string) => ({
  ...covering(s),
  task: 'Finish next to ' + hero(s).name + ' to cover a landing spot.',
});
const matches: [string, string, string, string, Check[], Skill?][] = [
  [
    'Indomitus',
    'warrior-finish',
    'certus',
    'Finish a Warrior beside Varro',
    [shoot('the wounded Warrior', 'Weak', 3, 'warrior'), fort[2]],
    'targeting',
  ],
  [
    'Indomitus',
    'block-the-flayed-one',
    'bellator',
    'Meet the Flayed One beside Certus',
    [intercept('the Flayed One', 'Flay'), front('certus')],
  ],
  [
    'Indomitus',
    'flayed-one-reach',
    'certus',
    'Keep a gap beyond a Flayed One’s charge',
    [
      foe(
        'enemy',
        'the Flayed One',
        5,
        99,
        'Stay beyond three steps and a melee attack.',
        'A Flayed One can move three and hit a neighbour. Leave at least five hexes.',
        'Flay',
      ),
      fort[2],
    ],
  ],
  [
    'Indomitus',
    'cover-the-tunnel',
    'tigurius',
    'Guard Certus beside a tunnel',
    [exit('Exit'), protect('certus', 'PsychicFortress')],
  ],
  [
    'Indomitus',
    'close-the-sniper',
    'bellator',
    'Engage a Deathmark outside the other lane',
    [disrupt('the near Deathmark', 'Near'), deathmark],
  ],
  [
    'Indomitus Mirror',
    'cover-the-landing',
    'imospekh',
    'Protect Makhotep’s landing space',
    [front('makhotep'), buffer('the Inceptor', 'Jump')],
  ],
  [
    'Indomitus Mirror',
    'inceptor-repair',
    'aleph-null',
    'Cover a repair on the rear flank',
    [repairs('makhotep')[2], buffer('the Inceptor', 'Jump')],
  ],
  [
    'Fall of Cadia',
    'one-crew-at-a-time',
    'angrax',
    'Engage one Lascannon outside the second lane',
    [disrupt('the near gun', 'Near'), laser[2]],
    'overwatch',
  ],
  [
    'Fall of Cadia',
    'reserve-the-flier',
    'haarken',
    'Wait beside Angrax outside the gun’s reach',
    [close('angrax'), laser[2]],
    'overwatch',
  ],
  [
    'Fall of Cadia',
    'reach-the-mortar',
    'haarken',
    'Fly to a mortar and avoid splash',
    [disrupt('the mortar crew', 'Crew'), split('archimatos')],
  ],
  [
    'Fall of Cadia Mirror',
    'clear-the-guard',
    'thaddeus',
    'Suppress a Traitor Guardsman safely',
    [fireFrom('the front Traitor Guardsman', 'Front', 3), shootingLane('the second Guardsman', 'Rear')],
    'targeting',
  ],
  [
    'Fall of Cadia Mirror',
    'keep-kut-between',
    'sibyll',
    'Avoid the Terminator and start beside Kut',
    [shade('kut')[2], shootingLane('the Terminator', 'Term')],
  ],
  [
    'Fall of Cadia Mirror',
    'shroud-the-laser',
    'kut',
    'Start beside Sibyll outside a Lascannon lane',
    [shadow()[2], laser[2]],
    'overwatch',
  ],
  [
    'Fall of Cadia Mirror',
    'bloodletter-screen',
    'kut',
    'Engage a Bloodletter beside Sibyll',
    [intercept('the Bloodletter', 'Blade'), front('sibyll')],
  ],
  [
    'Octarius',
    'ork-boy-shot',
    'snappawrecka',
    'Outrange the Boy under Kustom Force Field',
    [fireFrom('the Ork Boy', 'Boy', 3), cover[2]],
    'targeting',
  ],
  [
    'Octarius',
    'grot-screen',
    'gulgortz',
    'Keep the Grot off Gibbascrapz',
    [intercept('the Grot', 'Grot'), cover[2]],
  ],
  [
    'Octarius',
    'neophyte-shot',
    'snappawrecka',
    'Shoot a Neophyte from the edge',
    [fireFrom('the Neophyte', 'Shot', 3), split('gulgortz')],
    'targeting',
  ],
  [
    'Octarius',
    'pin-the-initiate',
    'gulgortz',
    'Stop the Initiate next to Gibbascrapz',
    [intercept('the Initiate', 'Blade'), cover[2]],
  ],
  [
    'Octarius',
    'close-the-pyre',
    'gulgortz',
    'Engage the Pyreblaster on a flank',
    [intercept('the Pyreblaster', 'Pyre'), split('gibbascrapz')],
  ],
  [
    'Octarius',
    'outrange-a-guardsman',
    'snappawrecka',
    'Take a long shot at a Guardsman',
    [fireFrom('the Guardsman', 'Guard', 3), cover[2]],
    'targeting',
  ],
  [
    'Octarius Mirror',
    'block-the-stormboy',
    'burchard',
    'Cover a landing next to Thoread',
    [front('thoread'), buffer('the Stormboy', 'Jump')],
  ],
  [
    'Octarius Mirror',
    'rear-pyre',
    'godswyl',
    'Pin a Pyreblaster away from Thoread',
    [intercept('the Pyreblaster', 'Pyre'), split('thoread')],
  ],
  [
    'Octarius Mirror',
    'banner-vs-laser',
    'thoread',
    'Support Burchard outside a Lascannon line',
    [banner('burchard'), laser[2]],
    'overwatch',
  ],
  [
    'Octarius Mirror',
    'grot-block',
    'godswyl',
    'Engage the Grot within banner range',
    [
      intercept('the Grot', 'Grot'),
      ally(
        'thoread',
        2,
        'Keep the banner’s extra melee hit.',
        'Thoread’s banner reaches two hexes.',
        'AstartesBanner',
      ),
    ],
  ],
  [
    'Saim-Hann',
    'flank-the-gun',
    'aethana',
    'Keep Calandis covered outside the gun lane',
    [command('calandis'), laser[2]],
    'overwatch',
  ],
  [
    'Saim-Hann',
    'cast-over-cover',
    'calandis',
    'Cover the Guardian and avoid the grenade',
    [fireFrom('the Guardian', 'Guard', 3), splash('eldryon')],
    'targeting',
  ],
  [
    'Saim-Hann Mirror',
    'guardian-bomb',
    'toth',
    'Line up a Guardian away from Abraxas',
    [fireFrom('the Guardian', 'Guard', 2), splash('abraxas')],
    'targeting',
  ],
  [
    'Saim-Hann Mirror',
    'toth-gun-approach',
    'toth',
    'Take a bonus outside the gun lane',
    [pacts[2], laser[2]],
    'overwatch',
  ],
  [
    'Saim-Hann Mirror',
    'warlock-swap',
    'yazaghor',
    'Pressure a Warlock beside Abraxas',
    [shoot('the Warlock', 'Lock', 2), pacts[2]],
    'synergy',
  ],
];
for (const faction of ['Cadian', 'Traitor'])
  matches.push([
    'Saim-Hann',
    'avoid-' + faction.toLowerCase() + '-fire',
    'calandis',
    'Outrange a ' + faction + ' Guardsman',
    [fireFrom('the ' + faction + ' Guardsman', 'Shot', 3), field[2]],
    'targeting',
  ]);
for (const [track, lead, friend] of [
  ['Octarius', 'gulgortz', 'gibbascrapz'],
  ['Octarius Mirror', 'burchard', 'thoread'],
]) {
  matches.push(
    [
      track,
      lead + '-stop-gaunt',
      lead,
      'Meet the Hormagaunt near the back line',
      [intercept('the Hormagaunt', 'Rush'), front(friend)],
    ],
    [
      track,
      lead + '-flank-gaunt',
      lead,
      'Engage one Termagant outside the other lane',
      [intercept('the front Termagant', 'Front'), shootingLane('the other Termagant', 'Rear')],
    ],
  );
}
for (const [track, key, lead, goal, checks, skill] of matches)
  campaignDrills.push(
    formation({
      key,
      track,
      lead,
      goal,
      checks,
      skill: skill ?? 'positioning',
      title: 'First move',
    }),
  );
