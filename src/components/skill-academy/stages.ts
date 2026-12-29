// Server-side only. The finder and the longer stage write-up share the same
// recommendation. A lesson practises one decision, not a replica of the map.
import type { Guide } from '../battle-tips/guides.ts';
import { heroById } from '../../lib/heroes.mjs';
import { bossKeys } from './training/bosses.ts';
import { courses } from './courses.ts';
import { byKey } from './catalog.ts';
import { skillAcademy } from '../../data/skillAcademy.ts';

type StageMap = Record<string, Record<number, string>>;
export const stages: Record<Guide, StageMap> = {
  indomitus: {
    normal: {
      19: 'certus-two-ranges',
      45: 'five-scarabs',
      60: 'spread-against-thutmose',
      74: 'protect-certus-first',
      75: 'finish-before-orb',
    },
    elite: { 24: 'two-tunnels', 35: 'bellator-1', 37: 'tunnel-into-crossfire', 40: 'range-before-the-burrower' },
  },
  'indomitus-mirror': {
    normal: {
      15: 'vindicta-gap',
      30: 'space-beside-bellator',
      45: 'certus-through-the-line',
      57: 'plug-the-flight-path',
      60: 'incisus-beside-varro',
      74: 'one-eliminator',
      75: 'out-of-the-gauntlets',
    },
    elite: {
      8: 'imospekh-march-scope-heavy',
      16: 'no-landing-for-bellator',
      24: 'one-lane-still-armed',
      25: 'hold-for-two',
      30: 'makhotep-spyder-scope',
      31: 'engage-one-heavy',
      32: 'scatter-before-the-storm',
      37: 'aleph-null-march-scope-heavy',
      39: 'save-piercing-for-inceptors',
      40: 'leave-anuphet-an-exit',
    },
  },
  'fall-of-cadia': {
    normal: {
      26: 'haarken-vox-laser',
      45: 'shorten-the-barrage-clock',
      60: 'sky-strike-support',
      61: 'haarken-vox-smoke',
      69: 'smoke-on-the-flank',
      75: 'break-creed-escort',
    },
    elite: {
      23: 'deep-strike-short',
      26: 'cut-the-call',
      32: 'escape-together',
      33: 'archimatos-gate-smoke',
      35: 'angrax-first-volley',
      40: 'mortar-or-kell',
    },
  },
  'fall-of-cadia-mirror': {
    normal: { 63: 'frag-away-from-sibyll', 75: 'all-hits-on-the-bloodletter' },
    elite: {
      2: 'shroud-clock',
      12: 'shield-the-second-havoc',
      29: 'block-the-charge',
      36: 'clean-ground',
      39: 'bloodletter-screen',
      40: 'suppress-the-havoc',
    },
  },
  octarius: {
    normal: {
      62: 'one-laser-one-repair',
      66: 'full-health-snappa',
      67: 'thin-the-termagants',
      75: 'gibbascrapz-offset-gulgortz-1',
    },
    elite: {
      5: 'aggressor-splash',
      10: 'tank-first-shot',
      24: 'wait-out-duty',
      34: 'watch-the-burrow',
      35: 'one-extra-step',
      36: 'deny-the-pack',
      40: 'psyker-in-the-line',
    },
  },
  'octarius-mirror': {
    normal: { 63: 'banner-behind-burchard', 75: 'too-big-to-push' },
    elite: {
      24: 'stop-the-grots',
      30: 'rippers-at-the-banner',
      32: 'thoread-offset-burchard-0',
      36: 'warrior-cleave',
      39: 'delay-the-armoured-warrior',
      40: 'suppress-before-waaagh',
    },
  },
  'saim-hann': {
    normal: {
      57: 'calandis-offset-aethana-0',
      61: 'blue-or-no-blue',
      63: 'all-is-dust',
      65: 'eldryon-offset-aethana-1',
      66: 'deny-the-split',
      67: 'assign-the-rifle',
      72: 'aethana-pink-rubric',
      75: 'ahriman-second-cast',
    },
    elite: {
      8: 'one-ghost-left',
      18: 'shoot-through-smoke',
      26: 'choose-the-overkill',
      29: 'doom-for-overkill',
      30: 'two-different-ghosts',
      36: 'reposition-onto-ghost',
      39: 'fourth-out-of-line',
      40: 'off-the-flames',
    },
  },
  'saim-hann-mirror': {
    normal: { 67: 'after-the-guardian-moves', 75: 'ra-landing' },
    elite: {
      1: 'fresh-screamer-contact',
      11: 'abraxas-offset-toth-0',
      17: 'second-attacker',
      28: 'withdraw-after-reveal',
      38: 'choose-bolter',
      39: 'rescue-at-the-return',
      40: 'two-guns-and-a-line',
    },
  },
};

type Threat = { name: string; count: number };
// Use the exact threat the battle finder selected for its opening advice.
// Fixed order here gives the same stage a stable recommendation on each visit.
const threats: Record<Guide, Record<string, string[]>> = {
  indomitus: {
    'Necron Warrior': ['warrior-finish', 'bellator-war-certus'],
    'Flayed One': ['block-the-flayed-one', 'flayed-one-reach', 'tigurius-block-flank', 'certus-fort-flank'],
    Deathmark: ['certus-fort-sniper', 'tigurius-block-sniper', 'bellator-fort-sniper', 'certus-war-sniper'],
    'Scarab Swarm': ['five-scarabs', 'bellator-swarm-certus', 'bellator-swarm-wing', 'divide-again'],
    'Ophydian Destroyer': ['cover-the-tunnel', 'certus-drill-bellator'],
  },
  'indomitus-mirror': {
    Eliminator: [
      'aleph-null-imospekh-scope',
      'aleph-null-march-scope',
      'imospekh-march-scope',
      'imospekh-aleph-null-scope',
      'makhotep-spyder-scope',
      'makhotep-imo-scope',
      'makhotep-bugs-scope',
    ],
    Inceptor: ['imospekh-aleph-null-jump', 'cover-the-landing', 'inceptor-repair', 'imospekh-march-jump'],
    'Heavy Intercessor': ['aleph-null-imospekh-heavy', 'imospekh-march-heavy', 'makhotep-imo-heavy'],
    Incisus: ['aleph-null-isolate-incisus'],
  },
  'fall-of-cadia': {
    'Cadian Guardsman': ['horror', 'bloodletter', 'angrax-trap-haarken', 'archimatos-guard-angrax'],
    'Cadian Lascannon Team': [
      'reserve-the-flier',
      'angrax-trap-laser',
      'archimatos-guard-laser',
      'haarken-kill-laser',
      'archimatos-blade-laser',
    ],
    'Cadian Vox-caster': [
      'cut-the-call',
      'angrax-vox-smoke',
      'archimatos-gate-smoke',
      'haarken-vox-smoke',
      'haarken-vox-angrax',
    ],
    'Cadian Mortar Team': ['reach-the-mortar', 'angrax-mortar-archimatos', 'haarken-mortar-archimatos'],
  },
  'fall-of-cadia-mirror': {
    Bloodletter: [
      'bloodletter-screen',
      'sibyll-kut-blade',
      'bloodletter-charge',
      'sibyll-thaddeus-blade',
      'second-nightshroud',
    ],
    'Chaos Terminator': ['keep-kut-between', 'one-hit-past-guard', 'kut-term-thaddeus'],
    'Traitor Guardsman': ['clear-the-guard', 'sibyll-kut-guard', 'kut-shade-guard'],
    'Cadian Lascannon Team': ['shroud-the-laser'],
    Havoc: ['havoc-first', 'shroud-clock', 'kut-shade-havoc', 'sibyll-thaddeus-havoc', 'sibyll-kut-havoc'],
  },
  octarius: {
    Initiate: [
      'pin-the-initiate',
      'gibbascrapz-snappawrecka-blade',
      'gibbascrapz-gulgortz-blade',
      'snappawrecka-blade-gulgortz',
    ],
    'Ork Boy': ['ork-boy-shot'],
    Grot: ['grot-screen'],
    Neophyte: ['neophyte-shot'],
    'Grot Tank': ['gibbascrapz-snappawrecka-tank', 'snappawrecka-field-tank', 'gulgortz-field-tank'],
    'Initiate with Pyreblaster': [
      'close-the-pyre',
      'gibbascrapz-offset-gulgortz-0',
      'snappawrecka-offset-gulgortz-0',
      'gulgortz-field-pyre',
    ],
    Hormagaunt: ['gulgortz-stop-gaunt'],
    Termagant: ['gulgortz-flank-gaunt'],
    'Ripper Swarm': ['watch-the-burrow'],
    'Cadian Guardsman': ['outrange-a-guardsman'],
    'Cadian Lascannon Team': ['gulgortz-field-laser', 'snappawrecka-field-laser', 'gibbascrapz-gulgortz-laser'],
    Aggressor: ['aggressor-splash', 'full-health-snappa', 'gibbascrapz-snappawrecka-frag'],
  },
  'octarius-mirror': {
    Grot: ['grot-block', 'stop-the-grots', 'thoread-grot-boy'],
    'Ork Boy': ['burchard-cluster-5-3', 'burchard-boy-godswyl', 'burchard-cluster-6-3', 'thoread-burchard-boy'],
    'Grot Tank': [
      'tank-weapon',
      'godswyl-shield-tank',
      'thoread-burchard-tank',
      'burchard-shield-tank',
      'thoread-godswyl-tank',
    ],
    Hormagaunt: ['burchard-stop-gaunt'],
    Termagant: ['burchard-flank-gaunt'],
    'Ripper Swarm': ['rippers-at-the-banner'],
    'Tyranid Warrior': ['warrior-cleave', 'thoread-burchard-claw', 'godswyl-hull-claw'],
    'Initiate with Pyreblaster': ['rear-pyre'],
    'Cadian Lascannon Team': ['banner-vs-laser'],
    Stormboy: ['block-the-stormboy'],
  },
  'saim-hann': {
    'Rubric Marine': ['all-is-dust', 'marine-safe-shot', 'eldryon-rubric-calandis', 'aethana-eldryon-rubric'],
    'Pink Horror': ['deny-the-split', 'eldryon-pink-calandis', 'calandis-pink-eldryon'],
    'Traitor Guardsman': ['avoid-traitor-fire'],
    'Cadian Guardsman': ['avoid-cadian-fire'],
    'Cadian Lascannon Team': ['flank-the-gun'],
    Screamer: [
      'eldryon-offset-aethana-0',
      'calandis-offset-aethana-0',
      'aethana-eldryon-dive',
      'calandis-aura-dive',
      'aethana-calandis-dive',
    ],
    Guardian: ['cast-over-cover'],
    'Scarab Occult Terminator': ['one-ghost-left', 'cover-then-finish', 'deny-the-split'],
  },
  'saim-hann-mirror': {
    Guardian: ['guardian-bomb', 'abraxas-space-3-6', 'abraxas-space-3-7', 'abraxas-space-4-6'],
    Warlock: ['warlock-swap', 'flee-the-warlock', 'reserve-the-psychic-hit'],
    'Harlequin Player': [
      'swap-destination',
      'second-attacker',
      'abraxas-yaz-rush',
      'toth-pacts-rush',
      'yazaghor-pacts-rush',
      'abraxas-pact-rush',
    ],
    'Cadian Lascannon Team': ['toth-gun-approach'],
    Wraithguard: [
      'yazaghor-offset-toth-0',
      'abraxas-offset-toth-0',
      'yazaghor-pacts-wraith',
      'toth-pacts-wraith',
      'abraxas-yaz-wraith',
    ],
  },
};

const options: Record<Guide, Record<string, string[]>> = {
  indomitus: { Deathmark: ['close-the-sniper'], 'Ophydian Destroyer': ['two-tunnels'] },
  'indomitus-mirror': { Eliminator: ['one-eliminator'] },
  'fall-of-cadia': {
    'Cadian Lascannon Team': ['one-lascannon', 'one-crew-at-a-time'],
    'Cadian Vox-caster': ['smoke-on-the-flank'],
  },
  'fall-of-cadia-mirror': { Havoc: ['shield-the-second-havoc'] },
  octarius: {
    'Grot Tank': ['repair-the-flank'],
    'Initiate with Pyreblaster': ['gibbascrapz-offset-gulgortz-1', 'snappawrecka-offset-gulgortz-1'],
  },
  'octarius-mirror': { 'Grot Tank': ['hold-behind-two-guns', 'godswyl-hull-tank', 'burchard-hull-tank'] },
  'saim-hann': { Screamer: ['eldryon-offset-aethana-1', 'calandis-offset-aethana-1'] },
  'saim-hann-mirror': {
    'Harlequin Player': ['guard-the-return'],
    Wraithguard: ['yazaghor-offset-toth-1', 'abraxas-offset-toth-1'],
  },
};

function fromThreat(guide: Guide, n: number, { name, count }: Threat) {
  const basic = threats[guide][name] ?? [];
  const extra = count > 1 ? (options[guide][name] ?? []) : [];
  const keys = [...basic, ...extra];
  return keys[n % keys.length];
}
function bossKey(id: string) {
  const slug = heroById.get(id)?.slug;
  if (!slug || !bossKeys[slug]) throw Error('No boss exercise for ' + id);
  return bossKeys[slug];
}
function practiceLink(guide: Guide, key: string, origin: string) {
  const course = courses.find((c) => c.slug === guide)!;
  const map = byKey.get(key);
  const starter = course.keys.includes(key);
  if (!map || (!starter && map.track !== course.track)) throw Error('Missing campaign game ' + guide + ' ' + key);
  return {
    title: map.goal,
    key,
    href: skillAcademy.href + (starter ? '#path-' : '#set-') + guide + '/' + key + '/' + origin,
  };
}
export function bossPractice(guide: Guide, id: string) {
  return practiceLink(guide, bossKey(id), 'boss-' + id);
}
export function stagePractice(guide: Guide, mode: string, n: number, threat?: Threat, bossId?: string) {
  if (guide === 'indomitus' && mode === 'normal' && n <= 4) return;
  const key =
    stages[guide][mode]?.[n] ?? (bossId ? bossKey(bossId) : threat ? fromThreat(guide, n, threat) : undefined);
  if (key) return practiceLink(guide, key, mode + '-' + n);
}

// Only strings and IDs reach the browser. The finder reuses the exact battle
// recommendations, including the override for each difficult stage.
export const stageLabels = new Map<string, string>();
for (const course of courses.filter((c) => c.section === 'Campaigns')) {
  for (const [mode, entries] of Object.entries(stages[course.slug as Guide])) {
    for (const [n, k] of Object.entries(entries)) {
      stageLabels.set(k, course.title + ' · ' + (mode === 'normal' ? 'Normal' : 'Elite') + ' ' + n);
    }
  }
}
