export interface Krate {
  spend: number;
  shards: number[];
  coins: number[];
}

type Milestone = { points: number; stikkbombs: number };

export function milestoneCurrency(milestones: Milestone[], points: number) {
  return milestones.reduce((sum, row) => sum + (row.points <= points ? row.stikkbombs : 0), 0);
}

// Both weeks use the first 15 Home Screen currency payouts, before the last 50.
export function shipmentExample(milestones: Milestone[], days: number, calendarClaims: number) {
  const milestoneTarget = 3580;
  const rows = [
    {
      source: 'Milestones', amount: milestoneCurrency(milestones, milestoneTarget),
      payouts: milestones.filter(row => row.points <= milestoneTarget).length,
    },
    { source: 'Home Screen Event', amount: 240, payouts: 15 },
    { source: 'Premium missions', amount: 10 * 50, payouts: 10 },
    { source: 'Gobbo’s Sack', amount: days * 5, payouts: days },
    { source: 'Offer calendar', amount: calendarClaims * 10, payouts: calendarClaims },
    { source: 'Web Store gift', amount: 5, payouts: 0 },
    { source: 'Shipment up front', amount: 200, payouts: 0 },
  ];
  const base = rows.reduce((sum, row) => sum + row.amount, 0);
  const payouts = rows.reduce((sum, row) => sum + row.payouts, 0);
  const bonus = payouts * 8;
  return { rows, base, payouts, bonus, total: base + bonus };
}

export function krateProgress(krates: Krate[], spent: number) {
  const number = krates.filter(krate => spent >= krate.spend).length;
  const reached = krates[number - 1];
  return {
    number, shards: reached?.shards ?? [0, 0], coins: reached?.coins ?? [0, 0],
    toNext: number === krates.length ? 0 : krates[number].spend - spent,
  };
}

export function planGrotmas(krates: Krate[], earned: number, spent: number, secondWeek: number) {
  if (![earned, spent, secondWeek].every(n => Number.isSafeInteger(n) && n >= 0) || spent > earned) return null;
  const tau = krateProgress(krates, spent);
  // The last T’au Krate pays out after it is opened. Never count it towards its own cost.
  const bonus = tau.number === krates.length ? 100 : 0;
  const saved = earned - spent;
  const available = secondWeek + saved + bonus;
  return { tau, saved, bonus, available, aeldari: krateProgress(krates, available) };
}
