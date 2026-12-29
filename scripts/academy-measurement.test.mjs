// node --experimental-strip-types --test scripts/academy-measurement.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { academyMeasurement, createAcademyMeasurement } from '../src/scripts/academyMeasurement.ts';

const hero = { surface: 'hero', hero: 'toth', family: 'missile-targets' };
const academy = { ...hero, surface: 'academy' };
const today = '2026-12-20';
const daily = { ...hero, surface: 'daily', day: today, position: 1 };
const path = '/beginner-guide/skill-academy/';
function action(key, attempts = 1, correct = false, extra = {}) {
  const { assisted = false, ...others } = extra;
  return { key, action: 'answer', choice: 1, correct, assisted, mirrored: false, wasSolved: false,
    state: { attempts, solved: correct, misses: attempts - Number(correct), assisted }, ...others };
}
function collect(route = '/heroes/toth/') {
  const events = [];
  const measure = createAcademyMeasurement(route, (type, event, params) => events.push({ type, event, ...params }));
  return { events, measure };
}

test('preview never reads analytics, stores identifiers, or sends events even when gtag is installed', () => {
  let calls = 0;
  const original = globalThis.window;
  try {
    globalThis.window = {
      get gtag() { calls++; throw Error('No tag reads'); },
      get localStorage() { calls++; throw Error('No storage reads'); },
    };
    for (const m of [academyMeasurement, createAcademyMeasurement('/heroes/toth/')]) {
      m.record(action('missiles', 1, true), hero);
      m.record(action('missiles', 1, true), daily);
      m.stats('toth');
      m.complete(today, 4);
      m.copy(today, 4);
    }
    assert.equal(calls, 0);
  } finally { globalThis.window = original; }
});

test('one first answer, two misses, explicit retry, reveal then assisted solve, never an extra answer on reveal', () => {
  const { measure, events } = collect();
  for (const detail of [
    action('missiles', 0, false, { action: 'retry' }),
    action('missiles'), action('missiles'),
    action('missiles', 1, false, { action: 'retry' }),
    action('missiles', 1, false, { action: 'retry' }),
    action('missiles', 2),
    action('missiles', 2, true, { action: 'reveal', assisted: true }),
    action('missiles', 2, true, { action: 'reveal', assisted: true }),
    action('missiles', 3, true, { assisted: true }),
    action('missiles', 3, true, { assisted: true }),
    action('missiles', 4, true, { assisted: true, wasSolved: true }),
  ]) measure.record(detail, hero);
  assert.deepEqual(events.map(e => e.event), [
    'academy_start', 'academy_answer', 'academy_retry', 'academy_answer', 'academy_reveal',
    'academy_answer', 'academy_solve',
  ]);
  assert.deepEqual(events.filter(e => e.event === 'academy_answer').map(e => [e.attempt,e.first_answer,e.correct,e.assisted]),
    [[1,1,0,0], [2,0,0,0], [3,0,1,1]]);
  assert.equal(events.at(-1).assisted, 1);
  assert.ok(events.every(e => e.guide_view_id && e.guide_view_id === events[0].guide_view_id
    && e.type === 'event' && e.surface === 'hero' && e.hero_slug === 'toth' && e.page_kind === 'hero'
    && e.measurement_version === 2 && e.lesson_family === 'missile-targets'));
});

test('mirrors and repeats get separate attempts, only an answered distinct map counts as movement', () => {
  const { measure, events } = collect();
  measure.record(action('missiles', 1, true), hero);
  measure.record(action('missiles', 1, true, { action: 'next', wasSolved: true }), hero);
  measure.record(action('missiles', 1, false, { mirrored: true }), { ...hero, variant: 'mirrored', run: 2 });
  measure.record(action('toth-shot', 1, false), hero);
  measure.record(action('toth-shot', 2, true), hero);
  measure.record(action('missiles', 2, true, { mirrored: true }), { ...hero, run: 2 });
  assert.deepEqual(events.filter(e => e.event === 'academy_start').map(e => [e.lesson_id, e.variant, e.run_number]),
    [['missiles','original',1],['missiles','mirrored',2],['toth-shot','original',1]]);
  assert.deepEqual(events.filter(e => e.event === 'academy_next_lesson').map(e =>
    [e.previous_lesson_id,e.lesson_id,e.distinct_lessons]), [['missiles','toth-shot',2]]);
});

test('resuming after refresh, including revealed and solved boards, never fabricates a new first answer', () => {
  const { measure, events } = collect(path);
  measure.record(action('missiles', 3, true, { assisted: true }), academy);
  measure.record(action('toth-shot', 4, true, { wasSolved: true }), academy);
  assert.deepEqual(events.map(e => e.event), ['academy_answer','academy_solve']);
  assert.ok(events.every(e => e.first_answer === 0 && e.assisted === 1));
});

test('shared practice progress differs from a daily run, and a new day starts a separate round', () => {
  const { measure, events } = collect(path);
  const one = action('missiles', 1, true);
  measure.record(one, academy);
  measure.record(one, { ...academy, surface:'fun' });
  measure.record(action('single-file'), { ...academy, surface: 'fun', hero: 'angrax' });
  for (const [i, key] of ['missiles', 'bellator-1', 'shock', 'bloodletter', 'doom'].entries()) {
    measure.record(action(key, 1, i > 0), { ...daily, position: i + 1 });
    if (i === 0) measure.record(action(key, 2, true), daily);
  }
  measure.complete(today, 4);
  measure.complete(today, 5);
  measure.copy(today, 4);
  measure.copy(today, 4);
  measure.record(one, { ...daily, day: '2026-12-21' });
  assert.equal(events.filter(e => e.event === 'academy_start').length, 8);
  assert.equal(events.filter(e => e.event === 'academy_next_lesson').length, 4);
  assert.ok(events.every(e => e.page_kind === 'academy'));
  const scored = events.filter(e => e.challenge_day === today && e.event === 'academy_answer' && e.first_answer);
  assert.equal(scored.reduce((total, event) => total + event.correct, 0), 4);
  assert.deepEqual(scored.map(e => e.map_number), [1,2,3,4,5]);
  assert.deepEqual(events.filter(e => 'round_score' in e).map(e => [e.event,e.round_score,e.challenge_day]),
    [['academy_round_complete',4,today],['academy_result_copy',4,today]]);
  assert.ok(events.some(e => e.surface === 'fun' && e.lesson_id === 'single-file'));
  assert.ok(events.every(e => !('choice' in e) && !('state' in e) && !('text' in e)));
});

test('copying an already completed card after reload requires no repeat completion', () => {
  const {measure,events} = collect(path);
  measure.copy(today, 0);
  assert.deepEqual(events.map(e => [e.event,e.round_score]), [['academy_result_copy',0]]);
});

test('unknown routes, existing guide routes and invalid or identifying input emit nothing', () => {
  for (const route of ['/campaigns/indomitus/','/beginner-guide/','/heroes/','/heroes/top-10/',
    '/heroes/toth/reference/', '/heroes/abraxas/', '/heroes/toth/?name=abc', '/']) {
    const {measure,events} = collect(route);
    measure.record(action('missiles'), hero);
    measure.record(action('missiles'), academy);
    measure.record(action('missiles'), daily);
    measure.stats('toth');
    measure.complete(today, 2);
    measure.copy(today, 2);
    assert.deepEqual(events, []);
  }
  const {measure,events} = collect(path);
  for (const context of [{...daily, day:'2026-02-29'}, {...daily, position:0}, {...daily,position:6},
    {...daily,position:NaN}, {...daily,day:undefined}, {...academy, run:0}, {...academy,hero:'Toth & Abraxas'},
    {...academy,family:'e@mail.com'}, {...academy,variant:'mirrored'}, hero]) {
    measure.record(action('missiles'), context);
  }
  measure.record(action('x?email=me'), academy);
  measure.record(action('missiles', 1, true, { action: 'reveal', assisted: true }), academy);
  measure.complete(today, -1);
  measure.complete(today, 6);
  measure.copy('2026-02-30', 5);
  measure.copy(today, 3.5);
  measure.stats('toth');
  assert.deepEqual(events, []);
});

test('Hero Stats links are distinguishable, counted once per placement per guide document', () => {
  const {measure,events} = collect();
  measure.stats('toth');
  measure.stats('toth', 'ratings');
  measure.stats('toth','tips');
  measure.stats('bellator');
  assert.deepEqual(events.map(e => [e.event, e.placement]), [
    ['academy_stats_link','ratings'], ['academy_stats_link','tips'],
  ]);
  assert.ok(events.every(e => e.hero_slug === 'toth' && e.elapsed_ms >= 0));
});

test('site tag failures never escape into answers, retries, copy, round completion or stats', () => {
  const broken = () => { throw Error('blocked'); };
  assert.doesNotThrow(() => {
    const practice = createAcademyMeasurement('/heroes/toth', broken);
    practice.record(action('missiles'), hero);
    practice.record(action('missiles',1,false,{action:'retry'}), hero);
    practice.stats('toth');
    const arcade = createAcademyMeasurement('/beginner-guide/skill-academy', broken);
    arcade.record(action('missiles',1,true), daily);
    arcade.complete(today, 1);
    arcade.copy(today, 1);
  });
});

// Simulate separate browser documents without installing a tracker or making requests.
let docId = 0;
async function browser(url, area, tag, check) {
  const previous = [globalThis.window, globalThis.document];
  const module = '../src/scripts/academyMeasurement.ts?document=' + ++docId;
  try {
    globalThis.window = { location: new URL(url), get gtag() { return tag(); } };
    globalThis.document = { querySelector: selector => selector === '[data-practice-area]' ? area : null };
    const { academyMeasurement: measure } = await import(module);
    assert.equal((await import(module)).academyMeasurement, measure);
    check(measure);
  } finally {
    for (const [i, key] of ['window', 'document'].entries()) {
      if (previous[i] === undefined) delete globalThis[key];
      else globalThis[key] = previous[i];
    }
  }
}
const site = 'https://terminusmaximus.com';
const guideArea = { dataset: { practiceHero: 'toth' } };
const academyArea = { dataset: {} };

test('local, preview, lookalike and unsupported pages never access the site tag', async () => {
  let reads = 0;
  const off = () => { reads++; };
  function use(m) {
    m.record(action('missiles', 1, true), hero);
    m.stats('toth');
    m.complete(today, 4);
    m.copy(today, 4);
  }
  for (const host of ['http://localhost:4321','http://127.0.0.1','http://[::1]',
    'https://preview.pages.dev','https://www.terminusmaximus.com','https://terminusmaximus.com.example.org',
    'https://terminusmaximus.com:8443','http://terminusmaximus.com']) {
    await browser(host + '/heroes/toth/', guideArea, off, use);
    await browser(host + path, academyArea, off, use);
  }
  for (const route of ['/heroes/','/heroes/top-10/','/heroes/scoring/','/heroes/index/','/heroes/factions/',
    '/heroes/toth//','/heroes/toth/reference/','/heroes/%74oth/','/campaigns/indomitus/','/beginner-guide/']) {
    const slug = route.split('/')[2];
    await browser(site + route, { dataset: { practiceHero: slug } }, off, m => {
      use(m);
      m.stats(slug);
    });
  }
  await browser(site + '/heroes/abraxas/', guideArea, off, use);
  await browser(site + '/heroes/toth/', null, off, use);
  await browser(site + path, guideArea, off, use);
  await browser(site + path + 'extra/', academyArea, off, use);
  assert.equal(reads, 0);
});

test('one production sender per document shares Stats, answers and daily results without leaking input', async () => {
  const events = [];
  const tag = () => (type, event, fields) => events.push({type, event, ...fields});
  await browser(site + '/heroes/toth/?practice=missiles#battle-tips', guideArea, tag, m => {
    m.record(action('missiles', 2, true, { wasSolved: true }), hero);
    assert.equal(events.length, 0);
    m.stats('toth');
    m.record(action('missiles', 1, true), hero);
    m.record(action('missiles', 1, true), hero);
    m.stats('toth');
    assert.equal(new Set(events.map(e => e.guide_view_id)).size, 1);
  });
  await browser(site + path + '?utm_source=test&utm_campaign=qa#arcade', academyArea, tag, m => {
    m.record(action('missiles'), daily);
    m.complete(today, 4);
    m.copy(today, 4);
    m.copy(today, 4);
  });
  assert.deepEqual(events.map(e => e.event), ['academy_stats_link','academy_start','academy_answer',
    'academy_solve','academy_start','academy_answer','academy_round_complete','academy_result_copy']);
  assert.equal(new Set(events.map(e => e.guide_view_id)).size, 2);
  assert.ok(events.every(e => e.type === 'event' && e.measurement_version === 2));
  assert.doesNotMatch(JSON.stringify(events), /utm_|choice|clipboard|practice=|battle-tips/);
});

test('missing, blocked or replaced site tags cannot block the player or replay skipped events', async () => {
  let active, calls = 0;
  await browser(site + path, academyArea, () => active, m => {
    m.record(action('missiles'), daily);
    active = () => { throw Error('blocked'); };
    m.complete(today, 4);
    active = () => { calls++; };
    m.record(action('missiles'), daily);
    m.complete(today, 4);
    m.copy(today, 4);
  });
  assert.equal(calls, 1);
  await browser(site + '/heroes/toth/', guideArea, () => { throw Error('blocked getter'); }, m => {
    m.stats('toth');
    m.record(action('missiles'), hero);
  });
});

test('machine placement attempts stay separate from hero results', () => {
  const { events, measure } = collect(path);
  const context = { surface: 'academy', hero: 'zkar', machine: true };
  measure.record(action('zkar-deploy-abraxas', 1, true), context);
  assert.deepEqual(events.map(e => e.event), ['academy_start', 'academy_answer', 'academy_solve']);
  assert.ok(events.every(e => e.machine_slug === 'zkar' && !('hero_slug' in e)));
  measure.record(action('zkar-deploy-tigurius'), {...context, surface:'daily', day:today, position:1});
  assert.equal(events.length, 3);
});
