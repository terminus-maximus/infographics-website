// Server-side only. The original Hero Guide snapshot remains independent.
import { matchupData } from './onslaught-data.mjs';
import { waveClearRanking } from './onslaught-wave-clear.mjs';
import { healingRanking } from './onslaught-healing-score.mjs';
import { summonsRanking } from './onslaught-summons.mjs';
import { supportRanking } from './onslaught-support.mjs';

import january from '../data/horde/january-2027.json' with { type: 'json' };

export const tierPolicy = Object.freeze({ sCap: 0.15, supportFloor: 0.95, allianceFloor: 0.8 });
export const minimumTier = Object.freeze({ 'wave-clear': 'F', healing: 'B', summons: 'C', support: 'D' });
const grades = ['S', 'A', 'B', 'C', 'D', 'F'];
const interpolate = (x, a, b, low, high) => low + (high - low) * ((x - a) / (b - a));

// Freeze this month's scale, not individual placements. Each sorted reference
// score maps to its midpoint percentile. Interpolate to both ends of the 0–10 scale.
function curve(scores) {
  const points = [[0, 0]];
  for (const [i, score] of scores.entries()) {
    if (!(score > points.at(-1)[0] && score < 10)) throw Error('Review January role scale');
    points.push([score, (i + 0.5) / scores.length]);
  }
  points.push([10, 1]);
  return (value, axis = 0) => {
    // Equivalent weighted sums can differ by a handful of floating-point
    // units. Preserve exact ties at reference points, especially the median.
    const tolerance = 8 * Number.EPSILON * Math.max(1, Math.abs(value));
    const i = points.findIndex((p) => p[axis] >= value - tolerance);
    if (i < 0) throw Error('Score outside the January role scale');
    const hi = points[i],
      other = 1 - axis;
    if (Math.abs(hi[axis] - value) <= tolerance) return hi[other];
    const lo = points[i - 1];
    return interpolate(value, lo[axis], hi[axis], lo[other], hi[other]);
  };
}
const scales = Object.fromEntries(
  Object.entries(january.curves).map(([tab, scores]) => [tab, curve(scores)]),
);
// Only grades above the role minimum need a cutoff. The limits are fixed on
// January's scale, so filters and roster size never impose a quota on D or F.
function cutoffsFor(tab, scale) {
  const floor = minimumTier[tab];
  if (!floor) throw Error('Missing minimum tier for ' + tab);
  const bands = tab === 'wave-clear' ? { ...january.bands, ...january.waveClearBands } : january.bands;
  const earned = grades.slice(1, grades.indexOf(floor));
  return Object.fromEntries(earned.map((grade) => [grade, scale(bands[grade], 1)]));
}
export const roleCutoffs = Object.fromEntries(
  Object.entries(scales).map(([tab, scale]) => [tab, cutoffsFor(tab, scale)]),
);

// Stop before a tie that would overflow the cap. The two passes share the cap.
function shortlist(sorted, slots) {
  let n = Math.min(sorted.length, slots);
  while (n > 0 && sorted[n - 1].relativeStanding === sorted[n]?.relativeStanding) n--;
  return sorted.slice(0, n);
}

export function assignTiers(groups) {
  const { sCap, supportFloor, allianceFloor } = tierPolicy;
  const pooled = [];
  const seen = new Set();
  for (const [tab, rows] of Object.entries(groups)) {
    if (!rows.length) continue;
    const leader = Math.max(...rows.map((r) => r.score));
    for (const { hero, score } of rows) {
      if (!hero.slug || seen.has(hero.slug) || !Number.isFinite(score) || score < 0 || score > 10)
        throw Error('Check Onslaught role entry for ' + hero.slug);
      seen.add(hero.slug);
      const above = rows.filter((r) => r.score > score).length;
      const tied = rows.filter((r) => r.score === score).length;
      const relativeStanding = (rows.length - above - tied / 2) / rows.length;
      const allianceLeader =
        !!hero.alliance && !rows.some((r) => r.hero.alliance === hero.alliance && r.score > score);
      pooled.push({
        slug: hero.slug,
        tab,
        roleRank: above + 1,
        roleCount: rows.length,
        roleScore: score,
        relativeStanding,
        allianceLeader,
        eligible: tab !== 'support' || (leader > 0 && score >= supportFloor * leader),
      });
    }
  }
  pooled.sort((a, b) => b.relativeStanding - a.relativeStanding || a.slug.localeCompare(b.slug, 'en'));
  const rated = pooled.length;
  const cap = Math.floor(rated * sCap);
  const best = new Set(shortlist(pooled, cap).filter((r) => r.eligible));
  const next = pooled.filter(
    (r) => !best.has(r) && r.eligible && r.allianceLeader && r.relativeStanding >= allianceFloor,
  );
  for (const row of shortlist(next, cap - best.size)) best.add(row);

  const counts = Object.fromEntries(grades.map((g) => [g, 0]));
  const bySlug = Object.fromEntries(
    pooled.map((row) => {
      const { slug, eligible, allianceLeader, ...placement } = row;
      const scale = scales[row.tab];
      if (!scale) throw Error('Missing Onslaught role scale for ' + row.tab);
      const standing = scale(row.roleScore);
      const grade = best.has(row)
        ? 'S'
        : (Object.entries(roleCutoffs[row.tab]).find(([, limit]) => row.roleScore >= limit)?.[0] ??
          minimumTier[row.tab]);
      counts[grade]++;
      return [slug, { grade, ...placement, standing }];
    }),
  );
  return { bySlug, counts, cap, rated };
}

export function onslaughtBoard(data = matchupData()) {
  const studies = {
    'wave-clear': waveClearRanking(data),
    healing: healingRanking(data),
    summons: summonsRanking(data),
    support: supportRanking(data),
  };
  const board = assignTiers(
    Object.fromEntries(Object.entries(studies).map(([tab, study]) => [tab, study.rows])),
  );
  for (const h of data.heroes) {
    if (Boolean(h.role) !== Object.hasOwn(board.bySlug, h.slug))
      throw Error('Check Onslaught role for ' + h.slug);
  }
  return { ...board, studies };
}
