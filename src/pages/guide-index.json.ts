import horde from '../data/horde/archive.json';
import { teamNames, teamCores, teamHref } from '../lib/raidTeams';
import { raidMetaHref } from '../data/raidMetaGraphics';
import { tactics } from '../data/raidTeamTactics';
import { currentGuildRaidSeasonNumber } from '../data/guildRaid';
import { bossSearchEntries, currentBossGuide } from '../lib/guideDestinations';
import type { GuideEntry } from '../lib/guideSearch';
import { sitePaths } from '../lib/sitePaths';
import { heroes } from '../lib/heroes.mjs';
import { machines } from '../lib/machines.mjs';
import { graphics } from '../data/graphics';
import { allNewsArticles } from '../data/news';
import { canonicalPath } from '../lib/siteMetadata.mjs';
import { skillAcademy } from '../data/skillAcademy';
import { lreEvents } from '../data/lreSchedule';

export function GET() {
  const names = new Map<string, [string, string]>();
  for (const { title, href } of [...graphics, ...allNewsArticles])
    names.set(canonicalPath(href), [title, '']);
  for (const hero of heroes)
    names.set('/heroes/' + hero.slug + '/', [
      hero.name,
      [hero.full_name, ...hero.aliases, hero.faction].join(' '),
    ]);
  for (const machine of machines)
    names.set('/incursion-mow/' + machine.slug + '/', [machine.name, 'Incursion MoW']);
  names.set('/', ['Home', 'Tacticus Terminus Maximus']);
  names.set('/beginner-guide/', ['Your first 7 days', 'New player beginner guide']);
  names.set(skillAcademy.href, [
    skillAcademy.title,
    'New players practice maps battle tips Bellator Inceptors summons campaign games targeting positioning Overwatch turn order',
  ]);
  names.set('/hre/', ['Hero Release Events', 'HRE Daras Carrow missions archive']);
  names.set('/hre/reszan/', ['Reszan HRE Missions', 'Know No Fear Oaths Battle Pass dailies Blue Star Moradus']);
  names.set('/news/game-update-1-45/', ['Game Update 1.45', 'Grotmas Stikkbombs Crusade Baldr calendar support buffs']);
  names.set('/news/spoils-of-grotmas/', ['Spoils of Grotmas', 'Stikkbombs Gobbo’s Sack T’au Aeldari shop Krates relics Squig Smash Da Red Gobbo']);
  names.set('/heroes/', ['Hero Guides', 'ratings rankings directory']);
  names.set('/guild-raid/', ['Guild Raid', 'bosses teams']);
  names.set('/guild-raid/scoring/', ['Guild Raid Scoring', 'scoring rules Boss Meta Secondary Situational Alternate Viable lineup score formula median evidence tier weights replay ranking']);
  names.set(raidMetaHref, ['Raid Meta', 'Overall Raid Meta Guild Raid teams core flex boss coverage Secondary Situational viable average damage Custodes']);
  for (const team of teamNames) {
    const heroes = teamCores[team].length === 5 ? 'five core heroes' : 'core heroes best flex heroes';
    names.set(teamHref(team), [team + ' Raid Team', 'Guild Raid ' + heroes + ' build order rankings ' + tactics[team].search]);
  }
  names.set('/horde/', ['Horde guides', 'Survival Onslaught Legendary Release Events LRE team roles Horde scores January preview']);
  names.set('/horde/onslaught/', ['Onslaught tiers', 'Horde honour alliance wave clear heal repair summons support']);
  names.set('/horde/onslaught/scoring/', ['Onslaught scoring', 'Horde matchups A2 heroes A3 enemies attack toughness wave clear healing repair revive summons support damage armour Hormagaunt Tyranid Warrior Tyrant Guard passive active relic']);
  names.set('/horde/survival/', ['Survival events', 'Horde archive creator tier lists']);
  names.set('/horde/survival/tiers/', ['Survival tiers', 'Horde general tier list hero rankings']);
  for (const event of horde.events) {
    const creators = event.sources.map(source => source.author).join(' ');
    names.set(`/horde/survival/${event.slug}/`, [
      `${event.name} Survival`,
      `${event.title} ${event.start.slice(0, 4)} ${creators} ${event.slug === 'actus' ? 'Terminus Maximus Tactifuchs' : ''} tier list`,
    ]);
  }
  names.set('/lre/', ['LRE · Legendary Release Events', 'legendary events']);
  for (const event of lreEvents) {
    const name = event.slug === 'farsight' ? 'Philosophies of War' : '';
    names.set(event.href + '/', [event.title, `Legendary Release Events Legendary Events ${name}`]);
  }
  names.set('/heroes/top-10/', ['Top 10 Heroes', 'rankings']);
  names.set('/replay-library/', ['Replay Library', 'Guild Raid videos Raidman']);
  const hidden = new Set([
    ...graphics.filter(graphic => graphic.lifecycle === 'retired').map(graphic => canonicalPath(graphic.href)),
    ...allNewsArticles.filter(article => 'hideFromSearch' in article && article.hideFromSearch)
      .map(article => canonicalPath(article.href)),
  ]);
  const paths = sitePaths().filter(path => !hidden.has(path));
  const common = [
    '/beginner-guide/',
    skillAcademy.href,
    '/heroes/',
    '/heroes/top-10/',
    '/guild-raid/',
    '/campaigns/',
    '/replay-library/',
    '/horde/',
    '/lre/',
    '/guild-wars/',
    '/events/',
    '/news/',
    '/',
    ...lreEvents.map(event => event.href + '/'),
  ];
  const entries: GuideEntry[] = [...new Set([...common.filter((p) => paths.includes(p)), ...paths])].map(
    (path) => {
      const season = path.match(/^\/guild-raid\/s(\d+)\/$/);
      const [title, tags] = names.get(path) ?? [
        path
          .split('/')
          .filter(Boolean)
          .join(' · ')
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase()),
        '',
      ];
      return [
        season ? 'Guild Raid Season ' + Number(season[1]) : title.replace(/\blre\b/gi, 'LRE'),
        path,
        tags,
      ];
    },
  );
  entries.push(...bossSearchEntries(currentBossGuide(currentGuildRaidSeasonNumber, paths)));
  return Response.json(entries);
}
