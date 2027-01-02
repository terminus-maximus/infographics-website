import { avg, mid, sum } from './onslaught-run.mjs';

function scarabs(context, row, t) {
  const { data: d, model: m, mit, targets, rounds } = context;
  const source = d.run;
  const a = row.hero.abilities[0],
    u = source.units[a.constants.unitId],
    v = a.values;
  const count = u.nrOfMembers,
    member = v.summonHp / count,
    chance = Number(source.rules.ScarabSummon.chance) / 100;
  const renew = source.rules.ReanimationProtocols;
  const response = t.weapons.find((w) => w.kind === 'melee');
  if (m.afterArmour(t.damage, v.summonArmor, response.pierce) < member)
    throw Error('Check Scarab member loss');
  const top = t === targets[0] ? 3 * t.health : t.health;
  const per = mit(v.summonDmg, t.armor, u.weapons[0].DamageProfile);
  // The original deployment attacks a single target with Piercing. Existing units can
  // pick separate targets starting next turn. Each swarm is [percent HP, can split].
  const first = Math.min(t.health, 2 * count * mit(v.summonDmg, t.armor, 'Piercing'));
  let pool = [
    {
      flock: [
        [100, 1],
        [100, 1],
      ],
      weight: 1,
    },
  ];
  let total = 0;
  for (let r = rounds[0]; r <= rounds.at(-1); r++) {
    const wave = rounds.includes(r),
      opening = r === rounds[0];
    const out = new Map();
    let dmg = 0;
    function push(flock, wt) {
      if (wt === 0) return;
      const k = flock.join('/');
      if (!out.has(k)) out.set(k, { flock, weight: 0 });
      out.get(k).weight += wt;
    }
    for (const state of pool) {
      const base = state.flock.map(([hp, can]) => [
        opening ? hp : Math.min(100, hp + d.combat.trait.livingMetalHp),
        can,
      ]);
      function resolve(i, group, wt, damage) {
        if (!wt) return;
        if (i < base.length && !opening) {
          const [hp, can] = base[i],
            split = can && group.length < 5 ? chance : 0;
          if (split) {
            const more = group.slice();
            more[i] = [hp, 0];
            more.push([100, 1]);
            // A split costs the parent's action. The child acts immediately once.
            resolve(i + 1, more, wt * split, damage + (wave ? count * per : 0));
          }
          const members = Math.ceil((hp * count) / 100);
          resolve(i + 1, group, wt * (1 - split), damage + (wave ? members * per : 0));
          return;
        }
        dmg += wt * Math.min(top, damage);
        if (!wave || !group.length) {
          push(group, wt);
          return;
        }
        const [hp, can] = group[0];
        const current = Math.ceil((hp * count) / 100);
        const left = Math.max(0, current - response.hits);
        const rest = group.slice(1);
        if (left) push([[(left * 100) / count, can], ...rest], wt);
        else {
          const back = rest.length ? Number(renew.chance) / 100 : 0;
          push(rest, wt * (1 - back));
          if (back) {
            push([[Number(renew.hpPct), can], ...rest], wt * back);
          }
        }
      }
      resolve(0, base, state.weight, opening ? first : 0);
    }
    pool = [...out.values()];
    if (Math.abs(sum(pool.map((x) => x.weight)) - 1) > 1e-8) throw Error('Check Scarab outcomes');
    total += dmg;
  }
  return total;
}
function allies(context, row, t) {
  const {
    data: { run: source },
    model: m,
    mit,
    rounds,
  } = context;
  const [a, p] = row.hero.abilities,
    active = !!a.values.summonHp;
  const skill = active ? a : p,
    def = source.units[skill.constants.unitId],
    v = skill.values;
  const robot = def.traits.includes('Mechanic');
  const base = v.summonHp + (v.extraHp || 0) * rounds[0];
  const group = [];
  let total = 0;
  for (const round of rounds) {
    let points = 0;
    const add = active ? round === rounds[0] : group.length < Number(p.constants.maxSummons);
    if (active && add) {
      group.push(base);
    }
    for (const hp of group) {
      if (robot) {
        points += def.weapons[0].hits * v.summonDmg;
      } else {
        const bonus = def.passiveAbilities.includes('Hypermorph')
          ? (hp * Number(source.rules.Hypermorph.healthPct)) / 100
          : 0;
        points += Math.min(
          t.health,
          Math.max(...def.weapons.map((w) => w.hits * mit(v.summonDmg + bonus, t.armor, w.DamageProfile))),
        );
      }
    }
    // A new E-COG waits a turn. At cap one adjacent E-COG can repair once more.
    if (!active && add) {
      group.push(base);
    } else if (!active && robot) points += v.summonDmg;
    if (group.length) {
      const w = t.weapons.find((w) => w.kind === 'melee');
      const ram =
        def.passiveAbilities.includes('Ramshackle') && w.pierce <= +source.rules.Ramshackle.pierceRatio
          ? source.ramshackle
          : 0;
      const per = m.afterArmour(t.damage - ram, v.summonArmor, w.pierce);
      group[0] -= w.hits * per;
      if (group[0] <= 0) group.shift();
    }
    total += points;
  }
  return total;
}
// The active is reserved for the final wave. Distinct allies can trigger the
// helmet on a manual heal and a delayed heal. Count half the melee windows.
function baldr(context, row) {
  const { rounds, relic, targets, mark, mit } = context;
  const { hero: h } = row,
    [a, p] = h.abilities,
    r = relic(h),
    w = h.weapons[0];
  const heals = rounds.length - 1;
  const restored = (heals * (row.hp + p.values.hpToHeal)) / rounds.length;
  const legal = r?.ability === 'WyrdmakersHelm';
  const onWave = rounds.slice(0, -1).filter((round) => rounds.includes(round + 1)).length;
  const hits = targets.map((t, i) => {
    const weapon = (bonus) => Math.min(t.health, w.hits * mit(h.damage + bonus, t.armor, w.type));
    const single = weapon(legal ? r.values.extraDmg : 0);
    const strikes = (heals - onWave) * single + onWave * Math.min(context.caps[i], 2 * single);
    return ((legal ? 0.5 * strikes : 0) + weapon(a.values.extraDmg)) / rounds.length;
  });
  return {
    attack: mark(hits),
    hpChange: restored - row.hp,
    note: 'Five manual and five delayed heals. One cast of Rites of Morkai on the final wave.',
  };
}

// Record the HP actually restored separately from additional ally actions.
// Only choose to give up a repair if the summoned unit repays that cost.
export function careActions(context, row, ref) {
  const { targets, rounds, model } = context;
  const { hero: h } = row,
    [a, p] = h.abilities;
  const standard = ref.weapons.melee;
  const hit = (damage = standard.damage) =>
    avg(
      targets.map((t) =>
        Math.min(t.health, standard.hits * model.afterArmour(damage, t.armor, standard.pierce)),
      ),
    );
  const waves = rounds.length;
  if (p.id === 'HealingBalms') return baldr(context, row);
  if (a.values.summonHp || p.values.summonHp) {
    const simulate = a.id === 'ScarabHive' ? scarabs : allies;
    const value = avg(targets.map((t) => simulate(context, row, t)));
    const cost = a.values.summonHp ? row.hp : 0;
    if (value <= cost) return {};
    const note =
      a.id === 'ScarabHive'
        ? 'Two Scarabs replace one repair. Up to five swarms can fight.'
        : a.values.summonHp
          ? 'One summon replaces one heal or repair.'
          : 'E-COGs begin repairing on their next turn.';
    return { hpChange: cost ? -cost / waves : 0, allyAction: value / waves, note };
  }
  if (p.id === 'RelentlessMarch') {
    const allyAction = (ref.allies / 3) * hit() + hit(mid(a.values)) / waves;
    return {
      allyAction,
      hpChange: p.values.hpToRepair / waves,
      note: 'Movement enables eight attacks in six waves. Adaptive Strategy gives one non-character another action.',
    };
  }
  if (p.id === 'GalvanicField' || p.id === 'DiabolicRegeneration') {
    const orders = p.id === 'GalvanicField' ? waves - 1 + ref.allies : waves;
    return {
      allyAction: (orders / waves) * hit(Math.min(standard.damage, p.values.maxDmg ?? Infinity)),
      note: orders + ' allied attacks across ' + waves + ' waves.',
    };
  }
  return {};
}
