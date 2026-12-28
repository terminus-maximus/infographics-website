import { createReplayHeroOrder, replayHeroSlots } from './replayHeroOrder.ts';

type ReplayDamageInput = string | number | null | undefined;

type ReplayRecord = {
  source?: string;
  replay_id?: string;
  source_id?: string;
  replay_url?: string;
  recorded_at?: string;
  source_libraries?: string[];
  creator?: string;
  video_id?: string;
  video_url?: string;
  tier_final?: string;
  boss_final?: string;
  damage_guess?: ReplayDamageInput;
  damage_final?: ReplayDamageInput;
  published_at?: string;
  review_status?: string;
  agent_review?: string;
  map?: string | null;
  team_archetype?: string;
  hero_1?: string | null;
  hero_2?: string | null;
  hero_3?: string | null;
  hero_4?: string | null;
  hero_5?: string | null;
  MoW?: string | null;
};

type BossRecord = {
  Boss: string;
  "Long Name"?: string;
};

type CharacterRecord = {
  hero_name: string;
  [teamArchetype: string]: string | null;
};

type MapRecord = {
  boss_name: string;
  map_name: string;
};

type TeamTemplateRecord = {
  team_archetype: string;
  [key: string]: string;
};

export type ReplayLibraryReplay = {
  id: string;
  source?: "youtube" | "raidman";
  sourceLabel?: string;
  sourceLibraries?: string[];
  dateBasis?: string;
  videoId: string;
  boss: string;
  bossLongName: string;
  team: string;
  map: string;
  tier: string;
  damage: number;
  damageLabel: string;
  heroes: string[];
  mow: string;
  creator: string;
  videoUrl: string;
  publishedAt: string;
  publishedAtLabel: string;
  publishedAtTimestamp: number;
};

export type ReplayLibraryData = {
  replays: ReplayLibraryReplay[];
  archivedReplayCount: number;
  bosses: { value: string; label: string }[];
  mapsByBoss: Record<string, string[]>;
  teams: string[];
  tiers: string[];
  heroesByTeam: Record<string, string[]>;
};

export function parseReplayDamage(value: ReplayDamageInput, fallback?: ReplayDamageInput): number {
  const parse = (input: ReplayDamageInput): number => {
    if (input === null || input === undefined) return 0;
    // Both export columns can contain comma-formatted text. Convert the fallback
    // too, so sorting and damage labels always receive a finite positive number.
    const text = typeof input === "string" ? input.replace(/[,\s]/g, "") : String(input);
    if (!/^\d+(?:\.\d+)?$/.test(text)) return 0;
    const parsed = Number(text);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  };
  return parse(value) || parse(fallback);
}

export function formatReplayDamage(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${Math.floor(value / 1_000)}K`;
  return String(value);
}

export function parseReplayPublishedAt(value: string | undefined) {
  if (!value) return 0;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export function formatReplayPublishedAt(value: string | undefined) {
  const timestamp = parseReplayPublishedAt(value);
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return `${date.toLocaleString("en-US", { month: "short" })} ${date.getDate()}`;
}

export function getReplayIconPath(type: "bosses" | "heroes" | "mow" | "maps" | "tier", value: string) {
  const normalizedValue = type === "bosses" || type === "maps" ? value.replaceAll(" ", "_") : value;
  return `/images/replay-library/${type}/${normalizedValue}.webp`;
}

export function createReplayLibraryData(
  replayRows: ReplayRecord[],
  bossRows: BossRecord[],
  characterRows: CharacterRecord[],
  mapRows: MapRecord[],
  _teamTemplateRows: TeamTemplateRecord[],
  orderHeroes = createReplayHeroOrder(replayRows)
): ReplayLibraryData {
  const bossLongNames = Object.fromEntries(
    bossRows.map((boss) => [boss.Boss, boss["Long Name"] || boss.Boss])
  );

  const directoryNames = new Map(mapRows.map(row => [row.map_name.replaceAll(' ', '_'), row.map_name]));
  const replays = replayRows
    .filter((replay) => replay.source === "raidman"
      ? replay.review_status === "SOURCE_REPLAY" && /^[a-f0-9]{64}$/.test(replay.source_id || "")
      : replay.review_status === "VALID_REPLAY")
    .map((replay, index) => {
      const damage = parseReplayDamage(replay.damage_final, replay.damage_guess);
      const source = replay.source === "raidman" ? "raidman" as const : "youtube" as const;
      const publishedAt = (source === "raidman" ? replay.recorded_at : replay.published_at) || "";
      const videoId = source === "youtube" ? replay.video_id || extractYouTubeVideoId(replay.video_url || "") || "" : "";
      const heroes = orderHeroes(replayHeroSlots(replay), replay.team_archetype).heroes;

      return {
        id: source === "raidman" ? `raidman:${replay.source_id}` : videoId ? `youtube:${videoId}` : `${replay.video_url || "replay"}-${index}`,
        source,
        sourceLabel: source === "raidman" ? "Raidman" : "YouTube",
        sourceLibraries: source === "raidman" ? replay.source_libraries || [] : [],
        dateBasis: source === "raidman" ? "Battle recorded" : "Video uploaded",
        videoId,
        boss: replay.boss_final || "Unknown",
        bossLongName: bossLongNames[replay.boss_final || ""] || replay.boss_final || "Unknown",
        team: replay.team_archetype || "Unknown",
        map: replay.map ? directoryNames.get(replay.map.replaceAll(" ", "_")) ?? replay.map : "Unmapped",
        tier: replay.tier_final || "",
        damage,
        damageLabel: formatReplayDamage(damage),
        heroes,
        mow: replay.MoW || "",
        creator: replay.creator || "Unknown",
        videoUrl: source === "raidman" ? `https://tacticus-raidman.com/public/replays/${replay.source_id}` : replay.video_url || "#",
        publishedAt,
        publishedAtLabel: formatReplayPublishedAt(publishedAt),
        publishedAtTimestamp: parseReplayPublishedAt(publishedAt)
      };
    })
    .filter((replay) => replay.boss !== "Unknown" && replay.damage > 0 && replay.videoUrl !== "#")
    .sort((a, b) => b.damage - a.damage);

  const replayBosses = new Set(replays.map((replay) => replay.boss));
  const bosses = bossRows
    .filter((boss) => replayBosses.has(boss.Boss))
    .map((boss) => ({
      value: boss.Boss,
      label: boss.Boss
    }))
    .sort((a, b) => a.value.localeCompare(b.value));

  const mapsByBoss = mapRows.reduce<Record<string, string[]>>((maps, map) => {
    if (!replayBosses.has(map.boss_name)) return maps;
    maps[map.boss_name] ||= [];
    maps[map.boss_name].push(map.map_name);
    return maps;
  }, {});

  Object.keys(mapsByBoss).forEach((boss) => {
    mapsByBoss[boss] = [...new Set(mapsByBoss[boss])].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  });

  const teams = [...new Set(replays.map((replay) => replay.team))]
    .sort((a, b) => a.localeCompare(b));

  const tierOrder = ["M3", "M2", "M1", "L5", "L4", "L3", "L2", "L1", "E5", "E4", "E3", "E2", "E1", "R5", "R4", "R3", "R2", "R1"];
  const tiers = [...new Set(replays.map(replay => replay.tier).filter(Boolean))].sort((a,b) => {
    const rank = (tier: string) => tierOrder.includes(tier) ? tierOrder.indexOf(tier) : 100;
    return rank(a)-rank(b) || a.localeCompare(b);
  });

  const heroesByTeam = Object.fromEntries(
    teams.map((team) => [
      team,
      [...new Set([...characterRows
        .filter((character) => character[team] === "X")
        .map((character) => character.hero_name), ...replays.filter(replay => replay.team === team).flatMap(replay => replay.heroes)])]
        .sort((a, b) => a.localeCompare(b))
    ])
  );

  return {
    replays,
    archivedReplayCount: replays.length,
    bosses,
    mapsByBoss,
    teams,
    tiers,
    heroesByTeam
  };
}

export function extractYouTubeVideoId(url: string) {
  if (!url) return "";
  const watchMatch = url.match(/[?&]v=([^&]+)/);
  if (watchMatch?.[1]) return watchMatch[1];
  const shortMatch = url.match(/youtu\.be\/([^?&/]+)/);
  return shortMatch?.[1] || "";
}
