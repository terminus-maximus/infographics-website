// Compare a single deployment's damage with a separate six-wave run.
import { createModel } from './onslaught.mjs';
import { rankRole } from './onslaught-allies.mjs';
import { summonKit } from './onslaught-summon-kits.mjs';

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => sum(xs) / xs.length;
const pct = (value) => Number(value) / 100;
export const summonWeights = Object.freeze({
  attack: 20,
  toughness: 20,
  replacement: 27.5,
  total: 27.5,
  damage: 5,
});

// Resolve the statistics on the ability that made the unit. For example, the
// same Necron Warrior has different stats from the orb and the relic.
export function summonBody(data, source, options = {}) {
  const { suffix = '', id = source.constants['unitId' + suffix], ...extras } = options;
  const def = data.kit.summons[id];
  const v = source.values;
  const health = v['summonHp' + suffix],
    damage = v['summonDmg' + suffix],
    armour = v['summonArmor' + suffix] ?? 0;
  if (!def?.weapons.length || !(health > 0 && damage > 0 && armour >= 0))
    throw Error('Check summon body ' + id);
  return { id, ...def, health, hp: health, armour, damage, arrives: false, ...extras };
}

// A hit cannot spill into the next member of a Ripper Swarm.
export function hitSummon(body, enemy, combat, trait) {
  const w = enemy.weapons.find((w) => w.kind === 'melee');
  const hits = body.traits.includes('Diminutive')
    ? Math.max(1, w.hits - trait.diminutiveHitReduction)
    : w.hits;
  let armour = body.armour + (body.cover || 0);
  const node = body.abilities.ReinforcedHiveNode;
  if (node) armour *= 1 + pct(node.constants.extraArmorPct);
  let per = combat.afterArmour(enemy.damage, armour, w.pierce);
  if (body.traits.includes('MkXGravis')) per = combat.afterArmour(per, armour, w.pierce);
  const size = body.traits.includes('Swarm') ? body.health / body.weapons[0].hits : 0;
  let remaining = body.hp;
  for (let i = 0; i < hits; i++) {
    const members = size ? Math.ceil(remaining / size - 1e-10) : 1;
    const floor = size ? Math.max(0, (members - 1) * size) : 0;
    remaining = Math.max(floor, remaining - per);
  }
  return { remaining, loss: body.hp - remaining, overkill: !size && per * hits > 2 * body.hp };
}

function attack(body, target, combat, data, bonus, meleeDeaths) {
  const { profiles, trait } = data.combat;
  const armour = Math.max(0, target.armor * (1 + pct(body.armourPct ?? 0)));
  const best = Math.max(
    ...body.weapons.map((w) => {
      const members = body.traits.includes('Swarm')
        ? Math.ceil((body.hp / body.health) * w.hits - 1e-10)
        : w.hits;
      const count = members + (body.extraHits ?? 0);
      const damage = Math.min(body.damage + bonus, body.cap ?? Infinity);
      const hit = combat.afterArmour(damage, armour, profiles[w.DamageProfile].PiercingRatio);
      const ranged = w.Range > 1 && body.traits.includes('RangedSpecialist');
      const rapid = body.traits.includes('RapidAssault') ? 1 + pct(trait.rapidAssaultExtraDmgPct) : 1;
      return count * hit * rapid * (ranged ? 1 + pct(trait.rangedSpecialistDmgPct) : 1);
    }),
  );
  const blessing = body.traits.includes('BlessingsOfKhorne')
    ? 1 +
      Math.min(meleeDeaths, trait.blessingsOfKhorneMaxDefeatedUnits) * pct(trait.blessingsOfKhorneExtraDmgPct)
    : 1;
  return best * blessing + (body.psychic ?? 0);
}

// One melee response determines who survives to deal damage next turn.
function takeHit(group, enemy, kit, combat, data) {
  if (!group.length) return;
  const body = group[0];
  const redirected = kit.transfer != null;
  const result = redirected
    ? { remaining: Math.max(0, body.hp - kit.transfer), overkill: kit.transfer > 2 * body.hp }
    : hitSummon(body, enemy, combat, data.combat.trait);
  body.hp = result.remaining;
  if (body.hp <= 0) {
    group.shift();
    if (body.abilities.Split && !result.overkill) {
      const split = body.abilities.Split;
      // The dead Pink Horror's own hex is not adjacent to itself. Only
      // vacant neighbouring positions within the three-hex test are valid.
      const slots = kit.spaces - group.length - 1;
      for (let i = 0; i < Math.min(2, slots); i++)
        group.push(summonBody(data, split, { psychic: body.psychic }));
    }
  }
}

function trial(hero, target, kit, combat, data) {
  const fresh = () => kit.group.map((b) => ({ ...b }));
  if (kit.group.length > kit.spaces) throw Error('Too many starting summons for ' + hero.name);
  const group = fresh();
  let meleeDeaths = 0;
  const strikes = (b, bonus = 0) => attack(b, target, combat, data, bonus, meleeDeaths);
  const openingHP = Math.max(0, target.health - (kit.spent ?? 0));
  const opening = Math.min(openingHP, sum(group.filter((b) => b.arrives).map((b) => strikes(b))));
  // Only a killed non-Mechanical target can become another Poxwalker.
  if (kit.converts && openingHP > 0 && opening === openingHP && group.length < kit.spaces)
    group.push({ ...group[0] });
  const first = group[0];
  takeHit(group, target, kit, combat, data);
  // Bloodletters start with no earlier kills. Their opening melee kill and
  // the enemy's melee return each count once, including for Book of Fate.
  if (first?.traits.includes('BlessingsOfKhorne')) {
    if (openingHP > 0 && opening === openingHP) meleeDeaths++;
    if (first.hp === 0) meleeDeaths++;
  }
  // Ambush revives a defeated unit on the next player turn, provided
  // the marker is undisturbed.
  const returned = first?.hp === 0 && first.traits.includes('Ambush');
  if (returned) group.push({ ...first, hp: first.health });
  const survivors = group.filter((b) => !b.expires);
  const ordinary = Math.min(target.health, sum(survivors.map((b) => strikes(b))));
  // New summons on the next turn belong to Replacement. Only surviving
  // fighters can earn a second strike from a command or a relic.
  const remaining = Math.max(0, target.health - ordinary - (kit.orderCost ?? 0));
  const orders = kit.orders?.(survivors) ?? [];
  const commanded = Math.min(remaining, sum(orders.map(([body, bonus]) => strikes(body, bonus))));
  const follow = ordinary + commanded;
  return {
    target: target.name,
    deployed: kit.group.map((b) => b.name),
    surviving: survivors.length - (returned ? 1 : 0),
    returned: returned ? 1 : 0,
    opening,
    follow,
    damage: (10 * (opening + follow)) / (2 * target.health),
  };
}
function compareStart(hero, ref, combat, data, wounded) {
  const kit = summonKit(hero, data, combat, ref, wounded, summonBody);
  const trials = combat.targets.map((t) =>
    trial(hero, t, { ...kit.deployment(t), spaces: ref.spaces }, combat, data),
  );
  // The run uses a Warrior to give the whole round-three group a target.
  // A separate setup Gaunt supplies kill triggers. Track resurrections as
  // replacement opportunities without counting the same fighter twice.
  const size = trials[1].deployed.length;
  const schedule = ref.rounds.map((round, i) => {
    const summoned = kit.newFighters(round, size, i),
      returned = kit.returns(round, i);
    if (
      [summoned, returned].some((n) => !Number.isSafeInteger(n) || n < 0) ||
      summoned + returned > ref.spaces
    )
      throw Error('Check summons in round ' + round + ' for ' + hero.name);
    return { round, summoned, returned };
  });
  const rounds = schedule.filter((w) => w.summoned + w.returned > 0).map((w) => w.round);
  const fighters = sum(schedule.map((w) => w.summoned));
  const replacement = (10 * rounds.length) / ref.rounds.length;
  const total = 10 * Math.min(1, fighters / ref.fullTotal);
  const damage = mean(trials.map((x) => x.damage));
  return { wounded, trials, schedule, rounds, fighters, replacement, total, damage, note: kit.note };
}

/** @param {ReturnType<typeof import('./onslaught-data.mjs').matchupData>} data */
export function summonsRanking(data) {
  const model = createModel(data);
  const rounds = [...new Set(data.waves.map((w) => w.round))].sort((a, b) => a - b);
  const reference = {
    rounds,
    round: 3,
    spaces: 3,
    fullTotal: 2 * rounds.length,
    gaunt: model.targets[0].health,
    injured: model.targets[0].health / 4,
  };
  if (!rounds.includes(reference.round)) throw Error('Review round three of A3 Onslaught');
  const weights = summonWeights;
  const entries = data.heroes
    .filter((h) => h.role === 'Summons')
    .map((hero) => {
      const base = model.baseline(hero);
      const combat = { attack: base.attack / 10, toughness: base.toughness / 10 };
      const evaluate = (wounded) => {
        const test = compareStart(hero, reference, model, data, wounded);
        const factors = { ...combat, replacement: test.replacement, total: test.total, damage: test.damage };
        const score = sum(Object.entries(weights).map(([key, w]) => w * factors[key])) / 100;
        if ([score, ...Object.values(factors)].some((n) => !Number.isFinite(n) || n < 0 || n > 10 + 1e-8))
          throw Error('Check Summons factors for ' + hero.name);
        return { ...test, score };
      };
      const fresh = evaluate(false),
        wounded = evaluate(true);
      const factors = {
        ...combat,
        replacement: (fresh.replacement + wounded.replacement) / 2,
        total: (fresh.total + wounded.total) / 2,
        damage: (fresh.damage + wounded.damage) / 2,
      };
      return {
        hero,
        combat: base.score,
        note: fresh.note,
        fresh,
        wounded,
        factors,
        score: (fresh.score + wounded.score) / 2,
      };
    });
  return { reference, weights, rows: rankRole(entries) };
}
