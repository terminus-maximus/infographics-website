// January preview only. No write-back to the published monthly snapshot.
export const hordeWeights = Object.freeze({ onslaught: 60, lre: 20, survival: 20 });
const letters = ['S', 'A', 'B', 'C', 'D', 'F'];

// Compare tier first so the higher Support bar still applies. Within a tier
// use the full-precision position on the fixed January scale for each role.
export function onslaughtRatings(bySlug) {
  const sorted = Object.entries(bySlug).sort(
    ([, a], [, b]) => letters.indexOf(a.grade) - letters.indexOf(b.grade) || b.standing - a.standing,
  );
  /** @type {Record<string, number>} */
  const scores = {};
  for (let i = 0; i < sorted.length; ) {
    const [, first] = sorted[i];
    if (
      !letters.includes(first.grade) ||
      !Number.isFinite(first.standing) ||
      first.standing < 0 ||
      first.standing > 1
    )
      throw Error('Invalid Onslaught placement for ' + sorted[i][0]);
    let end = i + 1;
    while (
      end < sorted.length &&
      sorted[end][1].grade === first.grade &&
      sorted[end][1].standing === first.standing
    )
      end++;
    // 1 for last and 10 for first. Ties share the midpoint of their places.
    const below = sorted.length - end + (end - i - 1) / 2;
    const score = sorted.length === 1 ? 5.5 : 1 + (9 * below) / (sorted.length - 1);
    for (; i < end; i++) scores[sorted[i][0]] = score;
  }
  return scores;
}

export function hordePreview(heroes, bySlug) {
  const ratings = onslaughtRatings(bySlug);
  const entries = [];
  for (const hero of heroes) {
    const onslaught = ratings[hero.slug];
    if (!hero.scores || onslaught == null) continue;
    const { survival, lre } = hero.scores;
    if (![onslaught, lre, survival].every((value) => Number.isFinite(value) && value >= 0 && value <= 10))
      throw Error('Invalid Horde component for ' + hero.slug);
    // Keep the weighted result intact for ranking and any future Overall calculation.
    const horde =
      (hordeWeights.onslaught * onslaught + hordeWeights.lre * lre + hordeWeights.survival * survival) / 100;
    entries.push({ slug: hero.slug, unitId: hero.unitId, onslaught, lre, survival, horde });
  }
  return entries;
}
