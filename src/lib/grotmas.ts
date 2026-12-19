export interface Krate {
  spend: number;
  shards: number[];
  coins: number[];
}

export function milestoneCurrency(milestones: { points: number; stikkbombs: number }[], points: number) {
  return milestones.reduce((sum, row) => sum + (row.points <= points ? row.stikkbombs : 0), 0);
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
