import type { SeasonRecommendation } from './raidSeasonGuideTypes';
import type { ReplayLibraryData } from './replayLibrary';

// A single map and repeated tiers are the public Replay Library query format.
// Multiple source maps deliberately open all maps for the selected tiers.
export function seasonReplayQuery(boss: string, rec: SeasonRecommendation) {
  const params = new URLSearchParams({ boss, team: rec.archetype });
  if (rec.maps.length === 1) params.set('map', rec.maps[0]);
  rec.tiers.forEach(tier => params.append('tier', tier));
  return params;
}

export function seasonReplayLinks(boss: string, rec: SeasonRecommendation, library: ReplayLibraryData) {
  const params = seasonReplayQuery(boss, rec);
  const board = params.get('map');
  const map = library.mapsByBoss[boss]?.find(name => name.replaceAll(' ', '_') === board?.replaceAll(' ', '_')) ?? board;
  if (map) params.set('map', map);
  // The guide sample is frozen. Use the same current, combined catalog the
  // destination renders, including Raidman and runs added after the snapshot.
  const matches = library.replays.filter(row =>
    row.boss === boss && row.team === rec.archetype &&
    (!map || row.map === map) && rec.tiers.includes(row.tier)
  );
  if (!matches.length) return [];

  // Avoid links whose filters the library would discard on arrival.
  if (!library.bosses.some(b => b.value === boss) || !library.teams.includes(rec.archetype) ||
      (map && !library.mapsByBoss[boss]?.includes(map))) {
    throw new Error(`Unsupported season replay filter for ${boss} / ${rec.archetype} / ${map}`);
  }

  const link = (count: number, sameHeroes: boolean) => ({
    count, sameHeroes, href: `/replay-library/?${params}#replay-results-heading`
  });
  const links = [link(matches.length, false)];
  const five = matches.filter(row => rec.team.heroes.every(hero => row.heroes.includes(hero)));
  // Offer a narrower view only if it reveals additional runs and changes the results.
  const featured = new Set(rec.examples.map(example => example.videoId));
  if (five.length < matches.length && five.some(row => !featured.has(row.source === 'raidman' ? row.id : row.videoId))) {
    rec.team.heroes.forEach(hero => params.append('hero', hero));
    links.unshift(link(five.length, true));
  }
  return links;
}
