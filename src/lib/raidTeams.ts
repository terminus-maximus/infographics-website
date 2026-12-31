/** One set of ranked replay IDs feeds the two guide views. The Boss Meta export owns both picks. */
export const teamCores = {
  Laviscus: ['Lav', 'Kari', 'Traj'],
  Battlesuits: ['Revas', 'Farsight', 'Lhykis'],
  Neuro: ['Neuro', 'Abrax', 'Ahri', 'Archi', 'Abaddon'],
  AdMech: ['Rho', 'Tan'],
};
export type TeamName = keyof typeof teamCores;
export const teamNames = Object.keys(teamCores) as TeamName[];
export const hasGuide = (value: string): value is TeamName => Object.hasOwn(teamCores, value);
export const teamHref = (team: TeamName) => '/guild-raid/' + team.toLowerCase() + '/';
export const viableRule = { percent: 80, runs: 3, credits: 2 } as const;
export type Role = 'META' | 'ALTERNATE' | 'VIABLE';
// Public wording is independent of stored scorer keys, URL fragments and replay exports.
export const raidRoleNames = {
  META: 'Meta', ALTERNATE: 'Secondary', VIABLE: 'Situational',
} as const satisfies Record<Role, string>;
export type Run = {
  id: string; boss: string; tier: string; map: string; team: string; heroes: string[]; mow: string;
  creator: string; damage: number; source: 'youtube' | 'raidman'; videoUrl: string; publishedAtLabel: string;
};
export type Lineup = {
  boss: string; identity: string; heroes: string[]; mow: string; archetype: string;
  window_days: number; replay_ids: string[]; n: number;
};
type Picks = { META: Lineup | null; ALTERNATE: Lineup | null };
type Audit = {
  policy: { evidence_window_days: number; eligible_stages: string[] };
  primary_replays: number; teams: Lineup[]; picks: Record<string, Picks>;
};
export type SeasonSlot = { boss: string; tier: string; map: string };
export const bossSlug = (value: string) => value.toLowerCase().replaceAll(' ', '-');
export const mapKey = (map: string) => map.trim().replaceAll(' ', '_');
export const mapNumber = (map: string) => mapKey(map).split('_').at(-1);
export const fightKey = (r: SeasonSlot) => [r.boss, r.tier, mapKey(r.map)].join('|');
export function bossLabel(boss: string) {
  const names: Record<string, string> = { Dorn: 'Rogal Dorn', Ghaz: 'Ghazghkull', Lion: 'The Lion', Screamer: 'Screamer-Killer' };
  return names[boss] || boss;
}
function median(rows: Run[]) {
  if (!rows.length) throw new Error('Cannot compare an empty sample');
  const values = rows.map(r => r.damage).sort((a, b) => a - b);
  const n = values.length;
  return (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2;
}
function stats(rows: Run[]) {
  const names = rows.map(r => r.creator.trim().normalize('NFKC').toLowerCase())
    .filter(name => name && !/^(unknown( player| creator)?|anonymous|n\/a|-)$/i.test(name));
  return { n: rows.length, names: new Set(names).size, median: median(rows) };
}
function bySource(rows: Run[]) {
  return (['youtube', 'raidman'] as const).flatMap(source => {
    const sample = rows.filter(r => r.source === source);
    return sample.length ? [{ label: source === 'youtube' ? 'YouTube' : 'Raidman', ...stats(sample) }] : [];
  });
}
function supported(sample: ReturnType<typeof stats>) {
  return sample.n >= viableRule.runs && sample.names >= viableRule.credits;
}
export function compareFight(candidate: Run[], meta: Run[], field: Run[]) {
  if (!candidate.length || !meta.length || !field.length) return;
  const a = stats(candidate), b = stats(meta);
  if (!supported(a) || !supported(b)) return;
  const pool = stats(field);
  const reference = Math.max(pool.median, b.median);
  // Apply the cutoff before rounding. A one-source result stays visible with its source counts.
  if (a.median * 100 < viableRule.percent * reference) return;
  return {
    candidate: { ...a, sources: bySource(candidate) }, meta: { ...b, sources: bySource(meta) },
    field: pool, reference, percent: 100 * a.median / reference,
    metaRuns: meta, tier: candidate[0].tier, map: mapKey(candidate[0].map),
  };
}
export type Comparison = NonNullable<ReturnType<typeof compareFight>>;
export type GuideRow = {
  team: TeamName; boss: string; role: Role; anchor: string; href: string;
  machine: string; heroes: string[]; flex: string[]; absent: string[]; runs: Run[];
  historical: boolean; days: number; comparison?: Comparison; benchmark?: Lineup;
};
function makeRow(lineup: Lineup, role: Role, runs: Run[], days: number, comparison?: Comparison, benchmark?: Lineup): GuideRow {
  const team = lineup.archetype;
  if (!hasGuide(team)) throw new Error('Unknown team guide ' + team);
  const core = teamCores[team];
  const flex = lineup.heroes.filter(h => !core.includes(h));
  const anchor = [bossSlug(lineup.boss), role.toLowerCase(), ...(comparison ?
    [comparison.tier, mapNumber(comparison.map), ...[...flex].sort(), lineup.mow] : [])]
    .join('-').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  return {
    team, boss: lineup.boss, role, anchor, href: teamHref(team) + '#' + anchor,
    heroes: [...core.filter(h => lineup.heroes.includes(h)), ...flex], machine: lineup.mow, flex, absent: core.filter(h => !lineup.heroes.includes(h)),
    runs: [...runs].sort((a,b) => b.damage - a.damage || a.id.localeCompare(b.id)),
    historical: lineup.window_days !== days, days: lineup.window_days, comparison, benchmark,
  };
}
function machineKey(value: string) {
  const token = value.toLowerCase().replace(/[-_ ]+/g, ' ').trim();
  if (token === 'ff' || token === 'forge fiend') return 'forgefiend';
  return token === 'plagueburst crawler' ? 'pbc' : token;
}
function group<T>(values: T[], key: (v: T) => string) {
  const result = new Map<string, T[]>();
  for (const value of values) {
    const k = key(value);
    if (!result.has(k)) result.set(k, []);
    result.get(k)!.push(value);
  }
  return result;
}
export function buildGuides(audit: Audit, library: Run[]) {
  const days = audit.policy.evidence_window_days;
  const byID = new Map(library.map(r => [r.id, r]));
  if (byID.size !== library.length) throw new Error('Duplicate public replay ID');
  const rows: GuideRow[] = [];
  const counted = new Set<string>();
  const teams = new Map<string, Lineup>();
  function resolve(team: Lineup) {
    if (team.heroes.length !== 5 || new Set(team.heroes).size !== 5 || team.heroes.some(h => !h) || !team.mow ||
        team.n !== team.replay_ids.length || new Set(team.replay_ids).size !== team.n) {
      throw new Error('Incomplete lineup or inconsistent replay count for ' + team.identity);
    }
    return team.replay_ids.map(id => {
      const r = byID.get(id);
      if (!r || r.boss !== team.boss || r.team !== team.archetype || machineKey(r.mow) !== machineKey(team.mow)
          || !audit.policy.eligible_stages.includes(r.tier) || !Number.isFinite(r.damage) || r.damage <= 0
          || [...r.heroes].sort().join('|') !== [...team.heroes].sort().join('|')) {
        throw new Error('Ranked replay does not match the public library. Refresh both exports. ' + id);
      }
      return r;
    });
  }
  const current = audit.teams.filter(t => t.window_days === days);
  const records = current.flatMap(t => resolve(t).map(r => {
    if (counted.has(r.id)) throw new Error('Ranked twice ' + r.id);
    counted.add(r.id);
    teams.set(r.id, t);
    return r;
  }));
  if (counted.size !== audit.primary_replays) throw new Error('Missing recent ranking evidence');
  for (const [boss, picks] of Object.entries(audit.picks)) {
    for (const role of ['META', 'ALTERNATE'] as const) {
      const t = picks[role];
      if (t && t.boss !== boss) throw new Error('Mismatched boss selection ' + boss);
      if (t && hasGuide(t.archetype)) rows.push(makeRow(t, role, resolve(t), days));
    }
  }
  // Include singletons and unresolved lineups in the field, never in the list of suggestions.
  const mapped = records.filter(r => mapKey(r.map).startsWith(mapKey(r.boss) + '_') && /_\d+$/.test(mapKey(r.map)));
  for (const field of group(mapped, fightKey).values()) {
    const picks = audit.picks[field[0].boss];
    const meta = picks?.META;
    if (!meta || meta.window_days !== days) continue;
    const combinations = group(field, r => teams.get(r.id)!.identity);
    const reference = combinations.get(meta.identity);
    if (!reference) continue;
    for (const [identity, runs] of combinations) {
      const t = teams.get(runs[0].id)!;
      if (identity === meta.identity || identity === picks.ALTERNATE?.identity || !hasGuide(t.archetype)) continue;
      const comparison = compareFight(runs, reference, field);
      if (comparison) rows.push(makeRow(t, 'VIABLE', runs, days, comparison, meta));
    }
  }
  rows.sort((a,b) => Number(a.historical) - Number(b.historical) || a.boss.localeCompare(b.boss) ||
    Number(!!a.comparison) - Number(!!b.comparison) || a.anchor.localeCompare(b.anchor));
  if (new Set(rows.map(r => r.href)).size !== rows.length) throw new Error('Duplicate guide anchor');
  return rows;
}

export type FlexPick = {
  token: string;
  total: number;
  byRole: Record<Role, string[]>;
};
/** Count bosses, never recordings, maps or swaps. Keep overlap between columns visible. */
export function rankFlex(team: TeamName, rows: GuideRow[], priority: readonly string[]): FlexPick[] {
  if (teamCores[team].length === 5) return [];
  const byHero = new Map<string, Record<Role, Set<string>>>();
  for (const row of rows) {
    if (row.team !== team || row.historical) continue;
    for (const token of row.flex) {
      if (teamCores[team].includes(token)) continue;
      const roles = byHero.get(token) ?? { META: new Set<string>(), VIABLE: new Set<string>(), ALTERNATE: new Set<string>() };
      roles[row.role].add(row.boss);
      byHero.set(token, roles);
    }
  }
  const order = new Map(priority.map((token, i) => [token, i]));
  const editorial = (token: string) => order.get(token) ?? priority.length;
  const picks = Array.from(byHero, ([token, roles]) => ({
    token, total: new Set([...roles.META, ...roles.VIABLE, ...roles.ALTERNATE]).size,
    byRole: { META: [...roles.META].sort(), VIABLE: [...roles.VIABLE].sort(), ALTERNATE: [...roles.ALTERNATE].sort() },
  }));
  return picks.sort((a,b) => b.total - a.total || b.byRole.META.length - a.byRole.META.length ||
    b.byRole.ALTERNATE.length - a.byRole.ALTERNATE.length || editorial(a.token) - editorial(b.token) ||
    a.token.localeCompare(b.token));
}

/** Describe the current leaders. A tie in one release can disappear as recordings age out. */
export function describeFlexLead(picks: FlexPick[], label: (token: string) => string, tieAdvice = '') {
  const [first, next] = picks;
  if (!first) return 'No current flex picks.';
  const count = (n: number) => n + (n === 1 ? ' boss' : ' bosses');
  const name = label(first.token);
  if (!next) return name + ' covers ' + count(first.total) + '.';
  const second = label(next.token);
  const opponents = (pick: FlexPick) => new Set(Object.values(pick.byRole).flat());
  const a = opponents(first), b = opponents(next);
  const extra = [...a].filter(boss => !b.has(boss));
  if (first.total !== next.total) {
    const advantage = extra.length === 1 && a.size === b.size + 1 ?
      ' ' + bossLabel(extra[0]) + ' gives ' + name + ' the edge.' : '';
    return name + ' covers ' + count(first.total) + ' and ' + second + ' covers ' + count(next.total) + '.' + advantage;
  }
  const shared = name + ' and ' + second + ' both cover ' + count(first.total) + '. ';
  for (const role of ['META','ALTERNATE'] as const) {
    const left = first.byRole[role].length, right = next.byRole[role].length;
    if (left !== right) return shared + (first.token === 'Boss' ? 'Boss' : name) + ' leads ' +
      left + ' to ' + right + ' on ' + (role === 'META' ? 'META' : raidRoleNames[role]) + ' picks.';
  }
  if (!tieAdvice) return shared + 'Build ' + name + ' first.';
  return (extra.length ? shared : 'Both cover the same ' + count(first.total) + '. ') + tieAdvice;
}
