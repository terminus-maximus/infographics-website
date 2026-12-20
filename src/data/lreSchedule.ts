import update145 from './news/update145-schedule.json';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

function addDays(iso: string, days: number) {
  const date = new Date(iso + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const farsightStart = update145.events.farsight.start;
const fabiusStart = '2027-03-28';

// Event dates and the edition of the artwork can change independently.
const schedule = {
  farsight: {
    character: 'Farsight', heroGuideId: 'tauFarsight', run: 3, artworkRun: 3,
    start: farsightStart, end: addDays(farsightStart, 7), forecast: false,
  },
  uthar: {
    character: 'Uthar', heroGuideId: 'votanUthar', run: 3, artworkRun: 2,
    start: '2027-02-21', forecast: true,
  },
  fabius: {
    character: 'Fabius Bile', heroGuideId: 'lostaBile', run: 2, artworkRun: 1,
    start: fabiusStart, forecast: true,
  },
  lysander: {
    character: 'Lysander', heroGuideId: 'astarLysander', run: 3, artworkRun: 2,
    start: addDays(fabiusStart, 35), forecast: true,
  },
} as const;

export type LreSlug = keyof typeof schedule;

export function lreEvent(slug: LreSlug) {
  const event = schedule[slug];
  const end = 'end' in event ? event.end : undefined;
  const startLabel = dateFormat.format(new Date(event.start + 'T00:00:00Z'));
  const edition = event.run === 3 ? 'Third and final event' : 'Second event';
  return {
    ...event, slug, end, startLabel, edition,
    title: `${event.character} LRE Guide`,
    description: `${edition} ${event.forecast ? 'expected' : 'starts'} ${startLabel}.`,
    href: `/lre/${slug}`,
    image: `/images/${slug}-lre.png`,
    preview: `/images/web/${slug}-lre.webp`,
    thumbnail: `/images/thumbnails/${slug}-lre-thumb.png`,
  };
}

export const lreEvents = (Object.keys(schedule) as LreSlug[]).map(lreEvent)
  .sort((a, b) => a.start.localeCompare(b.start));
