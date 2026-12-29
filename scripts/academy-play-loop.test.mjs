import test from 'node:test';
import assert from 'node:assert/strict';
import { battles, rankThreats } from '../src/lib/battle-help.ts';
import { availableHeroes, forGuide } from '../src/components/skill-academy/catalog.ts';
import { games } from '../src/components/skill-academy/gameIndex.ts';
import { directory, gameSearch, searchRoute } from '../src/components/skill-academy/directory.ts';
import { battleShortcuts } from '../src/components/skill-academy/battleFinder.ts';
import { bossPractice, stagePractice, stages } from '../src/components/skill-academy/stages.ts';
import { playLoop } from '../src/components/skill-academy/playLoop.ts';
import { funMaps } from '../src/components/skill-academy/fun.ts';
import { describeEntry, taggedRoute, validStep } from '../src/scripts/academyJourney.ts';

const heroes = availableHeroes.map((h) => ({ ...h, featured: forGuide(h.id).map((m) => m.lesson.key) }));
const { groups, rows, resolve } = directory(
  games,
  heroes,
  funMaps.map((m) => m.lesson.key),
);
const search = gameSearch(games, groups);
const campaigns = Object.entries(battles).map(([value, c]) => {
  const keys = (mode) =>
    c[mode]
      .map((battle, i) => {
        const game = stagePractice(value, mode, i + 1, rankThreats(value, battle)[0], battle.boss);
        if (!game) return '';
        return (stages[value][mode][i + 1] ? '*' : '') + game.key;
      })
      .join(',');
  const bosses = c.normal.flatMap(({ boss }) => (boss ? [boss + ':' + bossPractice(value, boss).key] : []));
  return {
    value,
    text: c.name,
    dataset: { normal: keys('normal'), elite: keys('elite'), bosses: bosses.join(',') },
  };
});
const { order, findBattle } = battleShortcuts(campaigns, (guide, key) =>
  groups.get('path-' + guide).keys.includes(key),
);
const run = (solved = new Set()) => playLoop(rows, groups, order, (k) => solved.has(k));

function checkEnd(p, key) {
  assert.ok(p.end?.title, p.position);
  assert.notEqual(p.next.key, p.end.other.key, p.position);
  assert.notEqual(p.next.label, p.end.other.label, p.position);
  for (const target of [p.next, p.end.other]) {
    assert.ok(target.label && !target.label.includes('undefined'));
    assert.notEqual(target.key, key, p.position);
    assert.equal(resolve(target.hash)?.key, target.key, target.hash);
  }
}

test('Indomitus 19 goes directly to 20, even if its puzzle was played in battle 8', () => {
  const { group, key, stage } = resolve(findBattle('indomitus19').href.slice(1));
  const p = run(new Set([findBattle('indomitus8').key]))(group, key, stage);
  assert.equal(p.position, 'Indomitus · Normal 19 of 75');
  assert.equal(p.next.label, 'Indomitus 20');
  assert.equal(p.next.hash, 'set-indomitus/block-the-flayed-one/normal-20');
  assert.equal(p.end, undefined);
});

test('every numbered battle and boss advances in guide order across short and full sets', () => {
  let total = 0,
    repeat = 0,
    switched = 0;
  for (const campaign of campaigns)
    for (const mode of ['normal', 'elite', 'boss']) {
      const slug = campaign.value;
      const steps = order(slug, mode);
      const expected =
        mode === 'boss'
          ? battles[slug].normal.flatMap(({ boss }) => (boss ? [bossPractice(slug, boss)] : []))
          : battles[slug][mode]
              .map((b, i) => stagePractice(slug, mode, i + 1, rankThreats(slug, b)[0], b.boss))
              .filter(Boolean);
      assert.deepEqual(
        steps.map((b) => b.hash),
        expected.map((e) => e.href.split('#')[1]),
      );
      const done = new Set();
      const plan = run(done);
      for (const [i, step] of steps.entries()) {
        const { group, key, stage } = resolve(step.hash);
        // A cached player from before journey tracking must still find the right battle.
        const legacy = resolve(taggedRoute(step.hash, mode === 'boss' ? 'boss' : 'stage_help'));
        assert.equal(legacy.stage, stage);
        assert.equal(legacy.key, key);
        assert.equal(legacy.group, group);
        const current = plan(group, key, stage);
        assert.deepEqual(current.step, {
          topic_id: 'campaign-' + slug,
          step_mode: mode,
          step_number: step.number,
        });
        assert.equal(validStep({ ...current.step, step_source: 'next' }), true, step.hash);
        assert.equal(
          describeEntry(slug, mode === 'boss' ? 'boss' : 'stage_help', step.hash).entry_target,
          stage,
        );
        done.add(key);
        total++;
        if (i === steps.length - 1) {
          checkEnd(current, key);
          if (mode === 'normal') assert.equal(current.next.hash, order(slug, 'elite')[0].hash);
        } else {
          assert.equal(current.next.hash, steps[i + 1].hash, step.hash);
          assert.equal(current.end, undefined);
          if (current.next.key === key) repeat++;
          if (resolve(current.next.hash).group !== group) switched++;
        }
      }
    }
  assert.equal(total, 916 + 40);
  assert.ok(repeat > 0 && switched > 0);
  assert.equal(order('indomitus', 'normal')[0].number, 5);
  assert.deepEqual(order('not-a-campaign', 'normal'), []);
});

test('a Kariyan search plays his lead games first, then offers supporting games and a raid team', () => {
  const hero = groups.get('hero-kariyan');
  const matches = search('Kariyan');
  assert.deepEqual(matches, [...hero.keys, ...hero.guest]);
  const first = resolve(searchRoute(rows.get(matches[0]), groups, 'Kariyan'));
  const done = new Set();
  const plan = run(done);
  const start = plan(first.group, first.key);
  assert.equal(start.next.hash, 'hero-kariyan/spend-the-melee-hits');
  assert.equal(start.next.label, 'Kariyan 2 of 17');
  assert.equal(hero.keys.length, 17);
  for (const [i, key] of hero.keys.entries()) {
    const p = plan(hero, key);
    assert.deepEqual(p.step, { topic_id: 'hero-kariyan', step_mode: 'hero', step_number: i + 1 });
    if (i < 16) assert.equal(p.next.key, matches[i + 1]);
    else {
      checkEnd(p, key);
      assert.equal(p.end.title, 'Kariyan · 17 games solved');
      assert.equal(p.next.label, 'Featuring Kariyan');
      assert.equal(p.next.key, hero.guest[0]);
      assert.equal(resolve(p.end.other.hash).group.id, 'path-laviscus');
    }
    done.add(key);
  }
});

test('all heroes, guest sequences, sets, skills and arcade games reach two distinct playable choices', () => {
  const reached = new Set();
  const exhausted = run(new Set(rows.keys()));
  for (const g of groups.values())
    for (const keys of [g.keys, g.guest]) {
      if (!keys?.length) continue;
      const done = new Set();
      const plan = run(done);
      for (const [i, key] of keys.entries()) {
        const p = plan(g, key);
        if (g.id !== 'fun') {
          assert.equal(validStep({ ...p.step, step_source: 'manual' }), true, g.id);
          assert.equal(p.step.step_number, i + 1);
          assert.equal(p.step.topic_id, g.id);
          if (keys === g.guest) assert.equal(p.step.step_mode, 'guest');
        }
        assert.equal(p.position.includes(i + 1 + ' of ' + keys.length), true, g.id);
        if (i + 1 < keys.length) {
          assert.equal(p.next.hash, g.id + '/' + keys[i + 1]);
          assert.equal(p.end, undefined);
        } else {
          checkEnd(p, key);
          checkEnd(run()(g, key), key);
          checkEnd(exhausted(g, key), key);
        }
        done.add(key);
        reached.add(key);
      }
    }
  assert.equal(reached.size, games.length);
});

test('filtered matches keep their own order across skills and result pages, skipping clears', () => {
  const keys = search('Inceptors');
  assert.ok(keys.length > 6 && new Set(keys.map((k) => rows.get(k).skill)).size > 1);
  const selection = { keys, label: 'Search', route: (k) => searchRoute(rows.get(k), groups, 'Inceptors') };
  const done = new Set([keys[1]]);
  const plan = run(done);
  const first = resolve(keys[0]);
  assert.equal(plan(first.group, first.key, undefined, selection).next.key, keys[2]);
  for (let i = 0; i < keys.length; i++) {
    const { group, key } = resolve(selection.route(keys[i]));
    const p = plan(group, key, undefined, selection);
    if (i === keys.length - 1) {
      checkEnd(p, key);
      assert.equal(p.end.title, 'All matches solved');
    } else assert.equal(p.next.key, keys[i === 0 ? 2 : i + 1]);
    done.add(key);
  }
  const last = resolve(keys.at(-1));
  const midway = run()(last.group, last.key, undefined, selection);
  assert.equal(midway.next.key, keys[0]);
  assert.ok(midway.next.earlier);
  assert.doesNotMatch(midway.end.title, /solved/i);
});

test('finished short courses continue into fresh games even when every starter board was shared', () => {
  for (const g of groups.values())
    if (g.more) {
      const p = run(new Set(g.keys))(g, g.keys.at(-1));
      assert.equal(resolve(p.next.hash).group.id, g.more);
      assert.ok(!g.keys.includes(p.next.key));
    }
  const starter = groups.get('path-first-10');
  const result = run(new Set(starter.keys))(starter, starter.keys.at(-1));
  assert.equal(result.next.hash, 'path-summons/bellator-3');
  assert.equal(resolve(result.end.other.hash).group.id, 'path-indomitus');
});

test('a single game title offers the same hero and skill, while machine and wave runs name the next game', () => {
  const query = 'Catch both Guardsmen';
  const keys = search(query);
  assert.deepEqual(keys, ['kariyan-dodge-the-big-target']);
  const selection = { keys, label: 'Search', route: (key) => searchRoute(rows.get(key), groups, query) };
  const { group, key } = resolve(selection.route(keys[0]));
  const plan = run();
  const finished = plan(group, key, undefined, selection);
  checkEnd(finished, key);
  assert.equal(resolve(finished.next.hash).group.id, 'hero-kariyan');
  assert.equal(resolve(finished.end.other.hash).group.id, group.id);
  const wave = groups.get('path-last-stand');
  assert.equal(plan(wave, wave.keys[0]).next.label, 'Wave 2');
  const machine = groups.get('path-galatian');
  assert.equal(plan(machine, machine.keys[0]).next.label, 'Galatian 2 of 12');
});
