import type { ReplayLibraryReplay } from './replayLibrary';

type Reference = {
  boss_clean: string; meta_choice: string; replay_id?: string; video_id: string; evidence_role: string;
};
type Example = ReplayLibraryReplay & { supplemental: boolean };
const limit = 10;

/** The YouTube export has no time zone. Use its calendar day and time as
 * written, just as the production UTC build does. Raidman includes an offset. */
export function raidExampleTimestamp(run: Pick<ReplayLibraryReplay, 'publishedAt' | 'publishedAtTimestamp' | 'source'>) {
  if (run.source === 'youtube' && /^\d{1,2}\/\d{1,2}\/\d{4} \d{1,2}:\d{2} [AP]M$/.test(run.publishedAt)) {
    return Date.parse(run.publishedAt + ' UTC');
  }
  return run.publishedAtTimestamp;
}

/** Use the same curated examples wherever a Boss Meta pick appears. Exact map
 * comparisons and unranked lineups draw only from their own recorded fights. */
export function createRaidReplayExamples(library: readonly ReplayLibraryReplay[], references: readonly Reference[]) {
  const byId = new Map(library.map(r => [r.id, r]));
  const groups = new Map<string, Example[]>();
  for (const ref of references) {
    const key = ref.boss_clean + '|' + ref.meta_choice;
    const id = ref.replay_id || 'youtube:' + ref.video_id;
    const replay = byId.get(id);
    if (!replay || replay.boss !== ref.boss_clean) {
      console.warn(`Boss Meta: missing or mismatched replay "${id}" in ${key}.`);
      continue;
    }
    const group = groups.get(key) ?? [];
    if (group.some(r => r.id === id)) {
      console.warn(`Boss Meta: skipping duplicate replay "${id}" in ${key}.`);
      continue;
    }
    group.push({ ...replay, supplemental: ref.evidence_role === 'supplemental' });
    groups.set(key, group);
  }

  for (const [key, group] of groups) {
    if (group.length > limit) console.warn(`Boss Meta: ${key} has ${group.length} replay rows, only the first ${limit} will render.`);
  }
  return {
    keys: [...groups.keys()],
    forBoss(boss: string, role: 'META' | 'ALTERNATE') {
      return (groups.get(boss + '|' + role) ?? []).slice(0, limit);
    },
    forLineup(runs: readonly { id: string }[]): Example[] {
      return runs.map(({id}) => {
        const replay = byId.get(id);
        if (!replay) throw new Error('Missing lineup replay ' + id);
        return replay;
      }).sort((a,b) => b.damage - a.damage || a.id.localeCompare(b.id))
        .slice(0, limit).map(r => ({ ...r, supplemental:false }));
    },
  };
}
