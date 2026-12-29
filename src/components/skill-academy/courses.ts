// Small, curated sequences only. Browser navigation must never import board data.
import type { Guide } from '../battle-tips/guides.ts';
import type { Path } from './paths.ts';

function course(
  slug: string,
  title: string,
  intro: string,
  sequence: string,
  section: string,
  source: string,
  track = title,
): Path {
  return { slug, title, intro, keys: sequence.split(' '), section, source, track };
}
function campaign(slug: Guide, title: string, intro: string, keys: string) {
  return course(slug, title, intro, keys, 'Campaigns', '/campaigns/' + slug + '/#battle-tips');
}
function raid(team: string, intro: string, keys: string) {
  return course(
    team.toLowerCase(),
    team,
    intro,
    keys,
    'Guild Raid',
    '/guild-raid/' + team.toLowerCase() + '/#strategy',
    'Guild Raid · ' + team,
  );
}
function machine(slug: string, title: string, intro: string, keys: string) {
  return course(slug, title, intro, keys, 'Machines of War', '/incursion-mow/' + slug + '/');
}

// Saved answers from the old fixed triangles cannot score the new taps.
// Keep direct links and links inside a path, skill or hero collection useful.
export function currentPracticeHash(hash: string) {
  return hash.split('/').map((part) => {
    const match = /^(galatian|zkar|boudicari)-beside-(.+)$/.exec(part);
    if (!match) return part;
    const key = match[1] + '-deploy-' + match[2];
    return courses.some((p) => p.slug === match[1] && p.keys.includes(key)) ? key : part;
  }).join('/');
}
export const warLessons: Record<string, Record<string, string>> = {
  attack: {
    genestealers: 'hollan-before-judh',
    'double-howl': 'double-howl',
    'yaz-abrax': 'fresh-after-swap',
    'blood-angels': 'reset-the-stance',
    imperials: 'imperial-rescue',
    'zkar-psykers': 'prime-the-cannon',
    'tau-team': 'revas-space-2-8',
    'death-guard': 'death-guard-finish',
    necrons: 'chronometron-stun',
    'dark-angels': 'pin-the-gunner',
  },
  defend: Object.fromEntries(
    [
      'zkar-psykers',
      'death-guard-v2',
      'genestealers',
      'mech-medley',
      'crimj',
      'orks-tau',
      'death-guard',
      'necrons',
      'blood-angels',
      'orks',
    ].map((k) => [k, 'defend-' + k]),
  ),
};
export const courses = [
  campaign(
    'indomitus',
    'Indomitus',
    'Count hits against Scarabs, land three Inceptors and keep Certus out of Deathmark range.',
    'five-scarabs divide-again bellator-1 certus-war-sniper tigurius-cluster-6-4 bellator-swarm-sniper vindicta-cluster-7-4 incisus-first-loss',
  ),
  campaign(
    'indomitus-mirror',
    'Indomitus Mirror',
    'Take one Overwatch shot, choose who gets repaired and give Scarabs another turn.',
    'one-eliminator repair-only-one scarab-relay aleph-null-space-2-5 strategy hold-for-two imospekh-isolate-incisus makhotep-spyder-scope-heavy',
  ),
  campaign(
    'fall-of-cadia',
    'Fall of Cadia',
    'Read overlapping Lascannons, escape red smoke and decide which summon you need.',
    'one-lascannon cut-the-call angrax-trap-smoke horror bloodletter archimatos-space-4-6 haarken-vox-laser-smoke rotbone-odds',
  ),
  campaign(
    'fall-of-cadia-mirror',
    'Fall of Cadia Mirror',
    'Protect Sibyll, cross a Havoc lane and get a hit past a Terminator.',
    'bloodletter-charge shroud-clock havoc-first one-hit-past-guard sibyll-kut-havoc kut-cluster-6-3 thaddeus-isolate-abaddon kut-cluster-8-5',
  ),
  campaign(
    'octarius',
    'Octarius',
    'Repair Snappawrecka, place the Grot Tank and step out of a Pyreblaster line.',
    'full-health-snappa tank-first-shot gibbascrapz-offset-gulgortz-0 waaagh-before-moving gulgortz-space-2-8 snappawrecka-field-laser gulgortz-isolate-thoread gibbascrapz-offset-gulgortz-1',
  ),
  campaign(
    'octarius-mirror',
    'Octarius Mirror',
    'Pick the right weapon, stop two Grots and check the landing after a push.',
    'tank-weapon stop-the-grots push-past-the-tank thoread-before-fire burchard-cluster-5-3 godswyl-isolate-gibbascrapz thoread-offset-burchard-1 burchard-shield-tank',
  ),
  campaign(
    'saim-hann',
    'Saim-Hann',
    'Break a Screamer line, stop a Horror splitting and deny Time Flux.',
    'calandis-offset-aethana-0 deny-the-split cover-then-finish eldryon-rubric-dive aethana-calandis-dive doom calandis-aura-smoke eldryon-offset-aethana-1',
  ),
  campaign(
    'saim-hann-mirror',
    'Saim-Hann Mirror',
    'Check both ends of the swap and save an attack for a Harlequin block.',
    'swap-destination choose-bolter second-attacker reserve-the-psychic-hit yazaghor-offset-toth-0 abraxas-space-4-6 toth-pacts-maugan-wraith two-guns-and-a-line',
  ),
  machine(
    'zkar',
    'Z’Kar',
    'Tap one hex and predict the other two. Land next to a friendly Psyker for an opening attack.',
    'zkar-deploy-abraxas zkar-deploy-archimatos zkar-deploy-neurothrope zkar-deploy-ahriman zkar-deploy-eldryon zkar-deploy-tigurius zkar-deploy-mephiston zkar-deploy-njal zkar-deploy-sibyll zkar-deploy-typhus zkar-deploy-thaumachus zkar-deploy-xybia',
  ),
  machine(
    'galatian',
    'Galatian',
    'Read the space north and northeast of your tap. Place a screen, then protect two Mythic allies.',
    'galatian-deploy-bellator galatian-deploy-calgar galatian-deploy-certus galatian-deploy-tigurius galatian-deploy-thaddeus galatian-deploy-actus galatian-deploy-revas galatian-deploy-farsight galatian-deploy-isabella galatian-deploy-burchard galatian-deploy-exitor-rho galatian-deploy-tan-gida',
  ),
  machine(
    'boudicari',
    'Boudicari',
    'Find room for three hexes next to a character. Trigger an attack and boost a Mythic ally.',
    'boudicari-deploy-trajann boudicari-deploy-kariyan boudicari-deploy-aesoth boudicari-deploy-laviscus boudicari-deploy-gulgortz boudicari-deploy-helbrecht boudicari-deploy-bellator boudicari-deploy-godswyl boudicari-deploy-ragnar boudicari-deploy-vitruvius boudicari-deploy-dante boudicari-deploy-kharn',
  ),
  machine(
    'plagueburst-crawler',
    'Plagueburst Crawler',
    'Aim the secondary at eligible enemies before the mortar spreads Contamination.',
    Array.from({ length: 12 }, (_, i) => 'plagueburst-crossfire-' + (i + 1)).join(' '),
  ),
  raid(
    'Laviscus',
    'Build Outrage before the final normal attack.',
    'master-opening raid-laviscus-gulgortz-pair raid-laviscus-kariyan-pair raid-laviscus-aesoth-full raid-laviscus-helbrecht-pair raid-laviscus-laviscus-full outrage-last',
  ),
  raid(
    'Neuro',
    'Apply Neuroparasite first, then use Psychic damage and Suppression to build it.',
    'seed-before-suppress raid-neuro-neurothrope-pair raid-neuro-abraxas-pair raid-neuro-archimatos-pair raid-neuro-abaddon-full raid-neuro-ahriman-full parasite-cap',
  ),
  raid(
    'Battlesuits',
    'Mark the target, support Re’vas and secure the extra shot.',
    'marker-before-pulse raid-battlesuits-farsight-pair raid-battlesuits-revas-full raid-repair-revas-0 anuphet-choice raid-battlesuits-anuphet-full raid-battlesuits-lhykhis-full',
  ),
  raid(
    'AdMech',
    'Reserve a contact hex for Rho, choose Tan’s stance and time a repair.',
    'rho-before-tan choose-the-imperative raid-admech-exitor-rho-pair raid-repair-exitor-rho-0 raid-admech-anuphet-full raid-repair-tan-gida-0 raid-admech-vitruvius-full',
  ),
  course(
    'war-attack',
    'Guild War attack',
    'Set up a burst, reset War Howl and take away a rescue. Try one decision for each attack core.',
    Object.values(warLessons.attack).join(' '),
    'Battle modes',
    '/guild-wars/attack/',
    'Guild War',
  ),
  course(
    'war-defend',
    'Guild War defence',
    'Place a defender for two allies. Explore each formation without assuming which way the AI will move.',
    Object.values(warLessons.defend).join(' '),
    'Battle modes',
    '/guild-wars/defend/',
  ),
  course(
    'last-stand',
    'Last Stand · All 20 waves',
    'Replay Machine Spirit Resurgent one wave at a time. Cover a Strategic Point, face your own clones and prepare for the final Destroyers.',
    Array.from({ length: 20 }, (_, i) => 'last-stand-wave-' + (i + 1)).join(' '),
    'Battle modes',
    '/news/machine-spirit-resurgent/#waves',
    '',
  ),
  course(
    'survival',
    'Survival',
    'Practise Machine Spirit Resurgent. Hold both points, use pickups and prepare the next wave.',
    'last-stand-two-points repair-or-attack last-stand-repair-kariyan-2 save-the-refresh wave-kariyan-2 spend-the-melee-hits cap-after-fourteen wave-tyrith-4 last-stand-repair-tan-gida-1',
    'Battle modes',
    '/news/machine-spirit-resurgent/#last-stand',
  ),
];
export const tips: Record<Guide, string[]> = {
  indomitus: ['five-scarabs', 'bellator-1', 'certus-war-sniper'],
  'indomitus-mirror': ['one-eliminator', 'repair-only-one', 'scarab-relay'],
  'fall-of-cadia': ['one-lascannon', 'angrax-trap-smoke', 'horror'],
  'fall-of-cadia-mirror': ['bloodletter-charge', 'shroud-clock', 'one-hit-past-guard'],
  octarius: ['full-health-snappa', 'tank-first-shot', 'gibbascrapz-offset-gulgortz-0'],
  'octarius-mirror': ['tank-weapon', 'stop-the-grots', 'push-past-the-tank'],
  'saim-hann': ['calandis-offset-aethana-0', 'deny-the-split', 'cover-then-finish'],
  'saim-hann-mirror': ['swap-destination', 'choose-bolter', 'second-attacker'],
};

// Only accept the existing campaign routes and canonical mission numbers.
// A copied practice URL can then take the player back to the exact plan.
export function returnToBattle(source?: string, stage?: string) {
  if (!source?.startsWith('/campaigns/')) return;
  if (stage && /^boss-[a-zA-Z0-9]+$/.test(stage))
    return {
      label: 'Back to the boss ↗',
      href: source.split('#')[0] + '#' + stage,
    };
  const match = stage?.match(/^(normal|elite)-([1-9][0-9]?)$/);
  if (!match) return;
  const [, mode, number] = match;
  if (Number(number) > (mode === 'elite' ? 40 : 75)) return;
  return {
    label: 'Back to ' + (mode === 'elite' ? 'Elite' : 'Normal') + ' ' + number + ' ↗',
    href: source.split('#')[0] + '?mode=' + mode + '&stage=' + mode + '%3A' + number + '#stage-help',
  };
}

// One optional step beyond a cleared campaign game for each required hero.
// Use a named position in the other mode so players can start immediately.
export const beyondCampaign: Record<string, [path: string, key: string]> = {
  bellator: ['galatian', 'galatian-deploy-bellator'],
  certus: ['last-stand', 'last-stand-wave-8'],
  tigurius: ['last-stand', 'last-stand-wave-3'],
  'aleph-null': ['admech', 'raid-repair-aleph-null-0'],
  imospekh: ['war-defend', 'defend-necrons'],
  makhotep: ['war-defend', 'defend-necrons'],
  angrax: ['last-stand', 'last-stand-wave-18'],
  archimatos: ['neuro', 'raid-neuro-archimatos-full'],
  haarken: ['war-attack', 'haarken-isolate-calgar'],
  kut: ['last-stand', 'last-stand-wave-17'],
  sibyll: ['zkar', 'zkar-deploy-sibyll'],
  thaddeus: ['last-stand', 'last-stand-wave-11'],
  gulgortz: ['laviscus', 'raid-laviscus-gulgortz-pair'],
  gibbascrapz: ['war-defend', 'defend-orks'],
  snappawrecka: ['war-defend', 'defend-orks'],
  burchard: ['galatian', 'galatian-deploy-burchard'],
  godswyl: ['boudicari', 'boudicari-deploy-godswyl'],
  thoread: ['war-attack', 'thoread-war-zone'],
  eldryon: ['zkar', 'zkar-deploy-eldryon'],
  aethana: ['war-attack', 'aethana-war-zone'],
  calandis: ['war-attack', 'calandis-war-zone'],
  abraxas: ['neuro', 'raid-neuro-abraxas-full'],
  yazaghor: ['neuro', 'raid-neuro-yazaghor-pair'],
  toth: ['war-attack', 'cannon-after-cast'],
};
