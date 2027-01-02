// Exact probability mass over successive crits. A failed roll ends the chain.
// Each new target or added attack has its own roll. A kill credits only subsequent attacks.
import { avg, mid, mix, sum, waveShare, stationaryShare, alliedKills } from './onslaught-run.mjs';

export function loadout(run, h) {
  const { gear, slots } = run.data.run;
  const rawItems = Object.entries(gear);
  const relic = run.relic;

  let item = gear.I_Crit_M001;
  const unique = rawItems.find(
    ([k, v]) => k.startsWith('R_Crit_') && v.allowedUnits.includes(h.id) && k.endsWith(relic(h)?.ability),
  );
  if (unique) item = unique[1];
  const ok = (u) => u.allowedUnits?.includes(h.id) || u.allowedFactions?.includes(slots[h.id].FactionId);
  if (!ok(item)) throw Error('Check critical weapon for ' + h.id);
  const booster = rawItems.find(
    ([, v]) => v.itemType === 'I_Booster_Crit' && slots[h.id].itemSlots.includes(v.itemType) && ok(v),
  )?.[1];
  return {
    weapon: item.name,
    booster: booster?.name,
    chance: (item.critChance + (booster?.critChanceBonus || 0)) / 100,
    extra: item.critDmg + (booster?.critDmgBonus || 0),
  };
}
export function probabilities(n, p) {
  return Array.from({ length: n + 1 }, (_, k) => p ** k * (k < n ? 1 - p : 1));
}
const pack = (n, damage, kind, slot = 0, mode = 'normal') => ({ n, damage, kind, slot, mode });
function actions(h, index, cast) {
  const [a, p] = h.abilities,
    aa = a.values,
    cc = a.constants,
    v = p.values,
    pc = p.constants;
  const gun = h.weapons.find((w) => w.kind === 'ranged'),
    blade = h.weapons.find((w) => w.kind === 'melee');
  const spread = (n, raw, type, mode) => (index === 0 ? [1, 2].map((k) => pack(n, raw, type, k, mode)) : []);
  if (p.id === 'FireOfAbsolution') {
    const splash = spread(+pc.nrOfHits, v.dmg, pc.damageProfile, 'splash');
    const normal = [pack(gun.hits, h.damage, gun.type, 0, 'redirect'), ...splash];
    if (!cast) return normal;
    return [pack(+cc.nrOfHits, mid(aa), cc.damageProfile), ...splash, ...normal];
  }
  if (p.id === 'RighteousRepugnance') {
    if (cast)
      return [
        pack(+cc.nrOfHits, mid(aa), cc.damageProfile),
        ...spread(+cc.nrOfHits_2, mid(aa), cc.damageProfile, 'blast'),
      ];
    return [
      pack(blade.hits, h.damage, blade.type),
      pack(+pc.nrOfHits, mid(v), pc.damageProfile, 0, 'sweep'),
      ...spread(+pc.nrOfHits, mid(v), pc.damageProfile, 'sweep'),
    ];
  }
  if (a.id === 'BrazierOfHolyFire' && cast) return [pack(+cc.nrOfHits, mid(aa), cc.damageProfile)];
  const boost = cast && a.id === 'SkyStrike' ? aa.extraDmg : 0;
  return [pack(blade.hits, h.damage + boost, blade.type)];
}
function combine(out, x) {
  if (x.p < 1e-14) return;
  const key = x.hp.map((h) => Math.round(h * 1e7)).join('/') + '|' + x.s + '|' + x.aim;
  const prev = out.get(key);
  if (prev) prev.p += x.p;
  else out.set(key, x);
}
function volley(run, h, t, i, stacks, kit, stage, stay, cast) {
  const { data: d, mit } = run;
  const source = d.run,
    stats = source.stats;
  const heavy = h.traits.includes('HeavyWeapon') && stay ? 1 + d.combat.trait.heavyWeaponExtraDmg / 100 : 1;
  const [, p] = h.abilities;
  const faith = stage === 'faith';
  const melee = p.id === 'RighteousRepugnance' && !cast;
  const double = melee ? p.values.chance / 100 : 0;
  const hp = Array(i ? 1 : 3).fill(t.health);
  let states = [{ hp, s: stacks, p: 1, aim: 0 }];
  for (const hit of actions(h, i, cast)) {
    const tmp = new Map();
    for (const x of states) {
      // On the second volley, pick a living target. In a three-hex line the two
      // outer Gaunts are not adjacent. A second shot on one cannot splash the other.
      const aim = hit.mode === 'redirect' ? x.hp.findIndex((v) => v > 0) : x.aim;
      const slot = hit.mode === 'redirect' ? aim : hit.slot;
      if (slot < 0 || !x.hp[slot] || (hit.mode === 'splash' && aim !== 0)) {
        combine(tmp, { ...x, aim });
        continue;
      }
      const chance =
        stage === 'bare' ? 0 : Math.min(1, kit.chance + (stats.actOfFaithExtraCritChance * x.s) / 100);
      const boost = kit.extra * (1 + (x.s * stats.actOfFaithExtraCritDmgPct) / 100);
      const plain = mit(hit.damage, t.armor, hit.kind) * heavy,
        crit = mit(hit.damage + boost, t.armor, hit.kind) * heavy;
      for (const [k, w] of probabilities(hit.n, chance).entries()) {
        if (!w) continue;
        const next = x.hp.slice();
        next[slot] = Math.max(0, x.hp[slot] - (hit.n - k) * plain - k * crit);
        const dead = next[slot] === 0;
        const progress = faith ? (k ? 0 : x.s) + Number(dead) : 0;
        const second = faith && dead ? double : 0;
        combine(tmp, { hp: next, s: progress, aim, p: x.p * w * (1 - second) });
        if (second) combine(tmp, { hp: next, s: progress + 1, aim, p: x.p * w * second });
      }
    }
    states = [...tmp.values()];
  }
  let mass = 0,
    damage = 0,
    kills = 0;
  const continuation = {};
  for (const x of states) {
    mass += x.p;
    continuation[x.s] = (continuation[x.s] ?? 0) + x.p;
    for (const [n, v] of x.hp.entries()) {
      const fire =
        p.id === 'FireOfAbsolution' ? (n === 0 ? 1 : +source.rules.FireOfAbsolution.chance / 100) : 0;
      const burn = fire ? Math.min(v, mit((t.health * stats.fireDmgPct) / 100, t.armor, 'Flame')) : 0;
      damage += x.p * (t.health - v + fire * burn);
      kills += x.p * (!v ? 1 : fire && burn >= v ? fire : 0);
    }
  }
  if (Math.abs(mass - 1) > 1e-8) throw Error('Check Act of Faith outcomes');
  return { damage, kills, continuation };
}
function model(run, h, i, stage, events) {
  const { rounds, targets } = run;
  const t = targets[i],
    kit = loadout(run, h),
    active = h.abilities[0].id;
  const faithful = stage === 'faith',
    hist = {};
  const all = [],
    deaths = [],
    starts = [],
    uses = [];
  let carried = { 0: 1 };
  for (const [j, r] of rounds.entries()) {
    const next = {};
    let average = 0,
      kills = 0,
      e = 0;
    for (const [prior, p] of Object.entries(carried)) {
      // Fixed number of external Imperial kills between the tested character's turns.
      const stacks = faithful ? +prior + events : 0;
      e += stacks * p;
      const when = active === 'SkyStrike' ? 1 : 0;
      const cast =
        j === when &&
        ['ArmoriumCherub', 'SanctorumMissile', 'SkyStrike', 'BrazierOfHolyFire'].includes(active);
      const moving = h.traits.includes('HeavyWeapon')
        ? [
            [false, 1 - stationaryShare],
            [true, stationaryShare],
          ]
        : [[false, 1]];
      for (const [stay, u] of moving) {
        if (!u) continue;
        const calculate = (c) =>
          (hist[[stacks, stay, c]] ??= volley(run, h, t, i, stacks, kit, stage, stay, c));
        const normal = calculate(false);
        const ab = cast ? calculate(true) : null;
        const result = ab && ab.damage > normal.damage ? ab : normal;
        const wt = u * p;
        if (result === ab) uses.push({ r, wt });
        average += wt * result.damage;
        kills += wt * result.kills;
        for (const [k, mass] of Object.entries(result.continuation)) next[k] = (next[k] || 0) + mass * wt;
      }
    }
    if (Math.abs(sum(Object.values(next)) - 1) > 1e-7) throw Error('Check carried crit probability');
    carried = next;
    all.push(average);
    deaths.push(kills);
    starts.push(e);
  }
  if (sum(uses.map((x) => x.wt)) > 1.00001) throw Error('Repeated one-use active');
  return { all, deaths, starts, casts: sum(uses.map((x) => x.wt)) };
}

// Subtract the same equipment without Act of Faith. Only the trait adds
// critical damage to the otherwise non-critical comparison.
export function faithAttack(context, h, events = alliedKills) {
  const { targets, rounds, mark } = context;
  const sample = (stage) => targets.map((_, i) => model(context, h, i, stage, events));
  const bare = sample('bare'),
    unbuffed = sample('gear'),
    boosted = sample('faith');
  const waves = rounds.map((_, j) =>
    mark(
      targets.map((_, i) => {
        const amount = boosted[i].all[j] - (unbuffed[i].all[j] - bare[i].all[j]);
        return Math.max(0, amount);
      }),
    ),
  );
  // Ready is a repeatable attack after setup. A limited active is billed only to the run.
  const run = avg(waves),
    ready = avg(waves.filter((_, j) => j !== (h.abilities[0].id === 'SkyStrike' ? 1 : 0)));
  return {
    ready,
    run,
    attack: mix(ready, run, waveShare),
    waves,
    gear: loadout(context, h),
    bare,
    unbuffed,
    boosted,
  };
}
