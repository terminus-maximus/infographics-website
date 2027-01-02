import assert from 'node:assert/strict';
import test from 'node:test';
import { createModel } from '../src/lib/onslaught.mjs';
import { matchupData } from '../src/lib/onslaught-data.mjs';
import { createRun } from '../src/lib/onslaught-run.mjs';
import { waveAttack } from '../src/lib/onslaught-wave-clear.mjs';
import { faithAttack, probabilities } from '../src/lib/onslaught-faith.mjs';
import { hold } from '../src/lib/onslaught-endurance.mjs';
import { healingRanking } from '../src/lib/onslaught-healing-score.mjs';
import { compareHealing } from '../src/lib/onslaught-healing-trial.mjs';
const data = matchupData();
const model = createModel(data);
const context = createRun(data, model);
const hero = (slug) => data.heroes.find((h) => h.slug === slug);
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, 'Expected ' + y + ', got ' + x);

test('prepared attack uses the same target caps as the one-turn comparison', () => {
  for (const h of data.heroes) {
    const base = model.baseline(h),
      result = model.attackOptions(h);
    close(context.mark(result.best), base.attack / 10);
    for (const [i, damage] of result.best.entries()) {
      assert.ok(damage >= 0 && damage <= context.caps[i]);
      assert.ok(damage >= result.basic[i]);
    }
  }
  const changed = structuredClone(data);
  changed.waves[0].round = 12;
  assert.throws(() => createRun(changed, createModel(changed)), /wave schedule/);
});

test('the prepared turn and six waves respect cooldowns, charge limits and the opening summons', () => {
  const attack = (slug) => waveAttack(context, hero(slug));
  const ramus = attack('ramus');
  const { seen } = ramus.records;
  assert.equal(ramus.records.readies, 2);
  assert.deepEqual(seen, [ramus.ready, seen[1], seen[1], ramus.ready, seen[1], seen[1]]);
  close(ramus.run, 6.007626716707279);
  assert.equal(attack('kariyan').records.readies, 3);
  assert.equal(attack('ahriman').records.casts, 2);
  const gaunts = attack('revas').records[0];
  assert.equal(gaunts.used, 1);
  assert.equal(gaunts.attacks, 7);
  assert.equal(gaunts.hp[0], 11012);
  assert.equal(attack('imospekh').records[0].used, 3);
  const boss = attack('gulgortz').records;
  assert.deepEqual(boss[0], context.caps);
  assert.ok(boss[1][2] < boss[5][2] && boss[5][2] < boss[0][2]);
});

test('Act of Faith counts legal crit chains, gear and at most one active window', () => {
  assert.deepEqual(probabilities(3, 0.5), [0.5, 0.25, 0.125, 0.125]);
  const sisters = data.heroes.filter((h) => h.traits.includes('ActOfFaith'));
  assert.equal(sisters.length, 5);
  for (const h of sisters) {
    const scored = faithAttack(context, h);
    for (const profile of [...scored.bare, ...scored.unbuffed, ...scored.boosted]) {
      assert.ok(profile.casts <= 1 + 1e-8);
      assert.equal(profile.all.length, 6);
    }
    assert.ok(scored.boosted.every((t) => t.starts[0] === 3));
    assert.ok(scored.waves.every((v) => v >= 0 && v <= 10));
    assert.equal(scored.gear.weapon, h.slug === 'celestine' ? 'The Ardent Blade' : 'Ancient Combat Knife');
  }
  const vindicta = hero('vindicta');
  const tested = faithAttack(context, vindicta);
  close(tested.attack, 7.841260971710429);
  assert.ok(faithAttack(context, vindicta, 2).attack < tested.attack);
  close(faithAttack(context, hero('morvenn-vahl')).attack, 7.2810345014000255);
});

test('a personal resurrection cannot add Living Metal between turns', () => {
  const aethana = hero('aethana');
  assert(!aethana.traits.includes('LivingMetal'));
  const result = hold(context, aethana);
  close(result.gain, 5 / 9);
  close(result.withKit.returns, 1);
  const changed = structuredClone(data);
  changed.combat.trait.livingMetalHp = 100;
  assert.deepEqual(hold(createRun(changed, createModel(changed)), aethana), result);
});

test('the reader controls preserve all fixed contributions after serialization', () => {
  const { adjustments } = healingRanking(data);
  const client = JSON.parse(JSON.stringify({ ...data, run: undefined, adjustments }));
  for (const options of [{}, { attacksSurvived: 0, adjacentDeathWaves: 2, finalThreats: 4 }]) {
    const server = healingRanking(data, options);
    const result = compareHealing(client, client.adjustments, options);
    assert.deepEqual(result.rows, server.rows);
  }
});
