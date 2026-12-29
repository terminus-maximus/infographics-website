// Only the export's recent, boss-wide slots enter the coverage calculation.
export type Matchup = { boss: string; meta?: string; alternate?: string };
export function coverage(rows: Matchup[], first: string, second = '') {
  const chosen = new Set([first,second].filter(Boolean));
  const gold: string[] = [], blue: string[] = [], gaps: string[] = [];
  const upgrades: string[] = [], added: string[] = [], newGold: string[] = [];
  for (const {boss,meta,alternate} of rows) {
    if (meta && chosen.has(meta)) gold.push(boss);
    else if (alternate && chosen.has(alternate)) blue.push(boss);
    else gaps.push(boss);
    if (!second || first === second) continue;
    if (second === meta) {
      newGold.push(boss);
      if (first === alternate) upgrades.push(boss);
    }
    if (first !== meta && first !== alternate && (second === meta || second === alternate)) added.push(boss);
  }
  return { first,second,gold,blue,gaps,upgrades,added,newGold,total:rows.length };
}
export function rankPairs(rows: Matchup[], teams: string[]) {
  const pairs = teams.flatMap((team,i) => teams.slice(i+1).map(other => coverage(rows,team,other)));
  // Tie on gold first, then prefer more Alternate picks. Keep guide order for a full tie.
  return pairs.sort((a,b) => b.gold.length - a.gold.length || b.blue.length - a.blue.length);
}

// Use the same ranked list for the initial HTML, season links and team-specific links.
// A shared comparison keeps its choices even if the highest-ranked pair changes.
export function initialPair(
  pairs: ReturnType<typeof rankPairs>,
  teams: string[],
  team: string | null = null,
  partner: string | null = null,
) {
  const requested = teams.find(name => name === team);
  const other = teams.find(name => name === partner && name !== requested);
  const best = pairs.find(p =>
    (!requested || p.first === requested || p.second === requested) &&
    (!other || p.first === other || p.second === other));
  const first = requested ?? (best?.first === other ? best?.second : best?.first) ?? teams[0] ?? '';
  const second = partner === 'none' ? '' :
    other ?? (best?.first === first ? best?.second : best?.first) ?? '';
  return { first, second };
}
