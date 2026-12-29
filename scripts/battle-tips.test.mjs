// node --experimental-strip-types --test scripts/battle-tips.test.mjs scripts/bellator-summons.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { guides, replayTargets } from '../src/components/battle-tips/guides.ts';
import { skills, identity, exercises, forGuide } from '../src/components/skill-academy/catalog.ts';
import { academyBanner, skillAcademy } from '../src/data/skillAcademy.ts';
import { boardCells, distance, near, area, id } from '../src/components/battle-tips/position.ts';
import { token } from '../src/components/battle-tips/pieces.ts';
import { summonLessons } from '../src/components/new-player/summon-challenge.js';

const all = [...Object.values(guides).flat(), ...summonLessons];
const lesson = (key) => all.find((l) => l.key === key);
const placements = (s, key) => s.pieces.filter((p) => p[1] === key).map(([h]) => h);
const hero = (s, key) => placements(s, key)[0];
const locations = (key, name) => placements(lesson(key).start, name);
const choices = (key) => lesson(key).choices;
const spots = (key) => choices(key).map((c) => c.at);
const solution = (key) => choices(key).find((c) => c.correct);
const final = (c) => c.frames.at(-1);
const reference = JSON.parse(
  readFileSync(new URL('../src/data/heroes/reference.json', import.meta.url)),
).heroes;
const machines = JSON.parse(readFileSync(new URL('../src/data/incursion/machine-reference.json',import.meta.url))).machines;
const info = (key) => reference.find((h) => h.name === key);
const publicFile = (path) => assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path);

test('Skill Academy lists each original position once, with its own link and source guide', () => {
  const maps = skills.flatMap(s => s.maps);
  const originals = maps.filter(m => ['campaign','beginner'].includes(m.origin.kind));
  assert.deepEqual(originals.map(m => m.lesson.key).sort(), all.map(l => l.key).sort());
  assert.equal(new Set(maps.map(m => m.lesson.key)).size, maps.length);
  assert.equal(new Set(skills.map(s => s.slug)).size, skills.length);
  publicFile(skillAcademy.image);
  Object.values(academyBanner).forEach(publicFile);
  for (const skill of skills) {
    publicFile(skill.art);
    assert.ok(skill.maps.length, skill.title);
    for (const map of skill.maps) {
      const key = map.lesson.key;
      assert.match(key, /^[a-z0-9-]+$/);
      if (['campaign','beginner'].includes(map.origin.kind)) assert.equal(map.lesson, lesson(key), key + ' must use the original lesson object');
      assert.ok(map.goal && map.hero && map.portrait, key);
      publicFile(map.portrait);
      for (const term of [map.hero, map.origin.name, map.lesson.ability, skill.title]) {
        assert.ok(map.terms.includes(term), key + ' missing ' + term);
      }
      if (['hero','machine'].includes(map.origin.kind)) {
        assert.ok(map.primary.some(id => identity(id).path === map.origin.path));
        assert.equal(map.beginner, false);
        continue;
      }
      const guide = Object.keys(guides).find(name => guides[name].includes(map.lesson));
      assert.equal(map.beginner, summonLessons.includes(map.lesson));
      assert.equal(map.origin.path, guide ? '/campaigns/' + guide + '/' : '/beginner-guide/');
      const showReplay = guide && (guide !== 'saim-hann-mirror' || ['swap', 'toth-shot'].includes(key));
      assert.equal(map.replayKey, showReplay ? replayTargets[guide] : undefined, key);
    }
  }
});

test('each face belongs to its recorded lead, even if a teammate supplies the ability', () => {
  for (const map of exercises) {
    assert.equal(map.portrait, identity(map.primary[0]).portrait, map.lesson.key);
    if(map.origin.kind==='machine'){
      const m=machines.find(m=>m.unit_id===map.primary[0]);
      assert.equal(m.round_portrait.src,map.portrait);
      assert.ok(m.abilities.some(a=>a.id===map.lesson.icon && a.icon.src===map.lesson.iconSrc));
    }else assert.ok(reference.some(h => h.unit_id === map.primary[0]));
    assert.ok(map.primary.every(id => map.hero.includes(identity(id).name)));
  }
  assert.deepEqual(forGuide('thousTerminator').map(m => m.lesson.key), ['missiles', 'toth-shot', 'hold-the-ghost']);
  assert.deepEqual(forGuide('thousInfernalMaster').slice(0,3).map(m => m.lesson.key), ['first-screamer','swap','toth-shot']);
  assert.ok(!forGuide('ultraEliminatorSgt').some(m => m.lesson.key === 'bellator-2'));
});

test('Toth can double a marked missile target and still practise the post-swap shot', () => {
  const marked = lesson('missiles').start.tags.map(([h]) => id(h));
  assert.ok(marked.includes(id(solution('missiles').at)));
  assert.match(lesson('toth-shot').setup, /Maelstrom is active.*swapped.*Toth still has his normal shot/);
});

test('related puzzles stay together and each landing board has a distinct name', () => {
  const group = slug => skills.find(s => s.slug === slug).maps.filter(m => m.origin.kind !== 'hero');
  assert.deepEqual(group('overwatch').map(m => m.lesson.key), ['overwatch', 'nightshroud']);
  const bellator = group('summons').filter(m => m.hero === 'Bellator');
  assert.deepEqual(bellator.map(m => m.lesson.key), [...summonLessons.map(l => l.key), 'shock']);
  assert.equal(new Set(bellator.map(m => m.goal)).size, bellator.length);
  assert.equal(new Set(bellator.filter(m => m.beginner).map(m => m.origin.context)).size, summonLessons.length);
});

test('every scored choice gives one immediate sentence of explanation', () => {
  const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });
  for (const map of all) {
    for (const [index, option] of map.choices.entries()) {
      const context = map.key + ' choice ' + (index + 1);
      assert.equal([...sentences.segment(option.reason)].length, 1, context);
      assert.match(option.reason, /[.!?]$/u, context);
    }
  }
});

test('all nine destinations have unique, bounded and non-overlapping practice positions', () => {
  assert.equal(Object.keys(guides).length, 8);
  assert.equal(all.length, 22);
  assert.equal(new Set(all.map((l) => l.key)).size, all.length);
  for (const map of all) {
    publicFile('/images/abilities/' + map.icon + '.webp');
    const cells = new Set(boardCells(map).map(id));
    const inBounds = (h) => assert.ok(cells.has(id(h)), map.key + ' missing ' + h);
    assert.equal(choices(map.key).filter((c) => c.correct).length, 1, map.key);
    assert.equal(new Set(spots(map.key).map(id)).size, map.choices.length);
    assert.ok([2, 3].includes(map.choices.length));
    for (const c of map.choices) {
      inBounds(c.at);
      assert.ok(c.result && c.describe && c.reason && c.frames.length);
      assert.ok(!c.result.includes('Incorrect') && !c.result.includes('Correct'));
    }
    for (const s of [map.start, ...map.choices.flatMap((c) => c.frames)]) {
      const occupied = new Set();
      for (const [h, key] of s.pieces ?? map.start.pieces) {
        inBounds(h);
        assert.ok(!occupied.has(id(h)), map.key + ' overlap ' + h);
        occupied.add(id(h));
        if (token(key).src) publicFile(token(key).src);
      }
      for (const [a, b] of s.arrows ?? []) {
        inBounds(a);
        inBounds(b);
        assert.notDeepEqual(a, b);
      }
      for (const [h] of s.tags ?? []) inBounds(h);
      for (const [, hexes] of s.layers ?? []) hexes.forEach(inBounds);
    }
  }
});

test('Bellator preserves the original three boards, including blockers and a different winning target on each', () => {
  assert.deepEqual(
    summonLessons.map((l) => l.choices.map((c) => c.count)),
    [
      [1, 3, 2],
      [2, 1, 3],
      [3, 2, 1],
    ],
  );
  assert.deepEqual(
    summonLessons[0].choices.map((c) => c.label),
    ['Scarab Swarm', 'Aleph-Null', 'Makhotep'],
  );
  for (const m of summonLessons)
    for (const c of m.choices) {
      assert.equal(placements(final(c), 'inceptor').length, c.count);
      assert.equal(c.correct, c.count === 3);
      assert.ok(near(c.at, hero(final(c), 'Bella')));
    }
});

test('Screamers prefer the only unoccupied shared hex, then the swap leaves room for the normal shot', () => {
  const start = lesson('first-screamer').start;
  const caster = hero(start, 'Abrax'),
    enemy = hero(start, 'enemy');
  const open = area(caster).filter((h) => !start.pieces.some(([p]) => id(h) === id(p)));
  assert.equal(distance(hero(start, 'pink'), enemy), 2);
  assert.deepEqual(
    open.filter((h) => near(h, enemy)),
    [solution('first-screamer').at],
  );
  assert.deepEqual(
    spots('first-screamer').map((h) => [near(h, caster), near(h, enemy)]),
    [
      [false, true],
      [true, false],
      [true, true],
    ],
  );
  const ring = lesson('swap').start,
    old = hero(ring, 'Abrax'),
    yaz = hero(ring, 'Yaz'),
    foe = hero(ring, 'enemy');
  assert.equal(ring.pieces.filter(([h]) => near(h, old)).length, 6);
  assert.equal(distance(yaz, foe), 2);
  const swap = solution('swap');
  assert.deepEqual(swap.at, yaz);
  assert.deepEqual(
    swap.frames.map((s) => s.title),
    ['Attack', 'Swap', 'Room'],
  );
  assert.deepEqual(hero(final(swap), 'Yaz'), old);
  assert.deepEqual(hero(final(swap), 'Abrax'), yaz);
  const after = lesson('toth-shot').start;
  for (const name of ['Abrax', 'Toth', 'enemy']) assert.deepEqual(hero(after, name), hero(final(swap), name));
  const wrong = final(choices('swap').find((c) => !c.correct));
  assert.equal(distance(hero(wrong, 'Toth'), foe), 2);
  assert.ok(!near(hero(wrong, 'Toth'), old));
  assert.equal(
    info('Toth').traits.some((t) => t.id === 'Daemon'),
    false,
  );
  assert.deepEqual(
    spots('toth-shot').map((h) => [distance(h, yaz), distance(h, foe)]),
    [
      [2, 2],
      [1, 1],
      [1, 2],
    ],
  );
  for (const c of choices('toth-shot')) {
    assert.ok(distance(hero(after, 'Toth'), c.at) <= info('Toth').movement);
    assert.equal(c.correct, near(c.at, yaz) && distance(c.at, foe) === 2);
    assert.equal(placements(final(c), 'screamer').length, c.correct ? 1 : 0);
  }
  const win = solution('toth-shot');
  assert.deepEqual(
    win.frames.map((f) => f.title),
    ['Flame', 'Psychic', 'Summon'],
  );
  const summoned = hero(final(win), 'screamer');
  assert.ok(near(summoned, yaz) && near(summoned, foe));
  const rack = lesson('missiles').start;
  assert.deepEqual(
    rack.tags.map(([h]) => distance(hero(rack, 'Toth'), h)),
    [3, 4],
  );
  assert.ok(choices('missiles').every((c) => distance(hero(rack, 'Toth'), c.at) <= 3));
  assert.deepEqual(solution('missiles').at, rack.tags[0][0]);
});

test('Doom checks the enemy ring, Path of Command checks the ally and the same target stays in place', () => {
  const marines = locations('doom', 'rubric');
  assert.deepEqual(
    spots('doom').map((h) => marines.map((m) => distance(h, m))),
    [
      [1, 2],
      [2, 3],
      [2, 2],
    ],
  );
  const cal = locations('doom', 'Calandis')[0];
  assert.deepEqual(locations('command', 'Calandis'), [cal]);
  assert.deepEqual(locations('command', 'rubric'), marines);
  for (const c of choices('doom')) {
    const ring = final(c).layers.find(([name]) => name === 'ring')[1];
    assert.equal(ring.length, 12);
    assert.ok(ring.every((h) => distance(h, c.at) === 2));
  }
  for (const c of choices('command')) {
    assert.equal(c.correct, distance(c.at, cal) <= 2);
    assert.ok(distance(c.at, locations('command', 'Aethana')[0]) <= info('Aethana').movement);
  }
});

test('Nightshroud protects the ally beside Sibyll on the visible opening board', () => {
  const map = lesson('nightshroud');
  const { start } = map;
  const sibyll = hero(start, 'Sibyll');
  const havoc = hero(start, 'havoc');
  assert.ok(!('earlier' in map));
  assert.ok(distance(sibyll, havoc) > 2);
  assert.equal(solution('nightshroud').label, 'Thaddeus');
  for (const c of map.choices) {
    assert.deepEqual(c.at, hero(start, c.icon));
    assert.equal(c.correct, near(c.at, sibyll));
    assert.deepEqual(c.frames[0].pieces ?? start.pieces, start.pieces);
    for (const frame of c.frames) {
      const board = frame.pieces ? frame : start;
      assert.deepEqual(hero(board, 'Sibyll'), sibyll);
      assert.deepEqual(frame.tags.filter(([, tag]) => tag === 'infiltrate'), [[hero(board, 'Thad'), 'infiltrate']]);
    }
    const end = hero(final(c), c.icon);
    assert.ok(distance(c.at, havoc) > 2 && near(c.at, end) && distance(end, havoc) === 2);
    assert.ok(start.layers[0][1].map(id).includes(id(end)));
    assert.deepEqual(final(c).arrows, c.correct ? [[c.at, end, 'safe']] : [[havoc, end, 'attack']]);
    assert.equal(
      final(c).layers.some(([n]) => n === 'lane'),
      c.correct,
    );
  }
});

test('Kut can hit two enemies with Frag Bomb while keeping Sibyll safe', () => {
  const blast = lesson('frag-bomb').start;
  for (const c of choices('frag-bomb')) {
    assert.ok(near(c.at, hero(blast, 'Kut')));
    assert.equal(placements(blast, 'enemy').filter((h) => distance(h, c.at) <= 1).length, 2);
    assert.equal(final(c).layers[0][1].length, 7);
    assert.equal(c.correct, !near(c.at, hero(blast, 'Sibyll')));
  }
});

test('Varro and Burchard use different secondary targeting rules', () => {
  const active = info('Tigurius').abilities.find((a) => a.kind === 'active');
  for (const levels of Object.values(active.levels_by_rarity)) assert.equal(levels[7].maxAdjacentTargets, 3);
  const warriors = locations('wrath', 'warrior');
  assert.deepEqual(
    warriors.map((h) => distance(h, [0, 0])),
    [2, 2, 2, 3, 3, 3, 3],
  );
  assert.deepEqual(
    spots('wrath').map((at) => warriors.filter((h) => distance(at, h) <= 1).length),
    [1, 4, 2],
  );
  const orks = locations('boltstorm', 'ork');
  assert.deepEqual(
    orks.map((h) => distance(h, [0, 0])),
    [2, 2, 2, 3],
  );
  assert.deepEqual(
    spots('boltstorm').map(
      (at) => orks.filter((h) => distance(at, h) <= 1 && distance(h, [0, 0]) <= 2).length,
    ),
    [2, 3, 2],
  );
  assert.ok(near(orks[3], orks[0]));
  assert.equal(
    placements(final(solution('shock')), 'inceptor').filter(
      (h) => near(h, solution('shock').at) && near(h, [0, 0]),
    ).length,
    2,
  );
});

test('Makhotep, Angrax and Imospekh use eligible units, departure hexes and a separate interception after the kill', () => {
  const swarms = locations('strategy', 'scarab');
  assert.deepEqual(
    spots('strategy').map((h) => swarms.filter((a) => near(a, h)).length),
    [1, 2, 0],
  );
  const guards = locations('assault', 'guard');
  assert.deepEqual(
    spots('assault').map((h) => guards.filter((g) => near(g, h)).length),
    [2, 1, 0],
  );
  for (const [from, to] of lesson('assault').start.arrows) assert.ok(near(from, to));
  assert.ok(near(spots('assault')[2], lesson('assault').start.arrows[0][1]));
  for (const [from, to] of lesson('overwatch').start.arrows) {
    assert.equal(distance(from, [0, 0]), 3);
    assert.equal(distance(to, [0, 0]), 2);
  }
  assert.deepEqual(
    solution('overwatch').frames.map((f) => f.tags[0][1]),
    ['×6', '×5'],
  );
  assert.deepEqual(hero(final(solution('horror')), 'blue'), locations('horror', 'guard')[0]);
  assert.deepEqual(hero(final(solution('bloodletter')), 'bloodletter'), locations('bloodletter', 'guard')[0]);
  assert.notDeepEqual(solution('horror').at, solution('bloodletter').at);
});

test('the two Ork sequences and Godswyl’s push show both intermediate and final positions', () => {
  const board = lesson('power-trip').start;
  assert.equal(distance(hero(board, 'Snappa'), hero(board, 'enemy')), 3);
  assert.ok(near(hero(board, 'Snappa'), hero(board, 'Gibba')));
  assert.deepEqual(
    [board, ...solution('power-trip').frames].map((f) => f.tags.map((t) => t[1])),
    [
      ['95%', 'Full'],
      ['100%', 'Full'],
      ['95%', 'Lower'],
    ],
  );
  assert.equal(final(choices('power-trip').find((c) => !c.correct)).tags[1][1], 'Full');
  const [summon, charged] = solution('waaagh').frames;
  assert.ok(placements(summon, 'boy').every((h) => near(h, hero(summon, 'Boss'))));
  assert.equal(placements(summon, 'boy').length, 2);
  assert.ok(near(hero(charged, 'Boss'), hero(charged, 'enemy')));
  const [pushed, moved] = solution('push').frames;
  assert.deepEqual(hero(pushed, 'ork'), [2, 0]);
  assert.deepEqual(hero(moved, 'Godswyl'), locations('push', 'ork')[0]);
});
