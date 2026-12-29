// node --experimental-strip-types --test scripts/academy-expansion.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { aboutHero, byKey, forGuide, exercises, boardData } from '../src/components/skill-academy/catalog.ts';
import { battleShortcuts } from '../src/components/skill-academy/battleFinder.ts';
import { normalizeSearch } from '../src/lib/guideSearch.ts';
import { bossKeys } from '../src/components/skill-academy/training/bosses.ts';
import {
  courses,
  currentPracticeHash,
  returnToBattle,
  tips,
  warLessons,
  beyondCampaign,
} from '../src/components/skill-academy/courses.ts';
import { encounters } from '../src/components/skill-academy/training/encounters.ts';
import { stages, stagePractice, bossPractice, stageLabels } from '../src/components/skill-academy/stages.ts';
import { campaigns } from '../src/components/skill-academy/training/campaigns.ts';
import { drills } from '../src/components/skill-academy/training/index.ts';
import { hero } from '../src/components/skill-academy/training/field.ts';
import { roster } from '../src/components/skill-academy/training/roster.ts';
import { roleDrills } from '../src/components/skill-academy/training/roles.ts';
import { approach, routeDrills } from '../src/components/skill-academy/training/routes.ts';
import {
  machineDrills,
  machineRules,
  machineSubjects,
} from '../src/components/skill-academy/training/machines.ts';
import { landings } from '../src/components/skill-academy/training/deployments.ts';
import { tactics } from '../src/components/skill-academy/training/tactics.ts';
import { reactions } from '../src/components/skill-academy/training/reactions.ts';
import { distance, id, area, replayLesson } from '../src/components/battle-tips/position.ts';
import { heroes, heroById } from '../src/lib/heroes.mjs';
import { battles, rankThreats } from '../src/lib/battle-help.ts';
import difficult from '../src/data/campaigns/difficult-failures.json' with { type: 'json' };
import pending from '../src/data/academy-pending.json' with { type: 'json' };
import event from '../src/data/news/machine-spirit-resurgent.json' with { type: 'json' };
import attack from '../src/data/guild-wars/attackers.json' with { type: 'json' };
import teams from '../src/data/guild-wars/editorial.json' with { type: 'json' };
import defend from '../src/data/guild-wars/defenders.json' with { type: 'json' };
import defenceTeams from '../src/data/guild-wars/defend-editorial.json' with { type: 'json' };
import { validateMap } from './academy-review.mjs';

const solution = (lesson) => lesson.choices.find((c) => c.correct);
const unique = (a) => new Set(a).size === a.length;
const eq = (a, b) => id(a) === id(b);
const inRange = (at, where, r) => distance(at, where) <= r;

// Compare relative to the correct move. Ignore IDs, copy, option letters,
// compass orientation and translations so cosmetic variants cannot count twice.
function signature(m) {
  const alternatives = [];
  for (let a = 0; a < 12; a++) {
    function point([q, r]) {
      if (a >= 6) [q, r] = [r, q];
      for (let i = 0; i < a % 6; i++) [q, r] = [-r, r + q];
      return [q, r];
    }
    const [x, y] = point(solution(m.lesson).at);
    function position(h) {
      const [q, r] = point(h);
      return [q - x, r - y].join(',');
    }
    alternatives.push(
      [
        m.primary.join(),
        ...m.lesson.start.pieces.map(([p, t]) => position(p) + t).sort(),
        ...m.lesson.choices.map((c) => position(c.at)).sort(),
      ].join(';'),
    );
  }
  return alternatives.sort()[0];
}

test('ten times the original library without counting restarts, rotations, duplicate goals or shared placements', () => {
  assert.ok(exercises.length >= 1320 && drills.length >= 1188);
  assert.equal(byKey.size, exercises.length);
  assert.ok(unique(drills.map(signature)));
  assert.ok(unique(drills.map((m) => m.primary + ' ' + m.goal)));
  for (const m of drills) {
    assert.ok(m.places.includes('academy') && !m.places.includes('daily'), m.lesson.key);
    assert.ok(m.lesson.key.length < 80);
    // Two equivalent misses can be at the same distance from the defender.
    const answer = solution(m.lesson);
    assert.ok(
      m.lesson.choices.every((c) => c.correct || c.describe !== answer.describe),
      m.lesson.key,
    );
    assert.equal(m.lesson.choices.filter((c) => c.correct).length, 1);
    assert.ok(!('requirements' in boardData(byKey.get(m.lesson.key))));
  }
});

test('every available hero has three guide games, movement and an ability matchup. Held heroes work offline only', () => {
  assert.deepEqual(new Set(roster), new Set(heroes.filter((h) => !pending[h.unit_id]).map((h) => h.slug)));
  for (const h of heroes) {
    const id = h.unit_id;
    if (pending[id]) {
      assert.equal(aboutHero(id).length, 0);
      assert.ok(exercises.every((m) => !m.supporting.includes(id)));
      for (const m of [approach(h.slug), ...roleDrills(h.slug)]) {
        assert.ok(!byKey.has(m.lesson.key));
        validateMap({
          ...m,
          origin: { kind: 'hero', path: '/heroes/' + h.slug + '/' },
          portrait: m.lesson.portraits[id].src,
        });
      }
      continue;
    }
    assert.equal(forGuide(id).length, 3, h.slug);
    assert.ok(aboutHero(id).length >= 4, h.slug);
    for (const ending of ['-approach', '-bodyguard', '-war-zone', '-crossfire']) {
      const m = byKey.get(h.slug + ending);
      assert.deepEqual(m.primary, [id]);
      if (ending === '-approach') continue;
      const actors = m.primary.concat(m.supporting).map((k) => heroById.get(k));
      const rules = actors.flatMap((a) => [...a.abilities, ...a.traits]).map((t) => t.id);
      for (const r of m.rules) assert.ok(rules.includes(r), m.lesson.key + ' missing ' + r);
      if (ending === '-bodyguard')
        assert.ok(
          actors.at(-1).traits.some((t) => t.id === 'BigTarget'),
          m.lesson.key,
        );
    }
  }
});

test('campaign trios, first-move advice, all difficult stages, tip links and battle returns agree', () => {
  let plans = 0,
    specific = 0,
    skipped = 0;
  assert.equal(Object.keys(campaigns).length, 8);
  for (const [slug, [name, ...trio]] of Object.entries(campaigns)) {
    const campaign = battles[slug];
    const roster = new Set([...campaign.trio, ...campaign.optional]);
    for (const m of drills.filter((d) => d.track === name)) {
      for (const [id, h] of Object.entries(m.lesson.portraits)) {
        if (h.side === 'ally') assert.ok(roster.has(id), m.lesson.key + ' ' + id);
      }
      assert.ok(
        m.primary.every((id) => roster.has(id) && m.lesson.portraits[id].side === 'ally'),
        m.lesson.key,
      );
    }
    assert.deepEqual(new Set(trio.map((s) => hero(s).unit_id)), new Set(campaign.trio));
    const course = courses.find((c) => c.slug === slug);
    assert.equal(course.track, name);
    assert.equal(tips[slug].length, 3);
    for (const key of tips[slug]) assert.ok(course.keys.includes(key) && byKey.has(key), key);
    for (const unit of campaign.trio) {
      assert.ok(aboutHero(unit).length >= 20, unit);
      assert.ok(aboutHero(unit).filter((m) => m.track === name).length >= 10, unit);
    }
    const authored = Object.entries(stages[slug]).flatMap(([mode, group]) =>
      Object.keys(group).map((n) => mode + ':' + n),
    );
    assert.deepEqual(new Set(authored), new Set(Object.keys(difficult[slug])));
    for (const mode of ['normal', 'elite'])
      for (const [idx, battle] of campaign[mode].entries()) {
        const n = idx + 1,
          lead = rankThreats(slug, battle)[0];
        const drill = stagePractice(slug, mode, n, lead, battle.boss);
        if (battle.required?.length === 0) {
          assert.equal(drill, undefined);
          skipped++;
          continue;
        }
        const stageKey = mode + ':' + n;
        assert.ok(drill, slug + stageKey);
        const map = byKey.get(drill.key);
        const friendly = Object.entries(map.lesson.portraits ?? {})
          .filter(([, t]) => t.side === 'ally')
          .map(([id]) => id);
        const team = new Set([...(battle.required ?? campaign.trio), ...map.primary, ...friendly]);
        assert.ok(
          [...team].every((id) => roster.has(id)),
          drill.key,
        );
        assert.ok(team.size <= battle.slots, slug + ' ' + stageKey + ' exceeds available slots');
        if (difficult[slug][stageKey]) {
          assert.deepEqual(drill, stagePractice(slug, mode, n));
          specific++;
        }
        const [group, key, stage] = drill.href.split('#')[1].split('/');
        assert.equal(group, (course.keys.includes(key) ? 'path-' : 'set-') + slug);
        assert.equal(key, drill.key);
        assert.equal(
          returnToBattle(course.source, stage).href,
          '/campaigns/' + slug + '/?mode=' + mode + '&stage=' + mode + '%3A' + n + '#stage-help',
        );
        plans++;
      }
  }
  assert.equal(stageLabels.size, specific, 'each difficult battle has its own exercise');
  for (const m of encounters) assert.ok(stageLabels.has(m.lesson.key), m.lesson.key);
  assert.deepEqual({ plans, specific, skipped }, { plans: 916, specific: 90, skipped: 4 });
  for (const invalid of [
    'elite-41',
    'normal-76',
    'elite-0',
    'elite-5#other',
    '//example.org',
    'elite-1/../../',
  ])
    assert.equal(returnToBattle('/campaigns/indomitus/', invalid), undefined);
  assert.equal(returnToBattle('/guild-raid/neuro/', 'elite-12'), undefined);
});

test('typed battle names reach the exact guide exercise, including shared games, aliases and fixed tutorials', () => {
  const options = Object.entries(battles).map(([value, c]) => {
    const keys = (mode) =>
      c[mode]
        .map((b, i) => {
          const link = stagePractice(value, mode, i + 1, rankThreats(value, b)[0], b.boss);
          return link ? (stages[value][mode][i + 1] ? '*' : '') + link.key : '';
        })
        .join(',');
    return { value, text: c.name, dataset: { normal: keys('normal'), elite: keys('elite') } };
  });
  const { findBattle } = battleShortcuts(options, (guide, key) =>
    courses.find((p) => p.slug === guide).keys.includes(key),
  );
  const find = (query) => findBattle(normalizeSearch(query));
  for (const [guide, c] of Object.entries(battles))
    for (const mode of ['normal', 'elite']) {
      for (const [i, b] of c[mode].entries()) {
        const direct = stagePractice(guide, mode, i + 1, rankThreats(guide, b)[0], b.boss);
        const typed = find(c.name + ' ' + mode + ' ' + (i + 1));
        if (!direct) assert.equal(typed, null);
        else assert.equal(typed.href, '#' + direct.href.split('#')[1]);
      }
    }
  assert.deepEqual(find('FoC ME 38'), find('Fall of Cadia Mirror Elite 38'));
  assert.deepEqual(find('SHM Elite 39'), find('Saim-Hann Mirror Elite stage 39'));
  assert.deepEqual(find('Oct M 40'), find('Octarius Mirror Normal battle 40'));
  assert.equal(find('Indomitus Elite 41'), null);
  assert.equal(find('Indomitus 3'), null);
  assert.equal(find('Bellator 3'), undefined);
});

test('the forty boss cards teach the named encounter and return to that card', () => {
  const visited = new Set();
  for (const [slug, c] of Object.entries(battles)) {
    const course = courses.find((p) => p.slug === slug);
    const bosses = c.normal.filter((b) => b.boss);
    assert.equal(bosses.length, 5);
    for (const { boss } of bosses) {
      const link = bossPractice(slug, boss);
      assert.equal(link.key, bossKeys[heroById.get(boss).slug]);
      visited.add(link.key);
      const game = byKey.get(link.key);
      assert.ok(game.supporting.includes(boss), link.key);
      assert.ok(c.trio.includes(game.primary[0]), link.key);
      const [group, key, context] = link.href.split('#')[1].split('/');
      assert.equal(key, link.key);
      assert.equal(group, (course.keys.includes(key) ? 'path-' : 'set-') + slug);
      assert.equal(returnToBattle(course.source, context).href, '/campaigns/' + slug + '/#boss-' + boss);
      for (const mode of ['normal', 'elite']) {
        const n = c[mode].findIndex((b) => b.boss === boss) + 1;
        assert.ok(n);
        if (!difficult[slug][mode + ':' + n])
          assert.equal(stagePractice(slug, mode, n, undefined, boss).key, key);
      }
    }
  }
  assert.equal(visited.size, 40);
  for (const name of ['anuphet', 'bellator', 'archimatos', 'gibbascrapz', 'abraxas']) {
    const { lesson } = byKey.get(bossKeys[name]);
    for (const choice of lesson.choices) {
      const [center] = lesson.start.pieces[0];
      const occupied = lesson.start.pieces.map((p) => p[0]).concat([choice.at]);
      const empty = area(center).filter((h) => !occupied.some((p) => eq(h, p)));
      assert.equal(empty.length, choice.correct ? 0 : 1, lesson.key);
    }
  }
  for (const [name, r] of [
    ['kut', 1],
    ['volk', 3],
    ['tigurius', 2],
    ['jain-zar', 1],
  ]) {
    const [a, b] = byKey.get(bossKeys[name]).lesson.start.pieces;
    assert.ok(inRange(a[0], b[0], r), name);
  }
  const doom = byKey.get(bossKeys.eldryon).lesson;
  const [[enemy], [friend]] = doom.start.pieces;
  for (const c of doom.choices)
    assert.equal(c.correct, distance(c.at, enemy) !== 2 && distance(c.at, friend) === 1);
});

test('all twenty ranked Guild War teams link to exercises using their actual core', () => {
  for (const [side, source, labels] of [
    ['defend', defend, defenceTeams],
    ['attack', attack, teams],
  ]) {
    const path = courses.find((p) => p.slug === 'war-' + side);
    assert.equal(source.teams.length, 10);
    assert.deepEqual(new Set(path.keys), new Set(Object.values(warLessons[side])));
    for (const t of source.teams) {
      const anchor = labels.teams.find((d) => d.id === t.id).anchor;
      const game = byKey.get(warLessons[side][anchor]);
      const core = t.heroes ?? t.core;
      assert.ok(
        game.primary.every((id) => core.includes(id)),
        anchor,
      );
      if (side === 'defend')
        assert.ok(
          game.supporting.every((id) => core.includes(id)),
          anchor,
        );
    }
  }
});

test('a completed campaign exercise offers a related game in another mode for each required hero', () => {
  const primary = Object.values(campaigns).flatMap(([, ...heroes]) => heroes);
  assert.deepEqual(new Set(Object.keys(beyondCampaign)), new Set(primary));
  for (const [slug, [path, key]] of Object.entries(beyondCampaign)) {
    const h = hero(slug);
    const game = byKey.get(key);
    assert.ok(game && [...game.primary, ...game.supporting].includes(h.unit_id), key);
    const course = courses.find((c) => c.slug === path);
    assert.ok(
      course.section !== 'Campaigns' && (course.keys.includes(key) || course.track === game.track),
      key,
    );
  }
});

test('twenty Last Stand exercises follow the archived wave table in order', () => {
  const keys = courses.find((c) => c.slug === 'last-stand').keys;
  assert.equal(keys.length, event.waves.length);
  for (const [i, key] of keys.entries()) {
    const { wave, enemies, clone } = event.waves[i];
    assert.equal(key, 'last-stand-wave-' + wave);
    const game = byKey.get(key);
    assert.equal(game.track, 'Survival');
    assert.ok(game.lesson.when.endsWith('Wave ' + wave));
    const subjects = enemies.map((e) => e.name.toLowerCase().replaceAll('’', "'"));
    for (const [unit, p] of Object.entries(game.lesson.portraits)) {
      if (p.side !== 'enemy') continue;
      const h = heroById.get(unit);
      const names = [h.name, h.full_name, ...h.aliases].map((n) => n.toLowerCase().replaceAll('’', "'"));
      assert.ok(clone || names.some((n) => subjects.includes(n)), key + ' ' + p.name);
    }
  }
});

test('Tyrith can retaliate twice only from the safe flank and both Nightshroud choices start outside Overwatch', () => {
  const t = byKey.get('last-stand-wave-4').lesson;
  const [gun1, gun2, kroot] = t.start.pieces.map((p) => p[0]);
  for (const c of t.choices) {
    assert.equal(c.correct, [gun1, gun2].every((g) => distance(c.at, g) === 2) && distance(c.at, kroot) > 1);
  }
  assert.equal(distance(solution(t).at, kroot), 3);
  const s = byKey.get('last-stand-wave-17').lesson;
  const [sibyll, revas] = s.start.pieces.map((p) => p[0]);
  for (const c of s.choices) {
    assert.ok(distance(revas, c.at) > 2);
    assert.equal(c.correct, distance(sibyll, c.at) === 1);
  }
});

test('each formation has two independently explainable near misses and one solution', () => {
  const boards = drills.filter((m) => m.requirements);
  assert.ok(boards.length > 800);
  for (const { lesson, requirements } of boards) {
    const points = lesson.start.pieces.map((p) => p[0]);
    assert.equal(points.length, requirements.length);
    const failed = [];
    for (const c of lesson.choices) {
      const miss = [];
      for (const [i, { low, high }] of requirements.entries()) {
        const [a, b] = points[i],
          [x, y] = c.at;
        const dist = (Math.abs(a - x) + Math.abs(b - y) + Math.abs(a + b - x - y)) / 2;
        assert.ok(dist > 0);
        if (dist < low || dist > high) miss.push(i);
      }
      assert.equal(miss.length, c.correct ? 0 : 1, lesson.key);
      if (miss.length) assert.ok(c.reason.includes(requirements[miss[0]].why), lesson.key);
      failed.push(...miss);
    }
    assert.equal(new Set(failed).size, 2, lesson.key);
  }
});

// Breadth-first flood with separate distance frontiers. Check every offered
// destination rather than relying on the arrows generated with the puzzle.
function costTo(start, end, obstacles, flight) {
  if (flight) return distance(start, end);
  const seen = new Set(obstacles.map(id));
  let edge = [start];
  for (let cost = 1; cost < 15; cost++) {
    const next = [];
    for (const [q, r] of edge)
      for (const [dq, dr] of [
        [1, 0],
        [-1, 0],
        [0, -1],
        [0, 1],
        [1, -1],
        [-1, 1],
      ]) {
        const h = [q + dq, r + dr];
        if (eq(h, end)) return cost;
        if (!seen.has(id(h))) next.push(h);
        seen.add(id(h));
      }
    edge = next;
  }
  return Infinity;
}
test('movement, flight, firing distance and route lengths are consistent with the hero reference', () => {
  assert.equal(routeDrills.length, roster.length);
  for (const { lesson: l, primary } of routeDrills) {
    const h = heroById.get(primary[0]);
    const flight = h.traits.some((t) => t.id === 'Flying');
    const [[start], [aim, target], ...rocks] = l.start.pieces;
    const obstacles = [...rocks.map((p) => p[0]), ...(target === 'guard' ? [aim] : [])];
    const shot = l.question.includes(' to shoot ');
    const reach = shot ? h.weapons.find((w) => w.kind === 'ranged').range : 1;
    for (const c of l.choices) {
      const cost = costTo(start, c.at, obstacles, flight);
      const gap = distance(c.at, aim);
      const arrows = c.frames[0].arrows;
      assert.equal(arrows.length, cost, l.key);
      assert.ok(c.describe.includes('Shortest route ' + cost + ' '), l.key);
      assert.equal(c.correct, cost <= h.movement && gap >= (shot ? 2 : 1) && gap <= reach, l.key);
      assert.deepEqual(arrows[0][0], start);
      assert.deepEqual(arrows.at(-1)[1], c.at);
      for (const [i, [from, to]] of arrows.entries()) {
        assert.equal(distance(from, to), 1);
        if (i) assert.deepEqual(from, arrows[i - 1][1]);
        if (!flight) assert.ok(!obstacles.some((p) => eq(p, to)));
      }
      if (shot)
        assert.ok(
          rocks.every(([p]) => distance(p, c.at) + distance(p, aim) > gap),
          l.key,
        );
    }
  }
});

// Independent board coordinates in clockwise order from the top. A dot is
// level and unoccupied, an x is blocked, off-map or at a different height.
// The observations group 141 deployments from 37 public Raidman battles.
// See docs/academy-expansion.md for the tap, result and example source links.
const compass = ['N', 'NE', 'SE', 'S', 'SW', 'NW'];
function surrounding([q, r]) {
  return [
    [q, r - 1],
    [q + 1, r - 1],
    [q + 1, r],
    [q, r + 1],
    [q - 1, r + 1],
    [q - 1, r],
  ];
}

test('placement follows the recorded direction on open ground and every observed blocker pattern', () => {
  const observed = {
    'N+NE':
      '...... .....x ....xx ...x.. ...x.x ...xxx ..x... ..x..x ..x.x. ..x.xx ..xx.. ..xx.x ..xxx. ..xxxx',
    'N+NW': '.x..x. .x.xx. .xx... .xxx.. .xxxx.',
    'S+SE': '.x..xx x....x x...x. x...xx xx.... xx...x xx..x. xx..xx',
    'S+SW': 'x.x..x xxx... xxx..x',
    'NE+SE': 'x..x.. x..x.x x..xxx',
    'NW+SW': 'x.xx.. xx.x.. xxxx..',
  };
  const origin = [0, 0];
  const ring = surrounding(origin);
  for (const [actual, patterns] of Object.entries(observed)) {
    for (const mask of patterns.split(' ')) {
      const free = new Set([origin, ...ring.filter((_, i) => mask[i] === '.')].map(id));
      const [landing] = landings(origin, free);
      assert.equal(landing.first + '+' + landing.second, actual, mask);
      assert.deepEqual(landing.tiles, [origin, ...actual.split('+').map((d) => ring[compass.indexOf(d)])]);
    }
  }
  // Including a blocked anchor, an isolated anchor and two non-adjacent gaps.
  for (const free of [ring, [origin], [origin, ring[0], ring[3]]]) {
    assert.deepEqual(landings(origin, new Set(free.map(id))), []);
  }
});

test('the two old winning taps now miss on the original Bellator and Abraxas formations', () => {
  for (const [key, old, units, base, contacts, winner] of [
    [
      'galatian-deploy-bellator',
      1,
      [
        [0, -1],
        [-1, 2],
        [-2, 3],
      ],
      [
        [-1, 0],
        [-1, -1],
        [-2, 0],
      ],
      [1, 2],
      2,
    ],
    [
      'zkar-deploy-abraxas',
      0,
      [
        [-1, 0],
        [0, 1],
        [3, -1],
      ],
      [
        [1, -1],
        [1, -2],
        [2, -2],
      ],
      [2, 2],
      1,
    ],
  ]) {
    const l = byKey.get(key).lesson;
    const choice = l.choices[old];
    assert.deepEqual(
      l.start.pieces.map(([p]) => p),
      units,
    );
    assert.deepEqual(choice.at, base[0]);
    assert.equal(choice.correct, false);
    assert.deepEqual(choice.frames[0].layers.find(([t]) => t === 'aura')[1], base);
    assert.deepEqual(
      units.slice(0, 2).map((p) => Math.min(...base.map((b) => distance(b, p)))),
      contacts,
    );
    assert.equal(l.choices[winner].correct, true);
  }
  assert.match(byKey.get('galatian-deploy-bellator').lesson.choices[1].reason, /Bellator blocks northeast/);
  assert.match(byKey.get('zkar-deploy-abraxas').lesson.choices[0].reason, /no opening attack/i);
});

test('deployment taps resolve from free ground and keep the compass fixed when the units reflect', () => {
  const placements = machineDrills.filter((d) => !d.rules.includes('PlagueburstMortar'));
  assert.equal(placements.length, 36);
  for (const m of placements) {
    const { lesson, primary, rules } = m;
    const subject = machineSubjects.get(primary[0]);
    assert.equal(machineRules.get(rules[0]).kind, 'active');
    assert.equal(m.lesson.icon, rules[0]);
    const [[first, friend], [second, other], [, decoy]] = lesson.start.pieces;
    if (subject.slug === 'zkar') {
      assert.ok(heroById.get(friend).traits.some((t) => t.id === 'Psyker'));
      assert.equal(
        heroById.get(decoy).traits.some((t) => t.id === 'Psyker'),
        rules.includes('CabalOfSorcerers'),
      );
    }
    if (subject.slug === 'galatian' && heroById.has(other)) {
      assert.ok(rules.includes('WisdomOfTheAncients'));
      assert.ok(distance(first, second) > 1);
    }
    if (subject.slug === 'boudicari') assert.equal(heroById.has(decoy), rules.includes('DefiantToTheLast'));
    const replay = replayLesson(lesson);
    assert.deepEqual(
      replay.start.pieces,
      lesson.start.pieces.map(([[q, r], t]) => [[-q || 0, r + q], t]),
    );
    assert.notEqual(
      replay.choices.findIndex((c) => c.correct),
      lesson.choices.findIndex((c) => c.correct),
    );
    for (const l of [lesson, replay]) {
      validateMap({ ...byKey.get(l.key), lesson: l });
      const [[ally], [target], [bait]] = l.start.pieces;
      const all = l.start.pieces.map(([h]) => id(h));
      const free = new Set(l.crop.map(id).filter((p) => !all.includes(p)));
      const outcomes = [];
      assert.equal(l.start.tags, undefined);
      assert.equal(l.choices.length, 3);
      assert.doesNotMatch(l.setup, /any hex|matching trio/i);
      for (const [i, c] of l.choices.entries()) {
        const ring = surrounding(c.at);
        const valid = [
          [0, 1],
          [0, 5],
          [3, 2],
          [3, 4],
          [1, 2],
          [5, 4],
        ].filter((pair) => pair.every((n) => free.has(id(ring[n]))));
        assert.ok(free.has(id(c.at)) && valid.length, l.key);
        const [pair] = valid;
        if (subject.slug === 'boudicari' && valid.length > 1) assert.deepEqual(pair, [0, 1], l.key);
        const tiles = [c.at, ...pair.map((n) => ring[n])];
        all.push(...tiles.map(id));
        const scene = c.frames[0];
        assert.deepEqual(scene.layers.find(([t]) => t === 'aura')[1], tiles, l.key);
        assert.deepEqual(
          scene.tags,
          pair.map((n) => [ring[n], compass[n]]),
        );
        const touches = (p) => tiles.some((h) => distance(p, h) === 1);
        const score = [ally, target].map(touches);
        assert.equal(c.correct, score.every(Boolean), l.key);
        if (c.correct) assert.ok(distance(c.at, ally) > 1 || distance(c.at, target) > 1, l.key);
        if (!score[0] && score[1]) assert.ok(touches(bait), l.key);
        for (const [label, value] of [
          ['hit', true],
          ['miss', false],
        ]) {
          assert.deepEqual(
            scene.layers.find(([t]) => t === label)[1],
            [ally, target].filter((p) => touches(p) === value),
            l.key,
          );
        }
        outcomes.push(score.join());
        assert.ok(l.reading.includes('ABC'[i] + '. ' + c.describe), l.key);
      }
      const oldTap = l.key === 'zkar-deploy-abraxas' && l === lesson;
      assert.deepEqual(
        outcomes.sort(),
        ['false,true', oldTap ? 'false,false' : 'true,false', 'true,true'].sort(),
      );
      assert.ok(unique(all), l.key);
    }
  }
});

test('previous deployment bookmarks lead to fresh practice without sharing old answers', () => {
  for (const { lesson } of machineDrills.filter((m) => m.lesson.deploymentReplay)) {
    const key = lesson.key,
      slug = key.split('-deploy-')[0];
    const old = key.replace('-deploy-', '-beside-');
    assert.ok(!byKey.has(old) && byKey.has(key));
    for (const prefix of [
      '',
      'skill-positioning/',
      'path-' + slug + '/',
      'maps-positioning/',
      'hero-bellator/',
    ]) {
      assert.equal(currentPracticeHash(prefix + old), prefix + key);
      assert.equal(currentPracticeHash(prefix + key), prefix + key);
    }
  }
  for (const other of [
    'space-beside-bellator',
    'zkar-beside-nobody',
    'path-zkar',
    'plagueburst-crossfire-2',
  ]) {
    assert.equal(currentPracticeHash(other), other);
  }
});

test('Plagueburst secondary only suppresses eligible units in its initial blast including the target hex', () => {
  const mortars = machineDrills.filter((d) => d.rules[0] === 'PlagueburstMortar');
  assert.equal(mortars.length, 12);
  assert.equal(machineRules.get('PlagueburstMortar').kind, 'passive');
  let sameCount = 0,
    centre = 0;
  for (const { lesson: l } of mortars) {
    const number = Number(l.question.match(/suppress (\d+)/)[1]);
    const star = l.start.tags.find(([, s]) => s.startsWith('★'));
    for (const c of l.choices) {
      const hits = l.start.tags.filter(([p, s]) => s !== 'Clean' && inRange(c.at, p, 1));
      if (hits.some(([p]) => eq(p, c.at))) centre++;
      if (!c.correct && hits.length === number) sameCount++;
      const frame = c.frames[0];
      assert.deepEqual(
        new Set(frame.layers.find(([t]) => t === 'hit')[1].map(id)),
        new Set(hits.map(([p]) => id(p))),
      );
      assert.equal(frame.layers.find(([t]) => t === 'outline')[1].length, 7);
      assert.equal(c.correct, hits.length === number && (!star || hits.includes(star)), l.key);
    }
  }
  assert.equal(sameCount, 6);
  assert.ok(centre > 0);
});

test('summon space, blocked neighbours, aimed splash, friendly fire and follow-through lines are recomputed', () => {
  for (const { lesson: l } of tactics) {
    const key = l.key;
    const units = l.start.pieces;
    const occupied = new Set(units.map(([p]) => id(p)));
    for (const c of l.choices) {
      if (key.includes('-space-')) {
        const goal = Number(key.split('-').at(-2));
        const free = area(c.at).filter((p) => !occupied.has(id(p)));
        assert.equal(c.correct, free.length >= goal, key);
        assert.deepEqual(
          new Set(c.frames[0].layers.find(([t]) => t === 'hit')[1].map(id)),
          new Set(free.map(id)),
        );
      } else if (key.includes('-cluster-')) {
        const opponents = units.filter(([, t]) => !heroById.has(t)).map((p) => p[0]);
        const close = opponents.filter((p) => inRange(p, c.at, 1));
        const included = opponents.filter(
          (p) =>
            (!key.startsWith('burchard-') || inRange(p, units[0][0], 2)) &&
            (close.includes(p) || (key.startsWith('typhus-') && close.some((x) => inRange(x, p, 1)))),
        );
        const friendly = units.slice(1).some(([p, t]) => heroById.has(t) && inRange(p, c.at, 1));
        assert.equal(c.correct, !friendly && included.length === Number(key.split('-').at(-1)), key);
        assert.deepEqual(
          new Set(c.frames[0].layers.find(([t]) => t === 'hit')[1].map(id)),
          new Set(included.map(id)),
        );
      } else {
        assert.ok(key.includes('-offset-'));
        const dist = distance(c.at, units[0][0]);
        const limit = Number(l.setup.match(/Stay within (\d+)/)[1]);
        const hit = l.start.arrows.some(
          ([attacker, first]) =>
            distance(attacker, c.at) === distance(attacker, first) + dist &&
            (first[0] - attacker[0]) * (c.at[1] - first[1]) ===
              (first[1] - attacker[1]) * (c.at[0] - first[0]),
        );
        assert.equal(c.correct, !hit && dist <= limit, key);
      }
    }
  }
});

test('Survival uses eligible allies and checks the repair recipient, target and Strategic Points separately', () => {
  const permitted = new Set(event.roster.map((x) => x.id));
  for (const m of drills.filter((d) => d.track === 'Survival')) {
    for (const [unit, t] of Object.entries(m.lesson.portraits)) {
      if (t.side === 'ally') assert.ok(permitted.has(unit), m.lesson.key + ' ' + unit);
    }
  }
  for (const { lesson: l } of reactions.filter((d) => d.lesson.key.includes('-repair-'))) {
    const [[actus], [target], ...people] = l.start.pieces;
    for (const c of l.choices) {
      const h = heroById.get(people.find(([p]) => eq(p, c.at))[1]);
      const repair = h.traits.some((t) => t.id === 'Mechanical') || l.key.endsWith('-2');
      const reach = h.weapons.some((w) => distance(c.at, target) <= w.range);
      assert.equal(c.correct, repair && reach && distance(actus, c.at) === 1, l.key);
    }
  }
});
