import { thumbnailUrl } from '../lib/imageMetadata';
import schedule from './news/update145-schedule.json';

export const spoilsOfGrotmas = {
  title: 'Spoils of Grotmas',
  lifecycle: 'active' as const,
  archiveSummary: 'T’au and Aeldari shop rotations, Stikkbomb budgets and Grotmas Krates.',
  href: '/news/spoils-of-grotmas/',
  description: 'When to buy Re’vas and Eldryon shards, which relics to look for and how many Stikkbombs to save for the second week of Grotmas.',
  image: '/images/spoils-of-grotmas.png',
  webImage: '/images/web/spoils-of-grotmas.webp',
  thumbnail: '/images/thumbnails/spoils-of-grotmas-thumb.webp',
  thumbnailAlt: 'Da Red Gobbo carrying a Stikkbomb through the snow',
  published: '2026-12-18',
  publishedLabel: 'Dec 18, 2026',
  period: 'Dec 25, 2026 – Jan 7, 2027',
  startsOn: schedule.events.grotmas.start,
  endsOn: schedule.events.grotmas.lastDay,
};

export const gameUpdate145 = {
  title: 'Game Update 1.45',
  lifecycle: 'active' as const,
  href: '/news/game-update-1-45/',
  description: 'How to unlock Reszan and Grimaldus, spend your Grotmas Stikkbombs and plan for the final Farsight event. Includes all ten support buffs.',
  image: '/images/Game-Update-145.png',
  webImage: '/images/web/Game-Update-145.webp',
  thumbnail: thumbnailUrl('/images/thumbnails/Game-Update-145-thumb.png'),
  thumbnailAlt: 'Game Update 1.45 event calendar featuring Reszan Moradus and Chaplain Grimaldus',
  published: '2026-12-15',
  publishedLabel: 'Dec 15, 2026',
  period: 'Dec 2026 – Jan 2027',
};

export const gameUpdate144 = {
  title: 'Game Update 1.44',
  lifecycle: 'retired' as const,
  archiveSummary: 'Ahriman’s Legendary Battle Pass, Daras Carrow, Boudicari and the November–December calendar.',
  hideFromSearch: true,
  href: '/news/game-update-1-44/',
  description: 'Ahriman’s Legendary Battle Pass, Daras Carrow, a new Custodes Machine of War, and the November–December event calendar.',
  image: '/images/Game-Update-144.png',
  webImage: '/images/web/Game-Update-144.webp',
  thumbnail: thumbnailUrl('/images/thumbnails/Game-Update-144-thumb.png'),
  thumbnailAlt: 'Game Update 1.44 infographic preview',
  published: '2026-11-09',
  publishedLabel: 'Nov 9, 2026',
  period: 'Nov 15 – Dec 19, 2026',
  startsOn: '2026-11-15',
  endsOn: '2026-12-19',
};

export const skullHarvest = {
  title: 'Skull Harvest',
  archiveSummary: 'World Eaters priorities and what to buy in the Chaos Mythic Shop.',
  lifecycle: 'retired' as const,
  href: '/news/skull-harvest/',
  description: 'Skull Harvest: World Eaters priorities and the November 23–29, 2026 Mythic Shop.',
  image: '/images/skull-harvest-infographic.png',
  webImage: '/images/web/skull-harvest-infographic.webp',
  thumbnail: thumbnailUrl('/images/thumbnails/skull-harvest-infographic-thumb.webp'),
  thumbnailAlt: 'Skull Harvest game banner featuring the World Eaters',
  published: '2026-11-20',
  publishedLabel: 'Nov 20, 2026',
  period: 'Nov 23–29, 2026',
  startsOn: '2026-11-23',
  endsOn: '2026-11-29',
};

export const machineSpiritResurgent = {
  title: 'Machine Spirit Resurgent',
  archiveSummary: 'Actus Survival teams, wave rewards and Cyrus shards.',
  lifecycle: 'retired' as const,
  href: '/news/machine-spirit-resurgent/',
  description: 'Actus Survival: teams, Gold, XP Books and Cyrus shards for December 3–9, 2026.',
  image: '/images/machine-spirit-resurgent.png',
  webImage: '/images/web/machine-spirit-resurgent.webp',
  thumbnail: thumbnailUrl('/images/thumbnails/machine-spirit-resurgent-thumb.png'),
  thumbnailAlt: 'Machine Spirit Resurgent infographic featuring Actus, Survival teams and rewards',
  published: '2026-11-29',
  publishedLabel: 'Nov 29, 2026',
  period: 'Dec 3–9, 2026',
  startsOn: '2026-12-03',
  endsOn: '2026-12-09',
};

export const allNewsArticles = [spoilsOfGrotmas, gameUpdate145, gameUpdate144, machineSpiritResurgent, skullHarvest];
export const newsArticles = allNewsArticles.filter(article => article.lifecycle === 'active');
export const pastEvents = allNewsArticles.filter(article => article.lifecycle === 'retired' && 'endsOn' in article);
export type NewsArticle = typeof allNewsArticles[number];
