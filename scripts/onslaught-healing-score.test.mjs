import test from 'node:test';
import assert from 'node:assert/strict';
import { matchupData } from '../src/lib/onslaught-data.mjs';
import { createModel } from '../src/lib/onslaught.mjs';
import { healingRanking, healingWeights } from '../src/lib/onslaught-healing-score.mjs';

const data = matchupData();
const combat = createModel(data);
const { rows, reference } = healingRanking(data);
const hero = (slug, list = rows) => list.find((r) => r.hero.slug === slug);
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, `Expected ${y}, got ${x}`);
const total = 1272 + 3495 + 3217.6;
const perRun = (ordinary, best) => (ordinary * 5 + best) / 6;

test('role uses the same three incoming melee profiles on a median Wave Clear ally', () => {
  assert.equal(reference.health, 12017);
  assert.equal(reference.armour, 2670);
  assert.equal(reference.waves, 6);
  assert.deepEqual(
    reference.attacks.map((a) => a.name),
    combat.targets.map((t) => t.name),
  );
  reference.attacks.forEach((a, i) =>
    close(a.loss, [2 * (3306 - 2670), 3 * (3835 - 2670), 2 * 2011 * 0.8][i]),
  );
  close(reference.damage, total);
  const updated = structuredClone(data);
  for (const h of updated.heroes.filter((h) => h.role === 'Wave clear')) h.armor += 100;
  close(healingRanking(updated).reference.damage, total - 500);
});

test('four uncapped allies allow one manual action, or one group heal in six waves', () => {
  assert.equal(reference.allies, 4);
  assert.equal(reference.defaultAttacks, 12);
  close(reference.fullHealing, 4 * total);
  close(hero('gibbascrapz').restored, 13352);
  close(hero('gibbascrapz').factors.healing, (10 * 13352) / (4 * total));
  close(hero('vitruvius').restored, 6676);
  close(hero('nauseous').restored, perRun(7476, 4 * 9136));
  close(hero('incisus').restored, perRun(6142, 4 * 9788));
  close(hero('actus').restored, perRun(6676, 4 * 7830));
  close(hero('hollan').restored, 4807);
  close(hero('baldr').restored, 10014);
});

test('a damaging attack is one Isabella trigger regardless of its hit count', () => {
  const i = hero('isabella');
  close(i.passive, 4 * 3 * 1566);
  close(i.normal, 26802);
  close(i.group, 4 * 3916);
  close(i.restored, 18792 + perRun(8010, 4 * 3916));
  const moreHits = structuredClone(data);
  moreHits.enemies.find((t) => t.code === combat.targets[0].code).weapons[0].hits *= 2;
  close(hero('isabella', healingRanking(moreHits).rows).passive, 18792);
});

test('changing the total attack count only changes the reactive healing. HP stays uncapped', () => {
  for (let n = 0; n <= 12; n++) {
    const study = healingRanking(data, { attacksSurvived: n });
    const i = hero('isabella', study.rows);
    close(i.passive, n * 1566);
    assert.equal(study.rows[0].hero.slug, 'nicodemus');
    close(study.reference.fullHealing, 4 * total);
    for (const r of study.rows) if (r.hero.slug !== 'isabella') close(r.score, hero(r.hero.slug).score);
  }
  const extreme = hero('isabella', healingRanking(data, { attacksSurvived: 20 }).rows);
  assert.ok(extreme.restored > reference.fullHealing);
  close(extreme.factors.healing, 10);
});

test('passives distinguish four eligible neighbours from one random neighbour', () => {
  const n = hero('nicodemus'),
    a = hero('aleph-null'),
    m = hero('makhotep');
  close(n.passive, 4 * 2415);
  close(n.relicHealing, 4 * 2622);
  close(n.restored, 4 * (2415 + 2622) + 9213);
  close(a.restored, 5220 + 8010);
  close(m.restored, 4 * 2610);
});

test('Chalice of Baal counts one adjacent death per qualifying wave, for four allies only', () => {
  const n = hero('nicodemus');
  close(n.restored, 29361);
  assert.ok(rows.every((r) => r.factors.healing <= n.factors.healing));
  for (let d = 0; d <= reference.waves; d++) {
    const study = healingRanking(data, { adjacentDeathWaves: d });
    const r = hero('nicodemus', study.rows);
    const extra = (4 * 2622 * d) / reference.waves;
    close(r.relicHealing, extra);
    close(r.restored, 18873 + extra);
    assert.equal(r.factors.revive, 0);
    assert.equal(r.rank, [4, 4, 2, 2, 2, 1, 1][d]);
    for (const other of study.rows)
      if (other.hero.id !== n.hero.id) close(other.score, hero(other.hero.slug).score);
  }
  const updated = structuredClone(data);
  updated.kit.relics.ChaliceOfBaal.values.hp = 1000;
  close(hero('nicodemus', healingRanking(updated).rows).relicHealing, 4000);
  delete updated.kit.byHero[n.hero.id];
  close(hero('nicodemus', healingRanking(updated).rows).restored, 18873);
  for (const d of [-1, 0.5, NaN, 7])
    assert.throws(() => healingRanking(data, { adjacentDeathWaves: d }), /adjacent death/);
});

test('attacking during a heal no longer earns a separate bonus', () => {
  assert.deepEqual(healingWeights, { attack: 5, toughness: 25, healing: 50, revive: 20 });
  for (const r of rows) assert.deepEqual(Object.keys(r.factors), Object.keys(healingWeights));
  // The alternative only shifts ten points from Toughness to Revive.
  const alternative = healingRanking(data, {
    weights: { ...healingWeights, revive: 30, toughness: 15 },
  }).rows;
  assert.equal(hero('nauseous', alternative).rank, 4);
  assert.equal(hero('incisus', alternative).rank, 3);
  for (const r of alternative) assert.deepEqual(r.factors, hero(r.hero.slug).factors);
});

test('default six-wave run has one lethal hit per wave including one Overkill', () => {
  for (const [slug, expected, hp] of [
    ['nauseous', 6 * 0.75, 6394],
    ['incisus', 5, 7830],
    ['baldr', 1, 9788],
    ['isabella', 1, 3262],
  ]) {
    const r = hero(slug);
    assert.equal(r.revive.threats, 6);
    close(r.revive.expected, expected);
    close(r.revive.coverage, expected / 6);
    close(r.factors.revive, ((5 * expected) / 6) * (1 + hp / 12017));
  }
  assert.equal(hero('baldr').factors.revive.toFixed(2), '1.51');
  assert.equal(hero('nauseous').factors.revive.toFixed(2), '5.75');
  assert.equal(rows.filter((r) => r.factors.revive === 0).length, 9);
  const revised = structuredClone(data);
  revised.heroes.find((h) => h.slug === 'nauseous').abilities[1].constants.chance = '50';
  close(
    hero('nauseous', healingRanking(revised).rows).factors.revive,
    (hero('nauseous').factors.revive * 2) / 3,
  );
});

test('one cast for the run, with the passive cap applied per turn, regardless of group size', () => {
  for (let count = 1; count <= 4; count++) {
    const run = healingRanking(data, { finalThreats: count });
    const baldr = hero('baldr', run.rows),
      rotbone = hero('nauseous', run.rows);
    close(baldr.revive.expected, count);
    close(rotbone.revive.expected, 4.5);
    close(hero('isabella', run.rows).revive.expected, 1);
    close(hero('incisus', run.rows).revive.expected, 5);
    assert.equal(baldr.factors.revive > rotbone.factors.revive, count === 4);
    for (const r of run.rows) {
      assert.equal(r.revive.threats, 5 + count);
      const standard = hero(r.hero.slug);
      close(r.restored, standard.restored);
      close(
        r.score - standard.score,
        (healingWeights.revive / 100) * (r.factors.revive - standard.factors.revive),
      );
    }
  }
  for (const n of [-1, 0, 2.5, 5, NaN])
    assert.throws(() => healingRanking(data, { finalThreats: n }), /final wave/);
});

test('combat is unchanged and final ranks use all four unrounded factors', () => {
  const before = structuredClone(data);
  const repeated = healingRanking(data);
  assert.deepEqual(data, before);
  assert.deepEqual(repeated.rows, rows);
  assert.deepEqual(
    rows.map((r) => r.hero.slug),
    [
      'nicodemus',
      'isabella',
      'nauseous',
      'incisus',
      'gibbascrapz',
      'aleph-null',
      'fabius-bile',
      'baldr',
      'actus',
      'vynn',
      'makhotep',
      'vitruvius',
      'hollan',
    ],
  );
  for (const [i, r] of rows.entries()) {
    const b = combat.baseline(r.hero),
      f = r.factors;
    close(r.combat, b.score);
    close(f.attack, b.attack / 10);
    close(f.toughness, b.toughness / 10);
    close(r.score, 0.05 * f.attack + 0.25 * f.toughness + 0.5 * f.healing + 0.2 * f.revive);
    assert.equal(r.rank, 1 + i);
    for (const n of [...Object.values(f), r.score]) assert.ok(n >= 0 && n <= 10);
  }
  assert.equal(hero('isabella').combatRank, 12);
  assert.equal(hero('gibbascrapz').combatRank, 1);
});

test('weighting and damage scenarios stay separate from the default, with ties left intact', () => {
  const combatOnly = healingRanking(data, {
    weights: { attack: 50, toughness: 50, healing: 0, revive: 0 },
  });
  for (const r of combatOnly.rows) {
    close(r.score, r.combat);
    assert.equal(r.rank, r.combatRank);
  }
  const revives = healingRanking(data, {
    weights: { attack: 0, toughness: 0, healing: 0, revive: 100 },
  });
  assert.ok(revives.rows.slice(4).every((r) => r.rank === 5));
  assert.equal(healingRanking(data, { attacksSurvived: 4 }).rows[0].hero.slug, 'nicodemus');
  assert.throws(() => healingRanking(data, { weights: { ...healingWeights, retention: 20 } }), /weights/);
  for (const n of [-1, 0.5, NaN])
    assert.throws(() => healingRanking(data, { attacksSurvived: n }), /attacks/);
  assert.equal(healingRanking(data).rows[0].hero.slug, 'nicodemus');
});
