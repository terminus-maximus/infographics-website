// Compare the same four compatible allies with and without the Support hero.
// The shared combat baseline remains independent of team benefits.
import { createModel } from './onslaught.mjs';
import { createRun, mix, clamp, orders as attackOrders } from './onslaught-run.mjs';
import { pressure, hold } from './onslaught-endurance.mjs';
import { allyBenchmark, median, rankRole } from './onslaught-allies.mjs';
import { supportPlans } from './onslaught-support-plans.mjs';

const sum = (xs) => xs.reduce((n, x) => n + x, 0);
const mean = (xs) => sum(xs) / xs.length;
const ratio = (p) => p / 100;
const mark = (n) => Math.min(10, Math.max(0, n));
export const supportWeights = Object.freeze({ attack: 20, toughness: 20, support: 60 });

export function supportValue(damage, protection) {
  return mark(Math.max(damage, protection) + Math.min(damage, protection) / 2);
}

export function teamReference(data, model) {
  const ref = allyBenchmark(data, model);
  const team = data.heroes.filter((h) => h.role === 'Wave clear');
  const melee = team.map((h) => h.weapons.find((w) => w.kind === 'melee'));
  const rangedHero = data.heroes.find((h) => h.slug === 'morvenn-vahl');
  const weapon = rangedHero.weapons.find((w) => w.kind === 'ranged');
  function profile(hits, pierce, damage) {
    if (!Number.isSafeInteger(hits) || !(hits > 0 && pierce > 0 && damage > 0))
      throw Error('Review the Support reference weapons');
    const left =
      ref.allies *
      sum(
        model.targets.map((t) => Math.max(0, t.health - hits * model.afterArmour(damage, t.armor, pierce))),
      );
    if (!(left > 0)) throw Error('The team already defeats every Support target');
    return { hits, pierce, damage, left };
  }
  const weapons = {
    melee: profile(
      median(melee.map((w) => w.hits)),
      median(melee.map((w) => w.pierce)),
      median(team.map((h) => h.damage)),
    ),
    ranged: profile(weapon.hits, weapon.pierce, rangedHero.damage),
  };
  const rounds = [...new Set(data.waves.map((w) => w.round))].sort((a, b) => a - b);
  return { ...ref, rounds, weapons, adjacentEnemies: 6 - ref.allies };
}

// Optional extra hits are averaged AFTER the HP cap. A separate hit with its
// own damage type uses its own pierce. A setup shot leaves a wounded target
// for both sides of the comparison and never earns the support hero points.
function extraDamage(model, ref, weapon, buff) {
  let total = 0;
  const { afterArmour } = model;
  for (const t of model.targets) {
    const unbuffed = weapon.hits * afterArmour(weapon.damage, t.armor, weapon.pierce);
    for (let ally = 0; ally < ref.allies; ally++) {
      const b = buff?.(ally, t);
      if (!b) continue;
      const armour = Math.max(0, t.armor * (1 + ratio(b.armourPct ?? 0)) - (b.ignore ?? 0));
      const hit =
        afterArmour(weapon.damage + (b.flat ?? 0), armour, weapon.pierce + (b.pierce ?? 0)) *
        (1 + ratio(b.pct ?? 0));
      const riders = sum((b.riders ?? []).map((r) => r.hits * afterArmour(r.damage, armour, r.pierce)));
      const standard = weapon.hits * hit + riders;
      const extra = (b.hits ?? 0) * Math.min(hit, b.cap ?? Infinity);
      const remaining = Math.max(0, t.health - (b.spent ?? 0));
      const certain = Math.min(remaining, standard);
      const possible = Math.min(remaining, standard + extra);
      // The untreated target may have more HP left on a second marked turn.
      const untreated = Math.max(0, t.health - (b.unassistedSpent ?? b.spent ?? 0));
      total += certain + (possible - certain) * (b.chance ?? 1) - Math.min(untreated, unbuffed);
    }
  }
  return total;
}

// Keep the same enemy identities for control effects in each order.
// Spend each shield once. A single source can block hit i only if every
// preceding hit of this attack was blocked. Other attacks start fresh chains.
export function incomingLoss(model, ref, protection = {}, order = attackOrders[0]) {
  const { afterArmour, targets } = model;
  let loss = 0;
  for (let ally = 0; ally < ref.allies; ally++) {
    let shield = ally < (protection.shields ?? 0) ? protection.shield : 0;
    let received = 0;
    for (const [position, i] of order.entries()) {
      const t = targets[i];
      const w = t.weapons.find((w) => w.kind === 'melee');
      const control = protection.controls?.find((c) => c.ally === ally && c.enemy === i) ?? {};
      const hits = Math.max(1, w.hits - (control.fewer ?? 0));
      let amount = 0;
      if (control.redirect !== undefined) {
        // Diverting damage costs the tank real HP.
        amount = control.redirect * (1 - ratio(control.reduction ?? 0));
      } else {
        for (let n = 1; n <= hits; n++) {
          const raw = Math.max(0, t.damage - (protection.flat ?? 0) - (control.flat ?? 0));
          const spent = Math.min(shield, raw);
          shield -= spent;
          const armour = ref.armour + (protection.armour ?? 0);
          let hit = protection.guardian
            ? model.guardianHit(raw - spent, armour, w.pierce, protection.guardian)
            : afterArmour(raw - spent, armour, w.pierce);
          if (protection.secondArmour) hit = afterArmour(hit, protection.secondArmour, w.pierce);
          hit *= 1 - ratio(control.reduction ?? protection.suppressAll ?? 0);
          hit *= 1 - ratio(protection.reduction ?? 0);
          if (protection.block) hit -= Math.min(hit, protection.block) * ratio(protection.chance) ** n;
          amount += hit;
        }
        if (position === 0) amount = Math.max(0, amount - (protection.firstAttack ?? 0));
      }
      received += amount;
    }
    loss += received;
  }
  return loss;
}

function assess(plan, model, ref) {
  const kind = plan.kind ?? 'melee';
  const weapon = ref.weapons[kind];
  const waves = ref.rounds.map((round, index) => {
    const { buff, protection } = plan.wave(round, index);
    const extra = extraDamage(model, ref, weapon, buff);
    const savedByOrder = attackOrders.map(
      (order) => ref.fullHealing - incomingLoss(model, ref, protection, order),
    );
    const saved = mean(savedByOrder);
    return { round, extra, saved };
  });
  const extra = mean(waves.map((w) => w.extra)),
    saved = mean(waves.map((w) => w.saved));
  const damage = mark((10 * extra) / weapon.left);
  const protection = mark((10 * saved) / ref.fullHealing);
  const support = supportValue(damage, protection);
  return { kind, note: plan.note, waves, extra, saved, damage, protection, support };
}

// One part ideal team, three parts mixed. The ideal columns remain visible
// so a player can see what the bonus is worth with complete coverage.
export const mixedShare = 0.75;
function mixedTeam(context, ref, h, ideal, st) {
  const { model: m, data: d } = context;
  const [a, p] = h.abilities;
  let D = ideal.damage;
  let share = 1;
  const ranged = 3 / ref.allies;
  const adjacent = 3 / ref.allies;
  const pId = p.id;
  const wide = [
    'GrimEfficiency',
    'PredictiveGuidance',
    'Doom',
    'SpotterReworked',
    'AstartesBanner',
    'PathOfCommand',
    'LordOfTheHost',
    'DaughterOfTheAbyss',
  ].includes(pId);
  const demand = wide ? 1 : 2;
  const reliability = clamp(st.health / (Math.max(1, st.effective) * demand), 1);
  switch (pId) {
    case 'SpotterReworked': {
      // One Heavy Weapon user at most, with the regular ranged bonus for the others.
      const normal = { ...p, values: { ...p.values, extraDmg_2: p.values.extraDmg } };
      const honest = assess(supportPlans({ ...h, abilities: [a, normal] }, d, m, ref)[0], m, ref).damage;
      const heavy = 1;
      D = (heavy * D + (3 - heavy) * honest) / ref.allies;
      break;
    }
    case 'DefenderOfTheGreaterGood':
      share = ranged * adjacent;
      break;
    case 'ExplosiveMaladies':
      share = 1.5 / ref.allies;
      break;
    case 'ObsessiveAnnunciation':
      share = ranged;
      break;
    case 'AstartesBanner':
    case 'LordOfTheHost':
    case 'SagaOfTheWarriorBorn':
      share = 3 / ref.allies;
      break;
  }
  D *= share;

  const endurance = hold(context, h);
  const coverage = pId === 'Doom' ? 2 / 3 : 1;
  const damage = D * reliability,
    protection = ideal.protection * reliability;
  const mixed = supportValue(Math.max(damage, endurance.gain), protection) * coverage;
  return {
    damage,
    protection,
    coverage,
    reliability,
    share,
    endurance,
    mixed,
    support: mix(ideal.support, mixed, mixedShare),
  };
}

function teamNote(hero, plan, team) {
  const detail = {
    Doom: 'In the mixed team, 16 of 24 attacks hit enemies exactly two hexes away.',
    AstartesBanner:
      'Start with the team intact. The lasting HP and Damage bonuses require two Imperial deaths.',
    SpotterReworked: 'The mixed team has three shooters, one with Heavy Weapon.',
    DefenderOfTheGreaterGood: 'Three shooters and three allies in reach on average.',
    ExplosiveMaladies: 'Two allies in reach and three eligible attackers out of four.',
    TimeFlux:
      'Time Flux lifts average waves survived from ' +
      (team.endurance.base?.held ?? 0).toFixed(2) +
      ' to ' +
      (team.endurance.withKit?.held ?? 0).toFixed(2) +
      '.',
  }[hero.abilities[1].id];
  return [plan.note, detail].filter(Boolean).join(' ');
}

/** @param {ReturnType<typeof import('./onslaught-data.mjs').matchupData>} data */
export function supportRanking(data) {
  const model = createModel(data);
  const reference = teamReference(data, model);
  const context = createRun(data, model);
  const weights = supportWeights;
  const entries = data.heroes
    .filter((h) => h.role === 'Support')
    .map((hero) => {
      const combat = model.baseline(hero);
      const plans = supportPlans(hero, data, model, reference);
      const [best, ...alternatives] = plans
        .map((plan) => assess(plan, model, reference))
        .sort((a, b) => b.support - a.support);
      const { damage, protection } = best;
      const team = mixedTeam(context, reference, hero, best, pressure(context, hero, combat));
      const support = team.support;
      const factors = {
        attack: combat.attack / 10,
        toughness: combat.toughness / 10,
        damage,
        protection,
        support,
      };
      const score =
        (weights.attack * factors.attack +
          weights.toughness * factors.toughness +
          weights.support * support) /
        100;
      if (
        !best.note ||
        [...Object.values(factors), score].some((n) => !Number.isFinite(n) || n < 0 || n > 10 + 1e-8)
      )
        throw Error('Check Support factors for ' + hero.name);
      return {
        hero,
        combat: combat.score,
        ...best,
        note: teamNote(hero, best, team),
        team,
        alternatives,
        factors,
        score,
      };
    });
  return { reference, weights, rows: rankRole(entries) };
}
