import { teamHref, type TeamName } from '../lib/raidTeams.ts';

// These are dated Keynote exports. Replay imports update the HTML independently.
export const raidMetaHref = '/guild-raid/raid-meta/';
export const raidMetaThrough = '2026-12-29';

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
      ? 'Each average covers one lineup. “L4 only” means all its recorded hits were on L4. Rankings weigh tier coverage, damage, run count and recency.'
      : 'Flex portraits follow replay frequency. The build order below counts how many bosses each hero covers.',
    alt: overall
      ? 'Average damage and Meta or Alternate coverage for Laviscus, Battlesuits, Neuro, AdMech and Custodes against ten Guild Raid bosses. On Rogal Dorn, AdMech’s 1.58M is L4 only and Neuro’s 1.19M is M1 only.'
      : subject + ' core heroes, flex choices, Machines of War, run counts and damage by boss. The lineup table below links to the recommended fights.',
  };
}
