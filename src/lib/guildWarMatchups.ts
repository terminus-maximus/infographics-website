import { teams as attackers } from './guildWars';
import { teams as defenders, units, percent, number } from './guildWarsDefend';

export type Side = 'attack' | 'defend';

const record = (clears: number, attempts: number) =>
  attempts ? `${number(clears)} of ${number(attempts)}` : 'No attempts';

// Counter records belong to the defense report. A shared team name or fragment
// can refer to different heroes, so only link an exact current core ID.
export const matchups = defenders.flatMap(defense => defense.counters.flatMap(counter => {
  const attack = attackers.find(team => team.id === counter.id);
  if (!attack) return [];
  return [{
    attack: attack.anchor, defend: defense.anchor,
    clears: counter.clears, attempts: counter.attempts,
    rate: percent(counter.clearRate), record: record(counter.clears, counter.attempts),
    medsRate: percent(counter.medsUp.clearRate), medsRecord: record(counter.medsUp.clears, counter.medsUp.attempts),
    wars: `${number(counter.wars)} ${counter.wars === 1 ? 'war' : 'wars'}`,
    // The source grades the full matchup. It does not grade the Meds Up subset.
    evidence: counter.evidence,
    medsEvidence: !counter.medsUp.attempts ? 'No data' : counter.evidence === 'Low support' ? 'Low support overall' : '',
  }];
}));

export type Matchup = typeof matchups[number];
export const mostRecorded = [...matchups].sort((a, b) => b.attempts - a.attempts)[0];
export const opponents = (side: Side, anchor: string) => {
  const rows = matchups.filter(pair => pair[side] === anchor);
  // Preserve the defense report's order (including its tiebreaks).
  return side === 'attack' ? rows.sort((a, b) => b.clears - a.clears || b.attempts - a.attempts) : rows;
};

export const roster = {
  attack: attackers.filter(t => matchups.some(m => m.attack === t.anchor))
    .map(({anchor, title, core}) => ({ anchor, title, heroes: core })),
  defend: defenders.filter(t => matchups.some(m => m.defend === t.anchor))
    .map(({anchor, title, heroes}) => ({ anchor, title, heroes })),
};
export function opponentInfo(side: Side, pair: Matchup) {
  const other = side === 'attack' ? 'defend' : 'attack';
  const team = roster[other].find(team => team.anchor === pair[other])!;
  return { ...team, image: units[team.heroes[0]].image!, href: `/guild-wars/${other}/#${team.anchor}` };
}
