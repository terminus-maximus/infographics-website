// Shared A3 assumptions. The site build computes the long tests once per role.
// Cache only within this run, so edits to the roster or game data take effect.
export const sum = (xs) => xs.reduce((a, b) => a + b, 0);
export const avg = (xs) => sum(xs) / xs.length;
export const clamp = (value, max = 10) => Math.max(0, Math.min(value, max));
export const mix = (a, b, weight) => a + (b - a) * weight;
export const mid = (v) => (v.minDmg + v.maxDmg) / 2;
export const orders = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
export const waveShare = 0.6;
export const stationaryShare = 0.5;
export const alliedKills = 3;

export function createRun(data, model) {
  const { targets, gear, test, afterArmour, attackOptions } = model;
  const rounds = [...new Set(data.waves.map((w) => w.round))].sort((a, b) => a - b);
  if (rounds.join(',') !== '1,3,4,5,6,8') throw Error('Review the A3 wave schedule');
  const caps = targets.map((t, i) => t.health * (i ? 1 : 3));
  const mark = (hp) => avg(hp.map((v, i) => 10 * clamp(v / caps[i], 1)));
  const mit = (damage, armour, type) => afterArmour(damage, armour, data.combat.profiles[type].PiercingRatio);
  const cache = new Map();
  function cached(key, fn) {
    if (!cache.has(key)) cache.set(key, fn());
    return cache.get(key);
  }
  function trial(h, options = {}) {
    const key = ['attack', h.id, options.counter, options.stationary, options.kind].join('|');
    return cached(key, () => attackOptions(h, options));
  }
  function defence(h, stationary, first, stacks) {
    return cached(['defence', h.id, stationary, first, stacks].join('|'), () =>
      targets.map(
        (t) => test(h, t, { stationary, first, past: stacks == null ? {} : { [h.id]: stacks } }).defence,
      ),
    );
  }
  return { data, model, rounds, targets, caps, mark, mit, trial, defence, relic: gear };
}
