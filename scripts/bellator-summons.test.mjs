import test from 'node:test';
import assert from 'node:assert/strict';
import { distance, enemies, maps, readMap, round, summon } from '../src/components/new-player/summon-map.js';

test('each map offers a unique full squad and two smaller summons', () => {
  assert.equal(round, 3);
  const winners = new Set();
  for (const map of maps) {
    assert.deepEqual(map.map((row) => row.length), [7, 6, 7, 6, 7, 6]);
    const cells = readMap(map);
    const before = structuredClone(cells);
    const occupied = new Set();
    const counts = [];
    for (const unit of ['@', ...Object.keys(enemies)]) {
      assert.equal(cells.filter((cell) => cell.unit === unit).length, 1);
    }
    for (const letter of Object.keys(enemies)) {
      const { target, bellator, landings, open } = summon(cells, letter);
      counts.push(landings.length);
      if (landings.length === round) winners.add(letter);
      assert.ok(distance(cells.find((cell) => cell.unit === '@'), bellator) <= 4);
      assert.equal(landings.length, open.length - 1);
      for (const cell of [bellator, ...landings]) {
        assert.equal(cell.unit, '.');
        assert.equal(distance(target, cell), 1);
        assert.ok(!occupied.has(cell), 'A previous choice would obscure this landing space');
        occupied.add(cell);
      }
    }
    assert.deepEqual(counts.sort(), [1, 2, 3]);
    assert.deepEqual(cells, before, 'Each attempt must start from the original positions');
  }
  assert.deepEqual(winners, new Set(Object.keys(enemies)));
});

test('the map edge, terrain and allies reduce space on the correct staggered rows', () => {
  const cells = readMap(maps[1]);
  const edge = summon(cells, 'A');
  assert.equal(edge.adjacent.length, 3);
  assert.equal(edge.landings.length, 2);
  const interior = summon(cells, 'B');
  assert.deepEqual(interior.adjacent.map(({ unit }) => unit), ['.', '.', 'c', '#', '#', '#']);
  assert.equal(interior.landings.length, 1);
  assert.equal(summon(cells, 'C').landings.length, 3);
});

test('even with five free hexes, round three only brings three Inceptors', () => {
  const cells = readMap(['....', '.A.', '.@..']);
  const { bellator, adjacent, landings } = summon(cells, 'A');
  assert.equal(adjacent.length, 6);
  assert.equal(bellator.unit, '@');
  assert.equal(landings.length, 3);
  assert.ok(!landings.includes(bellator));
});
