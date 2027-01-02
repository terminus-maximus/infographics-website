export type GuideEntry = [
  title: string,
  href: string,
  tags: string,
  bossLink?: 'boss_teams' | 'boss_replays' | 'raid_season',
];

export const normalizeSearch = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

export function matchGuides(entries: GuideEntry[], query: string) {
  const q = normalizeSearch(query);
  if (!q) return entries.filter((entry) => !entry[3]);
  const matches: { entry: GuideEntry; rank: number }[] = [];
  for (const entry of entries) {
    const [title, href, tags, bossLink] = entry;
    const name = normalizeSearch(title);
    // Do not match URL scaffolding (e.g. "boss-meta" or "results-heading") on every boss.
    const aliases = bossLink ? tags.split('|').map(normalizeSearch) : [];
    const exactAlias = aliases.includes(q);
    // Boss labels start with the key (the first alias). Avoid accidental cross-word
    // matches like "LRE" in "Cawl replays", while accepting "Cawl re" and "replays".
    const matchesTitle = bossLink
      ? name.startsWith(q) || name.slice(aliases[0].length).includes(q)
      : name.includes(q);
    const matchesTags = bossLink
      ? aliases.some((alias) => alias.includes(q))
      : normalizeSearch(href).includes(q) || normalizeSearch(tags).includes(q);
    if (!matchesTitle && !matchesTags) continue;
    const rank = name === q ? 0 : exactAlias ? 1 : name.startsWith(q) ? 2 : 3;
    matches.push({ entry, rank });
  }
  // Short aliases (HT, SK) overlap unrelated longer names. Keep every exact boss,
  // including both Nid bosses, while leaving heroes and canonical guides searchable.
  const hasExactBoss = matches.some(({ entry, rank }) => entry[3] && rank === 1);
  return matches
    .filter(({ entry, rank }) => !hasExactBoss || !entry[3] || rank === 1)
    .sort((a, b) => a.rank - b.rank)
    .map((match) => match.entry);
}

export function destinationType([, href, , bossLink]: GuideEntry) {
  if (bossLink) return bossLink;
  if (/^\/guild-raid\/s\d+\/$/.test(href)) return 'raid_season';
  if (/^\/heroes\/(?!top-10\/)[^/]+\/$/.test(href)) return 'hero';
  if (/^\/horde\/survival\/(?!tiers\/)[^/]+\/$/.test(href)) return 'event';
  if (/^\/(lre|hre|events|campaign-event)\//.test(href)) return 'event';
  return 'guide';
}

// Text remains in this document only. Neither the text nor a fingerprint is part of an event.
type SearchView = { search_state_id: string; result_count: number; search_version: 1 };
export function createSearchMeasurement(visible: () => boolean, send: (view: SearchView) => boolean) {
  let state: { query: string; count: number; id?: string } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function flush() {
    clearTimeout(timer);
    if (!state || !visible()) return;
    if (state.id) return state.id;
    try {
      const id =
        globalThis.crypto?.randomUUID?.() ||
        Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      if (send({ search_state_id: id, result_count: state.count, search_version: 1 })) state.id = id;
    } catch {
      // Search and navigation remain available when analytics is blocked.
    }
    return state.id;
  }

  function schedule() {
    clearTimeout(timer);
    if (state && !state.id && visible()) timer = setTimeout(flush, 450);
  }
  function update(value: string, count: number) {
    const query = normalizeSearch(value);
    if (!query) state = undefined;
    else if (state?.query !== query) state = { query, count };
    schedule();
  }
  return { update, flush, schedule, reset: () => update('', 0) };
}
