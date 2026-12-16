import test from 'node:test';
import assert from 'node:assert/strict';
import { seasonReplayLinks } from '../src/lib/seasonReplayLinks.ts';

const heroes = ['Lav', 'Kari', 'Traj', 'Aesoth', 'Kharn'];
const rec = {
  archetype: 'Laviscus', team: { heroes }, tiers: ['M2'], maps: ['Cawl_01'],
  sample: 17, examples: [{ videoId: 'shown' }],
};
const featured = { videoId: 'shown', boss: 'Cawl', team: 'Laviscus', tier: 'M2', map: 'Cawl_01', heroes };
const variant = { ...featured, videoId: 'variant', heroes: [...heroes.slice(0, 4), 'Dante'] };
const raidman = { ...featured, source: 'raidman', videoId: '', heroes: [...heroes].reverse(), mow: 'PBC' };
const links = (replays, spec = rec) => seasonReplayLinks('Cawl', spec, {
  bosses: [{ value: 'Cawl' }], teams: ['Laviscus'], mapsByBoss: { Cawl: ['Cawl_01', 'Cawl_02'] }, replays,
});

test('count current library matches independently of the guide sample and featured five', () => {
  const results = links([featured, variant, raidman, ...[
    { boss: 'Avatar' }, { tier: 'L5' }, { map: 'Cawl_02' }, { team: 'Neuro' }
  ].map(diff => ({ ...featured, ...diff }))]);
  assert.deepEqual(results.map(row => [row.sameHeroes, row.count]), [[true, 2], [false, 3]]);
  assert.equal(results[1].href, '/replay-library/?boss=Cawl&team=Laviscus&map=Cawl_01&tier=M2#replay-results-heading');
  assert.deepEqual(new URL(results[0].href, 'https://example.org').searchParams.getAll('hero'), heroes);
  assert.ok(results[0].href.endsWith('#replay-results-heading'));
});

test('keep source tiers and use all maps only for multiple source maps', () => {
  const rows = [featured, { ...variant, tier: 'L5', map: 'Cawl_02' }, { ...variant, tier: 'L4' }];
  const spec = { ...rec, tiers: ['L5', 'M2'], maps: ['Cawl_01', 'Cawl_02'] };
  const [all] = links(rows, spec);
  assert.equal(all.count, 2);
  assert.equal(all.href, '/replay-library/?boss=Cawl&team=Laviscus&tier=L5&tier=M2#replay-results-heading');
  const [single] = links(rows, { ...spec, maps: ['Cawl_02'], kind: 'cross-map' });
  assert.equal(single.count, 1);
  assert.match(single.href, /map=Cawl_02/);
});

test('avoid empty, redundant or example-only narrower destinations', () => {
  assert.deepEqual(links([]), []);
  for (const rows of [[featured], [featured, variant], [featured, raidman], [variant]]) {
    const results = links(rows);
    assert.equal(results.length, 1);
    assert.equal(results[0].sameHeroes, false);
    assert.equal(results[0].count, rows.length);
  }
});
