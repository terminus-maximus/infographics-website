import test from 'node:test';
import assert from 'node:assert/strict';
import { games } from '../src/components/skill-academy/gameIndex.ts';
import {
  directory,
  gameSearch,
  listId,
  nextOpen,
  searchRoute,
  starter,
  warTeam,
} from '../src/components/skill-academy/directory.ts';
import { availableHeroes, forGuide, skills } from '../src/components/skill-academy/catalog.ts';
import { paths } from '../src/components/skill-academy/paths.ts';
import { currentPracticeHash, warLessons } from '../src/components/skill-academy/courses.ts';

const heroes = availableHeroes.map((h) => ({ ...h, featured: forGuide(h.id).map((m) => m.lesson.key) }));
const { rows, groups, groupFor, resolve } = directory(
  games,
  heroes,
  games.filter((g) => g.fun).map((g) => g.key),
);
const search = gameSearch(games, groups);

test('Play now, previous skill shortcuts and every individual link still resolve to a game', () => {
  assert.equal(groups.get(starter).keys[0], 'bellator-1');
  assert.equal(rows.size, games.length);
  for (const skill of skills) {
    const g = groupFor('maps-' + skill.slug);
    assert.equal(g, groupFor('skill-' + skill.slug));
    assert.equal(resolve('maps-' + skill.slug), undefined);
    assert.equal(resolve('skill-' + skill.slug).key, skill.maps[0].lesson.key);
    assert.deepEqual(
      g.keys,
      skill.maps.map((m) => m.lesson.key),
    );
    for (const key of g.keys) {
      assert.equal(resolve(key).key, key);
      assert.equal(resolve(g.id + '/' + key).key, key);
    }
  }
  assert.ok(!resolve('toth-finale'));
  assert.ok(!resolve('path-galatian/bellator-1'));
  assert.ok(!resolve('unknown'));
  for (const g of groups.values()) {
    if (g.id !== 'fun') assert.equal(groupFor(listId(g)), g);
    for (const key of [...g.keys, ...(g.guest ?? [])]) {
      assert.ok(rows.has(key));
      assert.equal(resolve(g.id + '/' + key).key, key);
    }
  }
  assert.deepEqual(
    [...groups.values()].filter((g) => g.id.startsWith('path-')).map((g) => g.id),
    paths.map((p) => 'path-' + p.slug),
  );
});

test('a named hero leads with their featured games before supporting appearances', () => {
  for (const h of heroes) {
    const g = groups.get('hero-' + h.slug);
    assert.deepEqual(g.keys.slice(0, h.featured.length), h.featured, h.slug);
    assert.ok(g.guest.every((key) => !g.keys.includes(key)));
    const first = search(h.name)[0];
    assert.ok(g.keys.includes(first), h.slug + ' led by ' + first);
    assert.equal(searchRoute(rows.get(first), groups, h.name), g.id + '/' + first);
  }
  assert.equal(search('Death From Above')[0], 'bellator-1');
  assert.equal(search('Land all three Inceptors')[0], 'bellator-1');
  assert.equal(search('Bellator')[0], 'bellator-1');
  assert.equal(search('Guild Raid Laviscus')[0], groups.get('path-laviscus').keys[0]);
  assert.equal(search('FoC')[0], groups.get('path-fall-of-cadia').keys[0]);
  assert.equal(search('SHM')[0], groups.get('path-saim-hann-mirror').keys[0]);
  assert.deepEqual(search('not a real ability'), []);
});

test('numbered waves resolve exactly, including single digits that also appear in wave 10 or 20', () => {
  const waves = groups.get('path-last-stand');
  assert.equal(search('Last Stand')[0], waves.keys[0]);
  for (const [index, key] of waves.keys.entries()) {
    for (const name of ['Wave ', 'Last Stand wave ', 'Survival wave ']) {
      const query = name + (index + 1);
      assert.deepEqual(search(query), [key]);
      assert.equal(searchRoute(rows.get(key), groups, query), waves.id + '/' + key);
    }
  }
  assert.deepEqual(search('Last Stand Wave 21'), []);
});

test('name, skill, machine, stage and filtered results keep the right context', () => {
  for (const alias of ["Z'Kar", 'Z’Kar', 'zkar', 'Z kar']) {
    const keys = search(alias);
    assert.deepEqual(keys.slice(0, 12), groups.get('path-zkar').keys);
    assert.equal(searchRoute(rows.get(keys[0]), groups, alias), 'path-zkar/zkar-deploy-abraxas');
  }
  for (const slug of ['galatian', 'zkar', 'boudicari']) {
    const g = groups.get('path-' + slug);
    for (const key of g.keys) {
      const old = (g.id + '/' + key).replace('-deploy-', '-beside-');
      assert.equal(resolve(currentPracticeHash(old)).key, key);
    }
  }
  assert.deepEqual(search('Indomitus Elite 37', { key: 'tunnel-into-crossfire' }), ['tunnel-into-crossfire']);
  assert.deepEqual(search('Indomitus 1', null), []);
  assert.equal(resolve('set-indomitus/tunnel-into-crossfire/elite-37').stage, 'elite-37');
  const g = groups.get('hero-bellator');
  const filtered = search('inceptors', undefined, g.keys);
  assert.ok(filtered.length > 1 && filtered.length < g.keys.length);
  assert.ok(filtered.every((k) => g.keys.includes(k)));
  assert.equal(
    nextOpen(filtered.slice(1), (key) => key === 'shock'),
    filtered[2],
  );
});

test('resume stays on unfinished games, skips solved games and never resets a completed set', () => {
  const keys = ['a', 'b', 'c', 'd'];
  const solved = (key) => key === 'a' || key === 'c';
  assert.equal(nextOpen(keys, solved), 'b');
  assert.equal(nextOpen(keys, solved, 'b'), 'b');
  assert.equal(nextOpen(keys, solved, 'c'), 'd');
  assert.equal(
    nextOpen(keys, (key) => key !== 'b', 'd'),
    'b',
  );
  assert.equal(nextOpen(keys, solved, 'retired-key'), 'b');
  assert.equal(
    nextOpen(keys, () => true, 'c'),
    undefined,
  );
  assert.deepEqual(keys, ['a', 'b', 'c', 'd']);
});

test('Guild War returns to the exact team without affecting other appearances of the game', () => {
  for (const [side, teams] of Object.entries(warLessons)) {
    const g = groups.get('path-war-' + side);
    for (const [anchor, key] of Object.entries(teams)) {
      assert.equal(warTeam(g, key), '/guild-wars/' + side + '/#' + anchor);
      assert.equal(warTeam(groups.get('skill-' + rows.get(key).skill), key), undefined);
    }
  }
});
