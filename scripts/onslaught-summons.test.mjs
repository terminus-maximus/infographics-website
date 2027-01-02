import test from 'node:test';
import assert from 'node:assert/strict';
import { matchupData } from '../src/lib/onslaught-data.mjs';
import { createModel } from '../src/lib/onslaught.mjs';
import { summonsRanking, summonBody, hitSummon } from '../src/lib/onslaught-summons.mjs';

const data = matchupData(),
  model = createModel(data);
const { rows, weights, reference: ref } = summonsRanking(data);
const [gaunt, warrior, guard] = model.targets;
const row = (slug, items = rows) => items.find((r) => r.hero.slug === slug);
const profile = (slug) => row(slug).fresh.trials;
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, `Expected ${y}, got ${x}`);
const hit = (unit, t) => hitSummon(unit, t, model, data.combat.trait);

test('all 19 summoners use the same three targets, A2 baselines, six rounds and two starts', () => {
  const before = structuredClone(data);
  assert.deepEqual(summonsRanking(data).rows, rows);
  assert.deepEqual(data, before);
  assert.equal(rows.length, 19);
  assert.deepEqual(
    rows.map((r) => r.hero.id).sort(),
    data.heroes
      .filter((h) => h.role === 'Summons')
      .map((h) => h.id)
      .sort(),
  );
  assert.deepEqual(weights, { attack: 20, toughness: 20, replacement: 27.5, total: 27.5, damage: 5 });
  assert.deepEqual(ref.rounds, [1, 3, 4, 5, 6, 8]);
  assert.equal(ref.spaces, 3);
  assert.equal(ref.round, 3);
  assert.equal(ref.injured, 5506 / 4);
  for (const r of rows) {
    const b = model.baseline(r.hero);
    const f = r.factors;
    close(f.attack, b.attack / 10);
    close(f.toughness, b.toughness / 10);
    close(r.combat, b.score);
    assert.equal(r.rank, 1 + rows.filter((x) => x.score > r.score).length);
    assert.equal(r.combatRank, 1 + rows.filter((x) => x.combat > r.combat).length);
    let hp = 0,
      total = 0,
      waves = 0;
    assert.deepEqual(Object.keys(f), Object.keys(weights));
    assert.equal(ref.fullTotal, 12);
    for (const start of [r.fresh, r.wounded]) {
      assert.deepEqual(
        start.trials.map((t) => t.target),
        model.targets.map((t) => t.name),
      );
      assert.equal(start.rounds.length, new Set(start.rounds).size);
      assert.ok(start.rounds.every((n) => ref.rounds.includes(n)));
      assert.deepEqual(
        start.schedule.map((x) => x.round),
        ref.rounds,
      );
      assert.deepEqual(
        start.rounds,
        start.schedule.filter((x) => x.summoned + x.returned > 0).map((x) => x.round),
      );
      assert.equal(
        start.fighters,
        start.schedule.reduce((n, x) => n + x.summoned, 0),
      );
      waves += start.rounds.length;
      total += start.fighters;
      for (const [i, t] of start.trials.entries()) {
        const cap = model.targets[i].health;
        assert.ok(t.deployed.length <= 3 && !t.deployed.includes('Decoy'));
        assert.ok(t.opening >= 0 && t.opening <= cap);
        assert.ok(t.follow >= 0 && t.follow <= cap);
        hp += (t.opening + t.follow) / (2 * cap);
      }
    }
    close(f.damage, (10 * hp) / 6);
    close(f.total, (10 * total) / 24);
    close(f.replacement, (10 * waves) / 12);
    close(r.score, (r.fresh.score + r.wounded.score) / 2);
    close(r.score, 0.4 * b.score + 0.275 * (f.replacement + f.total) + 0.05 * f.damage);
    assert.ok(r.note.length > 0);
  }
});

test('summon stats belong to the ability or relic that produced them. Decoys are never fighters', () => {
  const defs = data.kit.summons;
  assert.equal(Object.keys(defs).length, 22); // 20 fighters, one decoy, Vynn’s E-COG
  assert.equal(Object.values(defs).filter((b) => b.traits.includes('Decoy')).length, 1);
  const source = row('anuphet').hero;
  const orb = summonBody(data, source.abilities[0]),
    art = summonBody(data, model.gear(source));
  assert.equal(orb.health * 0.8, 6264);
  assert.equal(art.health, 8729);
  assert.equal(orb.damage, 2610);
  assert.equal(art.damage, 2912);
  assert.throws(() => summonBody(data, row('isaak').hero.abilities[0]), /body/);
  const changed = structuredClone(data);
  changed.heroes.find((h) => h.slug === 'shosyl').abilities[1].id = 'NotReviewed';
  assert.throws(() => summonsRanking(changed), /Review Summons/);
});

test('one-use and repeat deployment policies survive the loss of every previous group', () => {
  for (const slug of ['bellator', 'yarrick', 'corrodius', 'dreir', 'isaak', 'the-patermine', 'abraxas']) {
    assert.deepEqual(row(slug).fresh.rounds, [3]);
    assert.deepEqual(row(slug).wounded.rounds, [3]);
  }
  for (const slug of [
    'tan-gida',
    'shosyl',
    'anuphet',
    'snotflogga',
    'winged-prime',
    'celestine',
    'mataneo',
  ]) {
    assert.deepEqual(row(slug).fresh.rounds, ref.rounds);
    assert.deepEqual(row(slug).wounded.rounds, ref.rounds);
  }
  assert.deepEqual(row('creed').fresh.rounds, [1, 3]);
  assert.deepEqual(row('xybia').fresh.rounds, [3, 4, 5, 6, 8]);
  for (const slug of ['archimatos', 'parasite-of-mortrex', 'typhus']) {
    const r = row(slug);
    assert.deepEqual(r.fresh.rounds, [3]);
    assert.deepEqual(r.wounded.rounds, ref.rounds);
    close(r.factors.replacement, 35 / 6);
    assert.equal(r.wounded.fighters - r.fresh.fighters, 5);
    close(r.wounded.score - r.fresh.score, 0.275 * (50 / 6 + 50 / 12));
  }
});

test('missing relics remove the exact deployment, command or return they grant', () => {
  const bare = structuredClone(data);
  bare.kit.byHero = {};
  const list = summonsRanking(bare).rows;
  assert.deepEqual(row('anuphet', list).fresh.rounds, [3]);
  assert.equal(row('anuphet', list).fresh.trials[0].deployed.length, 2);
  assert.equal(row('celestine', list).fresh.rounds.length, 2);
  assert.equal(row('typhus', list).wounded.rounds.length, 0);
  close(row('typhus', list).factors.damage, 0);
  close(row('typhus', list).factors.total, 0);
  assert.ok(row('archimatos', list).factors.damage < row('archimatos').factors.damage);
  assert.ok(row('anuphet', list).score < row('anuphet').score);
});

test('new bodies are counted separately from the waves they cover and any returning fighters', () => {
  const schedules = {
    mataneo: '222222',
    snotflogga: '121111',
    anuphet: '131111',
    'winged-prime': '121111',
    'tan-gida': '111111',
    shosyl: '111111',
    celestine: '110000',
    archimatos: '030000',
    xybia: '011111',
    typhus: '010000',
    'parasite-of-mortrex': '010000',
    creed: '120000',
    bellator: '030000',
    dreir: '030000',
    abraxas: '030000',
    yarrick: '020000',
    corrodius: '010000',
    'the-patermine': '010000',
    isaak: '010000',
  };
  for (const r of rows) {
    const key = r.hero.slug;
    const expected = schedules[key];
    const wounded =
      { archimatos: '131111', 'parasite-of-mortrex': '111111', typhus: '111111' }[key] ?? expected;
    assert.equal(r.fresh.schedule.map((w) => w.summoned).join(''), expected, key);
    assert.equal(r.wounded.schedule.map((w) => w.summoned).join(''), wounded, key);
  }
  assert.deepEqual(
    row('celestine').fresh.schedule.map((w) => w.returned),
    [0, 0, 1, 1, 1, 1],
  );
  assert.equal(row('celestine').factors.replacement, 10);
  close(row('celestine').factors.total, (10 * 2) / 12);
  assert.equal(row('mataneo').factors.total, 10);
  assert.equal(row('tan-gida').factors.total, 5);
  assert.equal(row('creed').factors.total, 2.5);
  assert.equal(row('tan-gida').factors.replacement, 10);
  close(row('creed').factors.replacement, (10 * 2) / 6);
  assert.deepEqual(
    rows.slice(0, 5).map((r) => r.hero.slug),
    ['mataneo', 'snotflogga', 'anuphet', 'winged-prime', 'tan-gida'],
  );
});

test('owner damage uses the same HP pool and surviving summons can earn a second attack', () => {
  const [g, w, t] = profile('bellator');
  assert.equal(g.opening, gaunt.health);
  assert.equal(g.follow, gaunt.health);
  close(w.opening, 4701.6);
  close(w.follow, warrior.health - 3204);
  close(t.follow, 9400.8);
  assert.equal(profile('dreir')[0].opening, 0);
  const [front, mid] = profile('mataneo');
  assert.equal(front.opening, 0);
  close(mid.opening, 2350);
  assert.ok(profile('mataneo').every((d) => d.surviving === 0 && d.follow === 0));
  assert.ok(profile('shosyl').every((d) => d.opening === 0 && d.follow === 0));
  close(profile('snotflogga')[2].opening, 2 * (4306 - guard.armor));
  close(profile('tan-gida')[0].follow, 1919.4);
  close(profile('tan-gida')[1].follow, 3838.8);
});

test('a Warrior can kill an exposed Skitarius but Protector gives him a second turn', () => {
  const [active, passive] = row('tan-gida').hero.abilities;
  const plain = summonBody(data, passive);
  const covered = summonBody(data, passive, { cover: active.values.extraArmor });
  assert.equal(hit(plain, warrior).remaining, 0);
  assert.equal(hit(covered, warrior).remaining, 4568 - 2499);
  assert.equal(covered.hp, covered.health);
  assert.equal(profile('winged-prime')[0].deployed.length, 1);
  assert.equal(profile('winged-prime')[1].deployed.length, 2);
});

test('only melee deaths during this trial empower the surviving Bloodletters, including the relic command', () => {
  const trials = profile('archimatos');
  const copy = structuredClone(data);
  copy.combat.trait.blessingsOfKhorneExtraDmgPct = 0;
  const original = row('archimatos', summonsRanking(copy).rows).fresh.trials;
  close(trials[0].follow, original[0].follow * 1.06);
  close(trials[1].follow, Math.min(original[1].follow * 1.03, warrior.health - 2136));
  close(trials[2].follow, original[2].follow);
  assert.deepEqual(
    trials.map((x) => x.opening),
    original.map((x) => x.opening),
  );
});

test('a returning Hybrid can act, a decoy alone cannot. Ripper attacks track remaining members', () => {
  assert.equal(profile('isaak')[0].deployed.length, 1);
  assert.equal(profile('isaak')[0].returned, 1);
  assert.equal(profile('isaak')[0].surviving, 0);
  close(profile('isaak')[0].follow, 4478);
  assert.equal(profile('xybia')[0].opening, 0);
  const [g, w, t] = profile('parasite-of-mortrex');
  close(g.follow / g.opening, 4 / 5);
  close(w.follow / w.opening, 2 / 5);
  close(t.follow / t.opening, 4 / 5);
  assert.equal(profile('typhus')[2].opening, 0);
  close(profile('typhus')[2].follow, 6860);
});
