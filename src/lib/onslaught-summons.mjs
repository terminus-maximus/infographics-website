// Compare a single deployment's damage with a separate six-wave run.
import { createModel } from './onslaught.mjs';
import { rankRole } from './onslaught-allies.mjs';
import { createRun, clamp, mix, alliedKills } from './onslaught-run.mjs';
import { pressure } from './onslaught-endurance.mjs';
import { faithAttack } from './onslaught-faith.mjs';
import { deployment } from './onslaught-field.mjs';
import { summonBody, hitSummon } from './onslaught-summon-body.mjs';
export { summonBody, hitSummon };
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
  return { trials, damage: mean(trials.map((t) => t.damage)), note: kit.note };
}

// The panel separates production capacity from the number of fighters
// present after earlier waves. Resurrection can help only the latter and redeployment.
export const fieldShare = 0.6;
function score(factors) {
  return sum(Object.entries(summonWeights).map(([key, weight]) => weight * factors[key])) / 100;
}

function scoreStart(context, hero, ref, wounded, combat) {
  const short = compareStart(hero, ref, context.model, context.data, wounded);
  const field = deployment(context, hero, ref, wounded);
  const { deployed, turns, fighters } = field;
  const replacement = clamp(10 * mix(deployed / ref.rounds.length, turns / ref.fullTotal, fieldShare));
  const total = clamp((10 * fighters) / ref.fullTotal);
  const factors = {
    attack: field.attack ?? combat.attack,
    toughness: combat.toughness,
    replacement,
    total,
    damage: short.damage,
  };
  if ([...Object.values(factors)].some((n) => !Number.isFinite(n) || n < 0 || n > 10 + 1e-8))
    throw Error('Check Summons factors for ' + hero.name);
  return { ...short, ...field, wounded, factors, score: score(factors) };
}
function runNote(hero, field) {
  const details = {
    InfernalPacts: 'Allow four Screamers after the Pink Horror. A split needs spare hexes and no Overkill.',
    ShockAssault: 'Four Inceptors land on round 4. Two can join a follow-up attack.',
    CursedPlagueBell:
      'Wait until round 5. With 18 vacant hexes, six Poxwalkers arrive and one conversion is possible.',
    ToughToKill: 'Four Riders join the charge. Dreir can recover between waves.',
    DecoysAndMisdirection: 'Each pair of decoys can produce one Hybrid. A lone marker earns no points.',
    BarbedOvipositor:
      'Two open hexes for the push. Other kills can add a swarm, including critical hits on fresh Gaunts.',
    MV71SniperDroneSquad:
      'One drone per shot, up to three at once. At range four, half the melee replies miss the drones.',
    SpiritualLeader:
      'A decoy survives. Each quiet round has a 50% chance to add a Hybrid. One nearby Hybrid can help the Orb.',
    GeminaeSuperia:
      'Two Geminae. A returning sister counts only for Replacement. Act of Faith assumes ' +
      alliedKills +
      ' allied kills per turn.',
    DestroyerHive:
      'Up to three eligible victims per wave for Lakrimae. One use of Plague Wind and up to three Poxwalkers at once.',
    Possession:
      'Bloodletters arrive until the target dies or space runs out. A normal kill can replace a lost fighter.',
  };
  if (
    hero.abilities[1].id === 'DestroyerHive' &&
    !field.fighters &&
    !field.trials.some((t) => t.deployed.length)
  )
    return field.note;
  return details[hero.abilities[1].id] ?? field.note;
}
/** @param {ReturnType<typeof import('./onslaught-data.mjs').matchupData>} data */
export function summonsRanking(data) {
  const model = createModel(data);
  const context = createRun(data, model);
  const { rounds } = context;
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

      const { toughness } = pressure(context, hero, base);
      const attack = hero.traits.includes('ActOfFaith')
        ? faithAttack(context, hero).attack
        : base.attack / 10;
      const fresh = scoreStart(context, hero, reference, false, { attack, toughness });
      const wounded = scoreStart(context, hero, reference, true, { attack, toughness });
      const factors = Object.fromEntries(
        Object.keys(weights).map((k) => [k, (fresh.factors[k] + wounded.factors[k]) / 2]),
      );
      // Production is capped after averaging starts. A wounded setup can supply more than 12.
      const fighters = (fresh.fighters + wounded.fighters) / 2;
      factors.total = clamp((10 * fighters) / reference.fullTotal);
      return {
        hero,
        combat: (factors.attack + toughness) / 2,
        note: runNote(hero, fresh),
        fresh,
        wounded,
        factors,
        fighters,
        deployed: (fresh.deployed + wounded.deployed) / 2,
        turns: (fresh.turns + wounded.turns) / 2,
        score: score(factors),
      };
    });
  return { reference, weights, rows: rankRole(entries) };
}
