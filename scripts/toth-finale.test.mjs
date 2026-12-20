// node --experimental-strip-types --test scripts/toth-finale.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tothFinale as lesson } from '../src/components/battle-tips/toth-finale.ts';
import { timeFluxRound } from '../src/components/battle-tips/time-flux.ts';
import { id, boardCells, distance } from '../src/components/battle-tips/position.ts';
import { saimHannMirror } from '../src/components/battle-tips/saim-hann-mirror.ts';
const reference = JSON.parse(readFileSync(new URL('../src/data/heroes/reference.json', import.meta.url)));
const toth = reference.heroes.find((hero) => hero.unit_id === 'thousTerminator');
const opening = lesson.opening;
const enemies = lesson.start.pieces.filter(([, name]) => name === 'enemy').map(([hex]) => hex);
const hero = lesson.start.pieces.find(([, name]) => name === 'Toth')[0];
const markers = lesson.start.tags.filter(([, tag]) => tag === 'Ψ').map(([hex]) => id(hex));
const active = toth.abilities.find((a) => a.id === 'HellfyreMissileRack');

test('Toth uses the fixed level-60 Mythic example from the reviewed game reference', () => {
  const passive = toth.abilities.find((a) => a.id === 'TimeFlux');
  const wings = toth.progression.find((p) => p.rarity === 'Mythic' && p.star_label === 'Mythic wings');
  const health = wings.stats[19][reference.stat_columns.indexOf('health')];
  assert.equal(wings.max_ability_level, 60);
  assert.equal(health, 12017);
  assert.equal(opening.maxHP, health);
  assert.equal(passive.level, 60);
  assert.equal(opening.fixed, passive.values.hpToHeal);
  assert.equal(opening.cap, passive.values.maxHpToHeal);
  assert.match(passive.template, /last hit .*last enemy turn/);
  assert.match(toth.traits.find((t) => t.id === 'TerminatorArmour').description, /Psychic .*excluded/);
  assert.match(active.template, /within range 3/);
  assert.match(active.template, /each enemy unit on the map .*Psychic Damage this turn/);
  assert.match(active.template, /include the initial target again/);
});

test('five small hits then one big hit leave a survivor on every turn with a full heal', () => {
  let health = opening.maxHP;
  for (let turn = 1; turn <= 3; turn++) {
    const round = timeFluxRound(opening);
    assert.deepEqual(round.order, [250, 250, 250, 250, 250, 5000]);
    assert.equal(round.damage, 6250);
    assert.equal(round.last, 5000);
    assert.equal(opening.fixed + round.last, 6566);
    assert.equal(health - round.damage, 5767);
    assert.equal(round.restored, 6250);
    health = health - round.damage + round.restored;
    assert.equal(health, 12017);
    assert.equal(round.hp, health);
    assert.equal(round.short, 0);
  }
});

test('changing the order affects only the last-hit term. The cap and survival both matter', () => {
  const round = timeFluxRound(opening, true);
  assert.deepEqual(round.order, [5000, 250, 250, 250, 250, 250]);
  assert.equal(round.damage, 6250);
  assert.equal(round.last, 250);
  assert.equal(round.restored, 1816);
  assert.equal(round.hp, 7583);
  assert.equal(round.short, 4434);
  assert.equal(timeFluxRound({ ...opening, hits: [9500] }).restored, 7830);
  assert.throws(() => timeFluxRound({ ...opening, hits: [opening.maxHP] }), /surviving/);
  assert.deepEqual(opening.hits, [250, 250, 250, 250, 250, 5000]);
});

test('exactly three choices on clear ground, one unmarked, three other marked enemies beyond range', () => {
  assert.equal(enemies.length, 6);
  assert.equal(new Set(enemies.map(id)).size, 6);
  assert.ok(enemies.every((h) => distance(hero, h) >= 2));
  assert.equal(new Set(markers).size, 5);
  assert.ok(markers.every((marker) => enemies.map(id).includes(marker)));
  const inRange = enemies.filter((h) => distance(hero, h) <= 3);
  const outside = enemies.filter((h) => distance(hero, h) > 3);
  assert.equal(inRange.length, 3);
  assert.equal(inRange.filter((h) => markers.includes(id(h))).length, 2);
  assert.ok(outside.every((h) => markers.includes(id(h))));
  assert.deepEqual(lesson.choices.map((c) => id(c.at)).sort(), inRange.map(id).sort());
  const cells = boardCells(lesson).map(id);
  assert.ok(enemies.every((enemy) => cells.includes(id(enemy))));
  assert.equal(lesson.choices.filter((c) => c.correct).length, 1);
});

for (const [i, c] of lesson.choices.entries()) {
  test('the missile allocation, last board and explanation agree for target ' + 'ABC'[i], () => {
    const assigned = [...markers, id(c.at)];
    const touched = new Set(assigned);
    const correct = touched.size === 6;
    assert.equal(c.correct, correct);
    assert.equal(assigned.length, 6);
    assert.ok(c.result.startsWith(touched.size + '/6'));
    const final = c.frames.at(-1);
    const results = new Map(final.tags.map(([h, text]) => [id(h), text]));
    for (const enemy of enemies) {
      const count = assigned.filter((target) => target === id(enemy)).length;
      assert.equal(results.get(id(enemy)), count ? '×' + count : 'Alive');
    }
    const survivors = final.pieces.filter(([, name]) => name === 'enemy').map(([h]) => id(h));
    const expected = enemies.filter((h) => !touched.has(id(h))).map(id);
    assert.deepEqual(survivors, expected);
    assert.deepEqual(final.layers.find(([tone]) => tone === 'miss')[1].map(id), expected);
    assert.deepEqual(final.arrows, [[hero, c.at, 'attack']]);
    assert.equal(c.quip, correct ? 'Toth has sustained an unfortunate amount of inconvenience.' :
      'The survivor would like to thank you for your targeting decision.');
    assert.match(c.reason, correct ? /unmarked .* beyond range three/ : /two missiles .* unmarked/);
  });
}

test('the first lesson rewards doubling up and the shared follow-up explains the swap', () => {
  const first = saimHannMirror.find((m) => m.key === 'missiles');
  const firstMark = first.start.tags.map(([h]) => id(h));
  assert.ok(firstMark.includes(id(first.choices.find((c) => c.correct).at)));
  assert.ok(!markers.includes(id(lesson.choices.find((c) => c.correct).at)));
  const follow = saimHannMirror.find((m) => m.key === 'toth-shot');
  assert.match(follow.setup, /Maelstrom is active.*swapped.*Toth still has his normal shot/);
  assert.match(follow.setup, /survives the Flame hits/);
});
