import archive from './archive.json';
import ratings from './tiers.json';
import { machineSpiritResurgent } from '../news';
import { picks, tiers } from '../news/machine-spirit-resurgent';
import { heroById, heroHrefById } from '../../lib/heroes.mjs';
import portraits from '../../lib/hero-art.json';

export const modeUrl = '/horde/';
export const survivalUrl = modeUrl + 'survival/';
export const generalUrl = survivalUrl + 'tiers/';
export const onslaughtUrl = modeUrl + 'onslaught/';
export const scoringUrl = onslaughtUrl + 'scoring/';
export const lreUrl = '/lre/';
export const guideUrl = (slug: string) => survivalUrl + slug + '/';
export const roleTips = {
  'Wave clear': 'Take out several enemies before the next wave arrives.',
  'Heal & repair': 'Restore lost health or bring a fallen ally back into the fight.',
  Summons: 'Give the enemy fresh targets and block an approach.',
  Support: 'Set up another attack or protect a teammate.',
};
export const roleNames = Object.keys(roleTips);
export const byDate = (iso: string) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
export const stamp = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const palette: Record<string, string> = { 'Greater Good': 'S', Good: 'A', Average: 'B', Bad: 'C' };
export const tone = (label: string) => palette[label] || label;
export const serialize = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');

type Placement = { tier: string; role: string; note: string };
type Source = {
  key: string;
  author: string;
  url: string;
  at: number | null;
  note?: string;
  rows: { label: string; heroes: string[]; machines: string[] }[];
};
export type EventGuide = {
  slug: string;
  hero: string;
  name: string;
  title: string;
  start: string;
  alliance: string;
  story: string;
  context: string;
  datesUrl: string;
  sources: Source[];
  guide?: string;
  starters?: string[];
  starterUrl?: string;
  advice?: Record<string, Placement>;
};
export const machines: Record<string, typeof archive.machines.blackForgefiend> = archive.machines;
export const people = Object.fromEntries(
  ratings.heroes.map((h) => {
    const actual = heroById.get(h.unitId);
    if (!actual || actual.slug !== h.slug) throw new Error('Unknown Horde profile ' + h.slug);
    return [
      h.slug,
      {
        id: h.unitId,
        name: h.short.replaceAll("'", '’'),
        full: h.name.replaceAll("'", '’'),
        alliance: h.alliance,
        portrait: h.face,
        aliases: h.aliases,
        role: h.role,
        faction: h.faction,
        href: heroHrefById(h.unitId),
      },
    ];
  }),
);

// The Gobbo appeared in the event only. He has cover art but no standard Hero Guide.
const art: Record<string, { scene: string; figure?: string; x?: number; y?: number; scale?: number }> =
  portraits;
export function illustration(slug: string) {
  if (slug === 'red-gobbo') return { figure: 'heroes/red-gobbo', scene: 'grotmas', x: 46, y: 54, scale: 119 };
  const details = art[people[slug].id];
  // Snotflogga uses the original guide cutout, framed in GuideOpening.
  if (details?.figure === 'snot') return { ...details, x: 57, y: 52, scale: 189 };
  if (!details?.figure || details.x == null || details.y == null || !details.scale)
    throw new Error('Missing Horde art for ' + slug);
  return details;
}

// Keep the original article authoritative for every Terminus Maximus placement and note.
const partners = picks.map((pick) => {
  const h = heroById.get(pick.id);
  if (!h) throw new Error('Unknown Actus partner ' + pick.id);
  return { ...pick, slug: h.slug };
});
export const actusAdvice: Record<string, Placement> = Object.fromEntries(
  partners.map(({ slug, tier, role, note }) => [slug, { tier, role, note }]),
);
const firstParty: Source = {
  key: 'tm',
  author: 'Terminus Maximus',
  url: machineSpiritResurgent.href + '#tier-list',
  at: null,
  note: partners.length + ' partners at similar investment. Actus deployed automatically.',
  rows: tiers.map(({ tier }) => ({
    label: tier,
    heroes: partners.filter((p) => p.tier === tier).map((p) => p.slug),
    machines: [],
  })),
};
export const events: EventGuide[] = archive.events.map((e) =>
  e.slug === 'actus'
    ? {
        ...e,
        title: machineSpiritResurgent.title,
        guide: machineSpiritResurgent.href,
        datesUrl: machineSpiritResurgent.href,
        advice: actusAdvice,
        sources: [firstParty, ...e.sources],
      }
    : e,
);

export function history(slug: string) {
  return events.flatMap((e) => {
    const listings = e.sources.flatMap((s) => {
      const entry = s.rows.find((r) => r.heroes.includes(slug));
      return entry ? [{ key: s.key, author: s.author, label: entry.label }] : [];
    });
    return listings.length || e.hero === slug
      ? [
          {
            slug: e.slug,
            name: e.name,
            title: e.title,
            date: byDate(e.start),
            featured: e.hero === slug,
            listings,
          },
        ]
      : [];
  });
}
