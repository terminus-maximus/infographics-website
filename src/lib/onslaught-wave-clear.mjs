import { createModel } from './onslaught.mjs';
import { rankRole } from './onslaught-allies.mjs';
import { pressure } from './onslaught-endurance.mjs';
import { faithAttack } from './onslaught-faith.mjs';
import { laneWidth, reactionTrial } from './onslaught-reactions.mjs';
import { createRun, sum, avg, mid, mix, alliedKills, stationaryShare, waveShare } from './onslaught-run.mjs';

function summonStrike({ data, mit }, id, stats, target, bonus = 0, moreHits = 0) {
  const w = data.run.units[id].weapons[0];
  return (w.hits + moreHits) * mit(stats.summonDmg + bonus, target.armor, w.DamageProfile);
}
const best = (caps, x, y) => x.map((v, i) => Math.min(caps[i], Math.max(v, y[i])));
const combine = (x, y, f) => x.map((v, i) => mix(v, y[i], f));
// On a prepared attack, the passive first sets the target on Fire, then melee can consume it.
function flameSequence(context, h, initial, lit) {
  const { trial, relic, targets, mit, data } = context;
  const G = targets[0].health;
  const fireTick = (t) => mit((t.health * data.run.stats.fireDmgPct) / 100, t.armor, 'Flame');
  const [a, p] = h.abilities,
    r = relic(h);
  if (r?.ability !== 'Vitarus') return trial(h).basic;
  const weapon = h.weapons.find((w) => w.kind === 'melee');
  const melee =
    weapon.hits * (initial ? Math.min((h.damage * a.values.dmgPct) / 100, a.values.maxDmg) : h.damage);
  const passive = mid(p.values) * Number(p.constants.nrOfHits),
    bonus = r.values.extraDmg,
    tick = fireTick(targets[0]);
  // When facing three Gaunts, Fury hits two. A melee attack can reach the third instead of overkilling one.
  const pack = (hot) => 2 * Math.min(G, passive + (hot ? 2 * bonus : tick)) + Math.min(G, melee + tick);
  return best(context.caps, trial(h).basic, [
    mix(pack(false), pack(true), lit),
    ...targets.slice(1).map((t) => Math.min(t.health, passive + melee + weapon.hits * bonus)),
  ]);
}
// Compare the same three isolated profiles. A surviving target ends Overwatch. Drones may strike only on arrival.
function overwatch(context, h) {
  const { relic, model: m, targets, trial, rounds, caps, mark } = context;
  const [a, p] = h.abilities,
    r = relic(h),
    charged = a.id === 'EarlyWarningOverride';
  const booster = charged ? a : p;
  const extra = booster.values.extraDmg;
  const ranged = h.weapons.find((w) => w.kind === 'ranged');
  const step = Number(booster.constants.hitsReduction);
  const cap = charged ? r?.values.nrOfAttacks : 0;
  let peak = [],
    averages = [],
    records = [];
  for (const [i, t] of targets.entries()) {
    let attacks = 0,
      available = true,
      seen = [],
      used = 0;
    for (const _ of rounds) {
      const prior = cap ? attacks % cap : 0;
      let ordinary = trial(h, { counter: prior }).basic[i],
        amount = 0,
        count = 0;
      // Waiting in a clear lane replaces the normal attack. Only the active needs a reset.
      if (available) {
        const drones = charged ? 2 * summonStrike(context, a.constants.unitId, a.values, t) : 0;
        // Use a lane with two eligible Gaunts. One Warrior or Guard ends the corresponding trial.
        for (let n = 0; n < (i === 0 ? laneWidth : 1); n++) {
          const stack = cap ? (attacks + count) % cap : 0;
          const info = m.test(h, t, { mode: 'ranged', past: { [h.id]: stack } }).normal;
          let attack = 0;
          for (const part of info.parts) {
            // The diminishing hit count applies to the normal weapon. No extra Overwatch flat damage is attributed to the passive.
            const weapon = part.source === 'weapon';
            const hits = weapon ? Math.max(1, ranged.hits - n * step) : part.hits;
            attack +=
              hits *
              m.afterArmour(part.damage + (weapon ? extra : 0), part.armour, part.pierce) *
              part.factor;
          }
          let delivered = Math.min(t.health, attack);
          amount += delivered;
          count++;
          if (delivered < t.health) break;
        }
        // No drone overkill is banked against another enemy.
        if (charged)
          amount = Math.min(
            caps[i],
            amount + Math.min(drones, Math.max(0, t.health - Math.min(t.health, amount))),
          );
        if (amount >= ordinary) {
          used++;
          if (charged) available = false;
        } else {
          amount = ordinary;
          count = 1;
        }
      } else {
        amount = ordinary;
        count = 1;
      }
      if (charged && cap && Math.floor((attacks + count) / cap) > Math.floor(attacks / cap)) available = true;
      attacks += count;
      seen.push(amount);
    }
    records.push({ used, attacks, hp: seen });
    peak.push(Math.max(...seen));
    averages.push(avg(seen));
  }
  return { ready: mark(peak), run: mark(averages), records };
}
// A single common opening for a repeatable kill counter. One full-health Gaunt per prior wave can supply a confirmed kill.
function boss(context, h) {
  const { model: m, data, targets, rounds, caps, trial, mark } = context;
  const [a] = h.abilities;
  const T = data.combat.trait;
  const it = rounds.map((_, j) => {
    const count = Math.min(j, rounds.length - 1),
      moving = trial(h, { counter: count }),
      still = trial(h, { counter: count, stationary: true });
    const attack = (stationary, waveOne = false) =>
      targets.map((t, i) => {
        const opt = { mode: 'melee', past: { [h.id]: count }, stationary };
        const [w, follow] = m.test(h, t, opt).normal.parts;
        const bonus = waveOne ? a.values.extraDmg : 0;
        const hits = w.hits + (waveOne ? Number(a.constants.extraHit) : 0),
          per = m.afterArmour(w.damage + bonus, w.armour, w.pierce) * w.factor;
        const branch = (hit, tap) => {
          const primary = Math.min(t.health, hit * per);
          let group = [primary, 0, 0];
          for (let q = 0; q < tap; q++) {
            let next = group.findIndex((n) => n < t.health);
            if (next >= 0 && (i === 0 || next === 0))
              group[next] = Math.min(t.health, group[next] + follow.per);
          }
          // Two Boyz are present on the opening only. Take normal melee once each after the charge.
          if (waveOne)
            for (let k = 0; k < 2; k++) {
              let next = group.findIndex((n) => n < t.health);
              if (next >= 0 && (i === 0 || next === 0))
                group[next] = Math.min(
                  t.health,
                  group[next] + summonStrike(context, a.constants.unitId, a.values, t, a.values.extraDmg, 1),
                );
            }
          return sum(group);
        };
        const q = T.getStuckInChance / 100;
        // Use the base proc chance only. Do not assume a perfect group of Orks beside the enemy.
        return mix(branch(hits, follow.hits), branch(hits + 1, follow.hits), q);
      });
    if (!j) return attack(false, true);
    return combine(
      best(caps, moving.basic, attack(false)),
      best(caps, still.basic, attack(true)),
      stationaryShare,
    );
  });
  return { run: avg(it.map(mark)), ready: Math.max(...it.slice(1).map(mark)), records: it };
}
function psyker(context, h) {
  const { targets, rounds, model, caps, mark, mit, data } = context;
  const fireTick = (t) => mit((t.health * data.run.stats.fireDmgPct) / 100, t.armor, 'Flame');
  // Three hexes burn in both trials. The targets themselves are on Fire in one.
  // Cap each hit group before averaging. Only a normal shot starts new fires.
  const test = (burning) => {
    const { normal, basic, active } = model.attackOptions(h, { counter: 3, burning, kind: 'ranged' });
    const shot = targets.map((t, i) => {
      const bodies = i === 0 ? normal.damage : [basic[i]];
      return sum(bodies.map((hp) => (hp > 0 ? Math.min(t.health, hp + fireTick(t)) : 0)));
    });
    return { shot, cast: active.map((hp, i) => Math.min(caps[i], hp)) };
  };
  const cold = test(false),
    lit = test(true);
  const normalOnFire = combine(cold.shot, lit.shot, 0.5);
  const attacks = best(caps, normalOnFire, combine(cold.cast, lit.cast, 0.5));
  // One ranged kill recharges Doombolt once. Assume three burning hexes per cast.
  const casts = 2;
  const run = mark(combine(normalOnFire, attacks, casts / rounds.length));
  return { run, ready: mark(attacks), records: { casts, normalOnFire, attacks, cold, lit } };
}
function regular(context, h) {
  const { model: m, rounds, relic, trial, mark } = context;
  const [a, p] = h.abilities,
    r = relic(h),
    info = m.activeInfo(h);
  const base = trial(h),
    peak = mark(base.best),
    wound = base.normal.damage[0] >= context.targets[0].health;
  let next = 1 + info.delay,
    readies = 0;
  const seen = rounds.map((round, j) => {
    let counter;
    if (p.id === 'LegacyOfCombat') counter = j;
    if (p.id === 'HeadClaimer') counter = Math.min(rounds.length - 1, wound ? j : Math.floor(j * 0.5));
    if (p.id === 'TheBetrayer') counter = j > 0 && wound ? 1 : 0;
    if (p.id === 'FleshmetalGuns') counter = (round - 1) % 3;
    if (p.id === 'FuelledByFury') counter = Math.min(2, j);
    const can = info.damage && round >= next;
    if (can) {
      readies++;
      next = info.cooldown ? round + 1 + info.cooldown : Infinity;
      // No adjacent Dark Angel is assumed for Sternguard Focus.
      if (a.id === 'HeraldOfTheApocalypse' && counter >= r?.values.nrOfUnits) next = round + 1;
    }
    const hits = (stationary) => {
      const tr = trial(h, { counter, stationary }),
        hp = can ? tr.best : tr.basic;
      if (p.id === 'FuryOfTheAncients') return flameSequence(context, h, j === 0, j === 0 ? 0 : 0.5);
      return hp;
    };
    const heavy = h.traits.some((t) => t === 'CrushingStrike' || t === 'HeavyWeapon');
    return mark(heavy ? combine(hits(false), hits(true), stationaryShare) : hits(false));
  });
  return {
    ready: p.id === 'FuryOfTheAncients' ? mark(flameSequence(context, h, false, 0.5)) : peak,
    run: avg(seen),
    records: { readies, seen },
  };
}

export function waveAttack(context, hero) {
  if (hero.traits.includes('ActOfFaith')) return faithAttack(context, hero);
  const action =
    {
      CyclicIonBlaster: overwatch,
      InescapableDeath: overwatch,
      LightImUp: boss,
      PsychicStalk: psyker,
    }[hero.abilities[1].id] || regular;
  const { ready, run, records, plate } = reactionTrial(context, hero) ?? action(context, hero);
  return { attack: mix(ready, run, waveShare), ready, run, records, plate };
}
function conditions(hero, base, kills) {
  if (hero.traits.includes('ActOfFaith'))
    return 'Act of Faith · ' + alliedKills + ' allied kills before each attack';
  const specific = {
    LightImUp: 'Two Boyz on the opening charge, then one earlier kill per wave for the relic.',
    CyclicIonBlaster:
      'Two Gaunts enter Overwatch. A survivor stops the chain. The relic resets after seven attacks.',
    InescapableDeath: 'Wait for up to two Gaunts each wave. A kill costs one hit. A survivor ends Overwatch.',
    HatefulAssault:
      'Up to two Gaunts move away each wave. Each swipe counts toward the seven attacks needed to recharge.',
    MartialSuperiority: 'Strike each surviving melee attacker before it swings, up to two Gaunts per wave.',
    WireweaveNet: 'Strike the first enemy to make a normal melee attack each wave.',
    UnwaveringSentinel: 'Strike back after each melee attack she survives.',
    HypersensoryAbilities: 'After the first attack, step into a free hex within range two and fire back.',
    SavageKiller:
      'No Summons or adjacent active abilities in the three tests. Ordinary melee cannot trigger Savage Killer.',
    FuryOfTheAncients: 'One use of The Quickening. Fury can light a target for Vitarus.',
    PsychicStalk:
      'Three burning hexes. Half the targets are already on Fire. One ranged kill allows a second Doombolt.',
  }[hero.abilities[1].id];
  if (specific) return specific;
  if (hero.abilities[0].id === 'SternguardFocus')
    return 'Fire Discipline on rounds 1 and 5 without a Dark Angels partner.';
  const ready = base.results.some((r) => r.useActive) ? hero.abilities[0].name : '';
  return [
    kills + ' of 3 Gaunts killed on the test turn',
    base.priorActive ? 'After ' + base.priorActive : ready ? ready + ' ready' : base.pack.method,
  ]
    .filter(Boolean)
    .join(' · ');
}
/** @param {ReturnType<typeof import('./onslaught-data.mjs').matchupData>} data */
export function waveClearRanking(data) {
  const model = createModel(data);
  const context = createRun(data, model);
  const weights = { attack: 50, toughness: 50 };
  const entries = data.heroes
    .filter((h) => h.role === 'Wave clear')
    .map((hero) => {
      const base = model.baseline(hero);
      const kills = base.pack.damage.filter((d) => d >= model.targets[0].health).length;
      const { attack, ready, run, plate } = waveAttack(context, hero);
      const { toughness } = pressure(context, hero, base, plate);
      const score = (attack + toughness) / 2;
      return {
        hero,
        score,
        combat: score,
        factors: { attack, toughness },
        ready,
        run,
        kills,
        note: conditions(hero, base, kills),
      };
    });
  return { rows: rankRole(entries), weights, targets: model.targets };
}
