import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { matchupData } from '../src/lib/onslaught-data.mjs';
import { createModel } from '../src/lib/onslaught.mjs';

const data = matchupData();
const model = createModel(data);
const { targets, activeInfo, afterArmour, gear } = model;
const [gaunt, warrior, guard] = targets;
const hero = (slug) => {
  const h = data.heroes.find((x) => x.slug === slug);
  assert(h, slug);
  return h;
};
const vs = (slug, target, options = {}) => model.test(hero(slug), target, options);
const eq = (value, expected) =>
  assert.ok(Math.abs(value - expected) < 1e-5, `Expected ${expected} but got ${value}`);

test('the three fixed dummies retain the actual tags, stat rows and unbuffed attacks', () => {
  assert.deepEqual(
    targets.map((t) => [
      t.code,
      t.rank_label,
      t.health,
      t.armor,
      t.damage,
      t.weapons[0].hits,
      t.weapons[0].pierce,
    ]),
    [
      ['tyranNpc1Hormagaunt:36', 'A1', 5506, 893, 3306, 2, 1],
      ['tyranNpc4Warrior:35', 'A1', 10113, 2056, 3835, 3, 1],
      ['tyranNpcOSTyrantGuard:20', 'A1', 15711, 2765, 2011, 2, 80],
    ],
  );
  assert.equal(warrior.stat_row.BlockChance, 20);
  assert.equal(warrior.stat_row.BlockDamage, 1328);
  assert.deepEqual(
    targets.map((t) => t.traits.includes('BigTarget')),
    [false, true, true],
  );
  assert.deepEqual(
    targets.map((t) => t.traits.includes('Hero')),
    [false, false, true],
  );
  assert.deepEqual(
    vs('gulgortz', warrior).normal.parts.map((p) => p.armour),
    [2056, 2056],
  );
  assert.equal(vs('gulgortz', guard).normal.parts[0].factor, 1);
  eq(afterArmour(60, 80, 20), 12);
  eq(afterArmour(1000, 10, 20), 990);
});

test('wave probabilities count repeated slots and sum per round, including round 8', () => {
  assert.equal(data.waves.length, 40);
  assert.equal(data.enemies.length, 17);
  assert.equal(new Set(data.enemies.map((e) => e.portrait)).size, 13);
  assert.deepEqual(Object.values(data.sums), [100, 100, 100, 100, 100, 101]);
  eq(
    data.enemies.reduce((s, e) => s + e.share, 0),
    1,
  );
  eq(data.mean, 40.411386138613864);
  for (const t of data.enemies) {
    assert.equal(t.variant, t.row_index + 1);
    eq(
      t.expected,
      data.waves.reduce(
        (sum, w) =>
          sum + (w.weight / data.sums[w.round]) * w.enemies.filter((code) => code === t.code).length,
        0,
      ),
    );
    const bytes = readFileSync(new URL('../public' + t.portrait, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), t.image_sha256);
  }
});

test('Boss splits normal and projectile damage and reallocates only unused follow-up hits', () => {
  const x = vs('gulgortz', gaunt);
  eq(x.weapon.total, 5156);
  eq(x.delta.passive, 4173);
  eq(x.normal.total, 9329);
  assert.equal(x.normal.hp, 0);
  assert.equal(x.normal.fatalHit, 1);
  assert.equal(x.normal.remainingShots, 2);
  assert.equal(x.active, null);
  eq(vs('gulgortz', gaunt, { roll: 0 }).normal.parts[1].per, 1065);
  const ranged = vs('gulgortz', gaunt, { mode: 'ranged' });
  assert.equal(ranged.normal.parts[1].hits, 3);
  eq(ranged.normal.total, 2578 + 4173);
  assert.equal(ranged.normal.remainingShots, 0);
  const options = { past: { orksWarboss: 1 } };
  const withKill = vs('gulgortz', gaunt, options);
  assert.equal(withKill.normal.remainingShots, 3);
  eq(withKill.delta.relic, 580);
  eq(vs('gulgortz', gaunt, { ...options, relic: false }).normal.total, 9329);
  eq(vs('gulgortz', gaunt, { ...options, mode: 'ranged' }).delta.relic, 0);
  eq(vs('gulgortz', warrior).normal.total, 2 * 3471 * 0.5 + 3 * 2284 * 0.15);
  eq(vs('gulgortz', warrior).defence.total, 3 * (3835 - 3471));
  eq(vs('gulgortz', warrior, { returnFire: 'ranged' }).defence.total, 3 * 3835 * 0.3);
});

test('Kariyan chooses exactly one passive branch. His active replaces the weapon, scales both hits and respects the cooldown', () => {
  assert.equal(activeInfo(hero('kariyan')).cooldown, 2);
  assert.equal(activeInfo(hero('baraqiel')).delay, 1);
  assert.equal(activeInfo(hero('baraqiel')).cooldown, 1);
  const g = vs('kariyan', gaunt);
  const w = vs('kariyan', warrior);
  assert.deepEqual(
    g.normal.parts.map((p) => [p.hits, p.type]),
    [
      [3, 'Power'],
      [3, 'Power'],
    ],
  );
  assert.deepEqual(
    w.active.parts.map((p) => [p.hits, p.type]),
    [
      [3, 'Eviscerate'],
      [1, 'Piercing'],
    ],
  );
  eq(w.normal.total, 1.2 * (3 * 2804 * 0.4 + 7047 * 0.8));
  assert.equal(w.normal.kill, true);
  assert.equal(vs('kariyan', warrior, { roll: 0 }).normal.kill, false);
  const first = vs('kariyan', guard);
  const next = vs('kariyan', guard, { past: { custoBladeChampion: 1 } });
  eq(first.active.total, 14517.72);
  eq(next.active.total, 1.33 * first.active.total);
  assert(!first.active.kill && next.active.kill);
  eq(first.normal.total, next.normal.total);
  eq(first.defence.total, 2011 * 0.8 * 0.8);
});

test('Ûthar is available initially and recharges on the third qualifying attack', () => {
  const h = hero('uthar');
  assert.equal(activeInfo(h).group, 'Recharge');
  const initial = model.test(h, guard);
  assert.equal(initial.recharging, false);
  assert.deepEqual(
    initial.active.parts.map((p) => [p.hits, p.type]),
    [[3, 'Plasma']],
  );
  for (const i of [0, 1, 2, 3]) {
    const r = model.test(h, guard, { past: { [h.id]: i } });
    assert.equal(r.recharging, i < 3);
    eq(r.active.total, initial.active.total);
    eq(r.normal.total, initial.normal.total);
  }
  const fortify = model.test(h, gaunt);
  const hostile = model.test(h, gaunt, { utharStance: 'hostile', past: { [h.id]: 2 } });
  eq(fortify.normal.parts[0].armour, 893);
  eq(fortify.active.parts[0].armour, 893 - 652);
  eq(hostile.normal.parts[0].armour, 893 - 652);
  eq(hostile.active.parts[0].armour, 893);
  assert(hostile.recharging);
  assert(hostile.defence.total > fortify.defence.total);
});

test('Wrask tracks attacks received and attacks made independently', () => {
  const h = hero('wrask');
  const base = model.test(h, warrior);
  const taken = model.test(h, warrior, { attacksTaken: 3 });
  const made = model.test(h, warrior, { past: { [h.id]: 3 } });
  eq(taken.active.total, 4 * base.active.total);
  eq(taken.defence.total, base.defence.total);
  eq(made.active.total, base.active.total);
  assert(made.defence.total < base.defence.total);
  eq(model.test(h, warrior, { attacksTaken: 12 }).active.parts[0].hits, 8);
  assert.equal(model.test(h, warrior, { relic: false, attacksTaken: 3 }).active, null);
});

test('prior events affect only the attacks and defences they modify', () => {
  const one = (slug) => vs(slug, warrior, { past: { [hero(slug).id]: 1 } });
  const initial = (slug) => vs(slug, warrior);
  for (const [slug, extra] of [
    ['titus', 296],
    ['haarken', 392],
  ]) {
    eq(one(slug).active.parts[0].damage, initial(slug).active.parts[0].damage + extra);
    eq(one(slug).normal.parts[0].damage, initial(slug).normal.parts[0].damage + extra);
  }
  eq(one('baraqiel').defence.total, 3 * (3835 - 262) * 0.01);
  eq(one('kharn').normal.parts.length, 3);
  eq(one('kharn').normal.total - initial('kharn').normal.total, initial('kharn').delta.passive);
  eq(one('zapspitta').normal.parts[0].damage, initial('zapspitta').normal.parts[0].damage + 262);
});

test('use a second attack only when allowed, and keep non-damage effects outside the attack total', () => {
  assert.equal(vs('tyrith', warrior).active.parts.length, 3);
  assert.equal(vs('tyrith', warrior, { relic: false }).active.parts.length, 2);
  assert.equal(vs('ramus', warrior, { mode: 'ranged' }).active.parts.length, 4);
  assert.equal(vs('aesoth', warrior).active.parts.length, 1);
  assert.equal(vs('maladus', warrior, { relic: false }).active, null);
  assert.equal(vs('maladus', warrior).active.parts.length, 1);
  assert.equal(vs('revas', warrior).active, null);
  assert.equal(vs('lucius', gaunt).delta.relic, 0);
  assert(vs('lucius', guard).delta.relic > 0);
  assert(vs('forcas', warrior).delta.relic > 0);
  assert.equal(vs('forcas', gaunt).delta.relic, 0);
  assert.equal(vs('isabella', gaunt).delta.passive, 0);
  assert.equal(vs('isabella', gaunt).active, null);
  assert.equal(gear(hero('isabella')), undefined);
  assert.equal(gear(hero('gulgortz')).values.extraDmg, 290);
});

test('Abaddon gets one Drach’nyen follow-up after normal melee, without recasting or changing HP', () => {
  const h = hero('abaddon');
  const b = model.baseline(h);
  assert.equal(b.priorActive, 'Drach’nyen');
  assert(b.results.every((r) => !r.useActive));
  assert.equal(b.pack.method, 'Talon of Horus + Drach’nyen');
  eq(b.attack, (100 * (14439.5 / 16518 + 8234.8 / 10113 + 8234.8 / 15711)) / 3);
  for (const target of targets) {
    const turn = model.test(h, target);
    const before = model.test(h, target, { past: { [h.id]: 0 } });
    assert.deepEqual(turn, model.test(h, target, { past: { [h.id]: 1 } }));
    assert.deepEqual(turn.defence, before.defence);
    eq(turn.defence.pct, (100 * turn.defence.total) / h.health);
    assert.equal(turn.active, null);
    assert.equal(turn.delta.passive, 0);
    assert.equal(turn.delta.relic, 0);
    assert.equal(turn.delta.priorActive, 4228.8);
    assert.deepEqual(
      turn.normal.parts.map((part) => part.source),
      ['weapon', 'Drachnyen'],
    );
    assert.equal(turn.normal.parts[1].hits, 3);
    eq(turn.normal.total - before.normal.total, 4228.8);
    assert.equal(model.test(h, target, { mode: 'ranged' }).delta.priorActive, 0);
  }
  assert.deepEqual(model.baseline(h), b);
});

test('one-use actives enter as previous events, never as another cast in the measured turn', () => {
  const setups = { abaddon: 1, obael: 3, adamatar: 1, lucien: 1 };
  for (const h of data.heroes) {
    const b = model.baseline(h);
    const count = setups[h.slug];
    if (!count) {
      assert.equal(b.priorActive, '');
      continue;
    }
    assert.equal(b.priorActive, h.abilities[0].name);
    assert.equal(model.counter(h)[2], count);
    assert(b.results.every((r) => !r.useActive));
    for (const target of targets) {
      const r = model.test(h, target);
      assert.equal(r.active, null);
      assert.deepEqual(r, model.test(h, target, { past: { [h.id]: count } }));
      assert.equal(r.delta.relic, 0);
      assert.equal(r.normal.total, model.test(h, target, { relic: false }).normal.total);
      eq(r.normal.total, r.weapon.total + r.delta.trait + r.delta.passive + r.delta.priorActive);
      const off = model.test(h, target, { past: { [h.id]: 0 } });
      assert.equal(off.delta.priorActive, 0);
      assert.equal(off.defence.health, h.health);
      assert.equal(off.defence.armour, h.armor);
    }
    assert.deepEqual(model.baseline(h), b);
  }
});

test('Obael keeps three marked Hormagaunt attacks on both axes and can redirect unused hits', () => {
  const h = hero('obael');
  const b = model.baseline(h);
  const w = model.test(h, warrior);
  assert.equal(w.normal.kind, 'ranged');
  assert.equal(w.normal.parts[0].damage, 3204 + 3 * 392);
  assert.equal(w.normal.parts[0].armour, 2056 - 522);
  assert.equal(w.normal.total, 11384);
  assert(w.normal.kill);
  assert.equal(w.delta.priorActive, 4 * 3 * 392);
  assert.equal(w.delta.passive, 4 * 522);
  assert.equal(w.defence.armour, 3471 + 3 * 392);
  eq(w.defence.total, 3 * 3835 * 0.01);
  const melee = model.test(h, warrior, { mode: 'melee' });
  assert.equal(melee.normal.parts[0].armour, 2056 - 1044);
  eq(melee.normal.hp, 9);
  const g = model.test(h, guard);
  assert.equal(g.normal.total, 8548);
  eq(g.defence.total, 2011 * 2 * 0.8);
  assert.equal(model.test(h, gaunt).normal.remainingShots, 2);
  assert.deepEqual(b.pack.damage, [5506, 5506, 0]);
  eq(b.attack, (100 * (2 / 3 + 1 + 8548 / 15711)) / 3);
  eq(b.toughness, 100 * (1 - (66.12 + 115.05 + 3217.6) / (3 * 14019)));
  const before = model.test(h, warrior, { past: { [h.id]: 0 } });
  eq(before.normal.total, 6680);
  eq(before.defence.total, 1092);
  // A melee-only fixture leaves one hit. The new target earns the first target's bonus once.
  const meleeOnly = { ...h, weapons: h.weapons.filter((x) => x.kind === 'melee') };
  assert.deepEqual(model.gauntPack(meleeOnly).damage, [5506, 4380 + 392, 0]);
});

test('Adamatar earns one hit from a prior wounded target, capped at three Doom Siren Overkills', () => {
  const h = hero('adamatar');
  const a = h.abilities[0];
  const cast = (Number(a.constants.nrOfHits) * (a.values.minDmg + a.values.maxDmg)) / 2;
  assert(cast > 2 * (gaunt.health / 2));
  assert(Number(a.constants.nrOfHits) * a.values.maxDmg < 2 * gaunt.health);
  const g = model.test(h, gaunt);
  assert.equal(g.normal.parts[0].hits, 4);
  assert.equal(g.normal.total, 5508);
  assert.deepEqual(model.gauntPack(h).damage, [5506, 0, 0]);
  assert.equal(model.test(h, gaunt, { past: { [h.id]: 0 } }).normal.total, 4131);
  assert.equal(model.test(h, gaunt, { past: { [h.id]: 4 } }).normal.parts[0].hits, 6);
});

test('Lucien gets Black Rage on a charge only, with no charge bonus on the Bolter follow-up', () => {
  const h = hero('lucien');
  const charge = model.test(h, guard);
  const before = model.test(h, guard, { past: { [h.id]: 0 } });
  eq(charge.normal.total, 12618);
  assert.equal(charge.normal.parts[0].damage, 4006 + 1306);
  assert.deepEqual(charge.normal.parts[1], before.normal.parts[1]);
  assert.equal(charge.delta.priorActive, 4 * 1306);
  assert.equal(model.test(h, guard, { stationary: true }).normal.total, before.normal.total);
  assert.equal(model.test(h, guard, { mode: 'ranged' }).delta.priorActive, 0);
  assert.deepEqual(charge.defence, before.defence);
});

test('reinforcement Thoread keeps the extra HP and Damage only after two Imperial deaths', () => {
  const h = hero('thoread');
  const ready = model.test(h, warrior, { past: { [h.id]: 2 } });
  assert.equal(model.counter(h)[2], 0);
  assert.deepEqual(model.test(h, warrior), model.test(h, warrior, { past: { [h.id]: 0 } }));
  const early = model.test(h, warrior, { past: { [h.id]: 1 } });
  assert.deepEqual(early, model.test(h, warrior, { past: { [h.id]: 0 } }));
  assert.equal(ready.normal.total, 2 * (4406 + 2610 - 2056));
  assert.equal(ready.defence.health, 13352 + 13050);
  assert.equal(early.defence.health, 13352);
  assert.equal(ready.defence.total, early.defence.total);
  eq(ready.defence.pct, (100 * 1796) / 26402);
  eq(model.baseline(h).toughness, 100 * (1 - (369 + 1796 + 1608.8) / (3 * 13352)));
});

test('the infantry group caps every gaunt separately and only carries eligible damage', () => {
  const pack = (slug, relic = true) => model.gauntPack(hero(slug), relic);
  assert.deepEqual(pack('cezare').damage, [5506, 4478, 4478]);
  assert.deepEqual(pack('abaddon').damage, [5506, 5506, 3427.5]);
  assert.deepEqual(pack('abaddon', false).damage, [5506, 4228.8, 0]);
  assert.deepEqual(pack('gulgortz').damage, [5506, 2782, 0]);
  assert.deepEqual(pack('kariyan').damage, [5506, 2607, 2607]);
  assert.deepEqual(pack('nubari').damage, [5506, 0, 0]);
  assert.deepEqual(pack('burchard').damage, [5506, 4566, 4566]);
  assert.deepEqual(pack('vindicta').damage, [5506, 5151, 5151]);
  assert.deepEqual(pack('ahriman').damage, [4006, 2003, 0]);
  assert.deepEqual(pack('angrax').damage, [5506, 5506, 0]);
  assert.deepEqual(pack('maladus').damage, [5506, 5506, 5506]);
  assert.equal(pack('maladus').useActive, true);
  const normal = pack('maladus', false);
  assert.equal(normal.useActive, false);
  eq(normal.damage[0], 5506);
  eq(normal.damage[1], 8269.8 - 5506 + 1828 * 0.7);
  eq(normal.damage[2], 0);
});

test('baseline gives equal weight to the three tests and the two axes, independent of existing ratings', () => {
  const c = model.baseline(hero('cezare'));
  eq(c.attack, (100 * (14462 / 16518 + 6564.8 / 10113 + 6564.8 / 15711)) / 3);
  const f = hero('fabius-bile');
  const fb = model.baseline(f);
  eq(fb.toughness, 100 * (1 - (1538 + 3894 + 3217.6) / (3 * 12017)));
  for (const h of data.heroes) {
    const b = model.baseline(h);
    assert.deepEqual(b, model.baseline({ ...h, grade: '', score: null, role: '' }));
    assert(b.pack.damage.length === 3 && b.pack.damage.every((d) => d >= 0 && d <= gaunt.health));
    eq(
      b.pack.total,
      b.pack.damage.reduce((a, n) => a + n, 0),
    );
    eq(b.score, (b.attack + b.toughness) / 20);
    assert(b.score >= 0 && b.score <= 10);
    let sum = 0;
    for (const [i, t] of targets.entries()) {
      const r = model.test(h, t);
      const expected =
        i === 0
          ? b.pack.total / (3 * t.health)
          : Math.min(1, Math.max(r.normal.total, r.active?.total || 0) / t.health);
      const kept = Math.max(0, 1 - r.defence.total / r.defence.health);
      eq(b.results[i].attack, 100 * expected);
      eq(b.results[i].toughness, 100 * kept);
      sum += expected + kept;
    }
    eq(b.score, (10 * sum) / 6);
  }
});

test('all profiles and weapon modes give traceable finite numbers without mutating the inputs', () => {
  const before = JSON.stringify(data);
  assert.equal(data.heroes.length, 123);
  assert.equal(data.heroes.filter((h) => h.score != null).length, 119);
  assert.equal(Object.keys(data.kit.relics).length, 38);
  assert.equal(data.heroes.filter((h) => gear(h)).length, 71);
  assert.equal(data.heroes.filter((h) => activeInfo(h).group).length, 23);
  assert.equal(data.heroes.filter((h) => activeInfo(h).damage).length, 17);
  for (const h of data.heroes)
    for (const t of targets) {
      for (const mode of ['melee', 'ranged', 'best'])
        for (const relic of [true, false]) {
          const counter = model.counter(h, relic);
          for (const roll of [0, 0.5, 1]) {
            const options = {
              mode,
              relic,
              roll,
              first: roll === 1,
              stationary: roll === 0,
              summons: roll === 1,
              returnFire: roll === 1 ? 'ranged' : 'melee',
              past: { [h.id]: roll === 0 ? counter?.[1] || 0 : 0 },
            };
            const r = model.test(h, t, options);
            eq(
              r.normal.total,
              r.weapon.total + r.delta.trait + r.delta.passive + r.delta.priorActive + r.delta.relic,
            );
            assert(Number.isFinite(r.defence.pct) && r.defence.total >= 0);
            assert.equal(Boolean(r.active), activeInfo(h, relic).damage);
            if (!relic || !gear(h)) eq(r.delta.relic, 0);
            for (const x of [r.normal, r.active].filter(Boolean)) {
              assert(x.parts.every((p) => p.hits > 0 && p.used <= p.hits && p.pierce <= 100));
              eq(
                x.total,
                x.parts.reduce((s, p) => s + p.total, 0),
              );
              eq(x.hp, Math.max(0, t.health - x.total));
              assert.equal(x.kill, x.total >= t.health);
            }
          }
        }
    }
  assert.equal(before, JSON.stringify(data));
});
