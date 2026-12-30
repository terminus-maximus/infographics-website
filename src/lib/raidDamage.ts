import { hasGuide, teamCores, fightKey, mapKey, mapNumber } from './raidTeams.ts';
import type { Lineup, SeasonSlot } from './raidTeams.ts';

type Candidate = Lineup & { score: number; eligible: boolean; average_damage: number; stages: { tier: string }[] };
type Fight = SeasonSlot & { damage: number };
type Ranking = {
  policy: { evidence_window_days: number; eligible_stages: string[] };
  teams: Candidate[];
  picks: Record<string, { META: Lineup | null; ALTERNATE: Lineup | null }>;
};

export function tierLabel(n: number, tiers: string[], field: Set<string>) {
  if (n === 1) return '1 run';
  if (tiers.length === 1 && field.size > 1) return tiers[0] + ' only';
  if (tiers.length > 1 && tiers.every(t => t.startsWith('L')) && [...field].some(t => t.startsWith('M'))) return 'Legendary only';
  return '';
}

// Match the Keynote sheet. Use the published picks, then the top eligible
// exact lineup with the team's core. A single run is descriptive only.
export function damageLineups(audit: Ranking, boss: string) {
  const days = audit.policy.evidence_window_days;
  const picks = audit.picks[boss];
  const pool = audit.teams.filter(t => t.boss === boss && t.window_days === days);
  const field = new Set(pool.flatMap(t => t.stages.map(s => s.tier)));
  const ordered = [...new Set([picks.META?.archetype, picks.ALTERNATE?.archetype, ...Object.keys(teamCores), 'Custodes'])];
  return ordered.flatMap(team => {
    if (!team) return [];
    const role = picks.META?.archetype === team ? 'META' : picks.ALTERNATE?.archetype === team ? 'ALTERNATE' : null;
    const candidates = pool.filter(t => t.archetype === team);
    const lineup = role ? candidates.find(t => t.identity === picks[role]?.identity && picks[role]?.window_days === days)
      : candidates.filter(t => !hasGuide(team) || teamCores[team].every(h => t.heroes.includes(h)))
        .sort((a,b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score || a.identity.localeCompare(b.identity))[0];
    if (!lineup) return [];
    const label = role ? '' : tierLabel(lineup.n, lineup.stages.map(s => s.tier), field);
    return [{ team, role, lineup, label }];
  });
}

export function damageByFight(audit: Ranking, boss: string, library: ReadonlyMap<string,Fight>) {
  const order = audit.policy.eligible_stages;
  const fights = new Map<string, { key: string; tier: string; map: string }>();
  const rows = damageLineups(audit,boss).map(({lineup,...row}) => {
    const totals = new Map<string, { sum: number; n: number }>();
    for (const id of lineup.replay_ids) {
      const run = library.get(id);
      if (!run || run.boss !== boss) throw new Error('Missing or mismatched replay ' + id);
      const key = fightKey(run);
      const map = /_\d+$/.test(mapKey(run.map)) ? 'Map ' + mapNumber(run.map) : 'Map unknown';
      fights.set(key, { key, tier: run.tier, map });
      const total = totals.get(key) ?? { sum: 0, n: 0 };
      total.sum += run.damage;
      total.n++;
      totals.set(key,total);
    }
    return { ...row, totals };
  });
  const columns = [...fights.values()].sort((a,b) => order.indexOf(a.tier) - order.indexOf(b.tier) || a.map.localeCompare(b.map));
  return { columns, rows: rows.map(({totals,...row}) => ({...row, cells: columns.map(({key}) => {
    const total = totals.get(key);
    return total ? { average: total.sum / total.n, n: total.n } : null;
  })})) };
}
