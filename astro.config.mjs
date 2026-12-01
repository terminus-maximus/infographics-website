// @ts-check

import { defineConfig } from 'astro/config';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { currentSeason } from './src/lib/eventLifecycle.mjs';
const seasons = JSON.parse(readFileSync(new URL('./src/data/guild-raid/season-sources.json', import.meta.url), 'utf8')).seasons;
export default defineConfig({
  site: 'https://terminusmaximus.com',
  trailingSlash: 'always',
  integrations: [{ name: 'production-route-policy', hooks: {
    'astro:build:done': ({ dir }) => {
      const current = currentSeason(seasons);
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
