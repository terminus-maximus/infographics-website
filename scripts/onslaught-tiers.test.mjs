import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assignTiers,
  onslaughtBoard,
  tierPolicy,
  roleCutoffs,
  minimumTier,
} from '../src/lib/onslaught-tiers.mjs';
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
  assert.deepEqual(counts, { S: 16, A: 21, B: 29, C: 17, D: 18, F: 18 });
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
    'wave-clear': ['kariyan', 'tyrith', 'abaddon', 'maladus', 'lucien', 'nubari', 'kharn', 'gulgortz'],
    healing: ['nicodemus', 'isabella', 'nauseous'],
    summons: ['mataneo', 'snotflogga', 'anuphet'],
    support: ['uthar', 'tyrant-guard'],
  });
  for (const slug of ['sekhetar-robot', 'calgar', 'ramus', 'vindicta', 'morvenn-vahl', 'mephiston', 'revas'])
    assert.equal(bySlug[slug].grade, 'A');
});

test('Every role uses full scores for competition ranks and midpoint percentiles', () => {
  const grades = Object.keys(counts);
  assert.ok(counts.S <= Math.floor(board.rated * 0.15));
  assert.ok(counts.F >= Math.ceil(board.rated * 0.15) && counts.F <= Math.floor(board.rated * 0.2));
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
      assert.equal(p.relativeStanding, (lower + tied / 2) / rows.length);
      assert.ok(p.standing >= 0 && p.standing <= 1);
      if (p.grade === 'S') continue;
      const expected =
        Object.entries(roleCutoffs[tab]).find(([, minimum]) => r.score >= minimum)?.[0] ?? minimumTier[tab];
      assert.equal(p.grade, expected);
      assert.ok(grades.indexOf(p.grade) >= previous);
      previous = grades.indexOf(p.grade);
    }
  }
});

test('Wave Clear combines prepared turns and the sustained average, without another splash bonus', () => {
  const { baseline, targets } = createModel(data);
  const { rows, weights } = studies['wave-clear'];
  assert.equal(rows.length, 50);
  assert.deepEqual(weights, { attack: 50, toughness: 50 });
  for (const r of rows) {
    const b = baseline(r.hero);
    assert.ok(Math.abs(r.factors.attack - (r.ready * 0.4 + r.run * 0.6)) < 1e-12);
    assert.ok(Math.abs(r.score - (r.ready * 0.2 + r.run * 0.3 + r.factors.toughness * 0.5)) < 1e-12);
    assert.equal(r.kills, b.pack.damage.filter((hp) => hp >= targets[0].health).length);
    assert.ok(Math.abs(r.score - (r.factors.attack + r.factors.toughness) / 2) < 1e-12);
  }
});

test('Each role keeps its minimum even at zero and still distinguishes scores within that tier', () => {
  const floors = { 'wave-clear': 'F', healing: 'B', summons: 'C', support: 'D' };
  assert.deepEqual(minimumTier, floors);
  for (const [tab, minimum] of Object.entries(floors)) {
    const low = [row('bottom', 0), row('tie', 0), row('better', 1)];
    const result = assignTiers({ [tab]: low });
    assert.equal(result.counts[minimum], low.length);
    assert.equal(result.bySlug.bottom.roleScore, 0);
    assert.equal(result.bySlug.better.roleScore, 1);
    const scores = onslaughtRatings(result.bySlug);
    assert.equal(scores.bottom, scores.tie);
    assert.ok(scores.better > scores.bottom);
    assert.deepEqual(Object.keys(roleCutoffs[tab]), [...'SABCDF'.slice(1, 'SABCDF'.indexOf(minimum))]);
  }
});

test('January concentrates the lowest tiers in Wave Clear without changing the combat rankings', () => {
  const split = {
    'wave-clear': [8, 10, 6, 3, 5, 18],
    healing: [3, 1, 9, 0, 0, 0],
    summons: [3, 3, 6, 7, 0, 0],
    support: [2, 7, 8, 7, 13, 0],
  };
  for (const [tab, expected] of Object.entries(split)) {
    const heroes = Object.values(bySlug).filter((p) => p.tab === tab);
    assert.deepEqual(
      [...'SABCDF'].map((g) => heroes.filter((p) => p.grade === g).length),
      expected,
    );
  }
  const ratings = onslaughtRatings(bySlug);
  for (const entry of Object.values(bySlug)) {
    if (entry.grade === 'F') assert.equal(entry.tab, 'wave-clear');
  }
  for (const hero of ['adamatar', 'haarken', 'tarvakh']) assert.ok(ratings.ahriman > ratings[hero]);
});

test('The Support threshold for S is inclusive and leaves space only for qualifying alliance leaders', () => {
  const support = sample(20, 's');
  support[1].score = 10 * tierPolicy.supportFloor;
  support[2].score = support[1].score - 0.0001;
  const result = assignTiers({ support });
  assert.equal(result.cap, 3);
  assert.equal(result.bySlug.s1.grade, 'S');
  assert.equal(result.bySlug.s2.grade, 'A');
  assert.equal(result.bySlug.s3.grade, 'A');
  assert.equal(result.counts.S, 2);
  assert.equal(result.counts.F, 0);
  assert.ok(result.counts.D > 0);
  // Two shortlisted Support candidates miss the floor. A top-fifth performer in a
  // different role can qualify as the strongest hero of an alliance.
  const other = sample(20, 'ally');
  for (const [i, r] of other.entries()) r.hero.alliance = i === 3 ? 'Chaos' : 'Imperial';
  support[1].score = support[2].score;
  const filled = assignTiers({ support, healing: other });
  assert.equal(filled.bySlug.ally3.grade, 'S');
  assert.notEqual(filled.bySlug.s2.grade, 'S');
  other[3].hero.alliance = 'Imperial';
  other[4].hero.alliance = 'Chaos';
  const empty = assignTiers({ support, healing: other });
  assert.notEqual(empty.bySlug.ally3.grade, 'S');
  assert.notEqual(empty.bySlug.ally4.grade, 'S');
});

test('Unequal raw scales, arbitrary order and tied scores do not break role comparisons', () => {
  const first = sample(20);
  const other = sample(20, 'healer').map((r) => ({ ...r, score: r.score / 5 }));
  const pooled = assignTiers({ 'wave-clear': first, healing: other });
  assert.equal(pooled.bySlug.wave0.relativeStanding, pooled.bySlug.healer0.relativeStanding);
  assert.equal(pooled.bySlug.wave0.grade, pooled.bySlug.healer0.grade);
  assert.deepEqual(
    pooled,
    assignTiers({ healing: other.toReversed(), 'wave-clear': first.toReversed(), empty: [] }),
  );
  first[3].score = first[2].score;
  const tied = assignTiers({ 'wave-clear': first });
  assert.equal(tied.counts.S, 2);
  assert.deepEqual(tied.bySlug.wave2, tied.bySlug.wave3);
  assert.equal(tied.bySlug.wave2.roleRank, 3);
  assert.equal(tied.bySlug.wave4.roleRank, 5);
  assert.deepEqual(assignTiers({}).counts, { S: 0, A: 0, B: 0, C: 0, D: 0, F: 0 });
  for (let i = 0; i < 19; i++) {
    const list = sample(20);
    list[i].score = list[i + 1].score;
    const result = assignTiers({ 'wave-clear': list });
    assert.equal(result.bySlug['wave' + i].grade, result.bySlug['wave' + (i + 1)].grade);
    assert.ok(result.counts.S <= 3);
    assert.equal(
      Object.values(result.counts).reduce((total, n) => total + n),
      20,
    );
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
  assert.deepEqual(
    ranked.slice(0, 4).map((r) => r.slug),
    ['kariyan', 'isabella', 'nicodemus', 'snotflogga'],
  );
  assert.equal(new Set(ranked.map((r) => r.horde.toFixed(2))).size, 112);
  assert.equal(new Set(ranked.map((r) => r.horde.toFixed(3))).size, 119);
  const rotbone = ranked.find((r) => r.slug === 'nauseous');
  assert.equal(rotbone.horde.toFixed(3), '9.114');
  assert.equal(rotbone.horde.toFixed(2), '9.11');
  assert.throws(
    () => hordePreview([{ slug: 'maladus', scores: { survival: 8, lre: NaN } }], bySlug),
    /Invalid Horde/,
  );
});

test('January calibration keeps fixed boundaries for all four roles and the median tie', () => {
  const actual = onslaughtRatings(bySlug);
  assert.equal(bySlug.bellator.standing, 0.5);
  assert.equal(bySlug.pestillian.standing, 0.5);
  assert.equal(actual.bellator, actual.pestillian);
  for (const [tab, bands] of Object.entries(roleCutoffs)) {
    for (const [i, [grade, cut]] of Object.entries(bands).entries()) {
      const rows = [row('at', cut), row('below', cut - 0.0001)];
      const { bySlug: pair } = assignTiers({ [tab]: rows });
      assert.equal(pair.at.grade, grade);
      assert.equal(pair.below.grade, 'BCDF'[i]);
    }
  }
  const examples = {
    A: 'imospekh',
    B: 'sibyll thaddeus toth typhus abraxas corrodius makhotep shadowsun aleph-null eldryon parasite-of-mortrex shosyl celestine baldr actus hollan vitruvius angrax jaeger ahriman',
    C: 'xybia thoread pestillian bellator dreir adamatar creed yarrick',
    D: 'roswitha haarken tarvakh njal',
    F: 'ulf snappawrecka volk',
  };
  for (const [grade, slugs] of Object.entries(examples))
    for (const slug of slugs.split(' ')) assert.equal(bySlug[slug].grade, grade, slug);
});
