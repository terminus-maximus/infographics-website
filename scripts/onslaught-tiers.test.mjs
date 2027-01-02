import assert from 'node:assert/strict';
import test from 'node:test';
import { assignTiers, onslaughtBoard, tierPolicy } from '../src/lib/onslaught-tiers.mjs';
import { createModel } from '../src/lib/onslaught.mjs';
import { matchupData } from '../src/lib/onslaught-data.mjs';
import { hordePreview, hordeWeights, onslaughtRatings } from '../src/lib/horde-preview.mjs';
import reviewed from '../src/data/horde/tiers.json' with { type: 'json' };

const data = matchupData();
const board = onslaughtBoard(data);
const { bySlug, studies, counts } = board;
const row = (slug, score) => ({ hero: { slug }, score });
const sample = (n, tab = 'wave') =>
  Array.from({ length: n }, (_, index) => row(tab + index, 10 - (9 * index) / n));

test('January has 119 unique ratings, four pending heroes and the agreed S tier in each role', () => {
  assert.equal(board.rated, 119);
  assert.equal(board.cap, 17);
  assert.deepEqual(counts, { S: 14, A: 21, B: 21, C: 21, D: 21, F: 21 });
  assert.deepEqual(
    data.heroes
      .filter((h) => !bySlug[h.slug])
      .map((h) => h.slug)
      .sort(),
    ['daras', 'grimaldus', 'obael', 'reszan'],
  );
  const top = Object.fromEntries(
    Object.entries(studies).map(([key, study]) => [
      key,
      study.rows.filter((r) => bySlug[r.hero.slug].grade === 'S').map((r) => r.hero.slug),
    ]),
  );
  assert.deepEqual(top, {
    'wave-clear': ['maladus', 'kariyan', 'tyrith', 'ramus', 'lucien', 'abaddon', 'nubari'],
    healing: ['nicodemus', 'isabella'],
    summons: ['mataneo', 'snotflogga', 'anuphet'],
    support: ['uthar', 'tyrant-guard'],
  });
  for (const slug of ['sekhetar-robot', 'calgar', 'sibyll']) assert.equal(bySlug[slug].grade, 'A');
});

test('Every role uses full scores for competition ranks and midpoint percentiles', () => {
  const grades = Object.keys(counts);
  for (const [tab, { rows }] of Object.entries(studies)) {
    let previous = 0;
    for (const r of rows) {
      const p = bySlug[r.hero.slug];
      assert.equal(p.tab, tab);
      assert.equal(p.roleRank, r.rank);
      assert.equal(p.roleCount, rows.length);
      assert.equal(p.roleScore, r.score);
      const lower = rows.filter((item) => item.score < r.score).length;
      const tied = rows.filter((item) => item.score === r.score).length;
      assert.equal(p.standing, (lower + tied / 2) / rows.length);
      assert.ok(grades.indexOf(p.grade) >= previous);
      previous = grades.indexOf(p.grade);
    }
  }
});

test('Wave Clear is exactly the matrix baseline with no second bonus for splash kills', () => {
  const { baseline, targets } = createModel(data);
  const { rows, weights } = studies['wave-clear'];
  assert.equal(rows.length, 50);
  assert.deepEqual(weights, { attack: 50, toughness: 50 });
  for (const r of rows) {
    const b = baseline(r.hero);
    assert.equal(r.score, b.score);
    assert.deepEqual(r.factors, { attack: b.attack / 10, toughness: b.toughness / 10 });
    assert.equal(r.kills, b.pack.damage.filter((hp) => hp >= targets[0].health).length);
    assert.ok(Math.abs(r.score - (r.factors.attack + r.factors.toughness) / 2) < 1e-12);
  }
});

test('The Support cutoff is inclusive and never backfills vacated S spots', () => {
  const support = sample(20, 's');
  support[1].score = 10 * tierPolicy.supportFloor;
  support[2].score = support[1].score - 0.0001;
  const result = assignTiers({ support });
  assert.equal(result.cap, 3);
  assert.equal(result.bySlug.s1.grade, 'S');
  assert.equal(result.bySlug.s2.grade, 'A');
  assert.equal(result.bySlug.s3.grade, 'A');
  assert.equal(result.counts.S, 2);
  assert.equal(result.counts.F, 4);
});

test('Unequal raw scales, arbitrary order and tied scores do not break role comparisons', () => {
  const first = sample(20);
  const other = sample(20, 'healer').map((r) => ({ ...r, score: r.score / 5 }));
  const pooled = assignTiers({ first, other });
  assert.equal(pooled.bySlug.wave0.standing, pooled.bySlug.healer0.standing);
  assert.equal(pooled.bySlug.wave0.grade, pooled.bySlug.healer0.grade);
  assert.deepEqual(pooled, assignTiers({ other: other.toReversed(), first: first.toReversed(), empty: [] }));
  first[3].score = first[2].score;
  const tied = assignTiers({ first });
  assert.equal(tied.counts.S, 2);
  assert.deepEqual(tied.bySlug.wave2, tied.bySlug.wave3);
  assert.equal(tied.bySlug.wave2.roleRank, 3);
  assert.equal(tied.bySlug.wave4.roleRank, 5);
  assert.deepEqual(assignTiers({}).counts, { S: 0, A: 0, B: 0, C: 0, D: 0, F: 0 });
  for (let i = 0; i < 19; i++) {
    const list = sample(20);
    list[i].score = list[i + 1].score;
    const result = assignTiers({ list });
    assert.equal(result.bySlug['wave' + i].grade, result.bySlug['wave' + (i + 1)].grade);
    assert.ok(result.counts.S <= 3);
    assert.ok(result.counts.F >= 3 && result.counts.F <= 4);
  }
});

test('Invalid or duplicate roles fail instead of silently creating extra ratings', () => {
  for (const score of [-1, NaN, Infinity, 10.1, null])
    assert.throws(() => assignTiers({ wave: [row('foo', score)] }), /role entry/);
  assert.throws(() => assignTiers({ wave: [row('foo', 4)], support: [row('foo', 5)] }), /role entry/);
});

test('Onslaught preview respects the stricter Support tier and shares tied places', () => {
  const ratings = onslaughtRatings({
    first: { grade: 'S', standing: 0.94 },
    third: { grade: 'A', standing: 0.95 },
    second: { grade: 'A', standing: 0.95 },
    last: { grade: 'F', standing: 0.07 },
  });
  assert.deepEqual(ratings, { first: 10, third: 5.5, second: 5.5, last: 1 });
  const actual = onslaughtRatings(bySlug);
  for (const s of Object.keys(bySlug).filter((slug) => bySlug[slug].grade === 'S'))
    assert.ok(actual[s] > actual['sekhetar-robot']);
  assert.equal(Math.max(...Object.values(actual)), 10);
  assert.equal(Math.min(...Object.values(actual)), 1);
});

test('January weights are 60/20/20. Only complete records get a preview and December stays frozen', () => {
  const before = structuredClone(reviewed.heroes);
  assert.deepEqual(hordeWeights, { onslaught: 60, lre: 20, survival: 20 });
  const preview = hordePreview(reviewed.heroes, bySlug);
  assert.equal(preview.length, 119);
  assert.equal(new Set(preview.map((r) => r.unitId)).size, 119);
  for (const p of preview) {
    const hero = before.find((h) => h.unitId === p.unitId);
    assert.equal(hero.slug, p.slug);
    assert.equal(p.lre, hero.scores.lre);
    assert.equal(p.survival, hero.scores.survival);
    assert.ok(Math.abs(p.horde - (3 * p.onslaught + p.lre + p.survival) / 5) < 1e-12);
  }
  assert.deepEqual(reviewed.heroes, before);
  // Ratings that look equal at two decimals still have distinct positions.
  const ranked = preview.toSorted((a, b) => b.horde - a.horde);
  assert.deepEqual(ranked.slice(0, 4).map((r) => r.slug), ['kariyan', 'nicodemus', 'isabella', 'maladus']);
  assert.equal(new Set(ranked.map((r) => r.horde.toFixed(2))).size, 110);
  assert.equal(new Set(ranked.map((r) => r.horde.toFixed(3))).size, 119);
  const rotbone = ranked.find((r) => r.slug === 'nauseous');
  assert.equal(rotbone.horde.toFixed(3), '8.747');
  assert.equal(rotbone.horde.toFixed(2), '8.75');
  assert.throws(
    () => hordePreview([{ slug: 'maladus', scores: { survival: 8, lre: NaN } }], bySlug),
    /Invalid Horde/,
  );
});
