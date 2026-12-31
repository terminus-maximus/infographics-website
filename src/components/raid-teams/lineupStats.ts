import type { GuideRow } from '../../lib/raidTeams.ts';

export const fields = ['Runs', 'Score', 'Avg dmg', 'Max dmg'];
export const millions = (n: number) => (Math.round(n/10000)/100).toFixed(2) + 'M';

export function bossStats(pick: { n: number; score: number; average_damage: number; maximum_damage: number }) {
  return [pick.n, pick.score.toFixed(2), millions(pick.average_damage), millions(pick.maximum_damage)];
}

// A swap's median is a damage value for one tier and map, never a boss score.
export function swapStats(row: GuideRow) {
  if (!row.comparison || !row.runs.length) throw new Error('Missing fight for ' + row.anchor);
  const damage = row.runs.map(run => run.damage);
  const average = damage.reduce((n, value) => n + value, 0) / damage.length;
  return [damage.length, millions(row.comparison.candidate.median), millions(average), millions(Math.max(...damage))];
}
