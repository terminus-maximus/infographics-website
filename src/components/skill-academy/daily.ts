import type { BattleAction, BoardState } from '../battle-tips/play.ts';
import { emptyPractice, progress, validBoard, type Practice } from './progress.ts';

const epoch = '2026-12-20';
const dayLength = 86_400_000;
const midnight = (day: string) => Date.parse(day + 'T00:00:00Z');
export const dayUTC = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
export const nextReset = (now = Date.now()) => midnight(dayUTC(now)) + dayLength;
function validDay(day: unknown): day is string {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= epoch &&
    Number.isFinite(midnight(day)) && dayUTC(midnight(day)) === day;
}

// Preserve the v1 pool, order and selection rules. Append a new edition with a
// FUTURE UTC boundary when the rotation changes. Never use catalog order or size.
// Tuples contain an exercise ID followed by all its co-leads, with no solutions.
type Entry = readonly [string, string, ...string[]];
export const dailyPoolV1 = {
  targeting: [
    ['missiles', 'thousTerminator'], ['wrath', 'ultraTigurius'],
    ['frag-bomb', 'astraBullgryn'], ['boltstorm', 'templAggressor'],
  ],
  overwatch: [['overwatch', 'necroDestroyer'], ['nightshroud', 'astraPrimarisPsy']],
  positioning: [
    ['assault', 'blackTerminator'], ['doom', 'eldarFarseer'],
    ['push', 'templSwordBrother'], ['command', 'eldarAutarch'],
  ],
  summons: [
    ['bellator-1', 'ultraInceptorSgt'], ['horror', 'blackPossession'], ['strategy', 'necroWarden'],
    ['bellator-2', 'ultraInceptorSgt'], ['bloodletter', 'blackPossession'],
    ['bellator-3', 'ultraInceptorSgt'], ['shock', 'ultraInceptorSgt'],
  ],
  'turn-order': [
    ['power-trip', 'orksKillaKan'], ['swap', 'thousTzaangor', 'thousInfernalMaster'],
    ['waaagh', 'orksWarboss'], ['toth-shot', 'thousTerminator', 'thousInfernalMaster'],
    ['first-screamer', 'thousInfernalMaster'],
  ],
} as const satisfies Record<string, readonly Entry[]>;

const sharesLead = (a: Entry, b: Entry) => a.slice(1).some(id => b.slice(1).includes(id));
function editionOne(n: number) {
  const pool = dailyPoolV1;
  const turn = pool['turn-order'][n % 5];
  const target = pool.targeting[n % 4];
  // Trade the conflicting slot with the one two days later. Neither adjoining
  // day repeats a map, and the two Toth lessons never occur on the same day.
  const clash = (i: number) => i >= 0 && sharesLead(pool.targeting[i % 4], pool['turn-order'][i % 5]);
  const targeting = clash(n) || clash(n - 2) ? pool.targeting[(n + 2) % 4] : target;

  // Give each summoner equal turns, then cycle that hero's individual layouts.
  const summons = pool.summons;
  const rotations = [[summons[0], summons[3], summons[5], summons[6]], [summons[1], summons[4]], [summons[2]]];
  const variants = rotations[n % 3];
  const maps = [
    targeting, pool.overwatch[n % 2], pool.positioning[(n + Math.floor(n / 4)) % 4],
    variants[Math.floor(n / 3) % variants.length], turn,
  ];
  // Steps 1–4 are coprime to five. Every day visits every skill exactly once.
  return maps.map((_, i) => maps[(n + i * (1 + Math.floor(n / 5) % 4)) % 5][0]);
}
const editions = [{ from: epoch, select: editionOne }];
function ordinal(day: string) {
  if (!validDay(day)) throw new RangeError('Invalid daily challenge date');
  return (midnight(day) - midnight(epoch)) / dayLength;
}
export function lineup(day: string): string[] {
  const index = ordinal(day);
  const edition = editions.filter(e => e.from <= day).at(-1)!;
  return edition.select(index);
}

export interface Round {
  day: string;
  number: number;
  keys: string[];
  maps: Record<string, Practice>;
  results: (boolean | null)[];
  answered: number;
  score: number;
  finished: boolean;
}

const ranks = ['Recruit', 'Scout', 'Trooper', 'Sergeant', 'Veteran', 'Commander'];
const remarks = [
  'The enemy commander sends their regards.',
  'That one was definitely on purpose.',
  'My tactical withdrawal went well.',
  'Two decisions are under review.',
  'I was one good idea short.',
  'I’ll be taking questions after the parade.',
];
export function rank(score: number) {
  if (!Number.isInteger(score) || !ranks[score]) throw new RangeError('Invalid daily score');
  return ranks[score];
}
export function shareText(round: Round): string {
  if (!round.finished || round.answered !== 5 || round.results.some(answer => answer === null)) return '';
  return [
    'Terminus Maximus · Daily Challenge #' + round.number,
    round.results.map(correct => correct ? '🟩' : '🟥').join(' '),
    round.score + '/5 · ' + rank(round.score),
    remarks[round.score],
  ].join('\n');
}

type Store = Pick<typeof progress, 'read' | 'write' | 'persistent'>;
type First = { choice: number; correct: boolean; at: number };
const prefix = 'tm.daily.v1.';
const active = prefix + 'active';
const validChoice = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 3;
function validFirst(value: unknown): value is First {
  const mark = value as First;
  return !!mark && validChoice(mark.choice) && typeof mark.correct === 'boolean' && Number.isSafeInteger(mark.at) && mark.at >= 0;
}
function validAttempt(value: unknown): value is BoardState {
  return validBoard(value) && !!value.attempts && value.attempts >= value.misses + Number(value.solved) &&
    (value.shown === undefined || typeof value.shown === 'boolean');
}

// First answers, mutable explanations and explicit finishes are separate records.
// Re-reading before every write prevents a stale tab from replacing another map.
// This is local practice data, with no user identifier and no server calls.
export function createDaily(store: Store = progress) {
  // Keep reads from an earlier page load if storage starts throwing mid-round.
  const observed = new Map<string, unknown>();
  function read<T>(key: string, check: (value: unknown) => value is T): T | undefined {
    const value = store.read(key, check);
    if (value !== undefined) observed.set(key, value);
    if (store.persistent()) return value;
    const cached = observed.get(key);
    return check(cached) ? cached : undefined;
  }
  function write(key: string, value: unknown) {
    observed.set(key, value);
    store.write(key, value);
  }

  function first(id: string) {
    // Two tabs could answer before either sees the other's write. Distinct slots
    // keep both outcomes in that case. Earliest recorded click wins, miss on ties.
    const miss = read(id + '.miss', validFirst);
    const hit = read(id + '.hit', validFirst);
    if (!hit?.correct) return miss?.correct === false ? miss : undefined;
    return miss?.correct === false && miss.at <= hit.at ? miss : hit;
  }

  function load(day: string): Round {
    const keys = lineup(day);
    const maps: Record<string, Practice> = {};
    const results = keys.map(key => {
      const id = prefix + day + '.' + key;
      const mark = first(id);
      maps[key] = emptyPractice();
      if (!mark) return null;
      const state = read(id, validAttempt) ?? {
        solved: mark.correct, misses: Number(!mark.correct),
        assisted: false, attempts: 1, selected: mark.choice,
      };
      const solved = state.solved || mark.correct;
      maps[key] = { cleared: solved, run: 1, state: {
        ...state, firstChoice: mark.choice, firstCorrect: mark.correct, solved,
      } };
      return mark.correct;
    });
    const answered = results.filter(value => value !== null).length;
    const finished = answered === 5 && read(prefix + day + '.finished', (v): v is true => v === true) === true;
    return { day, number: ordinal(day) + 1, keys, maps, results, answered, score: results.filter(Boolean).length, finished };
  }

  function start(day: string) {
    const round = load(day);
    const pinned = read(active, validDay);
    // A stale tab finishing yesterday must not pull today’s active round back.
    if (!pinned || day > pinned) write(active, day);
    return round;
  }

  function today(now = Date.now()) {
    const day = dayUTC(now);
    return start(day < epoch ? epoch : day);
  }

  function current(now = Date.now()) {
    const day = dayUTC(now);
    const pinned = read(active, validDay);
    if (pinned && pinned < day) {
      const held = load(pinned);
      if (!held.finished) return held;
    }
    return load(day < epoch ? epoch : day);
  }

  function record(day: string, detail: BattleAction) {
    const round = load(day);
    const { action, key, state, choice, correct } = detail;
    if (!round.keys.includes(key) || action === 'next' || detail.mirrored || !validAttempt(state)) return round;
    const id = prefix + day + '.' + key;
    const old = round.maps[key].state;
    if (action === 'answer') {
      if (!validChoice(choice) || typeof correct !== 'boolean') return round;
      if (!first(id)) write(id + (correct ? '.hit' : '.miss'), { choice, correct, at: Date.now() });
    } else if (!old || (action !== 'retry' && action !== 'reveal')) return round;
    const mark = first(id);
    if (!mark) return round;
    const solved = state.solved || !!old?.solved || mark.correct;
    const misses = Math.max(state.misses, (old?.misses ?? 0) + Number(action === 'answer' && !correct), Number(!mark.correct));
    const snapshot: BoardState = {
      ...state, solved, misses,
      assisted: state.assisted || !!old?.assisted || action === 'reveal',
      // A stale tab's first success may follow the other tab’s first miss.
      attempts: Math.max(state.attempts!, (old?.attempts ?? 0) + Number(action === 'answer'), misses + Number(solved)),
      firstChoice: mark.choice, firstCorrect: mark.correct,
    };
    write(id, snapshot);
    return start(day);
  }

  function finish(day: string) {
    const round = load(day);
    if (!round.finished && round.answered === 5) {
      write(prefix + day + '.finished', true);
      round.finished = true;
    }
    return round;
  }

  return { current, today, start, record, finish, persistent: store.persistent };
}
