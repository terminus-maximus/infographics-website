import test from 'node:test';
import assert from 'node:assert/strict';
import { matchupData } from '../src/lib/onslaught-data.mjs';
import { healingRows, recoveryAction } from '../src/lib/onslaught-healing.mjs';

const data = matchupData();
const rows = healingRows(data);
const bySlug = (list) => Object.fromEntries(list.map((r) => [r.hero.slug, r]));
const r = bySlug(rows);

test('the board supplies seven healers, five mechanics and one passive repairer at max A2', () => {
  assert.equal(rows.length, 13);
  assert.deepEqual(Object.fromEntries(rows.map((x) => [x.hero.slug, [x.action, x.hp]])), {
    actus: ['Repair', 6676],
    'aleph-null': ['Repair', 8010],
    baldr: ['Heal', 10014],
    'fabius-bile': ['Heal', 13218],
    gibbascrapz: ['Repair', 13352],
    hollan: ['Heal', 4807],
    incisus: ['Heal', 6142],
    isabella: ['Heal', 8010],
    makhotep: [null, 0],
    nicodemus: ['Heal', 9213],
    nauseous: ['Heal', 7476],
    vitruvius: ['Repair', 6676],
    vynn: ['Repair', 10014],
  });
  assert.equal(r.makhotep.type, 'Repair');
  for (const row of rows) assert.doesNotMatch(row.attackNote + row.extra, /undefined|NaN/);
});

test('normal actions use the higher weapon hit count without attack-only modifiers', () => {
  const bile = r['fabius-bile'].hero;
  assert.equal(r['fabius-bile'].hits, 3);
  assert.equal(recoveryAction({ ...bile, weapons: [...bile.weapons].reverse(), damage: 3000 }).hp, 9000);
  assert.equal(r.vynn.hp, 3 * 3338);
  assert.equal(r.hollan.hp + r.hollan.extraHealth, 8723);
  assert.equal(r.vynn.extraRepair, 1958);
});

test('keep passive HP, ally attacks, delayed HP and triggered melee separate', () => {
  const named = (f) =>
    rows
      .filter(f)
      .map((x) => x.hero.slug)
      .sort();
  assert.deepEqual(
    named((x) => x.attack === 'Ally only'),
    ['actus', 'fabius-bile'],
  );
  assert.deepEqual(
    named((x) => x.attack === 'Yes'),
    ['aleph-null', 'isabella', 'makhotep', 'nicodemus'],
  );
  assert.deepEqual(
    named((x) => x.automatic),
    named((x) => x.attack === 'Yes'),
  );
  assert.equal(r['aleph-null'].automatic.min + r['aleph-null'].hp, 13230);
  assert.equal(r.makhotep.automatic.max * 3, 7830);
  assert.equal(r.nicodemus.automatic.min + r.nicodemus.hp, 11171);
  assert.equal(r.nicodemus.automatic.max + r.nicodemus.hp, 12085);
  assert.deepEqual(r.isabella.automatic, { min: 1566, max: 1566, trigger: 'attack survived' });
  assert.equal(r.baldr.attack, 'With relic');
  assert.equal(r.baldr.later, 6526);
  assert.equal(r.nicodemus.onDeath, 2622);
  const bare = bySlug(healingRows(data, { relics: false }));
  assert.equal(bare.baldr.attack, 'No');
  assert.equal(bare.baldr.later, 6526);
  assert.equal(bare.nicodemus.onDeath, 0);
  assert.equal(bare.vynn.extraRepair, 1958);
  for (const x of rows) assert.equal(x.hp, bare[x.hero.slug].hp);
});

test('revives and resurrection preserve timing, chance, Overkill and unit limits', () => {
  assert.deepEqual(
    rows
      .filter((x) => x.save)
      .map((x) => x.hero.slug)
      .sort(),
    ['baldr', 'incisus', 'isabella', 'nauseous'],
  );
  const rules = ['incisus', 'nauseous', 'baldr', 'isabella'].map((slug) => {
    const { type, source, hp, chance, overkill } = r[slug].save;
    return [type, source, hp, chance, overkill];
  });
  assert.deepEqual(rules, [
    ['Revive', 'Passive', 7830, 100, false],
    ['Revive', 'Passive', 6394, 75, true],
    ['Revive', 'Active', 9788, 100, false],
    ['Resurrection', 'Active', 3262, null, true],
  ]);
  assert.match(r.nauseous.save.allies, /Chaos/);
  assert.match(r.isabella.save.allies, /Imperial/);
  assert.equal(r.isabella.save.characters, 1);
  assert.equal(r.isabella.save.summons, 2);
  assert.equal(r.isabella.hero.abilities[0].values.hpToHeal, 3916);
});

test('a refresh follows role assignments, ability values and constants without mutating the input', () => {
  const copy = structuredClone(data);
  copy.heroes.find((h) => h.slug === 'incisus').role = 'Support';
  copy.heroes.find((h) => h.slug === 'nauseous').abilities[1].constants.chance = '60';
  copy.heroes.find((h) => h.slug === 'isabella').abilities[1].values.hpToHeal = 1234;
  const updated = bySlug(healingRows(copy));
  assert.equal(updated.incisus, undefined);
  assert.equal(updated.nauseous.save.chance, 60);
  assert.equal(updated.isabella.automatic.max, 1234);
  assert.match(updated.isabella.attackNote, /1,234/);
  assert.equal(r.isabella.automatic.min, 1566);
});
