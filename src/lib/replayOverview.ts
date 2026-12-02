import type { ReplayLibraryReplay } from './replayLibrary';
export function replayOverview(replays: ReplayLibraryReplay[]) {
  const latest = [...replays].sort((a,b) => b.publishedAtTimestamp-a.publishedAtTimestamp || a.id.localeCompare(b.id));
  const bosses = [...new Set(replays.map(r => r.boss))].sort();
  return { total: replays.length, youtube: replays.filter(r => r.source !== 'raidman').length, raidman: replays.filter(r => r.source === 'raidman').length,
    bosses: bosses.map(boss => ({ boss, name: replays.find(r => r.boss === boss)!.bossLongName || boss, count: replays.filter(r => r.boss === boss).length })),
    uniqueMaps: new Set(replays.map(r => r.map).filter(map => map && map !== 'Unmapped')).size,
    latest: latest[0] || null };
}
