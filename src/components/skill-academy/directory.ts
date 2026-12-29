import { normalizeSearch } from '../../lib/guideSearch.ts';
import { paths } from './paths.ts';
import { warLessons } from './courses.ts';
import { campaignAliases } from './battleFinder.ts';
import { skillNames, type Difficulty, type Skill } from './records.ts';

export interface Game {
  key: string;
  hero: string;
  goal: string;
  portrait: string;
  primary: string[];
  support?: string[];
  level: Difficulty;
  skill: Skill;
  terms: string;
  track?: string;
  family?: string;
  stage?: string;
  machine?: string;
  fun?: string;
  why?: string;
}

export interface Hero {
  slug: string;
  name: string;
  aliases: string;
  featured: string[];
}

export interface Group {
  id: string;
  label: string;
  keys: string[];
  parent: string;
  intro?: string;
  guest?: string[];
  guide?: string;
  source?: string;
  more?: string;
}

export const sections = {
  campaigns: 'Campaigns',
  machines: 'Machines of War',
  raids: 'Guild Raid',
  modes: 'Battle modes',
  foundations: 'Foundations',
};

export function sectionId(name = 'Foundations') {
  return Object.entries(sections).find(([, title]) => title === name)![0];
}

export const starter = 'path-first-10';
export const pageSize = 6;

// Embedded Hero Guides and Academy use the same order, including featured
// positions which also belong to a different hero or an older guide.
export function heroGames(games: Game[], slug: string, featured: string[]) {
  const primary = games.filter((g) => g.primary.includes(slug)).map((g) => g.key);
  return [...new Set([...featured.filter((k) => primary.includes(k)), ...primary])];
}

export function directory(games: Game[], heroes: Hero[], fun: string[]) {
  const rows = new Map(games.map((game) => [game.key, game]));
  const groups = new Map<string, Group>();
  const add = (g: Group) => groups.set(g.id, g);
  add({ id: 'fun', label: 'Just for Fun', keys: fun, parent: 'arcade' });
  for (const h of heroes) {
    add({
      id: 'hero-' + h.slug,
      label: h.name,
      guide: h.slug,
      parent: 'heroes',
      keys: heroGames(games, h.slug, h.featured),
      guest: games.filter((g) => g.support?.includes(h.slug)).map((g) => g.key),
    });
  }
  for (const [slug, label] of Object.entries(skillNames)) {
    const keys = games.filter((g) => g.skill === slug).map((g) => g.key);
    if (keys.length) add({ id: 'skill-' + slug, label, keys, parent: 'skills' });
  }
  for (const path of paths) {
    const id = 'path-' + path.slug;
    const group: Group = {
      id,
      keys: path.keys,
      label: path.title,
      intro: path.intro,
      source: path.source,
      parent: sectionId(path.section),
    };
    if (path.track) {
      const extra = games.filter((g) => g.track === path.track).map((g) => g.key);
      const keys = [...new Set([...path.keys, ...extra])];
      if (keys.length > path.keys.length) {
        group.more = 'set-' + path.slug;
        add({ id: group.more, keys, parent: id, label: path.title, source: path.source });
      }
    }
    add(group);
  }
  const groupFor = (base: string) => groups.get(base.replace(/^maps-/, 'skill-'));
  function resolve(hash: string) {
    const [base, key, stage] = hash.split('/');
    const group = groupFor(base);
    if (group) {
      if (group.keys.includes(key) || group.guest?.includes(key)) return { group, key, stage };
      // A legacy #skill link opens a game while #maps opens the list.
      if (base.startsWith('skill-')) return { group, key: group.keys[0] };
    }
    const row = rows.get(base);
    if (row) return { group: groups.get('skill-' + row.skill)!, key: base };
  }
  return { rows, groups, groupFor, resolve };
}

export function listId(group: Group) {
  return group.id === 'fun' ? 'arcade' : group.id.replace(/^skill-/, 'maps-');
}

// The same game can appear in several modes. Only a Guild War entry
// should lead to a specific attack or defence formation.
export function warTeam(group: Group, key: string) {
  const side = /^(?:path|set)-war-(attack|defend)$/.exec(group.id)?.[1];
  if (!side || !group.source) return;
  const anchor = Object.entries(warLessons[side]).find(([, game]) => game === key)?.[0];
  if (anchor) return group.source + '#' + anchor;
}

const waveNumber = /^(?:(?:laststand|survival|machinespiritresurgent)?wave|laststand)([0-9]+)$/;
const campaignByAlias = new Map(
  Object.entries(campaignAliases).flatMap(([slug, names]) =>
    names.map((name) => [name, 'path-' + slug] as const),
  ),
);
export function namedGroup(groups: Map<string, Group>, name: string) {
  if (name === 'laststand' || waveNumber.test(name)) return groups.get('path-last-stand');
  const campaign = campaignByAlias.get(name);
  if (campaign) return groups.get(campaign);
  // Heroes come before skills and team names. Keep that order when a raid
  // team has the same name as a hero (for example Laviscus).
  for (const g of groups.values()) {
    if (g.id.startsWith('set-') || g.id === 'fun') continue;
    if (
      normalizeSearch(g.label) === name ||
      (g.parent === 'raids' && 'guildraid' + normalizeSearch(g.label) === name)
    )
      return g;
  }
}

export function searchRoute(game: Game, groups: Map<string, Group>, query: string) {
  const exact = namedGroup(groups, normalizeSearch(query));
  if (exact?.keys.includes(game.key) || exact?.guest?.includes(game.key)) return exact.id + '/' + game.key;
  if (exact?.more && groups.get(exact.more)?.keys.includes(game.key)) return exact.more + '/' + game.key;
  const machine = game.machine && groups.get('path-' + game.primary[0]);
  if (machine && machine.keys.includes(game.key)) return machine.id + '/' + game.key;
  return game.key;
}

// Stay in the chosen sequence. On a completed run we can offer the first
// unplayed game before the bookmark without resetting any saved answer.
export function nextOpen(keys: string[], solved: (key: string) => boolean, last?: string) {
  const at = last ? keys.indexOf(last) : -1;
  if (at < 0) return keys.find((key) => !solved(key));
  return keys.slice(at).find((key) => !solved(key)) ?? keys.slice(0, at).find((key) => !solved(key));
}

export type BattleMatch = { key: string; label: string; href: string } | null | undefined;

// Search by what a player knows. Put the named hero or machine before
// incidental appearances, preserving curated order inside an exact match.
export function gameSearch(games: Game[], groups: Map<string, Group>) {
  const entries = games.map((game) => ({
    game,
    name: normalizeSearch(game.hero),
    title: normalizeSearch(game.goal),
    words: normalizeSearch(
      [game.terms, game.stage, game.track, game.fun, game.level].filter(Boolean).join(' '),
    ),
  }));
  return (query: string, battle?: BattleMatch, within?: string[]) => {
    if (battle !== undefined) return battle ? [battle.key] : [];
    const words = query.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);
    const q = normalizeSearch(query);
    if (!q) return within ?? [];
    const exact = namedGroup(groups, q);
    const wave = waveNumber.exec(q);
    if (wave) {
      const key = exact?.keys[Number(wave[1]) - 1];
      return key && (!within || within.includes(key)) ? [key] : [];
    }
    if (exact && !within && campaignByAlias.has(q)) return groups.get(exact.more ?? exact.id)!.keys;
    const scope = within ?? (exact ? [...exact.keys, ...(exact.guest ?? [])] : []);
    const order = new Map(scope.map((k, i) => [k, i]));
    const matches: { key: string; rank: number; index: number }[] = [];
    for (const { game, name, title, words: tags } of entries) {
      const index = order.get(game.key);
      if (within && index === undefined) continue;
      const named = !!exact && !within && index !== undefined;
      if (!named && !words.every((w) => tags.includes(w))) continue;
      const rank =
        title === q
          ? 0
          : named
            ? 1
            : name === q
              ? 2
              : name.startsWith(q)
                ? 3
                : title.includes(q)
                  ? 4
                  : name.includes(q)
                    ? 5
                    : 6;
      matches.push({ key: game.key, rank, index: index ?? Infinity });
    }
    return matches.sort((a, b) => a.rank - b.rank || a.index - b.index).map((m) => m.key);
  };
}
