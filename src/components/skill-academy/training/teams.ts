import { ally, foe, formation, hero, type Check, type Drill } from './field.ts';

// Each test is about one component of a published team. Positions represent
// a single contact hex on a stationary target, with no boss-specific mechanics.
export const teamDrills: Drill[] = [];
const contact = (task: string, why: string, rule: string, low = 1, high = 1) =>
  foe('raider', 'raid target', low, high, task, why, 'Boss', rule);
const adjacent = (slug: string, rule: string, task: string, why: string) => ally(slug, 1, task, why, rule);
const close = (slug: string, rule: string, task: string, why: string) => ally(slug, 2, task, why, rule);
const repair = (s: string) =>
  adjacent(
    s,
    'GalvanicField',
    'Keep ' + hero(s).name + ' beside Actus for a repair.',
    'Actus can repair even at full Health. The patient must have an enemy in range for another attack.',
  );
const grant = (s: string) =>
  adjacent(
    s,
    'MyWillBeDoneOverlord',
    'Make ' + hero(s).name + ' eligible for Anuphet’s end-of-turn attack.',
    'Anuphet chooses an adjacent Mechanical ally. Avoid another eligible neighbour.',
  );
const exclude = (s: string) => ({
  ...ally(
    s,
    99,
    'Keep ' + hero(s).name + ' out of the selection.',
    'An adjacent Mechanical ally can take the attack you wanted on someone else.',
    'MyWillBeDoneOverlord',
  ),
  low: 2,
});
const melee = () => contact('Reach the target in melee.', 'Melee needs a neighbouring hex.', 'Hero');
const shot = (n: number, rule = 'Hero') =>
  contact('Take a normal shot from ' + n + ' hexes.', 'The plan needs a gap of ' + n + ' hexes.', rule, n, n);
const cover = (s: string) =>
  close(
    s,
    'FirstAmongTraitors',
    'Keep ' + hero(s).name + ' inside Abaddon’s damage bonus.',
    'The bonus reaches other Chaos units within two hexes.',
  );
const vigour = (s: string) =>
  adjacent(
    s,
    'StandVigil',
    'Cover ' + hero(s).name + ' before any Custodes active.',
    'The base Stand Vigil bonus needs adjacency.',
  );
const howl = (s: string) =>
  adjacent(
    s,
    'Waaagh',
    'Have ' + hero(s).name + ' inside Waaagh! when Boss calls it.',
    'The non-Ork must be beside Boss before the charge.',
  );
const ranged = (s: string) =>
  close(
    s,
    'WayOfTheShortBlade',
    'Keep ' + hero(s).name + ' within Farsight’s support. The target is engaged by another ally.',
    'The normal non-psychic ranged attack needs the shooter within two hexes of Farsight.',
  );
const prior = (s: string) =>
  close(
    s,
    'CrusadeOfWrath',
    'Cover ' + hero(s).name + ' with Crusade of Wrath.',
    'The active reaches allies within two hexes at activation.',
  );
const bossRho = () =>
  contact(
    'Trigger a follow-up when a Mechanical ally attacks the boss.',
    'Optimized Gait checks adjacency to the target.',
    'OptimizedGait',
  );
const intercept = () =>
  contact(
    'The target is beside an ally who used an active this turn. Add Trajann’s adjacency.',
    'Both conditions unlock extra hits for a character’s first non-normal attack.',
    'LegendaryCommander',
  );
const shield = (s: string) =>
  adjacent(
    s,
    'TimesplinterMantle',
    'Start ' + hero(s).name + ' under the Mantle.',
    'The starting position must be beside Thothmek.',
  );
const psyker = (s: string) =>
  adjacent(
    s,
    'InfernalPacts',
    'Boost ' + hero(s).name + ' for a normal ranged attack.',
    'An adjacent Chaos shooter gets an extra Psychic hit.',
  );
const web = () => shot(2, 'WhisperingWeb');
const guided = (s: string) =>
  adjacent(
    s,
    'StructuralAnalyser',
    'Boost ' + hero(s).name + ' against a marked target.',
    'This shooter needs to be beside Darkstrider for the bonus.',
  );
function group(team: string, lead: string, goal: string, a: Check, b: Check, c: Check) {
  const track = 'Guild Raid · ' + team;
  const slug = team.toLowerCase();
  for (const [code, checks] of [
    ['pair', [a, b]],
    ['pivot', [a, c]],
    ['full', [a, b, c]],
  ] as const) {
    const key = 'raid-' + slug + '-' + lead + '-' + code;
    const label = code === 'full' ? 'Full formation' : checks[1].name;
    teamDrills.push(
      formation({
        key,
        track,
        lead,
        skill: code === 'full' ? 'synergy' : 'positioning',
        goal: goal + ' · ' + label,
        checks: [...checks],
        title: team,
        intro: 'Use one boss hex. Ignore special boss rules.',
      }),
    );
  }
}
group(
  'Laviscus',
  'laviscus',
  'Set up the final attack',
  contact(
    'Have the target beside Laviscus while allies build Outrage.',
    'A friendly character’s strongest non-psychic hit can build Outrage before Laviscus attacks normally.',
    'RefusalToBeOutdone',
  ),
  adjacent(
    'gulgortz',
    'Waaagh',
    'Start beside Boss for Waaagh!',
    'Laviscus is not an Ork, so he needs contact at activation.',
  ),
  close(
    'helbrecht',
    'CrusadeOfWrath',
    'Take Helbrecht’s melee buff.',
    'The buff reaches two hexes at activation.',
  ),
);
group('Laviscus', 'gulgortz', 'Share Waaagh!', howl('laviscus'), howl('kariyan'), howl('trajann'));
group('Laviscus', 'aesoth', 'Extend Stand Vigil', vigour('kariyan'), vigour('laviscus'), vigour('trajann'));
group('Laviscus', 'helbrecht', 'Prepare Crusade of Wrath', prior('laviscus'), prior('kariyan'), prior('gulgortz'));
group(
  'Laviscus',
  'trajann',
  'Complete Legendary Commander',
  intercept(),
  adjacent('gulgortz', 'Waaagh', 'Receive Waaagh! from Boss.', 'Trajann needs to be beside Boss at activation.'),
  close('helbrecht', 'CrusadeOfWrath', 'Receive Helbrecht’s bonus.', 'The aura reaches two hexes.'),
);
group(
  'Laviscus',
  'kariyan',
  'Open the burst with Kariyan',
  melee(),
  adjacent(
    'aesoth',
    'StandVigil',
    'Start beside Aesoth for Stand Vigil.',
    'Before a Custodes active, use an adjacent hex.',
  ),
  close('helbrecht', 'CrusadeOfWrath', 'Collect Helbrecht’s melee bonus.', 'Crusade of Wrath reaches two hexes.'),
);
group(
  'Battlesuits',
  'revas',
  'Set up a repeat shot',
  shot(2, 'CyclicIonBlaster'),
  adjacent(
    'actus',
    'GalvanicField',
    'Keep Actus in repair range.',
    'Actus must touch Re’vas to give her another attack.',
  ),
  close(
    'farsight',
    'WayOfTheShortBlade',
    'Stay under Farsight for a shot at the engaged target.',
    'Stay within two hexes of Farsight.',
  ),
);
group('Battlesuits', 'actus', 'Keep two repair choices', repair('revas'), repair('farsight'), repair('anuphet'));
group(
  'Battlesuits',
  'anuphet',
  'Isolate the preferred shooter',
  grant('revas'),
  exclude('farsight'),
  exclude('actus'),
);
group(
  'Battlesuits',
  'farsight',
  'Support the firing line',
  ranged('revas'),
  ranged('darkstrider'),
  ranged('lhykhis'),
);
group(
  'Battlesuits',
  'darkstrider',
  'Mark before the volley',
  shot(2, 'StructuralAnalyser'),
  guided('lhykhis'),
  guided('anuphet'),
);
group(
  'Battlesuits',
  'lhykhis',
  'Apply Whispering Web',
  web(),
  adjacent(
    'darkstrider',
    'StructuralAnalyser',
    'Stay beside Darkstrider for a marked target.',
    'Lhykhis needs adjacency for this bonus.',
  ),
  close(
    'farsight',
    'WayOfTheShortBlade',
    'Stay in Farsight’s aura against an engaged target.',
    'Two hexes is the limit.',
  ),
);
group('Neuro', 'abaddon', 'Share the Chaos bonus', cover('archimatos'), cover('abraxas'), cover('ahriman'));
group('Neuro', 'abraxas', 'Add Psychic hits', psyker('archimatos'), psyker('ahriman'), psyker('yazaghor'));
for (const slug of ['archimatos', 'ahriman', 'yazaghor'])
  group(
    'Neuro',
    slug,
    'Layer two ranged bonuses',
    shot(2),
    adjacent(
      'abraxas',
      'InfernalPacts',
      'Use Infernal Pacts for an extra Psychic hit.',
      'Normal ranged attacks need adjacency to Abraxas.',
    ),
    close(
      'abaddon',
      'FirstAmongTraitors',
      'Keep Abaddon’s damage bonus.',
      'Chaos allies get the bonus within two hexes.',
    ),
  );
group(
  'Neuro',
  'neurothrope',
  'Open with Neuroparasite',
  shot(3, 'Neuroparasite'),
  foe(
    'guard',
    'the flanking Guard',
    3,
    99,
    'Avoid the Guard’s marked two-hex firing range.',
    'The Guard can hit up to two hexes away.',
    'Side',
  ),
  foe(
    'gun',
    'the gun crew',
    4,
    99,
    'Stay outside the gun crew’s three-hex lane.',
    'The gun reaches three hexes.',
    'Gun',
  ),
);
group(
  'AdMech',
  'exitor-rho',
  'Take the contact hex',
  bossRho(),
  adjacent(
    'actus',
    'GalvanicField',
    'Keep Actus in repair range.',
    'A repair beside the boss can produce another attack.',
  ),
  adjacent(
    'anuphet',
    'MyWillBeDoneOverlord',
    'Be eligible for Anuphet’s bonus attack.',
    'Anuphet needs a Mechanical neighbour.',
  ),
);
group(
  'AdMech',
  'anuphet',
  'Reserve the bonus for Rho',
  grant('exitor-rho'),
  exclude('vitruvius'),
  exclude('tan-gida'),
);
group('AdMech', 'thothmek', 'Protect the machines', shield('exitor-rho'), shield('tan-gida'), shield('vitruvius'));
group(
  'AdMech',
  'actus',
  'Reach the repair targets',
  repair('exitor-rho'),
  repair('vitruvius'),
  repair('tan-gida'),
);
group(
  'AdMech',
  'vitruvius',
  'Tag the boss before allies fire',
  shot(2, 'MasterAnnihilator'),
  adjacent(
    'actus',
    'GalvanicField',
    'Leave a repair option for Actus.',
    'Actus can trigger a follow-up from an adjacent ally.',
  ),
  adjacent(
    'thothmek',
    'TimesplinterMantle',
    'Start under the Mantle.',
    'Thothmek needs an adjacent Mechanical ally.',
  ),
);
group(
  'AdMech',
  'ammuk',
  'Guide Mechanical attacks',
  contact(
    'Include the stationary boss in Predictive Guidance for melee allies.',
    'Guidance covers a stationary target within two hexes for eligible melee attackers.',
    'PredictiveGuidance',
    1,
    2,
  ),
  adjacent('actus', 'GalvanicField', 'Allow an Actus repair.', 'Stand beside Actus for a repair.'),
  adjacent(
    'thothmek',
    'TimesplinterMantle',
    'Begin beside Thothmek for protection.',
    'The Mantle checks adjacency at the start.',
  ),
);
