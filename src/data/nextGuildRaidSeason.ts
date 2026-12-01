import { currentGuildRaidSeasonNumber } from "./guildRaid";
import { resolveNextGuildRaidSeason } from "../lib/guildRaidSeason.mjs";
import seasonSources from './guild-raid/season-sources.json';
import { guildRaidImageExists } from '../lib/guildRaidAssets';

// Discover pages without loading their components, scripts, or styles.
const seasonPages = import.meta.glob("../pages/guild-raid/s[0-9]*.astro", {
  query: "?raw",
  import: "default",
  eager: true,
});

const resolved = resolveNextGuildRaidSeason(
  currentGuildRaidSeasonNumber,
  Object.keys(seasonPages),
  seasonSources.seasons.map(season => season.season),
);
const previewAvailable = guildRaidImageExists(resolved.image) && guildRaidImageExists(resolved.webImage);
export const nextGuildRaidSeason = {
  ...resolved,
  previewAvailable,
  ...(!resolved.fullGuideHref && !previewAvailable ? {
    description: 'The next season guide is not available yet. Browse the current guide and Boss Meta teams while it is being prepared.',
    image: '/images/TerminusMaximusInfographics.png',
    webImage: '/images/web/TerminusMaximusInfographics.webp',
    thumbnail: '/images/thumbnails/guild-raid-thumb.png',
    imageAlt: 'Guild Raid guides',
  } : {}),
};
