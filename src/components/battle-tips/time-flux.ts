// A fixed worked example. All amounts are actual Health lost, after mitigation.
export interface TimeFlux {
  type: 'time-flux';
  maxHP: number;
  fixed: number;
  cap: number;
  hits: number[];
}

export function timeFluxRound({ maxHP, fixed, cap, hits }: TimeFlux, bigFirst = false) {
  const order = bigFirst ? [...hits].reverse() : hits;
  const damage = order.reduce((sum, hit) => sum + hit, 0);
  if (!order.length || damage >= maxHP) throw new Error('Time Flux requires a surviving target');
  const last = order[order.length - 1];
  const restored = Math.min(damage, cap, fixed + last);
  return { order, damage, last, restored, hp: maxHP - damage + restored, short: damage - restored };
}
