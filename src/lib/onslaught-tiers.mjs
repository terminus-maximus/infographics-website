// Server-side only. The original Hero Guide snapshot remains independent.
import { matchupData } from './onslaught-data.mjs';
import { waveClearRanking } from './onslaught-wave-clear.mjs';
import { healingRanking } from './onslaught-healing-score.mjs';
import { summonsRanking } from './onslaught-summons.mjs';
import { supportRanking } from './onslaught-support.mjs';

export const tierPolicy = Object.freeze({ sCap: 0.15, supportFloor: 0.95, fTarget: 0.175 });

// Cut only between distinct percentiles. Prefer a smaller upper group on
// an exact tie for distance. Never split tied heroes because of their names.
function boundaries(rows) {
  const cuts = [0];
  for (let i = 1; i <= rows.length; i++) if (rows[i - 1].standing !== rows[i]?.standing) cuts.push(i);
  return cuts;
}
const nearest = (cuts, target) =>
  cuts.reduce((best, n) => (Math.abs(n - target) < Math.abs(best - target) ? n : best));

export function assignTiers(groups) {
  const { sCap, supportFloor, fTarget } = tierPolicy;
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
      // Midpoint percentile gives tied scores identical positions and does
      // not give a small role an automatic advantage over a larger group.
      const standing = (rows.length - above - tied / 2) / rows.length;
      pooled.push({
        slug: hero.slug,
        tab,
        roleRank: above + 1,
        roleCount: rows.length,
        roleScore: score,
        standing,
        eligible: tab !== 'support' || (leader > 0 && score >= supportFloor * leader),
      });
    }
  }
  pooled.sort((a, b) => b.standing - a.standing || a.slug.localeCompare(b.slug, 'en'));
  const rated = pooled.length;
  const cap = Math.floor(rated * sCap);
  const end =
    boundaries(pooled)
      .filter((i) => i <= cap)
      .at(-1) ?? 0;
  // Test Support eligibility after cutting the shortlist. Leave unused
  // places empty and send these heroes back into the ordinary A–F pool.
  const best = pooled.slice(0, end).filter((r) => r.eligible);
  const remaining = pooled.filter((r) => !best.includes(r));
  const cuts = boundaries(remaining);
  const allowed = cuts.filter(
    (i) => remaining.length - i >= Math.ceil(rated * 0.15) && remaining.length - i <= Math.floor(rated * 0.2),
  );
  const limit = nearest(allowed.length ? allowed : cuts, remaining.length - rated * fTarget);
  const middleCuts = cuts.filter((n) => n <= limit);
  const [a, b, c] = [1, 2, 3].map((i) => nearest(middleCuts, (limit * i) / 4));
  const tiers = {
    S: best,
    A: remaining.slice(0, a),
    B: remaining.slice(a, b),
    C: remaining.slice(b, c),
    D: remaining.slice(c, limit),
    F: remaining.slice(limit),
  };
  const bySlug = Object.fromEntries(
    Object.entries(tiers).flatMap(([grade, rows]) =>
      rows.map(({ slug, eligible, ...placement }) => [slug, { grade, ...placement }]),
    ),
  );
  const counts = Object.fromEntries(Object.entries(tiers).map(([key, rows]) => [key, rows.length]));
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
