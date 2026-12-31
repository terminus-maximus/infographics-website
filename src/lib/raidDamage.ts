import { hasGuide, teamCores, fightKey, mapKey, mapNumber } from './raidTeams.ts';
import type { GuideRow, Lineup, Role, SeasonSlot, TeamName } from './raidTeams.ts';

type Candidate = Lineup & { score: number; eligible: boolean; average_damage: number; maximum_damage: number; stages: { tier: string }[] };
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

// The slides, team sheets and tier comparison show one exact lineup per team.
// Prefer a qualifying map lineup to a recorded gap. Keep both boss-wide picks intact.
export function damageLineups(audit: Ranking, boss: string, guideRows: readonly GuideRow[] = []) {
  const days = audit.policy.evidence_window_days;
  const picks = audit.picks[boss];
  const pool = audit.teams.filter(t => t.boss === boss && t.window_days === days);
  const field = new Set(pool.flatMap(t => t.stages.map(s => s.tier)));
  const ordered = [...new Set([picks.META?.archetype, picks.ALTERNATE?.archetype, ...Object.keys(teamCores), 'Custodes'])];
  return ordered.flatMap(team => {
    if (!team) return [];
    const role = picks.META?.archetype === team ? 'META' : picks.ALTERNATE?.archetype === team ? 'ALTERNATE' : null;
    const candidates = pool.filter(t => t.archetype === team);
    const maps = guideRows.filter(r => r.team === team && r.boss === boss && !r.historical && r.comparison);
    const matches = (t: Candidate, r: GuideRow) => r.machine === t.mow && r.heroes.every(h => t.heroes.includes(h));
    const byScore = (a: Candidate,b: Candidate) => b.score - a.score || a.identity.localeCompare(b.identity);
    const lineup = role ? candidates.find(t => t.identity === picks[role]?.identity && picks[role]?.window_days === days)
      : candidates.filter(t => maps.some(r => matches(t,r))).sort(byScore)[0]
        ?? candidates.filter(t => !hasGuide(team) || teamCores[team].every(h => t.heroes.includes(h)))
          .sort((a,b) => Number(b.eligible) - Number(a.eligible) || byScore(a,b))[0];
    if (!lineup) return [];
    const label = role ? '' : tierLabel(lineup.n, lineup.stages.map(s => s.tier), field);
    const limits = role ? [] : maps.filter(r => matches(lineup,r)).map(r => r.comparison!);
    return [{ team, role, lineup, label, limits } as const];
  });
}

export function damageByFight(audit: Ranking, boss: string, library: ReadonlyMap<string,Fight>, guideRows: readonly GuideRow[] = []) {
  const order = audit.policy.eligible_stages;
  const fights = new Map<string, { key: string; tier: string; map: string }>();
  const rows = damageLineups(audit,boss,guideRows).map(({lineup,...row}) => {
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
    if (!total) return null;
    const scoped = row.limits.some(fight => fightKey({boss, tier:fight.tier, map:fight.map}) === key);
    return { average: total.sum / total.n, n: total.n, ...(scoped && { situational: true }) };
  })})) };
}

// Start from the boss list, not this team's runs. A missing lineup is itself useful information.
export function teamMatchups(audit: Ranking, team: TeamName, guideRows: readonly GuideRow[]) {
  const days = audit.policy.evidence_window_days;
  return Object.entries(audit.picks).flatMap(([boss, picks]) => {
    const meta = picks.META?.window_days === days ? picks.META : undefined;
    const alternate = picks.ALTERNATE?.window_days === days ? picks.ALTERNATE : undefined;
    if (!meta && !alternate) return [];
    const entry = damageLineups(audit, boss, guideRows).find(item => item.team === team);
    const selected = [meta, alternate].find(p => p?.archetype === team);
    if (selected && selected.identity !== entry?.lineup.identity) throw new Error('Missing selected lineup for ' + boss);
    const maps = guideRows.filter(r => r.team === team && r.boss === boss && !r.historical && r.comparison);
    const limits = entry?.limits ?? [];
    if (!selected && maps.length && !limits.length) throw new Error('Missing map lineup for ' + team + ' on ' + boss);
    const lineup = entry?.lineup;
    const status: Role | 'GAP' = entry?.role ?? (limits.length ? 'VIABLE' : 'GAP');
    const heroes = lineup?.heroes ?? [];
    const core = teamCores[team].filter(t => heroes.includes(t));
    const flex = heroes.filter(t => !core.includes(t));
    if (lineup && (new Set(heroes).size !== 5 || heroes.length !== 5 || !lineup.mow)) {
      throw new Error('Incomplete five or machine for ' + team + ' on ' + boss);
    }
    return [{ boss, status, core, flex, lineup, meta, maps, limits, label: status === 'GAP' ? entry?.label ?? '' : '' }];
  });
}
