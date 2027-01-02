import assert from 'node:assert/strict';
import test from 'node:test';
import { createModel } from '../src/lib/onslaught.mjs';
import { matchupData } from '../src/lib/onslaught-data.mjs';
import { createRun } from '../src/lib/onslaught-run.mjs';
import { waveAttack } from '../src/lib/onslaught-wave-clear.mjs';
import { reactionTrial } from '../src/lib/onslaught-reactions.mjs';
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
  assert.equal(attack('imospekh').records[0].used, 6);
  const boss = attack('gulgortz').records;
  assert.deepEqual(boss[0], context.caps);
  assert.ok(boss[1][2] < boss[5][2] && boss[5][2] < boss[0][2]);
});

test('Angrax swipes once per survivor and the relic recharges after seven attacks per test', () => {
  const h = hero('angrax');
  const { records, plate, ready, run } = waveAttack(context, h);
  const [gaunts, warrior, guard] = records;
  const casts = (lane) => lane.filter((turn) => turn.active).map((turn) => turn.round);
  assert.deepEqual(casts(gaunts), [1, 5, 8]);
  assert.deepEqual(casts(warrior), [1, 6]);
  assert.deepEqual(casts(guard), [1, 6]);
  assert.deepEqual(
    gaunts.map((t) => t.triggers),
    [1, 2, 2, 1, 2, 1],
  );
  assert.deepEqual(plate[0], [3, 6, 2, 5, 1, 4]);
  assert.deepEqual(plate[1], [2, 4, 6, 1, 3, 5]);
  assert.deepEqual(plate[1], plate[2]);
  close(gaunts[0].reactive, 1998);
  close(gaunts[1].reactive, 3996);
  for (const t of [...warrior, ...guard]) close(t.reactive, 1513.6);
  const quiet = reactionTrial(context, h, 0);
  const narrow = reactionTrial(context, h, 1);
  assert.deepEqual(casts(quiet.records[0]), [1]);
  assert.deepEqual(casts(narrow.records[0]), [1, 5]);
  assert(quiet.run < narrow.run && narrow.run < run);
  close(ready, quiet.ready);
  const noReset = reactionTrial({ ...context, relic: () => null }, h);
  assert.deepEqual(casts(noReset.records[0]), [1]);
  assert.equal(noReset.plate, undefined);
});

test('the trigger, attack order and remaining HP decide which reactions count', () => {
  const get = (slug) => waveAttack(context, hero(slug)).records;
  const jaeger = get('jaeger');
  assert(jaeger[0].every((t) => t.triggers === 2 && t.reactive === 7392));
  assert(jaeger[1].every((t) => t.triggers === 1));
  assert(get('calandis')[0].every((t) => t.triggers === 1));
  assert.deepEqual(
    get('judh')[0].map((t) => t.triggers),
    [0, 1, 1, 1, 1, 1],
  );
  const tyrith = get('tyrith');
  assert.deepEqual(
    tyrith[0].map((t) => t.triggers),
    [0, 1, 0, 1, 1, 0],
  );
  close(tyrith[1][1].reactive, context.targets[1].health - tyrith[1][1].direct);
  const fatal = { ...context, defence: () => context.targets.map(() => ({ total: 1e6 })) };
  assert.equal(reactionTrial(fatal, hero('tyrith')).records[0][1].triggers, 0);
  assert.equal(reactionTrial(fatal, hero('jaeger')).records[0][1].triggers, 1);
  for (const slug of ['angrax', 'jaeger', 'tyrith', 'judh', 'calandis']) {
    get(slug).forEach((lane, i) => {
      for (const t of lane) {
        assert(t.direct + t.reactive <= context.caps[i] + 1e-8);
        if (t.direct === context.caps[i]) assert.equal(t.triggers, 0);
      }
    });
  }
});

test('ordinary A3 melee neither creates a Summon nor uses an adjacent active for Ulf', () => {
  const h = hero('ulf');
  assert.equal(data.enemies.length, 17);
  assert(!data.enemies.some((enemy) => enemy.traits.includes('Summon')));
  assert.equal(reactionTrial(context, h), null);
  close(waveAttack(context, h).run, context.mark(context.trial(h).basic));
});

test('Imospekh can wait every wave but cannot add ordinary attacks or chain past survivors', () => {
  const h = hero('imospekh');
  const records = waveAttack(context, h).records;
  assert.deepEqual(
    records.map((lane) => lane.attacks),
    [12, 6, 6],
  );
  assert.deepEqual(records[0].hp, Array(6).fill(11012));
  for (const t of records.slice(1)) for (const damage of t.hp) close(damage, 8553.6);
  const changed = structuredClone(data);
  const target = changed.enemies.find((e) => e.code === context.targets[0].code);
  const trial = () => {
    const run = createRun(changed, createModel(changed));
    return waveAttack(run, h).records[0];
  };
  target.health = 8000;
  close(trial().hp[0], 8000 + 7415);
  target.health = 9000;
  assert.equal(trial().attacks, 6);
  close(trial().hp[0], 8898);
  const revas = hero('revas');
  const pierce = (past, relic = true) =>
    model.test(revas, context.targets[1], { mode: 'ranged', past: { [revas.id]: past }, relic }).normal
      .parts[0].pierce;
  const bonus = context.relic(revas).values.extraPierceRatio;
  assert.equal(pierce(0), pierce(0, false) + bonus);
  assert.equal(pierce(6), pierce(0, false) + 7 * bonus);
});

test('Ahriman gets a per-hit bonus on burning targets, capped separately before averaging', () => {
  const h = hero('ahriman');
  const { records, ready } = waveAttack(context, h);
  assert.equal(records.casts, 2);
  assert.deepEqual(records.cold.cast, [10962, 10113, 10962]);
  assert.deepEqual(records.lit.cast, context.caps);
  assert.deepEqual(records.attacks, [13740, 10113, 13336.5]);
  close(ready, context.mark(records.attacks));
  const bonus = h.abilities[1].values;
  const hot = model.attackOptions(h, { counter: 3, burning: true, kind: 'ranged' });
  close(hot.basic[1], (h.damage + bonus.extraDmg) * (1 + bonus.extraDmgPct / 100));
  close(hot.active[1], 6 * (1827 + bonus.extraDmg) * (1 + bonus.extraDmgPct / 100));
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
