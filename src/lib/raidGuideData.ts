import { existsSync, readFileSync } from 'node:fs';
import scoring from '../data/BossMeta_Scoring.json';
import { currentGuildRaidSeasonNumber } from '../data/guildRaid';
import { nextGuildRaidSeason } from '../data/nextGuildRaidSeason';
import { replayLibraryData } from './replayLibraryData';
import replayMap from '../data/BossMeta_WebsiteReplayMap.json';
import { createRaidReplayExamples } from './raidReplayExamples';
import { replayHeroGuide, replayMachineGuide } from './replayUnitLabels';
import { formatInfographicDate } from './infographicDates';
import { tactics } from '../data/raidTeamTactics';
import { buildGuides, rankFlex, teamCores, teamNames, mapKey, mapNumber, fightKey, bossLabel } from './raidTeams';
import type { GuideRow, SeasonSlot, TeamName } from './raidTeams';
import type { RosterRow } from './raidRoster';

export const raidExamples = createRaidReplayExamples(replayLibraryData.replays, replayMap);
export const raidRows = buildGuides(scoring, replayLibraryData.replays.map(r => {
  if (!r.source) throw new Error('Missing replay attribution ' + r.id);
  return { ...r, source: r.source };
}));
export const through = formatInfographicDate(scoring.anchor);
export const days = scoring.policy.evidence_window_days;
export const hero = (token: string) => {
  const h = replayHeroGuide(token, false);
  return { ...h, name: token === 'Boss' ? 'Boss Gulgortz' : h.name.replaceAll("'", '’') };
};
export const machine = (token: string) => {
  const m = replayMachineGuide(token);
  return { ...m, name: m.name.replaceAll("'", '’') };
};
export const unitName = (key: string) => key.startsWith('m:') ? machine(key.slice(2)).name : hero(key).name;
export const damage = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 });
export const compact = (value: number) => value >= 1e6 ? (value / 1e6).toFixed(3) + 'M' : Math.round(value / 1000) + 'k';
export const showPercent = (value: number) => Number(value.toFixed(1)) + '%';
export const lineupName = (heroes: string[], mow: string) => heroes.map(t => hero(t).name).join(', ') + ' · ' + machine(mow).name;
export const seasonChoices = [currentGuildRaidSeasonNumber, ...(nextGuildRaidSeason.fullGuideHref ? [String(nextGuildRaidSeason.seasonNumber)] : [])]
  .flatMap(number => {
    const file = 'src/data/guild-raid/s' + number + '-guide.json';
    if (!existsSync(file)) return [];
    const s: {status: string; season: number; slots: (SeasonSlot & {loop: boolean})[]} = JSON.parse(readFileSync(file, 'utf8'));
    if (s.status !== 'Ready' || String(s.season) !== number) return [];
    return [{ number, href: '/guild-raid/s' + number + '/', slots: s.slots.filter(t => t.loop) }];
  });
export const rosterData = (rows: GuideRow[]): RosterRow[] => rows.filter(r => !r.historical).map(r => {
  const seasons: RosterRow['seasons'] = {};
  for (const s of seasonChoices) {
    const slot = s.slots.find(t => t.boss === r.boss && (!r.comparison ||
      (r.comparison.tier === t.tier && r.comparison.map === mapKey(t.map))));
    if (!slot) continue;
    const exactRuns = r.runs.filter(run => fightKey(slot) === fightKey(run));
    seasons[s.number] = {
      fight: slot.tier + ' · map ' + mapNumber(slot.map),
      exact: exactRuns.length, example: exactRuns[Math.floor(exactRuns.length / 2)]?.videoUrl,
      href: s.href + '#boss-' + slot.tier.toLowerCase()
    };
  }
  return { id: r.anchor, boss: bossLabel(r.boss), limited: !!r.comparison, needs: [...r.flex, 'm:' + r.machine], seasons };
});
export function libraryLink(row: GuideRow) {
  const q = new URLSearchParams({ boss: row.boss, team: row.team });
  if (row.comparison) {
    q.set('tier', row.comparison.tier);
    const map = replayLibraryData.mapsByBoss[row.boss]?.find(name => mapKey(name) === row.comparison?.map);
    if (!map) throw new Error('Missing map filter ' + row.comparison.map);
    q.set('map', map);
  }
  for (const token of row.heroes) q.append('hero', token);
  const from = new Date(scoring.anchor + 'T00:00:00Z');
  from.setUTCDate(from.getUTCDate() - row.days);
  q.set('minDate', from.toISOString().slice(0, 10));
  return '/replay-library/?' + q.toString() + '#replay-results-heading';
}
export function guideCount(team: TeamName) {
  const rows = raidRows.filter(r => r.team === team && !r.historical);
  const general = new Set(rows.filter(r => !r.comparison).map(r => r.boss));
  const scoped = new Set(rows.filter(r => r.comparison && !general.has(r.boss)).map(r => r.boss));
  return { general, scoped, nMeta: rows.filter(r => r.role === 'META').length,
    nAlt: rows.filter(r => r.role === 'ALTERNATE').length, nViable: rows.filter(r => r.comparison).length };
}
export const flexPicks = (team: TeamName) => rankFlex(team, raidRows, tactics[team].priority);
export const teamSummary = teamNames.map(team => ({ team, core: teamCores[team], ...guideCount(team), first: flexPicks(team)[0] }));
