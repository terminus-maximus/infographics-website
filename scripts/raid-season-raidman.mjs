import { createReplayHeroOrder } from '../src/lib/replayHeroOrder.ts';
import { TIERS } from '../src/lib/raidSeasonGuide.mjs';

// Raidman exports are source metadata, never synthetic reviewed YouTube rows.
export function seasonRaidman(rows, master, archetypes) {
  const order = createReplayHeroOrder(master);
  const ids = new Set();
  const replays = [];
  const excluded = { unclassified: 0, incomplete: 0 };
  for (const r of rows) {
    const videoId = `raidman:${r.source_id}`;
    const url = `https://tacticus-raidman.com/public/replays/${r.source_id}`;
    if (r.source !== 'raidman' || r.review_status !== 'SOURCE_REPLAY' ||
        !/^[a-f0-9]{64}$/.test(r.source_id) || r.replay_id !== videoId || r.replay_url !== url ||
        ids.has(videoId)) throw new Error(`Invalid or duplicate Raidman identity: ${videoId}`);
    ids.add(videoId);
    const archetype = r.team_archetype;
    if (archetype === 'Unclassified') { excluded.unclassified++; continue; }
    if (!Object.hasOwn(archetypes, archetype)) throw new Error(`Unknown Raidman archetype: ${archetype}`);
    const slots = [r.hero_1, r.hero_2, r.hero_3, r.hero_4, r.hero_5];
    if (!TIERS.includes(r.tier_final) || !r.boss_final || !r.map || !r.creator ||
        !Number.isSafeInteger(r.damage_final) || r.damage_final <= 0 || !r.MoW ||
        !Number.isFinite(Date.parse(r.recorded_at)) || slots.some(h => !h?.trim()) || new Set(slots).size !== 5) {
      excluded.incomplete++;
      continue;
    }
    const { heroes } = order(slots, archetype);
    replays.push({ source: 'raidman', videoId, url, boss: r.boss_final, tier: r.tier_final,
      map: r.map, archetype, damage: r.damage_final, heroes, mow: r.MoW,
      teamText: [...heroes, r.MoW].join(', '), teamKey: [...heroes].sort().join('|'),
      creator: r.creator, publishedAt: r.recorded_at });
  }
  return { replays, excluded };
}
