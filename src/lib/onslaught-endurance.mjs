import { avg, clamp, orders, sum } from './onslaught-run.mjs';

// Phoenix Gem grants one return. Only heroes with the actual regeneration
// trait or passive gain HP between attacks, including quiet rounds.
function recovery(run, h, health, lastHit, gaps = 1) {
  const passive = h.abilities[1],
    relic = run.relic(h);
  let hp = 0;
  if (h.traits.includes('LivingMetal'))
    hp +=
      gaps *
      ((health * run.data.combat.trait.livingMetalHp) / 100 +
        (relic?.ability === 'NetherRealmCasket' ? relic.values.hpToHeal : 0));
  if (passive.id === 'ToughToKill') hp += gaps * passive.values.hpToHeal;
  if (passive.id === 'TimeFlux')
    hp +=
      Math.min(passive.values.maxHpToHeal, passive.values.hpToHeal + lastHit) +
      (gaps - 1) * passive.values.hpToHeal;
  return hp;
}

// Measure the change in HP lost compared with three fresh single attacks.
// One first-hit effect per set and no healing after a fatal hit or the last wave.
export function pressure(run, h, base, plate) {
  const { relic, rounds, defence: exposure } = run;
  const [, p] = h.abilities,
    r = relic(h),
    id = p.id,
    T = base.toughness / 10;
  const ordinary = exposure(h, false, false),
    stationary = id === 'GuardianOrganism';
  const health = ordinary[0].health;
  const baseLoss = sum(ordinary.map((o) => o.total));
  const results = orders.map((order) => {
    const amount = rounds.map((_, i) => {
      const stacks = r?.ability === 'DaemonfleshPlate' ? i % r.values.nrOfAttacks : null;
      const against = order.map((k, j) => exposure(h, stationary, j === 0, plate?.[k][i] ?? stacks)[k]);
      const loss = sum(against.map((x) => x.total));
      const regen =
        i === rounds.length - 1 ? 0 : Math.min(loss, recovery(run, h, health, against.at(-1).per));
      const net = loss < health ? loss - regen : loss;
      return { loss, net };
    });
    return { net: avg(amount.map((z) => z.net)), loss: avg(amount.map((z) => z.loss)) };
  });
  const mean = (k) => avg(results.map((v) => v[k]));
  const effective = mean('net');
  const retained = clamp(T + (10 * (baseLoss - effective)) / (3 * health));
  // Support keeps its old Toughness. The separate hold test captures additional personal uptime.
  const toughness = h.role === 'Support' ? T : retained;
  return { T, toughness, health, baseLoss, effective, loss: mean('loss') };
}
// Count completed waves against the same attacks in all 6^6 orders, with and without automatic recovery.
export function hold(run, h) {
  const { relic, rounds, defence: exposure } = run;
  const [, p] = h.abilities,
    r = relic(h);
  if (
    p.id !== 'TimeFlux' &&
    !h.traits.includes('LivingMetal') &&
    r?.ability !== 'PhoenixGem' &&
    p.id !== 'ToughToKill'
  )
    return { gain: 0 };

  const trials = rounds.map((_, i) => {
    const stacks = r?.ability === 'DaemonfleshPlate' ? i % r.values.nrOfAttacks : null;
    return orders.map((order) => order.map((k, j) => exposure(h, false, j === 0, stacks)[k]));
  });
  function simulate(on) {
    const bins = Array(rounds.length + 1).fill(0);
    let returns = 0;
    let level = [[h.health, false, 1]];
    for (const [i, variants] of trials.entries()) {
      const next = new Map();
      for (const [start, used, wt] of level)
        for (const attacks of variants) {
          let hp = start,
            back = used,
            prob = wt / variants.length;
          for (const hit of attacks) {
            hp -= hit.total;
            if (hp <= 0) {
              const revive =
                p.id === 'TimeFlux' ? p.values.hp : r?.ability === 'PhoenixGem' ? r.values.hp : 0;
              if (on && revive && !back) {
                hp = revive;
                back = true;
                returns += prob;
              } else break;
            }
          }
          if (hp <= 0) {
            bins[i] += prob;
            continue;
          }
          if (i === rounds.length - 1) {
            bins[i + 1] += prob;
            continue;
          }
          if (on) {
            const gaps = rounds[i + 1] - rounds[i];
            const heal = recovery(run, h, h.health, attacks.at(-1).per, gaps);
            hp = Math.min(h.health, hp + heal);
          }
          const key = hp.toFixed(7) + '-' + back;
          if (!next.has(key)) next.set(key, [hp, back, 0]);
          next.get(key)[2] += prob;
        }
      level = [...next.values()];
    }
    return { held: sum(bins.map((p, i) => p * i)), full: bins.at(-1), returns, bins };
  }
  const base = simulate(false),
    withKit = simulate(true);
  return { base, withKit, gain: (10 * (withKit.held - base.held)) / rounds.length };
}
