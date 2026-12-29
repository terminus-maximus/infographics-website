import { teamHref, type TeamName } from '../lib/raidTeams.ts';

// These are dated Keynote exports. Replay imports update the HTML independently.
export const raidMetaHref = '/guild-raid/raid-meta/';
export const raidMetaThrough = '2026-12-28';

export function raidMetaGraphic(subject: TeamName | 'Overall') {
  const id = 'raid-meta-' + subject.toLowerCase();
  const overall = subject === 'Overall';
  const title = overall ? 'Overall Raid Meta' : subject + ' Raid Team';
  return {
    title,
    href: overall ? raidMetaHref : teamHref(subject),
    image: '/images/' + id + '.png',
    preview: '/images/web/' + id + '.webp',
    large: '/images/web/' + id + '-1600.webp',
    thumbnail: '/images/thumbnails/' + id + '-thumb.png',
    // The first boss column starts just after the illustration on the 1920-wide slide.
    tableStart: 548 / 1920,
    readingNote: overall
      ? 'Each cell shows one lineup’s average damage. Rankings also weigh tier, run count and recency.'
      : 'Flex portraits follow replay frequency. The build order above ranks heroes by how many bosses they cover.',
    alt: overall
      ? 'Average damage and Meta or Alternate coverage for Laviscus, Battlesuits, Neuro, AdMech and Custodes against ten Guild Raid bosses.'
      : subject + ' core heroes, flex choices, Machines of War, run counts and damage by boss. The lineup table below links to the recommended fights.',
  };
}
