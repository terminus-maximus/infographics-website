import horde from '../data/horde/archive.json';
import { readdirSync } from 'node:fs';
import { heroes } from './heroes.mjs';
import { campaignEvents } from './campaign-events';
import { machines } from './machines.mjs';
import { nextGuildRaidSeason } from '../data/nextGuildRaidSeason';
import { canonicalPath } from './siteMetadata.mjs';
export function sitePaths() {
  const files = readdirSync('src/pages', { recursive: true, encoding: 'utf8' });
  const staticPaths = files
    .filter((file) => file.endsWith('.astro') && !file.includes('['))
    .map(
      (file) =>
        '/' +
        file
          .replace(/(?:^|\/)index\.astro$/, '/')
          .replace(/\.astro$/, '/')
          .replace(/^\//, ''),
    );
  const excluded = new Set([
    '/404/',
    '/event-campaign/',
    '/horde/onslaught/matchups/',
    ...(nextGuildRaidSeason.fullGuideHref ? ['/guild-raid/next-season/'] : []),
  ]);
  return [
    ...new Set(
      [
        ...staticPaths,
        ...horde.events.map((event) => `/horde/survival/${event.slug}/`),
        ...heroes.map((hero) => `/heroes/${hero.slug}/`),
        ...campaignEvents.map((guide) => `/campaign-event/${guide.slug}/`),
        ...machines.map((machine) => `/incursion-mow/${machine.slug}/`),
      ].map(canonicalPath),
    ),
  ]
    .filter((path) => !excluded.has(path))
    .sort();
}
