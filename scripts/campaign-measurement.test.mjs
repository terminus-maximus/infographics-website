// node --experimental-strip-types --test scripts/campaign-measurement.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replayTargets, guides } from '../src/components/battle-tips/guides.ts';

globalThis.location = new URL('https://terminusmaximus.com/campaigns/indomitus/');
const { exerciseRun, validStage } = await import('../src/scripts/campaignMeasurement.ts');
const events = [];
globalThis.window = { gtag: (action, event, data) => events.push({ action, event, ...data }) };
const raw = (name) =>
  JSON.parse(readFileSync(new URL('../src/data/campaigns/' + name + '.json', import.meta.url), 'utf8'));

test('only the legal mode and stage pairs qualify for a selected stage', () => {
  for (const mode of ['elite', 'normal']) {
    for (let n = 1; n <= (mode === 'elite' ? 40 : 75); n++) assert.ok(validStage(mode, mode + ':' + n));
    for (const key of [
      '',
      'other:1',
      'normal:0',
      'normal:76',
      'elite:41',
      'elite:01',
      'elite:3.5',
      'elite:3x',
      mode + ':',
      mode + ':1#x',
    ]) {
      assert.equal(validStage(mode, key), false, key);
    }
  }
  assert.equal(validStage('normal', 'elite:38'), false);
  assert.equal(validStage('elite', 'normal:38'), false);
});

test('every guide has a practice destination with the target enemies or boss', () => {
  const targets = {
    indomitus: 'Necron Warrior',
    'indomitus-mirror': 'Cadian Guardsman',
    'fall-of-cadia': 'Cadian Guardsman',
    'fall-of-cadia-mirror': 'Havoc',
    octarius: 'Thoread',
    'octarius-mirror': 'Ork Boy',
    'saim-hann': 'Rubric Marine',
    'saim-hann-mirror': 'Guardian',
  };
  const battles = raw('battles').campaigns;
  const review = raw('review');
  for (const slug of Object.keys(guides)) {
    const key = replayTargets[slug],
      [mode, n] = key.split(':');
    assert.ok(validStage(mode, key));
    const match = battles[slug][mode][Number(n) - 1];
    assert.ok(match.enemies[targets[slug]], slug);
    const records = raw(slug)
      .modes.find((m) => m.id === mode)
      .stages.find((s) => s.number === Number(n)).evidence;
    if (slug === 'saim-hann-mirror') assert.equal(key, 'elite:39');
    assert.ok(
      records.some(
        (e) =>
          !review.unavailable.includes(e.videoId) &&
          (slug !== 'saim-hann-mirror' || (e.videoId === 'G8dyqpkmJJ0' && e.timestampSeconds <= 752)) &&
          !review.pending.includes([slug, key, e.videoId].join(':')) &&
          e.roster.length <= match.slots &&
          battles[slug].trio.every((hero) => e.roster.some((m) => m.characterId === hero)),
      ),
      slug,
    );
  }
});

test('the first attempt, retry, assisted solve and fresh mirrored run have distinct meanings', () => {
  const trial = exerciseRun('wrath', 1, false);
  trial.retry();
  trial.answer(false);
  trial.retry();
  trial.retry();
  trial.answer(false);
  trial.reveal();
  trial.answer(true);
  trial.answer(false);
  trial.answer(true);
  trial.retry();
  const repeated = exerciseRun('wrath', 2, true);
  repeated.answer(true);
  assert.deepEqual(
    events.map((e) => e.event),
    [
      'battle_tip_start',
      'battle_tip_answer',
      'battle_tip_retry',
      'battle_tip_answer',
      'battle_tip_answer',
      'battle_tip_solve',
      'battle_tip_start',
      'battle_tip_answer',
      'battle_tip_solve',
    ],
  );
  assert.deepEqual(
    events
      .filter((e) => e.event === 'battle_tip_answer')
      .map((e) => [e.run_number, e.attempt, e.correct, e.assisted]),
    [
      [1, 1, 0, 0],
      [1, 2, 0, 0],
      [1, 3, 1, 1],
      [2, 1, 1, 0],
    ],
  );
  assert.deepEqual(
    events.filter((e) => e.event === 'battle_tip_start').map((e) => e.variant),
    ['original', 'mirrored'],
  );
  assert.ok(
    events.every(
      (e) =>
        e.guide_view_id === events[0].guide_view_id &&
        e.measurement_version === 1 &&
        e.campaign_id === 'indomitus' &&
        e.lesson_id === 'wrath' &&
        e.action === 'event',
    ),
  );
});

test('missing or blocked analytics do not interrupt choices', () => {
  const trial = exerciseRun('shock', 1, false);
  const count = events.length;
  globalThis.window.gtag = undefined;
  trial.answer(false);
  globalThis.window.gtag = () => {
    throw Error('blocked');
  };
  trial.retry();
  trial.answer(true);
  assert.equal(events.length, count);
});

test('one solved lesson stays attached across its advice, comparison, filter hash and history', async () => {
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  const keys = [
    'window',
    'document',
    'innerWidth',
    'innerHeight',
    'IntersectionObserver',
    'HTMLDetailsElement',
    'Element',
    'getComputedStyle',
  ];
  const captured = [],
    listeners = {};
  let observe;
  class Details {
    constructor(key, table = false) {
      this.dataset = { stage: key, mode: key.split(':')[0] };
      this.open = true;
      this.hidden = false;
      this.table = table;
    }
    hasAttribute(attr) {
      return attr === 'data-stage-row' && this.table;
    }
    contains(el) {
      return el.host === this;
    }
    querySelector() {
      return this;
    }
    querySelectorAll() {
      return [1, 2];
    }
    getBoundingClientRect() {
      return { width: 160, height: 44, left: 0, top: 20, bottom: 64, right: 160 };
    }
  }
  const plan = new Details('elite:39');
  const table = new Details('elite:39', true);
  const other = new Details('elite:40');
  const open = (host) => {
    const link = Object.assign(new Details(host.dataset.stage), {
      host,
      href: 'https://www.youtube.com/watch?v=G8dyqpkmJJ0&t=774s',
      closest() {
        return this;
      },
    });
    listeners.click({ target: link });
  };
  try {
    Object.assign(globalThis, {
      innerWidth: 320,
      innerHeight: 640,
      HTMLDetailsElement: Details,
      Element: Details,
      getComputedStyle: () => ({ visibility: 'visible' }),
      IntersectionObserver: class {
        constructor(fn) {
          observe = fn;
        }
        observe() {}
        disconnect() {}
      },
      document: {
        querySelector: (selector) => (selector.includes('elite:39') ? plan : other),
        visibilityState: 'visible',
        addEventListener: (name, fn) => {
          listeners[name] = fn;
        },
      },
      window: {
        gtag: (action, event, data) => {
          assert.equal(action, 'event');
          captured.push({ event, ...data });
        },
      },
    });
    const { selectHelp, selectReplay, exerciseRun, clearSelection } =
      await import('../src/scripts/campaignMeasurement.ts?history');
    const h = (stageKey, entryType, lessonId) =>
      selectHelp({ stageKey, modeId: 'elite', entryType, resultCount: 2, lessonId });
    exerciseRun('toth-shot', 1, false).answer(true);
    h('elite:39', 'tip', 'toth-shot');
    observe();
    selectReplay(table, 'link');
    observe();
    open(table);
    h('elite:39', 'history');
    observe();
    open(plan);
    selectReplay(table, 'history');
    observe();
    open(table);
    const measured = captured.filter((e) => e.event.startsWith('campaign_'));
    assert.deepEqual(
      measured.map((e) => e.event),
      ['campaign_stage_view', 'campaign_replay_open', 'campaign_replay_open', 'campaign_replay_open'],
    );
    assert.equal(new Set(measured.map((e) => e.selection_id)).size, 1);
    assert.ok(measured.every((e) => e.lesson_id === 'toth-shot' && e.stage_number === 39));
    h('elite:40', 'history');
    observe();
    assert.equal(captured.at(-1).event, 'campaign_stage_view');
    assert.notEqual(captured.at(-1).selection_id, measured[0].selection_id);
    assert.equal(captured.at(-1).lesson_id, undefined);
    clearSelection();
    h('elite:39', 'history');
    observe();
    assert.notEqual(captured.at(-1).selection_id, measured[0].selection_id);

    // A typed battle, a comparison, and a manually opened replay row are distinct paths.
    clearSelection();
    const start = captured.length;
    h('elite:39', 'finder');
    observe();
    h('elite:39', 'finder');
    observe();
    selectReplay(table, 'link');
    observe();
    clearSelection();
    selectReplay(table, 'picker');
    observe();
    const paths = captured.slice(start);
    assert.deepEqual(paths.map((e) => e.entry_type), ['finder', 'picker']);
    assert.notEqual(paths[0].selection_id, paths[1].selection_id);
  } finally {
    for (const key of keys) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else delete globalThis[key];
    }
  }
});
