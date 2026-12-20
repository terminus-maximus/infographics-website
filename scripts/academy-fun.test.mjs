// node --experimental-strip-types --test scripts/academy-fun.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { funMaps, ghost } from '../src/components/skill-academy/fun.ts';
import { boardCells, area, id, distance, near, same } from '../src/components/battle-tips/position.ts';
import { token } from '../src/components/battle-tips/pieces.ts';

const source = JSON.parse(readFileSync(new URL('../src/data/heroes/reference.json', import.meta.url)));
const heroes = Object.fromEntries(source.heroes.map(hero => [hero.unit_id, hero]));
const ability = (unit, name) => heroes[unit].abilities.find(a => a.id === name).description;
const slots = (scene, name) => scene.pieces.filter(([, key]) => key === name).map(([h]) => h);
const at = (scene, name) => slots(scene, name)[0];
const last = choice => choice.frames.at(-1);
const all = [...funMaps, ghost];
const quiz = key => all.find(item => item.lesson.key === key).lesson;
const tag = (scene, at) => scene.tags.find(([h]) => same(h, at))?.[1];
const empty = (scene, at) => scene.pieces.every(([h]) => !same(h, at));
const publicAsset = path => assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path);

test('all four humor lessons are reusable private additions. Counterplay stays in Academy only', () => {
  assert.equal(new Set(all.map(a => a.lesson.key)).size, 5);
  assert.deepEqual(funMaps.map(a => a.funTitle), [
    'Please Form a Single File', 'Your Flight Has Been Cancelled', 'Some of You May Die', 'We’ve Had One Summoning, Yes',
  ]);
  for (const entry of all) {
    assert.deepEqual(entry.places, entry === ghost ? ['academy'] : ['academy', 'fun']);
    assert.deepEqual(entry.feature, {});
    assert.equal(entry.verified, source.snapshot.app_version);
    assert.ok(entry.primary.includes(entry.originHero));
    const participants = [...entry.primary, ...entry.supporting];
    assert.equal(new Set(participants).size, participants.length);
    const rules = participants.flatMap(id => [...heroes[id].abilities, ...heroes[id].traits]).map(t => t.id);
    for (const rule of entry.rules) assert.ok(rules.includes(rule), entry.lesson.key + ' ' + rule);
    publicAsset('/images/abilities/' + entry.lesson.icon + '.webp');
  }
  assert.equal(ghost.skill, 'counterplay');
  assert.deepEqual(ghost.primary, ['thousTerminator']);
});

test('all 15 choices have one-sentence feedback and a supported, bounded, mirror-safe board', () => {
  const grammar = new Intl.Segmenter('en', { granularity: 'sentence' });
  const mirror = ([q, r]) => [-q - r, r];
  for (const { lesson, funTitle } of all) {
    const cells = new Set(boardCells(lesson).map(id));
    const inside = h => assert.ok(cells.has(id(h)), lesson.key + ' outside ' + h);
    assert.equal(lesson.choices.length, 3);
    assert.equal(new Set(lesson.choices.map(c => id(c.at))).size, 3);
    assert.equal(lesson.choices.filter(c => c.correct).length, 1);
    const rotated = [...lesson.choices.slice(1), lesson.choices[0]];
    assert.notEqual(lesson.choices.findIndex(c => c.correct), rotated.findIndex(c => c.correct));
    for (const option of lesson.choices) {
      inside(option.at);
      assert.ok(option.result && option.label && option.frames.length && option.describe);
      if (funTitle) assert.ok(option.quip && option.quip !== option.reason);
      assert.equal([...grammar.segment(option.reason)].length, 1, option.reason);
      assert.doesNotMatch([option.label, option.describe, option.reason, option.quip].join(' '),
        /\b(?:leftmost|rightmost|on the left|on the right|tile [ABC]|hex [ABC]|choice [ABC])\b/i);
    }
    for (const key of lesson.legend) token(key);
    for (const scene of [lesson.start, ...lesson.choices.flatMap(c => c.frames)]) {
      const pieces = scene.pieces ?? lesson.start.pieces;
      assert.equal(new Set(pieces.map(([h]) => id(h))).size, pieces.length, lesson.key);
      for (const [h, name] of pieces) {
        inside(h);
        if (token(name).src) publicAsset(token(name).src);
      }
      for (const [a, b] of scene.arrows ?? []) {
        inside(a);
        inside(b);
        assert.ok(!same(a, b));
        assert.equal(distance(a, b), distance(mirror(a), mirror(b)));
      }
      for (const [, hexes] of scene.layers ?? []) hexes.forEach(inside);
      const tags = scene.tags ?? [];
      assert.equal(new Set(tags.map(([h]) => id(h))).size, tags.length);
      tags.forEach(([h]) => inside(h));
    }
  }
});

test('Angrax can walk to each choice. The queue moves legally in sequence and only departures count', () => {
  const { start, choices } = quiz('single-file');
  assert.match(ability('blackTerminator', 'HatefulAssault'), /moves from a hex adjacent/);
  const guards = slots(start, 'guard');
  assert.equal(guards.length, 3);
  const initial = at(start, 'Angrax');
  for (const c of choices) {
    assert.ok(distance(initial, c.at) <= heroes.blackTerminator.movement);
    assert.ok(empty(start, c.at));
    assert.ok(near(initial, c.at) || area(initial).some(h => near(h, c.at) && empty(start, h)), 'open walk');
    const positions = [...guards];
    let reactions = 0;
    for (const [i, [from, to, type]] of start.arrows.entries()) {
      assert.equal(type, 'path');
      assert.deepEqual(from, positions[i]);
      assert.ok(near(from, to));
      if (i > 0) assert.deepEqual(to, guards[i - 1]);
      assert.ok(!positions.some(h => same(h, to)) && !same(c.at, to));
      if (near(c.at, from)) reactions++;
      positions[i] = to;
      const frame = c.frames[i];
      assert.deepEqual(slots(frame, 'guard'), positions);
      assert.deepEqual(at(frame, 'Angrax'), c.at);
      assert.equal(tag(frame, to), near(c.at, from) ? 'Hit' : 'Safe');
    }
    assert.equal(c.correct, reactions === 3);
    assert.match(c.result, new RegExp('^' + reactions + '/3'));
  }
  assert.deepEqual(choices.map(c => guards.filter(h => near(c.at, h)).length), [1, 2, 3]);
});

test('Bellator takes an adjacent hex before counting free spaces for four Inceptors', () => {
  const { start, choices } = quiz('flight-cancelled');
  const rule = ability('ultraInceptorSgt', 'DeathFromAbove');
  assert.match(rule, /1 Inceptor for each round that has started/);
  assert.match(rule, /not enough hexes .* free, fewer Inceptors/);
  const enemy = at(start, 'enemy');
  assert.equal(area(enemy).filter(h => empty(start, h)).length, 4);
  const ranks = [];
  for (const c of choices) {
    const [staged, end] = c.frames;
    for (const [from, to] of start.arrows) {
      const mover = start.pieces.find(([h]) => same(from, h))[1];
      assert.ok(near(from, to) && empty(start, to));
      assert.deepEqual(at(staged, mover), same(c.at, from) ? to : from);
    }
    const free = area(enemy).filter(h => empty(staged, h));
    const land = at(end, 'Bella');
    const squad = slots(end, 'inceptor');
    assert.ok(near(land, enemy) && empty(staged, land));
    assert.ok(distance(land, at(start, 'Bella')) <= heroes.ultraInceptorSgt.movement);
    assert.equal(squad.length, Math.min(4, free.length - 1));
    assert.ok(squad.every(h => near(h, enemy) && !same(h, land) && empty(staged, h)));
    assert.equal(c.correct, free.length === 5);
    ranks.push(squad.length);
  }
  assert.deepEqual(ranks, [3, 4, 2]);
  assert.deepEqual(choices.find(c => c.correct).at, at(start, 'Certus'));
});

test('Kut’s six direct hits, three splash hits, personal exception and ally all affect the result', () => {
  const { start, choices } = quiz('some-of-you');
  assert.match(ability('astraBullgryn', 'FragBomb'), /6x .* adjacent target .*3x .* ALL units adjacent .* except Kut Skoden/);
  const kut = at(start, 'Kut'), ally = at(start, 'Thad'), brute = at(start, 'enemy');
  const guards = slots(start, 'guard');
  for (const c of choices) {
    assert.ok(near(kut, c.at));
    const blast = c.frames[0];
    assert.equal(tag(blast, kut), 'Safe');
    assert.deepEqual(at(last(c), 'Kut'), kut);
    for (const h of [brute, ally, ...guards]) {
      const hit = same(h, c.at) ? 6 : near(h, c.at) ? 3 : 0;
      assert.equal(tag(blast, h), hit ? '×' + hit : 'Safe');
      assert.equal(empty(last(c), h), hit >= (same(h, brute) ? 6 : 3));
    }
    assert.equal(c.correct, !empty(last(c), ally) && [brute, ...guards].every(h => empty(last(c), h)));
  }
  assert.deepEqual(choices.map(c => empty(last(c), ally)), [false, true, false]);
  assert.deepEqual(choices.find(c => c.correct).at, brute);
});

test('Yazaghor hits before swapping. Archimatos supplies the next Psychic hit with room', () => {
  const { start, choices } = quiz('second-summoning');
  const [attack, swap, shot] = choices.find(c => c.correct).frames;
  assert.match(ability('thousTzaangor', 'SorcerousFacade'), /additional 1x .* Psychic Damage with their normal attacks/);
  assert.match(ability('thousTzaangor', 'SorcerousFacade'), /attack against the closest enemy unit, and then switches/);
  assert.match(ability('thousInfernalMaster', 'MasterOfTheTutelaries'), /until the end of this turn, whenever .*Psychic Damage.*free hex adjacent to Abraxas/i);
  const enemy = at(start, 'enemy');
  const old = at(start, 'Abrax');
  const fresh = at(start, 'Yaz');
  assert.ok(area(old).every(h => !empty(start, h)));
  assert.deepEqual(at(attack, 'Abrax'), old);
  assert.deepEqual(at(swap, 'Abrax'), fresh);
  assert.deepEqual(at(swap, 'Yaz'), old);
  assert.equal(swap.arrows[0][2], 'swap');
  assert.equal(slots(swap, 'screamer').length, 0);
  for (const [name, unit] of [['Yaz','thousTzaangor'], ['Archi','blackPossession']]) {
    const weapon = heroes[unit].weapons.find(w => w.kind === 'ranged');
    assert.equal(distance(at(start, name), enemy), weapon.range);
    if (name === 'Archi') assert.equal(weapon.damage_type_id, 'Psychic');
  }
  const preferred = area(fresh).filter(h => empty(swap, h) && near(h, enemy));
  assert.equal(preferred.length, 1);
  assert.deepEqual(slots(shot, 'screamer'), preferred);
  for (const c of choices) {
    assert.equal(c.correct, slots(last(c), 'screamer').length === 1);
    assert.deepEqual(at(last(c), 'enemy'), enemy);
  }
});

test('Toth’s ghost starts within movement and gets removed only by occupancy before the first kill', () => {
  const { start, choices } = ghost.lesson;
  const rule = ability('thousTerminator', 'TimeFlux');
  assert.match(rule, /time ghost vanishes .*hex becomes occupied by another unit/);
  assert.match(rule, /first time Toth dies .* revives .*even if Toth is Overkilled/s);
  const ghostHex = start.tags.find(([, label]) => label === 'Ghost')[0];
  const toth = at(start, 'Toth'), varro = at(start, 'Tiggy'), shooter = at(start, 'Certus');
  assert.equal(distance(ghostHex, toth), heroes.thousTerminator.movement);
  assert.ok(area(ghostHex).some(h => near(h, toth) && empty(start, h)));
  assert.ok(distance(shooter, toth) <= heroes.ultraEliminatorSgt.weapons.find(w => w.kind === 'ranged').range);
  for (const c of choices) {
    const fire = c.frames[0];
    assert.deepEqual(fire.arrows, [[shooter, toth, 'attack']]);
    assert.deepEqual(at(fire, 'Certus'), shooter);
    const step = at(fire, 'Tiggy');
    assert.ok(same(step, varro) || (near(step, varro) && empty(start, step)));
    assert.equal(c.correct, same(step, ghostHex));
    assert.deepEqual(slots(last(c), 'Toth'), c.correct ? [] : [ghostHex]);
  }
  assert.equal(choices.filter(c => c.correct).length, 1);
});
