import test from 'node:test';
import assert from 'node:assert/strict';
import { matchupData } from '../src/lib/onslaught-data.mjs';
import { createModel } from '../src/lib/onslaught.mjs';
import { supportRanking, supportWeights, supportValue, incomingLoss } from '../src/lib/onslaught-support.mjs';
import { healingRanking } from '../src/lib/onslaught-healing-score.mjs';

const data = matchupData(),
  model = createModel(data);
const { rows, reference: ref } = supportRanking(data);
const row = (slug, items = rows) => items.find((r) => r.hero.slug === slug);
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, `Expected ${y}, got ${x}`);
const reduced = (protection, order) => ref.fullHealing - incomingLoss(model, ref, protection, order);

test('Support uses the same four allies, three enemies and six actual rounds as the other roles', () => {
  const shared = healingRanking(data).reference;
  for (const key in shared) assert.deepEqual(ref[key], shared[key]);
  assert.deepEqual(ref.rounds, [1, 3, 4, 5, 6, 8]);
  assert.equal(ref.adjacentEnemies, 2);
  close(ref.fullHealing, 31938.4);
  close(incomingLoss(model, ref), 31938.4);
  assert.deepEqual(ref.weapons.melee, { hits: 3, pierce: 40, damage: 3204, left: 72537.6 });
  assert.deepEqual(ref.weapons.ranged, { hits: 3, pierce: 20, damage: 3204, left: 81830.4 });
});

test('the stronger effect counts in full, plus half the weaker before the 60% weight', () => {
  assert.deepEqual(supportWeights, { attack: 20, toughness: 20, support: 60 });
  assert.equal(supportValue(3, 5), 6.5);
  assert.equal(supportValue(5, 3), 6.5);
  assert.equal(supportValue(8, 7), 10);
  assert.equal(supportValue(0, 0), 0);
  const before = structuredClone(data);
  assert.deepEqual(supportRanking(data).rows, rows);
  assert.deepEqual(data, before);
  assert.equal(rows.length, 37);
  assert.deepEqual(
    rows.map((r) => r.hero.id).sort(),
    data.heroes
      .filter((h) => h.role === 'Support')
      .map((h) => h.id)
      .sort(),
  );
  for (const r of rows) {
    const base = model.baseline(r.hero);
    const f = r.factors;
    close(r.combat, base.score);
    close(f.attack, base.attack / 10);
    close(f.toughness, base.toughness / 10);
    close(f.damage, (10 * r.extra) / ref.weapons[r.kind].left);
    close(f.protection, (10 * r.saved) / ref.fullHealing);
    close(r.support, supportValue(f.damage, f.protection));
    close(f.support, r.support * 0.25 + r.team.mixed * 0.75);
    const { damage, protection, endurance, coverage } = r.team;
    close(r.team.mixed, supportValue(Math.max(damage, endurance.gain), protection) * coverage);
    close(r.score, 0.2 * f.attack + 0.2 * f.toughness + 0.6 * f.support);
    assert.equal(r.rank, 1 + rows.filter((x) => x.score > r.score).length);
    assert.equal(r.combatRank, 1 + rows.filter((x) => x.combat > r.combat).length);
    assert.equal(r.note.length > 0, true);
    assert.deepEqual(
      r.waves.map((w) => w.round),
      ref.rounds,
    );
    assert.ok(r.alternatives.every((a) => a.support <= r.support));
    for (const n of [...Object.values(f), r.score]) assert.ok(n >= 0 && n <= 10);
  }
});

test('ordinary hits cap at remaining HP and universal bonuses pick one valid weapon profile', () => {
  const calgar = row('calgar');
  // Each ally already defeats the Gaunt. The remaining bonuses are per hit.
  const extra = 4 * 3 * (4900 - 2056 - (3204 - 2056) + (4900 - 2765) - 3204 * 0.2);
  assert.equal(calgar.kind, 'ranged');
  close(calgar.extra, extra);
  close(calgar.alternatives[0].extra, 28989.6);
  const updated = structuredClone(data);
  updated.heroes.find((h) => h.slug === 'calgar').abilities[1].values.extraDmg_2 = 100000;
  const capped = row('calgar', supportRanking(updated).rows);
  close(capped.extra, ref.weapons[capped.kind].left);
  close(capped.damage, 10);
  // Two adjacent enemy hexes for Adamatar, compared with four buffed allies.
  close(row('adamatar').extra, row('thaddeus').extra / 2);
});

test('Votann and Aeldari faction bonuses use attainable rosters', () => {
  const a = row('ammuk');
  assert.equal(a.kind, 'melee');
  close(a.extra, 37369.6);
  const ranged = a.alternatives.find((r) => r.kind === 'ranged');
  close(ranged.extra, 37320.4);
  assert.match(ranged.note, /2 Votann/);
  const changed = structuredClone(data);
  const k = changed.heroes.find((h) => h.slug === 'kimm');
  k.weapons = k.weapons.filter((w) => w.kind === 'melee');
  const fewer = row('ammuk', supportRanking(changed).rows);
  close(fewer.extra, a.extra);
  assert.ok(fewer.alternatives[0].extra < ranged.extra);
  assert.match(row('eldryon').note, /3 of 4/);
  assert.match(row('aethana').note, /4 of 4/);
});

test('one-use actions do not recur and an ally cannot skip an attack while earning its damage', () => {
  close(row('arjac').saved, (3495 * 0.5) / 6);
  close(row('toth').saved, 3495 * 0.3);
  assert.equal(row('lysander').saved, 0);
  assert.ok(row('lysander').extra > 0);
  const activeRounds = (slug, key) =>
    row(slug)
      .waves.filter((w) => w[key] > 0)
      .map((w) => w.round);
  assert.deepEqual(activeRounds('aunshi', 'saved'), [1, 4]);
  assert.deepEqual(activeRounds('aunshi', 'extra'), [3, 6]);
  assert.deepEqual(activeRounds('helbrecht', 'extra'), [3, 4]);
  assert.deepEqual(activeRounds('ragnar', 'extra'), [1]);
  assert.deepEqual(activeRounds('thoread', 'saved'), [1]);
  assert.deepEqual(activeRounds('thothmek', 'extra'), [1]);
  assert.deepEqual(
    row('aesoth')
      .waves.filter((w) => w.saved > 10440.01)
      .map((w) => w.round),
    [1, 4, 8],
  );
  close(row('aesoth').waves[1].saved, 10440);
  close(row('yazaghor').extra, (2 * 1958) / 6);
  for (const slug of ['atlacoya', 'njal']) close(row(slug).factors.support, 0);
});
test('two-round marks carry separate HP for both trials. No credit for the opening shot', () => {
  const asmodai = row('asmodai');
  const warrior = 10113 - 2 * 3 * 3204 * 0.4;
  const guard = 2 * 3 * (4510 * 0.4 - 3204 * 0.4);
  close(asmodai.extra, (warrior + guard) / 6);
  const cyrus = row('cyrus');
  const leftover = 15711 - 3 * (3654 - 2765);
  close(cyrus.extra, (Math.min(leftover, 6 * (3204 - 2765 + 784)) - 6 * 3204 * 0.2) / 6);
  close(cyrus.waves[2].extra, -128.4);
  close(row('havyr').alternatives[0].extra, 1390.2 / 6);
  close(row('shadowsun').waves[0].extra, 27779.4);
  close(row('shadowsun').waves[1].extra, 37334.4);
});

test('separate damage types, melee-only Toxic, and expanding Contagion apply at the correct time', () => {
  const r = row('pestillian');
  assert.equal(r.kind, 'melee');
  close(r.waves[0].extra, 15638);
  close(r.waves[1].extra, 39694.4);
  close(r.waves[2].extra, r.waves[1].extra);
  close(r.waves[3].extra, 19232);
  assert.ok(r.alternatives[0].extra < r.extra);
});

test('damage reduction, second armour, chained blocks and taunts use different mechanics', () => {
  close(row('sibyll').saved, 16872.48);
  close(row('uthar').saved, 21451.4);
  close(row('uthar').extra, 0);
  close(row('tigurius').saved, 4 * (636 * 0.75 + 784 * 0.875 + 784 * 0.75));
  close(row('sekhetar-robot').saved, 19902.479375);
  close(row('azkor').waves[1].saved, 3495 + 3217.6 - (2446.5 + 2252.32));
  close(row('azkor').waves[0].extra, 0);
  assert.ok(row('azkor').waves[5].extra > row('azkor').waves[2].extra);
});

test('Guardian Organism applies its own per-hit cap and pierce rule only when enabled', () => {
  const r = row('tyrant-guard');
  const v = r.hero.abilities[1].values;
  close(model.guardianHit(3306, 2670, 1, v), 3306 * 0.67 * 0.01);
  close(model.guardianHit(2011, 2670, 80, v), 2011 * 0.67 * 0.8);
  close(model.guardianHit(12000, 2670, 1, v), 12000 - 2670 - 2610);
  close(model.guardianHit(12000, 9000, 80, v), 9600 - 2610);
  close(r.waves[1].saved, 22829.6964);
  const warrior = model.targets[1];
  close(model.test(r.hero, warrior, { stationary: true }).defence.total, 77.0835);
  close(model.test(r.hero, warrior).defence.total, 3 * (3835 - r.hero.armor));
  assert.equal(model.targets[2].health, 15711);
  close(r.waves[0].saved - r.waves[1].saved, 0.3 * (77.0835 + 2155.792));
});

test('shield breakthrough goes through armour and the order is averaged for shields and first attacks', () => {
  const four = { shields: 4, shield: 5220 },
    one = { shields: 1, shield: 7178 };
  close(reduced(four), 5032.32);
  close(reduced(one), 1838);
  // Guard exhausts 4,022 raw shield HP. On the Warrior's first hit only
  // 2,637 breaks through, so its pierce floor deals 26.37 to the ally.
  close(reduced(four, [2, 1, 0]), 4 * (3217.6 + 1165 - 2637 * 0.01));
  close(row('wrask').saved, 10210.606666666667);
  close(row('thaumachus').saved, 2740.145);
  close(row('thothmek').saved, 12293.246666666666);
  const changed = structuredClone(data);
  changed.heroes.find((h) => h.slug === 'wrask').damage = 10;
  close(row('wrask', supportRanking(changed).rows).saved, row('wrask').saved / 6);
});

test('an unreviewed support ability fails closed', () => {
  const changed = structuredClone(data);
  changed.heroes.find((h) => h.slug === 'sibyll').abilities[1].id = 'Unreviewed';
  assert.throws(() => supportRanking(changed), /Review Support kit for Sibyll/);
});

test('mixed teams account for positioning, frontline exposure and survival across quiet rounds', () => {
  const toth = row('toth').team.endurance;
  close(toth.withKit.held, 6);
  close(toth.base.held, 4.11248285322363);
  close(row('eldryon').team.coverage, 16 / 24);
  close(row('shadowsun').team.share, 9 / 16);
  close(row('thoread').team.share, 0.75);
  close(row('sibyll').team.reliability, 7343 / (2 * 7984.6));
  close(row('pestillian').team.share, 1.5 / 4);
});
