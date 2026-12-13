// Build-time destinations. The browser only receives labels, links and search aliases.
import { existsSync, readFileSync } from 'node:fs';
import bossRows from '../data/replay-library/bosses.json' with { type: 'json' };
import { TIERS } from './raidSeasonGuide.mjs';
import type { GuideEntry } from './guideSearch';

export function rankingDestination(ranked: readonly unknown[]) {
  return ranked.length ? '/heroes/top-10/#rankings' : '/heroes/';
}

export function bossDestination(key: string, filters?: readonly { value: string }[]) {
  const row = bossRows.find((entry) => entry.Boss === key);
  if (!row || (filters && !filters.some((filter) => filter.value === key))) {
    throw new Error('No Replay Library boss mapping for ' + key);
  }
  const id = row.Boss.toLowerCase().replaceAll(' ', '-');
  return {
    id,
    teamsHref: '/guild-raid/boss-meta/#' + id,
    replayHref: '/replay-library/?' + new URLSearchParams({ boss: row.Boss }) + '#replay-results-heading',
  };
}

interface Season {
  season: number;
  status: string;
  slots: { tier: string; boss: string }[];
}

export function currentBossGuide(number: string, paths: string[]): Season | undefined {
  const file = 'src/data/guild-raid/s' + number + '-guide.json';
  if (!paths.includes('/guild-raid/s' + number + '/') || !existsSync(file)) return;
  const guide: Season = JSON.parse(readFileSync(file, 'utf8'));
  if (guide.status === 'Ready' && String(guide.season) === number) return guide;
}

export function bossSearchEntries(guide?: Season): GuideEntry[] {
  const entries: GuideEntry[] = [];
  for (const row of bossRows) {
    const key = row.Boss;
    const { teamsHref, replayHref } = bossDestination(key);
    const aliases = [
      key,
      // The season guide also labels Lion as “The Lion”.
      key === 'Lion' ? 'The Lion' : '',
      row['Long Name'],
      row['Common Abbreviations'],
      row['Common Misspellings / Variants'],
    ]
      .flatMap((field) => field?.split(',') ?? [])
      .map((alias) => alias.trim())
      .filter(Boolean);
    const tags = [...new Set(aliases)].join('|');
    entries.push([key + ' teams', teamsHref, tags, 'boss_teams']);
    entries.push([key + ' replays', replayHref, tags, 'boss_replays']);
    if (!guide) continue;

    // SeasonBoss anchors use the tier. Link once to the highest encounter and show all of its tiers.
    const tiers = TIERS.filter((tier) =>
      guide.slots.some((slot) => slot.boss === key && slot.tier === tier),
    ).reverse();
    if (!tiers.length) continue;
    entries.push([
      key + ' · Season ' + guide.season + ' · ' + tiers.join(', '),
      '/guild-raid/s' + guide.season + '/#boss-' + tiers[0].toLowerCase(),
      tags,
      'raid_season',
    ]);
  }
  return entries;
}
