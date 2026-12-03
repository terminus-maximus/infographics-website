// @ts-check

import { defineConfig } from 'astro/config';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { websiteSeason } from './src/lib/guildRaidPublication.mjs';
import { socialImagesIntegration } from './scripts/lib/social-images.mjs';
const publication = JSON.parse(readFileSync(new URL('./src/data/guild-raid/website-season.json', import.meta.url), 'utf8'));
const seasons = JSON.parse(readFileSync(new URL('./src/data/guild-raid/season-sources.json', import.meta.url), 'utf8')).seasons;
export default defineConfig({
  site: 'https://terminusmaximus.com',
  trailingSlash: 'always',
  integrations: [socialImagesIntegration(), { name: 'production-route-policy', hooks: {
    'astro:build:done': ({ dir }) => {
      const current = websiteSeason(seasons, publication);
      const next = Number(current.season) + 1;
      const target = `/guild-raid/s${next}/`;
      const redirects = new URL('_redirects', dir);
      let rules = readFileSync(redirects, 'utf8');
      if (existsSync(new URL(`guild-raid/s${next}/index.html`, dir))) {
        rules += `\n/guild-raid/next-season ${target} 302\n/guild-raid/next-season/ ${target} 302\n`;
      }
      writeFileSync(redirects, rules);
    }
  }}]
});
