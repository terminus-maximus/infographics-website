import index from "../data/campaigns/battles.json" with { type: "json" };
import review from "../data/campaigns/review.json" with { type: "json" };
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import characterRankEnergySource from "../data/campaigns/character_rank_energy.json" with { type: "json" };
import replaySource from "../data/campaigns/indomitus.json" with { type: "json" };
import indomitusMirrorReplaySource from "../data/campaigns/indomitus-mirror.json" with { type: "json" };
import fallOfCadiaReplaySource from "../data/campaigns/fall-of-cadia.json" with { type: "json" };
import fallOfCadiaMirrorReplaySource from "../data/campaigns/fall-of-cadia-mirror.json" with { type: "json" };
import octariusReplaySource from "../data/campaigns/octarius.json" with { type: "json" };
import octariusMirrorReplaySource from "../data/campaigns/octarius-mirror.json" with { type: "json" };
import saimHannReplaySource from "../data/campaigns/saim-hann.json" with { type: "json" };
import saimHannMirrorReplaySource from "../data/campaigns/saim-hann-mirror.json" with { type: "json" };

export interface CharacterReference {
  id: string;
  name: string;
  shortName: string;
  portrait: string;
}

export interface RankReference {
  id: string;
  name: string;
  sort: number;
  badge: string;
}

export interface CampaignVideo {
  title: string;
  creator: string;
  url: string;
}

export interface CampaignEvidence {
  videoId: string;
  roster: Array<{
    characterId: string;
    rankId: string;
    role?: "required" | "optional";
  }>;
  timestamp?: string;
  timestampSeconds?: number;
  notes?: string;
}

export interface CampaignStage {
  number: number;
  evidence: CampaignEvidence[];
}

export interface CampaignMode {
  id: "normal" | "elite" | string;
  name: string;
  stages: CampaignStage[];
}

export interface CampaignGuideData {
  id: string;
  name: string;
  updatedAt: string;
  featuredImage?: string;
  modes: CampaignMode[];
  videos: Record<string, CampaignVideo>;
}

export interface CharacterRankEnergy {
  scheduledEnergy: number;
  expectedEnergy: number;
  complete: boolean;
}

const MODE_LIMITS: Record<string, { minimumStage: number; maximumStage: number }> = {
  normal: { minimumStage: 1, maximumStage: 75 },
  elite: { minimumStage: 1, maximumStage: 40 },
};

const REQUIRED_CHARACTER_ALIASES: Record<string, string> = {
  varro: "ultraTigurius",
  certus: "ultraEliminatorSgt",
  bellator: "ultraInceptorSgt",
};

function requireObject(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function requireString(value: unknown, label: string) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${label} must be a non-empty string.`);
  return value.trim();
}

function requireInteger(value: unknown, label: string) {
  if (!Number.isInteger(value)) throw new Error(`${label} must be an integer.`);
  return Number(value);
}

function requireNumber(value: unknown, label: string) {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
  return value;
}

function validatePublicAsset(assetPath: string, label: string) {
  const filePath = resolve(process.cwd(), "public", assetPath.replace(/^\//, ""));
  if (!existsSync(filePath)) throw new Error(`${label} asset is missing: ${assetPath}`);
}

function validateYouTubeUrl(videoId: string, videoUrl: string) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) throw new Error(`Invalid YouTube video ID "${videoId}".`);
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(videoUrl);
  } catch {
    throw new Error(`Invalid YouTube URL "${videoUrl}".`);
  }
  if (
    parsedUrl.protocol !== "https:" || parsedUrl.pathname !== "/watch" ||
    !["youtube.com", "www.youtube.com", "m.youtube.com"].includes(parsedUrl.hostname) ||
    parsedUrl.searchParams.get("v") !== videoId
  ) {
    throw new Error(`YouTube URL does not match video ID "${videoId}": ${videoUrl}`);
  }
}

function loadCharacterReferences(source: unknown) {
  const sourceObject = requireObject(source, "Character reference source");
  const characters = requireObject(sourceObject.characters, "Character references");
  const aliases = requireObject(sourceObject.aliases, "Character aliases");
  const references: Record<string, CharacterReference> = {};
  const aliasMap = new Map<string, string>();

  Object.entries(characters).forEach(([id, value]) => {
    const character = requireObject(value, `Character "${id}"`);
    const portraitFile = requireString(character.portrait, `Character "${id}" portrait`);
    const portrait = `/images/heroes/${portraitFile}`;
    validatePublicAsset(portrait, `Character "${id}" portrait`);
    references[id] = {
      id,
      name: requireString(character.name, `Character "${id}" name`),
      shortName: requireString(character.shortName, `Character "${id}" shortName`),
      portrait,
    };
  });

  Object.entries(aliases).forEach(([alias, value]) => {
    const id = requireString(value, `Character alias "${alias}"`);
    if (alias !== alias.toLocaleLowerCase("en-US")) throw new Error(`Character alias "${alias}" must be lowercase.`);
    if (!references[id]) throw new Error(`Character alias "${alias}" references missing character "${id}".`);
    aliasMap.set(alias, id);
  });
  Object.entries(REQUIRED_CHARACTER_ALIASES).forEach(([alias, id]) => {
    if (!references[id]) throw new Error(`Required character alias "${alias}" references missing character "${id}".`);
    aliasMap.set(alias, id);
  });

  return { references, aliasMap, sourceCount: Object.keys(characters).length, aliasCount: aliasMap.size };
}

function loadRankReferences(source: unknown) {
  const sourceObject = requireObject(source, "Rank reference source");
  const ranks = requireObject(sourceObject.ranks, "Rank references");
  const aliases = requireObject(sourceObject.aliases, "Rank aliases");
  const references: Record<string, RankReference> = {};
  const aliasMap = new Map<string, string>();
  const sortOrders = new Set<number>();

  Object.entries(ranks).forEach(([id, value]) => {
    const rank = requireObject(value, `Rank "${id}"`);
    const sort = requireInteger(rank.sort, `Rank "${id}" sort`);
    if (sort < 1 || sortOrders.has(sort)) throw new Error(`Rank "${id}" has invalid or duplicate sort value "${sort}".`);
    sortOrders.add(sort);
    const badgeFile = requireString(rank.badge, `Rank "${id}" badge`);
    const badge = `/images/ranks/${badgeFile}`;
    validatePublicAsset(badge, `Rank "${id}" badge`);
    references[id] = { id, name: requireString(rank.name, `Rank "${id}" name`), sort, badge };
  });

  Object.entries(aliases).forEach(([alias, value]) => {
    const id = requireString(value, `Rank alias "${alias}"`);
    if (alias !== alias.toLocaleLowerCase("en-US")) throw new Error(`Rank alias "${alias}" must be lowercase.`);
    if (!references[id]) throw new Error(`Rank alias "${alias}" references missing rank "${id}".`);
    aliasMap.set(alias, id);
  });

  return { references, aliasMap, sourceCount: Object.keys(ranks).length, aliasCount: aliasMap.size };
}

// These two files also serve unrelated Astro pages that use Vite's implicit
// JSON imports. Read their bytes once on the server so the same validators
// can run under Node without changing how those other pages import them.
function readReference(file: "characters.json" | "ranks.json"): unknown {
  return JSON.parse(readFileSync(resolve(process.cwd(), "src/data/campaigns", file), "utf8"));
}
const characterData = loadCharacterReferences(readReference("characters.json"));
const rankData = loadRankReferences(readReference("ranks.json"));

export const characterReferences = characterData.references;
export const rankReferences = rankData.references;

function loadCharacterRankEnergy(source: unknown) {
  const sourceObject = requireObject(source, "Character rank energy source");
  const version = requireInteger(sourceObject.version, "Character rank energy version");
  const generatedDate = requireString(sourceObject.generatedDate, "Character rank energy generatedDate");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(generatedDate)) {
    throw new Error(`Character rank energy generatedDate must use YYYY-MM-DD.`);
  }
  const sourceMetadata = requireObject(sourceObject.source, "Character rank energy metadata");
  const startRankId = requireString(sourceMetadata.startRankId, "Character rank energy startRankId");
  if (!rankReferences[startRankId]) throw new Error(`Character rank energy has unknown start rank "${startRankId}".`);
  if (!Array.isArray(sourceMetadata.targetRankIds)) {
    throw new Error(`Character rank energy targetRankIds must be an array.`);
  }
  const targetRankIds = sourceMetadata.targetRankIds.map((value, index) => {
    const rankId = requireString(value, `Character rank energy target rank ${index + 1}`);
    if (!rankReferences[rankId]) throw new Error(`Character rank energy has unknown target rank "${rankId}".`);
    return rankId;
  });
  const rawCharacters = requireObject(sourceObject.characters, "Character rank energy characters");
  const energyCharacterIds = Object.keys(rawCharacters);
  const missingCharacterIds = Object.keys(characterReferences).filter((characterId) => !rawCharacters[characterId]);
  const extraCharacterIds = energyCharacterIds.filter((characterId) => !characterReferences[characterId]);
  if (missingCharacterIds.length || extraCharacterIds.length) {
    throw new Error(
      `Character rank energy coverage mismatch. Missing: ${missingCharacterIds.join(", ") || "none"}; extra: ${extraCharacterIds.join(", ") || "none"}.`,
    );
  }

  const references: Record<string, Record<string, CharacterRankEnergy>> = {};
  energyCharacterIds.forEach((characterId) => {
    const character = requireObject(rawCharacters[characterId], `Character rank energy "${characterId}"`);
    const rawRanks = requireObject(character.ranks, `Character rank energy "${characterId}" ranks`);
    references[characterId] = {};
    targetRankIds.forEach((rankId) => {
      const rawEnergy = requireObject(rawRanks[rankId], `Character rank energy "${characterId}" ${rankId}`);
      const scheduledEnergy = requireInteger(
        rawEnergy.scheduledEnergy,
        `Character rank energy "${characterId}" ${rankId} scheduledEnergy`,
      );
      const expectedEnergy = requireNumber(
        rawEnergy.expectedEnergy,
        `Character rank energy "${characterId}" ${rankId} expectedEnergy`,
      );
      if (scheduledEnergy < 0 || expectedEnergy < 0) {
        throw new Error(`Character rank energy "${characterId}" ${rankId} cannot be negative.`);
      }
      if (typeof rawEnergy.complete !== "boolean") {
        throw new Error(`Character rank energy "${characterId}" ${rankId} complete must be boolean.`);
      }
      references[characterId][rankId] = { scheduledEnergy, expectedEnergy, complete: rawEnergy.complete };
    });
  });

  return { references, version, generatedDate, startRankId, characterCount: energyCharacterIds.length };
}

const characterRankEnergyData = loadCharacterRankEnergy(characterRankEnergySource);
export const characterRankEnergyReferences = characterRankEnergyData.references;

export function getCharacterScheduledEnergy(characterId: string, rankId: string) {
  if (rankId === characterRankEnergyData.startRankId) return 0;
  const energy = characterRankEnergyReferences[characterId]?.[rankId];
  if (!energy) throw new Error(`Missing scheduled energy for "${characterId}" at "${rankId}".`);
  if (!energy.complete) throw new Error(`Scheduled energy for "${characterId}" at "${rankId}" is incomplete.`);
  return energy.scheduledEnergy;
}

export function getTeamScheduledEnergy(roster: CampaignEvidence["roster"]) {
  return roster.reduce(
    (total, { characterId, rankId }) => total + getCharacterScheduledEnergy(characterId, rankId),
    0,
  );
}

// A conservative 0:00 opens the source video without asserting where the successful attempt began.
export function replayCue(clear: Pick<CampaignEvidence, "timestamp" | "timestampSeconds">) {
  return clear.timestamp && clear.timestampSeconds != null && clear.timestampSeconds > 0
    ? `Watch from ${clear.timestamp}`
    : "From video start · Exact battle start unknown";
}

function parseTimestamp(timestamp: string) {
  const parts = timestamp.split(":");
  if (![2, 3].includes(parts.length) || parts.some((part) => !/^\d+$/.test(part))) return null;
  const values = parts.map(Number);
  if (values.slice(1).some((value) => value > 59)) return null;
  return values.length === 2 ? values[0] * 60 + values[1] : values[0] * 3600 + values[1] * 60 + values[2];
}

export function validateCampaignGuide(source: unknown): CampaignGuideData {
  const sourceObject = requireObject(source, "Campaign source");
  const id = requireString(sourceObject.id, "Campaign id");
  const name = requireString(sourceObject.name, "Campaign name");
  const updatedAt = requireString(sourceObject.updatedAt, "Campaign updatedAt");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(updatedAt)) throw new Error(`Campaign updatedAt must use YYYY-MM-DD.`);

  const rawVideos = requireObject(sourceObject.videos, "Campaign videos");
  const videos: Record<string, CampaignVideo> = {};
  Object.entries(rawVideos).forEach(([videoId, value]) => {
    const video = requireObject(value, `Video "${videoId}"`);
    const url = requireString(video.url, `Video "${videoId}" URL`);
    validateYouTubeUrl(videoId, url);
    videos[videoId] = {
      title: requireString(video.title, `Video "${videoId}" title`),
      creator: requireString(video.creator, `Video "${videoId}" creator`),
      url,
    };
  });

  if (!Array.isArray(sourceObject.modes)) throw new Error(`Campaign modes must be an array.`);
  const seenModes = new Set<string>();
  const seenObservations = new Set<string>();
  const referencedVideoIds = new Set<string>();
  const modes = sourceObject.modes.map((modeValue, modeIndex): CampaignMode => {
    const mode = requireObject(modeValue, `Campaign mode ${modeIndex + 1}`);
    const modeId = requireString(mode.id, `Campaign mode ${modeIndex + 1} id`);
    if (seenModes.has(modeId)) throw new Error(`Duplicate campaign mode "${modeId}".`);
    seenModes.add(modeId);
    const limits = MODE_LIMITS[modeId];
    if (!limits) throw new Error(`Unsupported campaign mode "${modeId}".`);
    if (!Array.isArray(mode.stages) || !mode.stages.length) throw new Error(`Campaign mode "${modeId}" has no stages.`);

    const seenStages = new Set<number>();
    const stages = mode.stages.map((stageValue, stageIndex): CampaignStage => {
      const stage = requireObject(stageValue, `${modeId} stage ${stageIndex + 1}`);
      const number = requireInteger(stage.number, `${modeId} stage number`);
      if (number < limits.minimumStage || number > limits.maximumStage || seenStages.has(number)) {
        throw new Error(`${modeId} contains invalid or duplicate stage "${number}".`);
      }
      seenStages.add(number);
      if (!Array.isArray(stage.evidence) || !stage.evidence.length) throw new Error(`${modeId} stage ${number} has no evidence.`);

      const evidence = stage.evidence.map((evidenceValue, evidenceIndex): CampaignEvidence => {
        const rawEvidence = requireObject(evidenceValue, `${modeId} stage ${number} evidence ${evidenceIndex + 1}`);
        const videoId = requireString(rawEvidence.videoId, `${modeId} stage ${number} videoId`);
        if (!videos[videoId]) throw new Error(`${modeId} stage ${number} references missing video "${videoId}".`);
        const observationKey = `${modeId}:${number}:${videoId}`;
        if (seenObservations.has(observationKey)) throw new Error(`Duplicate campaign observation "${observationKey}".`);
        seenObservations.add(observationKey);
        referencedVideoIds.add(videoId);

        if (!Array.isArray(rawEvidence.roster) || !rawEvidence.roster.length) {
          throw new Error(`${modeId} stage ${number} video "${videoId}" has no roster.`);
        }
        const seenCharacters = new Set<string>();
        const roster = rawEvidence.roster.map((memberValue, memberIndex) => {
          const member = requireObject(memberValue, `${modeId} stage ${number} roster member ${memberIndex + 1}`);
          const characterId = requireString(member.characterId, `${modeId} stage ${number} characterId`);
          const rankId = requireString(member.rankId, `${modeId} stage ${number} rankId`);
          const role = requireString(member.role, `${modeId} stage ${number} role`);
          if (!characterReferences[characterId]) throw new Error(`${modeId} stage ${number} has unknown character "${characterId}".`);
          if (!rankReferences[rankId]) throw new Error(`${modeId} stage ${number} has unknown rank "${rankId}".`);
          if (!["required", "optional"].includes(role)) throw new Error(`${modeId} stage ${number} has invalid role "${role}".`);
          if (seenCharacters.has(characterId)) throw new Error(`${modeId} stage ${number} video "${videoId}" repeats character "${characterId}".`);
          seenCharacters.add(characterId);
          return { characterId, rankId, role: role as "required" | "optional" };
        });

        const hasTimestamp = rawEvidence.timestamp != null || rawEvidence.timestampSeconds != null;
        let timestamp: string | undefined;
        let timestampSeconds: number | undefined;
        if (hasTimestamp) {
          timestamp = requireString(rawEvidence.timestamp, `${modeId} stage ${number} timestamp`);
          timestampSeconds = requireInteger(rawEvidence.timestampSeconds, `${modeId} stage ${number} timestampSeconds`);
          if (timestampSeconds < 0 || parseTimestamp(timestamp) !== timestampSeconds) {
            throw new Error(`${modeId} stage ${number} has mismatched timestamp "${timestamp}" / ${timestampSeconds}.`);
          }
        }

        return { videoId, roster, timestamp, timestampSeconds };
      });
      evidence.sort((left, right) => videos[left.videoId].creator.localeCompare(videos[right.videoId].creator));
      return { number, evidence };
    });
    stages.sort((left, right) => left.number - right.number);
    return { id: modeId, name: requireString(mode.name, `Campaign mode "${modeId}" name`), stages };
  });

  for (const requiredMode of Object.keys(MODE_LIMITS)) {
    if (!seenModes.has(requiredMode)) throw new Error(`Campaign is missing mode "${requiredMode}".`);
  }
  const unreferencedVideos = Object.keys(videos).filter((videoId) => !referencedVideoIds.has(videoId));
  if (unreferencedVideos.length) throw new Error(`Campaign has unreferenced videos: ${unreferencedVideos.join(", ")}.`);

  const slug = id.replaceAll("_", "-");
  const guide = index.campaigns[slug as keyof typeof index.campaigns];
  if (!guide) throw new Error("Unknown campaign " + slug);
  // Keep historical records in their source. Only eligible observations enter player comparisons.
  const eligible = new Set<string>();
  const playable = modes.map(mode => {
    const battles = mode.id === "normal" ? guide.normal : guide.elite;
    const stages = mode.stages.map(stage => {
      const battle = battles[stage.number - 1];
      const required = ("required" in battle ? battle.required : undefined) ?? guide.trio;
      const allowed = new Set([...required, ...guide.optional]);
      return { ...stage, evidence: stage.evidence.filter(clear => {
        const key = [slug,mode.id,stage.number,clear.videoId].join(":");
        const members = new Set(clear.roster.map(m => m.characterId));
        if (review.unavailable.includes(clear.videoId) || review.pending.includes(key) ||
            members.size > battle.slots || required.some(member => !members.has(member)) ||
            clear.roster.some(m => !allowed.has(m.characterId) ||
              required.includes(m.characterId) !== (m.role === "required") ||
              (m.rankId !== "Stone1" && !characterRankEnergyReferences[m.characterId]?.[m.rankId]?.complete))) return false;
        eligible.add(clear.videoId);
        return true;
      }) };
    }).filter(stage => stage.evidence.length);
    return {...mode, stages};
  });
  return {id, name, updatedAt, featuredImage: "/images/"+slug+".png", modes:playable,
    videos:Object.fromEntries(Object.entries(videos).filter(([id])=>eligible.has(id))) };

}

export const indomitusCampaign = validateCampaignGuide(replaySource);
export const indomitusMirrorCampaign = validateCampaignGuide(indomitusMirrorReplaySource);
export const fallOfCadiaCampaign = validateCampaignGuide(fallOfCadiaReplaySource);
export const fallOfCadiaMirrorCampaign = validateCampaignGuide(fallOfCadiaMirrorReplaySource);
export const octariusCampaign = validateCampaignGuide(octariusReplaySource);
export const octariusMirrorCampaign = validateCampaignGuide(octariusMirrorReplaySource);
export const saimHannCampaign = validateCampaignGuide(saimHannReplaySource);
export const saimHannMirrorCampaign = validateCampaignGuide(saimHannMirrorReplaySource);

export const campaignsBySlug: Record<string, CampaignGuideData> = Object.fromEntries([
  indomitusCampaign, indomitusMirrorCampaign, fallOfCadiaCampaign, fallOfCadiaMirrorCampaign,
  octariusCampaign, octariusMirrorCampaign, saimHannCampaign, saimHannMirrorCampaign,
].map(guide => [guide.id.replaceAll("_","-"),guide]));
const allEvidence = Object.values(campaignsBySlug).flatMap(guide => guide.modes.flatMap(mode => mode.stages.flatMap(stage => stage.evidence)));
const sources = [replaySource, indomitusMirrorReplaySource, fallOfCadiaReplaySource, fallOfCadiaMirrorReplaySource,
  octariusReplaySource, octariusMirrorReplaySource, saimHannReplaySource, saimHannMirrorReplaySource];

export const campaignAudit = {
  characterReferenceCount: characterData.sourceCount,
  characterAliasCount: characterData.aliasCount,
  rankReferenceCount: rankData.sourceCount,
  rankAliasCount: rankData.aliasCount,
  characterRankEnergyVersion: characterRankEnergyData.version,
  characterRankEnergyGeneratedDate: characterRankEnergyData.generatedDate,
  characterRankEnergyCharacterCount: characterRankEnergyData.characterCount,
  sourceObservationCount: sources.reduce((sum,guide)=>sum+guide.modes.reduce((n,m)=>n+m.stages.reduce((a,s)=>a+s.evidence.length,0),0),0),
  normalizedObservationCount: allEvidence.length,
  videoCount: new Set(allEvidence.map(record => record.videoId)).size,
  timestampedObservationCount: allEvidence.filter((evidence) => evidence.timestampSeconds != null).length,
  rosterSizeDistribution: allEvidence.reduce<Record<number, number>>((distribution, evidence) => {
    distribution[evidence.roster.length] = (distribution[evidence.roster.length] || 0) + 1;
    return distribution;
  }, {}),
};

export function getLowestObservedRanks(mode: CampaignMode, role: "required" | "optional" = "required") {
  const lowest = new Map<string, RankReference>();
  mode.stages.forEach((stage) =>
    stage.evidence.forEach((evidence) =>
      evidence.roster.forEach(({ characterId, rankId, role: memberRole }) => {
        if (memberRole !== role) return;
        const rank = rankReferences[rankId];
        const current = lowest.get(characterId);
        if (!current || rank.sort < current.sort) lowest.set(characterId, rank);
      }),
    ),
  );
  return lowest;
}
