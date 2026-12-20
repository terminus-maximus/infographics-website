// node --experimental-strip-types --test scripts/academy-daily.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDaily, dailyPoolV1, dayUTC, lineup, nextReset, rank, shareText } from '../src/components/skill-academy/daily.ts';
import { makeStore } from '../src/components/skill-academy/progress.ts';
import { byKey } from '../src/components/skill-academy/catalog.ts';
import { guides } from '../src/components/battle-tips/guides.ts';
import { summonLessons } from '../src/components/new-player/summon-challenge.js';

const start = Date.parse('2026-12-20T00:00:00Z');
const day = dayUTC(start), step = 86_400_000;
const daily = (storage) => createDaily(makeStore(storage));
function fakeStorage() {
  const values = new Map();
  return {
    values,
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, val) { values.set(key, val); },
  };
}
function answer(key, correct, prior, overrides = {}) {
  const choice = byKey.get(key).lesson.choices.findIndex(c => c.correct === correct);
  const state = {
    misses: (prior?.misses ?? 0) + Number(!correct),
    attempts: (prior?.attempts ?? 0) + 1,
    selected: choice, solved: !!prior?.solved || correct, assisted: !!prior?.assisted,
    firstChoice: prior?.firstChoice ?? choice, firstCorrect: prior?.firstCorrect ?? correct,
  };
  return { key, action: 'answer', choice, correct, wasSolved: !!prior?.solved, mirrored: false, assisted: state.assisted, state, ...overrides };
}
const finishAnswers = (engine, date, results) => {
  const keys = lineup(date);
  return results.reduce((_, correct, index) => engine.record(date, answer(keys[index], correct)), undefined);
};

test('the daily selection embeds only the frozen original IDs and the reviewed lead relationships', () => {
  const source = readFileSync(new URL('../src/components/skill-academy/daily.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /from\s*['"][^'"]*(catalog|originals|guides|additions|reference\.json|summon-challenge)/);
  const originals = [...Object.values(guides).flat(), ...summonLessons].map(m => m.key);
  const listed = [];
  for (const [skill, group] of Object.entries(dailyPoolV1)) {
    for (const [key, ...leads] of group) {
      listed.push(key);
      const map = byKey.get(key);
      assert.equal(map.skill, skill);
      assert.deepEqual(map.primary, leads);
      assert.ok(map.places.includes('daily'));
    }
  }
  assert.deepEqual(listed.sort(), originals.sort());
  assert.equal(listed.length, 22);
  assert.ok(!listed.includes('toth-finale'));
});

test('v1 rollout anchors stay stable through reordering, browser refreshes and subsequent editions', () => {
  const anchors = [
    ['2026-12-20', ['missiles', 'overwatch', 'assault', 'bellator-1', 'power-trip']],
    ['2026-12-21', ['nightshroud', 'doom', 'horror', 'swap', 'wrath']],
    ['2026-12-28', ['strategy', 'frag-bomb', 'push', 'toth-shot', 'overwatch']],
    ['2026-12-30', ['missiles', 'bloodletter', 'overwatch', 'power-trip', 'assault']],
    ['2027-01-30', ['nightshroud', 'command', 'strategy', 'swap', 'wrath']],
  ];
  for (const [date, expected] of anchors) {
    const first = lineup(date);
    assert.deepEqual(first, expected);
    first.reverse().push('new-map');
    assert.deepEqual(lineup(date), expected);
    assert.deepEqual(daily().current(Date.parse(date)).keys, expected);
  }
});

test('ten years of daily lineups cover all 22 maps, five skills and distinct co-leads with no adjacent repeat', () => {
  const seen = new Set();
  let previous = [];
  for (let n = 0; n < 3653; n++) {
    const date = dayUTC(start + step * n);
    const keys = lineup(date);
    assert.equal(keys.length, 5, date);
    assert.equal(new Set(keys).size, 5, date);
    const maps = keys.map(k => byKey.get(k));
    assert.equal(new Set(maps.map(m => m.skill)).size, 5, date);
    const leads = maps.flatMap(m => m.primary);
    assert.equal(new Set(leads).size, leads.length, date);
    for (const key of keys) {
      assert.ok(!previous.includes(key), date + ' ' + key);
      seen.add(key);
    }
    previous = keys;
  }
  assert.equal(seen.size, 22);
});

test('reset is UTC midnight across month, leap, Pacific daylight-saving and year boundaries', () => {
  const t = Date.parse('2026-12-20T15:59:59.999-08:00');
  assert.equal(dayUTC(t), '2026-12-20');
  assert.equal(dayUTC(t + 1), '2026-12-21');
  assert.equal(nextReset(t), t + 1);
  assert.equal(nextReset(t + 1), t + 1 + step);
  for (const [before, after] of [
    ['2026-12-31', '2027-01-01'], ['2027-03-14', '2027-03-15'],
    ['2027-11-07', '2027-11-08'], ['2028-02-28', '2028-02-29'], ['2028-02-29', '2028-03-01'],
  ]) {
    assert.equal(dayUTC(nextReset(Date.parse(before + 'T17:45:10Z'))), after);
  }
  assert.equal(daily().current(start + 41 * step).number, 42);
  for (const bad of ['2027-02-29', '2026-12-19', '2026-12-25T00:00Z', '2026-13-01', 'bad', '', null])
    assert.throws(() => lineup(bad), /Invalid daily/);
});

test('first-answer scoring survives two misses, reveal, retry, assisted solve, reload and explanation', () => {
  const s = fakeStorage();
  const d = daily(s);
  const key = lineup(day)[0];
  const miss = answer(key, false);
  const original = d.record(day, miss);
  assert.equal(original.score, 0);
  assert.equal(original.answered, 1);
  assert.equal(d.finish(day).finished, false);
  const retry = { ...miss, action: 'retry', state: { ...miss.state, selected: undefined } };
  d.record(day, retry);
  const second = answer(key, false, retry.state);
  d.record(day, second);
  const good = answer(key, true);
  const reveal = { ...good, action: 'reveal', assisted: true,
    state: { ...second.state, selected: good.choice, shown: true, assisted: true } };
  d.record(day, reveal);
  const resumed = daily(s).current(start);
  assert.equal(resumed.maps[key].state.shown, true);
  assert.equal(resumed.maps[key].state.attempts, 2);
  assert.equal(resumed.maps[key].state.solved, false);
  assert.equal(resumed.score, 0);
  const solved = d.record(day, answer(key, true, resumed.maps[key].state));
  assert.equal(solved.maps[key].state.solved, true);
  assert.equal(solved.maps[key].state.assisted, true);
  assert.equal(solved.maps[key].state.firstChoice, miss.choice);
  assert.deepEqual(solved.results, [false, null, null, null, null]);
  assert.deepEqual(daily(s).current(start).results, solved.results);
  const other = original.keys[1];
  d.record(day, answer(other, true));
  d.record(day, answer(other, false));
  assert.deepEqual(daily(s).current(start).results, [false, true, null, null, null]);
});

test('today is available during an older unfinished round, even before its first answer', () => {
  const s = fakeStorage();
  const d = daily(s);
  const tomorrow = start + step;
  assert.equal(d.current(start).number, 1);
  assert.equal(d.current(tomorrow).number, 2, 'browsing alone must not pin yesterday');
  d.start(day);
  assert.equal(daily(s).current(tomorrow).number, 1);
  const first = d.record(day, answer(lineup(day)[0], true));
  assert.deepEqual(daily(s).current(tomorrow), first, 'a reload preserves yesterday’s active round');
  assert.equal(d.today(tomorrow).number, 2);
  assert.equal(daily(s).current(tomorrow).answered, 0);
  d.record(day, answer(first.keys[1], false));
  assert.equal(daily(s).current(tomorrow).number, 2, 'an older tab cannot steal the active day');
  assert.equal(d.start(day).answered, 2, 'the old records still exist');
});

test('a five-answer round can finish after reset, and explicit finish releases the old day', () => {
  const s = fakeStorage();
  const d = daily(s);
  const answers = [true, true, false, true, true];
  const fifth = finishAnswers(d, day, answers);
  assert.equal(fifth.score, 4);
  assert.equal(fifth.answered, 5);
  assert.equal(fifth.finished, false);
  assert.equal(shareText(fifth), '');
  assert.deepEqual(daily(s).current(start + step), fifth);
  const final = d.finish(day);
  assert.equal(final.finished, true);
  assert.deepEqual(d.finish(day), final);
  assert.deepEqual(daily(s).current(start), final);
  assert.equal(daily(s).current(start + step).answered, 0);
  assert.equal(daily(s).current(start + step).number, 2);
  const copy = shareText(final);
  assert.equal(copy, 'Terminus Maximus · Daily Challenge #1\n🟩 🟩 🟥 🟩 🟩\n4/5 · Veteran\nI was one good idea short.');
  assert.ok(!final.keys.some(key => copy.includes(key)));
  assert.doesNotMatch(copy, /Toth|Bellator|correct|choice|targeting|https?:|[ABC] ·/i);
  for (let score = 0; score <= 5; score++) assert.ok(rank(score));
});

test('disabled, denied and full storage leave scoring, finishing, and copy usable in memory', () => {
  const fail = () => { throw new Error('storage unavailable'); };
  for (const storage of [undefined, {getItem: fail, setItem: fail}, {getItem: () => null, setItem: fail}]) {
    const d = daily(storage);
    const fifth = finishAnswers(d, day, [false, false, false, false, false]);
    assert.equal(fifth.answered, 5);
    assert.equal(d.persistent(), false);
    assert.equal(d.finish(day).score, 0);
    assert.match(shareText(d.current(start)), /0\/5 · Recruit/);
  }
  const storage = fakeStorage();
  const saved = finishAnswers(daily(storage), day, [true, true, false]);
  const refreshed = daily(storage);
  assert.deepEqual(refreshed.current(start), saved);
  storage.setItem = fail;
  const after = refreshed.record(day, answer(saved.keys[3], true));
  assert.deepEqual(after.results, [true, true, false, true, null]);
  assert.equal(refreshed.persistent(), false);
});

test('broken state, an invalid day, a stale tab, and a forged finish cannot inflate results', () => {
  const s = fakeStorage();
  s.values.set('tm.daily.v1.active', JSON.stringify('2027-02-29'));
  s.values.set('tm.daily.v1.' + day + '.finished', 'true');
  s.values.set('tm.daily.v1.' + day + '.missiles.hit', JSON.stringify({ choice: 90, correct: true, at: 0 }));
  s.values.set('tm.daily.v1.' + day + '.missiles.miss', '{');
  const d = daily(s);
  const fresh = d.current(start);
  assert.equal(fresh.number, 1);
  assert.equal(fresh.answered, 0);
  assert.equal(fresh.finished, false);
  const key = fresh.keys[0];
  const right = answer(key, true);
  for (const action of [
    { ...right, key: 'toth-finale' }, { ...right, mirrored: true }, { ...right, choice: 3 },
    { ...right, action: 'retry' }, { ...right, action: 'reveal' }, { ...right, action: 'next' },
    { ...right, state: null }, { ...right, correct: 'true' },
  ]) assert.deepEqual(d.record(day, action), fresh);
  d.record(day, answer(key, false));
  s.values.set('tm.daily.v1.' + day + '.' + key, '{}');
  const recovered = daily(s).current(start);
  assert.equal(recovered.maps[key].state.attempts, 1);
  assert.equal(recovered.maps[key].state.solved, false);
  assert.deepEqual(recovered.results, [false, null, null, null, null]);
});

test('two tabs cannot rescore a miss or erase one another’s maps, and practice keeps a separate score', () => {
  const s = fakeStorage();
  const store = makeStore(s);
  const one = createDaily(store), two = daily(s);
  const [first, second] = one.current(start).keys;
  store.save(first, answer(first, true).state, 2);
  assert.equal(two.current(start).answered, 0);
  one.record(day, answer(first, false));
  two.record(day, answer(second, true));
  two.record(day, answer(first, true));
  const seen = one.current(start);
  assert.deepEqual(seen.results, [false, true, null, null, null]);
  assert.equal(seen.maps[first].state.firstCorrect, false);
  assert.equal(seen.maps[first].state.solved, true);
  assert.equal(seen.maps[first].state.attempts, 2);
  assert.equal(seen.maps[first].run, 1);
  assert.equal(store.current(first).state.firstCorrect, true);
  assert.equal(store.current(first).run, 2);
  assert.deepEqual(daily(s).current(start), seen);
});

test('a genuinely concurrent first answer preserves both writes and breaks an exact time tie conservatively', (t) => {
  t.mock.method(Date, 'now', () => start);
  const storage = fakeStorage();
  const store = makeStore(storage);
  const other = daily(storage);
  const key = lineup(day)[0];
  const first = createDaily({ ...store, write(id, value) {
    if (id.endsWith('.hit')) other.record(day, answer(key, false));
    store.write(id, value);
  } });
  first.record(day, answer(key, true));
  assert.deepEqual(daily(storage).current(start).results, [false, null, null, null, null]);
});
