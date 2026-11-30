type HeroSlots = {
  hero_1?: string | null;
  hero_2?: string | null;
  hero_3?: string | null;
  hero_4?: string | null;
  hero_5?: string | null;
};

type ReferenceReplay = HeroSlots & {
  source?: string;
  review_status?: string;
  team_archetype?: string;
};

type Example = { heroes: string[]; archetype: string; count: number };
export type HeroOrderResult = {
  heroes: string[];
  basis: 'exact-youtube' | 'related-youtube' | 'alphabetical';
  exampleCount: number;
};

const compareText = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const lineupKey = (heroes: readonly string[]) => JSON.stringify([...heroes].sort(compareText));

export function replayHeroSlots(row: HeroSlots): string[] {
  return [row.hero_1, row.hero_2, row.hero_3, row.hero_4, row.hero_5]
    .filter((hero): hero is string => Boolean(hero));
}

/** Learn display order only from complete, reviewed YouTube teams.
 * Boss, tier, damage, MoW and Raidman input order never influence the result.
 * Rebuilt with each website build, so subsequent YouTube exports teach new teams.
 */
export function createReplayHeroOrder(rows: readonly ReferenceReplay[]) {
  const examplesByOrder = new Map<string, Example>();
  for (const row of rows) {
    if ((row.source && row.source !== 'youtube') || row.review_status !== 'VALID_REPLAY') continue;
    const heroes = replayHeroSlots(row);
    if (heroes.length !== 5 || new Set(heroes).size !== 5) continue;
    const archetype = row.team_archetype || '';
    const key = JSON.stringify([archetype, heroes]);
    const existing = examplesByOrder.get(key);
    if (existing) existing.count++;
    else examplesByOrder.set(key, { heroes, archetype, count: 1 });
  }
  const examples = [...examplesByOrder.values()];
  const exact = new Map<string, Example[]>();
  for (const example of examples) {
    const key = lineupKey(example.heroes);
    exact.set(key, [...(exact.get(key) || []), example]);
  }
  const cache = new Map<string, HeroOrderResult>();

  return function orderReplayHeroes(heroes: readonly string[], archetype = ''): HeroOrderResult {
    const key = JSON.stringify([archetype, lineupKey(heroes)]);
    let result = cache.get(key);
    if (!result) {
      const matches = exact.get(lineupKey(heroes));
      if (matches) {
        // A few historical exports disagree. Use the most frequent complete
        // order, with a lexical tie-break independent of source row ordering.
        const orders = new Map<string, { heroes: string[]; count: number }>();
        for (const match of matches) {
          const orderKey = JSON.stringify(match.heroes);
          const order = orders.get(orderKey) || { heroes: match.heroes, count: 0 };
          order.count += match.count;
          orders.set(orderKey, order);
        }
        const preferred = [...orders.values()].sort((a, b) =>
          b.count - a.count || compareText(JSON.stringify(a.heroes), JSON.stringify(b.heroes))
        )[0];
        result = { heroes: preferred.heroes, basis: 'exact-youtube', exampleCount: preferred.count };
      } else {
        const family = examples.filter(example => example.archetype === archetype);
        const pool = family.length ? family : examples;
        const overlaps = pool.map(example => example.heroes.filter(hero => heroes.includes(hero)).length);
        const closest = Math.max(0, ...overlaps);
        // For an unclassified team, require at least three shared heroes before
        // borrowing a convention. This never changes the team's classification.
        const related = closest >= (family.length ? 1 : 3)
          ? pool.filter((_, index) => overlaps[index] === closest) : [];
        result = related.length
          ? { heroes: orderFromExamples(heroes, related), basis: 'related-youtube', exampleCount: related.reduce((sum, example) => sum + example.count, 0) }
          : { heroes: [...heroes].sort(compareText), basis: 'alphabetical', exampleCount: 0 };
      }
      cache.set(key, result);
    }
    // Do not allow a caller to mutate cached orders or the source examples.
    return { ...result, heroes: [...result.heroes] };
  };
}

function orderFromExamples(heroes: readonly string[], examples: Example[]): string[] {
  const positions = new Map<string, { total: number; count: number }>();
  const before = new Map<string, number>();
  const pairKey = (a: string, b: string) => JSON.stringify([a, b]);
  for (const example of examples) {
    example.heroes.forEach((hero, index) => {
      const position = positions.get(hero) || { total: 0, count: 0 };
      position.total += index * example.count;
      position.count += example.count;
      positions.set(hero, position);
      for (const later of example.heroes.slice(index + 1)) {
        const key = pairKey(hero, later);
        before.set(key, (before.get(key) || 0) + example.count);
      }
    });
  }
  const averagePosition = (hero: string) => {
    const position = positions.get(hero);
    return position ? position.total / position.count : Infinity;
  };
  const known = heroes.filter(hero => positions.has(hero)).sort((a, b) =>
    averagePosition(a) - averagePosition(b) || compareText(a, b)
  );
  const unknown = heroes.filter(hero => !positions.has(hero)).sort(compareText);
  // Five icons have at most 120 permutations. Compare whole orders instead of
  // using a pairwise sort comparator, which can be non-transitive on conflicts.
  // Equal scores keep mean YouTube slot order, then lexical order.
  let best = known;
  let bestScore = -1;
  function visit(prefix: string[], remaining: string[], score: number) {
    if (!remaining.length) {
      if (score > bestScore) { best = prefix; bestScore = score; }
      return;
    }
    remaining.forEach((hero, index) => visit(
      [...prefix, hero], remaining.filter((_, other) => other !== index),
      score + prefix.reduce((sum, earlier) => sum + (before.get(pairKey(earlier, hero)) || 0), 0)
    ));
  }
  visit([], known, 0);
  return [...best, ...unknown];
}
