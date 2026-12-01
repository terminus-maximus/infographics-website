// Website promotion is a release decision, separate from verified game start dates.
// The one-time bootstrap preserves the already-published Dec 2 UTC transition.
export function websiteSeasonNumber(state, day = new Date().toISOString().slice(0, 10)) {
  if (state.schemaVersion !== 1 || !Number.isInteger(state.currentSeason) || state.currentSeason < 1)
    throw new Error('Invalid website season state');
  const bootstrap = state.bootstrap;
  if (bootstrap !== null && (state.currentSeason !== 115 || bootstrap.previousSeason !== 114 || bootstrap.effectiveOn !== '2026-12-02'))
    throw new Error('Invalid one-time website season bootstrap');
  return bootstrap && day < bootstrap.effectiveOn ? bootstrap.previousSeason : state.currentSeason;
}
export function websiteSeason(seasons, state, day) {
  const number = websiteSeasonNumber(state, day);
  const matches = seasons.filter(s => s.season === number && s.status === 'Ready');
  if (matches.length !== 1 || !matches[0].startDate) throw new Error(`No verified Ready website guide for S${number}`);
  return matches[0];
}
