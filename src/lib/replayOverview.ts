import type { ReplayLibraryReplay } from './replayLibrary';
export function replayOverview(replays: ReplayLibraryReplay[]) {
  const latest = [...replays].sort((a,b) => b.publishedAtTimestamp-a.publishedAtTimestamp || a.id.localeCompare(b.id));
  const bosses = [...new Set(replays.map(r => r.boss))].sort();
  const examples = bosses.map(boss => latest.find(r => r.boss === boss && r.heroes.length === 5) || latest.find(r => r.boss === boss)!).filter(Boolean);
  return { total: replays.length, youtube: replays.filter(r => r.source !== 'raidman').length, raidman: replays.filter(r => r.source === 'raidman').length,
    bosses: bosses.map(boss => ({ boss, name: replays.find(r => r.boss === boss)!.bossLongName || boss, count: replays.filter(r => r.boss === boss).length })),
    latest: latest[0] || null, examples };
}
