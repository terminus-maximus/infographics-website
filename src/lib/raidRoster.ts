/** The browser gets lineup requirements and season matches only. No roster leaves the page. */
export type RosterRow = {
  id: string; boss: string; needs: string[]; limited: boolean;
  seasons: Record<string, { fight: string; exact: number; href: string; example?: string }>;
};
type Fit = { general: Set<string>; limited: Set<string> };
function coverage(rows: RosterRow[], owned: Set<string>): Fit {
  const general = new Set<string>(), limited = new Set<string>();
  for (const row of rows) {
    if (row.needs.every(unit => owned.has(unit))) (row.limited ? limited : general).add(row.boss);
  }
  for (const boss of general) limited.delete(boss);
  return { general, limited };
}
export function matchRoster(all: RosterRow[], owned: Set<string>, season = '', priority: string[] = []) {
  const rows = all.filter(row => !season || !!row.seasons[season]);
  const requirements = rows.map(row => ({ row, missing: row.needs.filter(key => !owned.has(key)) }));
  const fit = coverage(rows, owned);
  const plans = new Map<string, string[]>();
  for (const { missing } of requirements) {
    if (missing.length) plans.set([...missing].sort().join('|'), missing);
  }
  // Prefer a single useful upgrade. If none exists, show the smallest complete combination.
  const candidates = [...plans.values()].map(add => {
    const after = coverage(rows, new Set([...owned, ...add]));
    const added = [...after.general, ...after.limited].filter(b => !fit.general.has(b) && !fit.limited.has(b));
    const broader = [...after.general].filter(b => fit.limited.has(b));
    const scoped = added.filter(b => after.limited.has(b));
    return { add, added, broader, scoped };
  }).filter(x => x.added.length || x.broader.length);
  const order = new Map(priority.map((key,i) => [key,i]));
  const firstRank = (keys: string[]) => Math.min(...keys.map(k => order.get(k) ?? priority.length));
  candidates.sort((a,b) => a.add.length - b.add.length || b.added.length - a.added.length ||
    a.scoped.length - b.scoped.length || b.broader.length - a.broader.length ||
    firstRank(a.add) - firstRank(b.add) || a.add.join('|').localeCompare(b.add.join('|')));
  const best = candidates[0];
  return {
    requirements, general: [...fit.general], limited: [...fit.limited],
    plans: candidates.filter(x => x.add.length === best.add.length),
  };
}
