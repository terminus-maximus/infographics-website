import test from 'node:test';
import assert from 'node:assert/strict';
import { createAcademyMeasurement } from '../src/scripts/academyMeasurement.ts';
import {
  arrival,
  campaignSource,
  describeEntry,
  linkPlacement,
  siteOrigin,
  splitArrival,
  taggedRoute,
} from '../src/scripts/academyJourney.ts';

const guide = siteOrigin + '/campaigns/indomitus/?mode=normal&stage=normal%3A19#stage-help';
const path = '/beginner-guide/skill-academy/';
const known = () => true;
const numbered = 'set-indomitus/block-the-flayed-one/normal-20';

test('the source placement survives a shared destination without becoming a URL or visitor ID', () => {
  for (const [marker, route, target] of [
    ['stage_help', numbered, 'normal-20'],
    ['investment', numbered, 'normal-20'],
    ['difficult_stage', numbered, 'normal-20'],
    ['boss', 'set-indomitus/takedown/boss-necroBoss', 'boss-necroBoss'],
    ['hero', 'hero-kariyan', 'hero-kariyan'],
    ['strategy', 'path-indomitus/five-scarabs', 'five-scarabs'],
    ['tip_next', 'path-indomitus/five-scarabs', 'five-scarabs'],
    ['battle_tip', 'wrath', 'wrath'],
    ['course', 'path-indomitus', 'path-indomitus'],
    ['more', '', 'home'],
    ['search', '', 'home'],
    ['header.graphics', '', 'menu-graphics'],
    ['drawer.heroes', '', 'menu-heroes'],
  ]) {
    const hash = taggedRoute(route, marker);
    const entry = arrival(guide, hash, true, known);
    assert.deepEqual(splitArrival(hash), { route, marker });
    assert.deepEqual(entry, {
      entry_campaign: 'indomitus',
      entry_placement: marker.split('.')[0],
      entry_target: target,
    });
    assert.deepEqual(entry, describeEntry('indomitus', marker, route));
  }
  assert.deepEqual(arrival(siteOrigin + '/campaigns/', '~via=directory', true, known), {
    entry_campaign: 'hub',
    entry_placement: 'directory',
    entry_target: 'home',
  });
  assert.equal(campaignSource('/campaigns/saim-hann-mirror/'), 'saim-hann-mirror');
  assert.equal(campaignSource('/campaigns/unreviewed/'), undefined);
});

test('missing referrers, reloads, spoofed hosts and hand-edited fragments never supply user data', () => {
  const hash = taggedRoute(numbered, 'stage_help');
  for (const bad of [
    '',
    'not a URL',
    guide.replace('https:', 'http:'),
    guide.replace('.com/', '.com.evil/'),
    guide.replace('indomitus', 'someone'),
    siteOrigin + '/heroes/kariyan/',
  ]) {
    assert.deepEqual(arrival(bad, hash, true, known), { entry_placement: 'other' });
  }
  assert.deepEqual(arrival(guide, hash, false, known), { entry_placement: 'other' });
  for (const raw of [
    numbered,
    '~via=unknown',
    '~via=drawer.secret',
    numbered + '/~via=stage_help.secret',
    'hero-private/~via=hero',
    'hero-real@example.com/~via=hero',
    'path-octarius/~via=course',
    'set-indomitus/map/normal-20/secret/~via=stage_help',
    'path-indomitus/map/~via=unknown',
  ]) {
    assert.deepEqual(
      arrival(guide, raw, true, (route) => route !== 'hero-private'),
      { entry_campaign: 'indomitus', entry_placement: 'unknown' },
    );
  }
  assert.deepEqual(
    arrival(guide, hash, true, () => {
      throw Error('no catalogue');
    }),
    { entry_placement: 'other' },
  );
});

test('the same lesson can count at two campaign numbers without inflating the distinct-lesson series', () => {
  const events = [];
  const measure = createAcademyMeasurement(path, (_, event, params) => events.push({ event, ...params }));
  measure.enter(guide, taggedRoute(numbered, 'stage_help'), true, known);
  measure.enter('', '', true, known);
  assert.deepEqual(
    events.map((e) => e.event),
    ['academy_entry'],
  );
  function answer(key, step_number, step_source, run = 1, attempt = 1, correct = true) {
    const input = {
      action: 'answer',
      key,
      correct,
      mirrored: run % 2 === 0,
      state: { attempts: attempt, solved: correct },
    };
    const context = {
      surface: 'academy',
      hero: 'bellator',
      family: 'practice',
      run,
      step: { topic_id: 'campaign-indomitus', step_mode: 'normal', step_number, step_source },
    };
    measure.record({ ...input, action: 'next' }, context);
    measure.record(input, context);
    measure.record(input, context);
  }
  answer('first', 25, 'manual', 1, 1, false);
  answer('first', 25, 'manual', 1, 2);
  answer('shared', 26, 'next');
  answer('shared', 27, 'next', 2);
  answer('last', 28, 'next');
  answer('last', 28, 'replay', 2);
  const answers = events.filter((e) => e.event === 'academy_answer');
  assert.deepEqual(
    answers.map((e) => [e.step_number, e.step_source]),
    [
      [25, 'manual'],
      [25, 'manual'],
      [26, 'next'],
      [27, 'next'],
      [28, 'next'],
      [28, 'replay'],
    ],
  );
  assert.deepEqual(
    events.filter((e) => e.event === 'academy_next_lesson').map((e) => e.distinct_lessons),
    [2, 3],
  );
  assert.equal(new Set(answers.map((e) => e.step_number)).size, 4);
  assert.equal(new Set(answers.map((e) => e.lesson_id)).size, 3);
  assert.ok(
    answers.every(
      (e) =>
        e.entry_placement === 'stage_help' &&
        e.entry_target === 'normal-20' &&
        e.entry_campaign === 'indomitus' &&
        e.step_mode === 'normal' &&
        e.topic_id === 'campaign-indomitus',
    ),
  );
  for (const e of events) {
    assert.equal(e.measurement_version, 2);
    assert.equal(e.guide_view_id, events[0].guide_view_id);
    assert.equal(e.journey_version, ['academy_entry', 'academy_answer'].includes(e.event) ? 1 : undefined);
    assert.ok(Object.keys(e).length - 1 <= 25);
  }
  assert.doesNotMatch(JSON.stringify(events), /https:|~via|stage=|search_text|choice/);
});

test('invalid dimensions cannot leak or suppress existing answers, and embedded, Daily and Fun stay separate', () => {
  const events = [];
  const log = (_, event, params) => events.push({ event, ...params });
  const guideMeasure = createAcademyMeasurement('/heroes/toth/', log);
  guideMeasure.enter(guide, '~via=more', true, known);
  const measure = createAcademyMeasurement(path, log);
  measure.enter('', '', true, known);
  const step = { topic_id: 'hero-toth', step_mode: 'hero', step_number: 1, step_source: 'manual' };
  const detail = {
    action: 'answer',
    key: 'missiles',
    correct: false,
    mirrored: false,
    state: { attempts: 1 },
  };
  guideMeasure.record(detail, { surface: 'hero', hero: 'toth', step });
  measure.record(detail, { surface: 'daily', hero: 'toth', step, day: '2026-12-29', position: 1 });
  measure.record(detail, { surface: 'fun', hero: 'toth', step });
  for (const [i, invalid] of [
    { step_source: 'private' },
    { step_mode: 'private' },
    { topic_id: 'private' },
    { step_number: 0 },
    { step_number: 1.3 },
    { topic_id: 'campaign-indomitus', step_mode: 'normal', step_number: 76 },
  ].entries()) {
    measure.record(
      { ...detail, key: 'map-' + i },
      { surface: 'academy', hero: 'toth', step: { ...step, ...invalid } },
    );
  }
  assert.equal(events.filter((e) => e.event === 'academy_entry').length, 1);
  assert.equal(events.filter((e) => e.event === 'academy_answer').length, 9);
  assert.ok(events.every((e) => !('step_source' in e)));
  assert.doesNotMatch(JSON.stringify(events), /private/);
  const broken = createAcademyMeasurement(path, () => {
    throw Error('blocked');
  });
  assert.doesNotThrow(() => broken.enter(guide, taggedRoute(numbered, 'stage_help'), true, known));
});

test('link classification distinguishes the same exercise inside different Campaign Guide controls', () => {
  for (const [cls, ancestor, expected] of [
    ['.stage-practice', '[data-help-stage]', 'stage_help'],
    ['.stage-practice', '#investment-plan', 'investment'],
    ['.stage-practice', '.stage-card', 'difficult_stage'],
    ['.stage-practice', '.boss-card', 'boss'],
    ['.tip-practice', '', 'strategy'],
    ['.academy-course', '', 'course'],
    ['[data-continue-guide]', '', 'tip_next'],
    ['[data-academy-link]', '', 'battle_tip'],
    ['.more-to-explore-card', '', 'more'],
  ]) {
    const link = {
      dataset: {},
      hash: '#' + numbered,
      closest: (q) => q === ancestor,
      matches: (q) => q === cls,
    };
    assert.equal(linkPlacement(link, 'indomitus'), expected);
  }
});

test('guide activation records one click, leaves Back clean and never blocks normal or middle-click navigation', async () => {
  const saved = new Map(['location', 'window', 'document', 'Element'].map((k) => [k, globalThis[k]]));
  const events = [],
    listeners = new Map();
  const href = siteOrigin + path + '#' + numbered;
  const link = Object.assign(new URL(href), {
    dataset: {},
    hasAttribute: () => false,
    getAttribute: () => link.href,
    setAttribute: (_, value) => {
      link.href = value;
    },
    matches: (selector) => selector === '.stage-practice',
    closest: (selector) => selector === '[data-help-stage]',
  });
  try {
    globalThis.location = new URL(guide);
    globalThis.window = {
      gtag: (_, name, fields) => events.push({ name, ...fields }),
      addEventListener() {},
    };
    globalThis.document = {
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
    };
    globalThis.Element = class {
      closest(selector) {
        return selector === 'a[href]' ? link : null;
      }
    };
    const source = await import('../src/scripts/campaignMeasurement.ts?journey-test');
    source.connectAcademyLinks();
    source.connectAcademyLinks();
    const activate = (type, button, extra = {}) => {
      for (const handler of listeners.get(type)) handler({ type, button, target: new Element(), ...extra });
    };
    activate('click', 0, { defaultPrevented: true });
    activate('auxclick', 2);
    activate('click', 0, { altKey: true });
    link.href = 'https://example.com' + path;
    activate('click', 0);
    assert.deepEqual(events, []);
    link.href = href;
    for (const [type, button] of [
      ['click', 0],
      ['auxclick', 1],
    ]) {
      activate(type, button);
      assert.equal(link.hash, '#' + taggedRoute(numbered, 'stage_help'));
      await new Promise((resolve) => setTimeout(resolve, 5));
      assert.equal(link.href, href);
    }
    assert.equal(events.length, 2);
    assert.ok(
      events.every(
        (e) =>
          e.name === 'campaign_academy_click' &&
          e.measurement_version === 1 &&
          e.entry_campaign === 'indomitus' &&
          e.entry_placement === 'stage_help' &&
          e.entry_target === 'normal-20' &&
          e.journey_version === 1 &&
          e.guide_view_id === events[0].guide_view_id,
      ),
    );
    source.exerciseRun('wrath', 1, false).answer(true);
    assert.equal(events.at(-1).guide_view_id, events[0].guide_view_id);
    assert.doesNotMatch(JSON.stringify(events), /https:|~via|stage=/);
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});
