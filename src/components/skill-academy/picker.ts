import { normalizeSearch } from '../../lib/guideSearch';
import { skillNames } from './records';
import {
  gameSearch,
  listId,
  namedGroup,
  searchRoute,
  pageSize,
  type Game,
  type Group,
  type BattleMatch,
  type Hero,
} from './directory';
import { progress } from './progress';

export function text(tag: string, value: string) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}
export function link(href: string, title: string) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = title;
  return a;
}
export function loadPhotos(container: HTMLElement) {
  for (const img of container.querySelectorAll<HTMLImageElement>('img[data-src]')) {
    if (img.closest('[hidden]')) continue;
    img.src = img.dataset.src!;
    delete img.dataset.src;
  }
}

function pageControls(start: number, size: number, total: number, select: (start: number) => void) {
  const nav = document.createElement('nav');
  nav.className = 'page-controls';
  nav.setAttribute('aria-label', 'Results pages');
  const button = (label: string, to: number) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.disabled = to < 0 || to >= total;
    b.onclick = () => select(to);
    return b;
  };
  if (total > size) {
    nav.append(
      button('← Previous', start - size),
      text('span', start + 1 + '–' + Math.min(start + size, total) + ' of ' + total),
      button('Next →', start + size),
    );
  }
  return nav;
}

function showFirst(container: HTMLElement) {
  const first = container.querySelector<HTMLAnchorElement>('a:not([hidden])');
  if (!first) return;
  first.focus({ preventScroll: true });
  const top = container.closest('.home-picker, .play-area') ?? container;
  top.scrollIntoView({ block: 'start', behavior: 'instant' });
}

function shortcuts(input: HTMLInputElement, within: HTMLElement) {
  input.onkeydown = (event) => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      input.value = '';
      input.dispatchEvent(new Event('input'));
    }
    if (event.key !== 'ArrowDown' && event.key !== 'Enter') return;
    const first = within.querySelector<HTMLAnchorElement>('a:not([hidden])');
    if (!first || within.hidden) return;
    event.preventDefault();
    if (event.key === 'Enter') first.click();
    else first.focus();
  };
}

// Only these view settings live in memory. A link to a board contains its
// normal catalogue key, never the player's search text.
interface Filter {
  query: string;
  start: number;
}
export function picker(
  root: HTMLElement,
  rows: Map<string, Game>,
  groups: Map<string, Group>,
  heroes: Hero[],
  findBattle: (q: string) => BattleMatch,
  setFinding: (active: boolean) => void,
) {
  const get = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const search = gameSearch([...rows.values()], groups);
  const lookup = get<HTMLInputElement>('#map-search');
  const matches = get('#search-results');
  const menu = get('[data-menu]');
  const clear = get<HTMLButtonElement>('#clear-find');
  const findHero = get<HTMLInputElement>('#hero-find');
  const filterList = get<HTMLInputElement>('#list-find');
  const heroGrid = get('.portrait-grid');
  const heroLinks = [...heroGrid.querySelectorAll<HTMLAnchorElement>('[data-hero]')];
  const heroNames = heroes.map((h) => normalizeSearch([h.name, h.slug, h.aliases].join(' ')));
  const choices = get('[data-choices-list]');
  const filters = new Map<string, Filter>();
  const filter = (id: string) => {
    if (!filters.has(id)) filters.set(id, { query: '', start: 0 });
    return filters.get(id)!;
  };
  const result = filter('find');
  const roster = filter('heroes');
  const gameHref = (key: string) => '#' + searchRoute(rows.get(key)!, groups, result.query);

  function showGames(
    container: HTMLElement,
    keys: string[],
    state: Filter,
    group?: Group,
    battle?: BattleMatch,
  ) {
    if (state.start >= keys.length) state.start = 0;
    const start = state.start;
    const visible = keys.slice(start, start + pageSize);
    const list = document.createElement('ol');
    list.className = 'game-list';
    list.start = start + 1;
    const guests = new Set(group?.guest);
    for (const key of visible) {
      const row = rows.get(key)!;
      const cleared = progress.current(key).cleared;
      const a = link(battle?.href ?? (group ? '#' + group.id + '/' + key : gameHref(key)), '');
      a.dataset.game = key;
      const img = document.createElement('img');
      img.width = img.height = 46;
      img.src = row.portrait;
      img.alt = '';
      const copy = text('span', '');
      const context =
        battle?.label ??
        (guests.has(key)
          ? 'Featuring ' + group!.label
          : group?.guide
            ? (row.track ?? skillNames[row.skill])
            : row.hero);
      const info = [context, row.level, cleared ? '✓ Solved' : ''].filter(Boolean);
      copy.append(text('strong', row.goal), text('small', info.join(' · ')));
      const play = text('b', '▶');
      play.setAttribute('aria-hidden', 'true');
      if (!group || (group.parent !== 'machines' && group.guide !== row.primary[0])) a.append(img);
      a.append(copy, play);
      a.toggleAttribute('data-cleared', cleared);
      const li = document.createElement('li');
      li.append(a);
      list.append(li);
    }
    const controls = pageControls(start, pageSize, keys.length, (next) => {
      state.start = next;
      showGames(container, keys, state, group, battle);
      showFirst(container);
    });
    container.replaceChildren(list, controls);
  }

  function results() {
    const query = lookup.value.trim();
    clear.hidden = !lookup.value;
    menu.hidden = !!query;
    matches.hidden = !query;
    const output = get('[data-matches]');
    if (!query) {
      output.replaceChildren();
      return;
    }
    const battle = findBattle(normalizeSearch(query));
    const keys = search(query, battle);
    get('#found').textContent = battle
      ? 'Campaign battle'
      : !keys.length
        ? 'No games found'
        : keys.length === 1
          ? '1 matching game'
          : keys.length + ' matching games';
    get('.no-rows').hidden = !!keys.length;
    showGames(output, keys, result, undefined, battle);
  }
  lookup.oninput = () => {
    result.query = lookup.value;
    result.start = 0;
    setFinding(!!lookup.value.trim());
    results();
  };
  clear.onclick = get<HTMLButtonElement>('.no-rows button').onclick = () => {
    lookup.value = '';
    lookup.dispatchEvent(new Event('input'));
    lookup.focus();
  };
  shortcuts(lookup, matches);

  function home(finding: boolean) {
    lookup.value = finding ? result.query : '';
    results();
  }

  function portraits() {
    const query = normalizeSearch(roster.query);
    const visible = heroLinks.filter((_, i) => !query || heroNames[i].includes(query));
    const size = 12;
    if (roster.start >= visible.length) roster.start = 0;
    for (const a of heroLinks) a.hidden = true;
    for (const a of visible.slice(roster.start, roster.start + size)) {
      a.hidden = false;
      const g = groups.get(a.hash.slice(1))!;
      const keys = [...g.keys, ...(g.guest ?? [])];
      const n = keys.filter((k) => progress.current(k).cleared).length;
      a.querySelector('span')!.textContent = n ? n + ' solved' : '';
      a.toggleAttribute('data-complete', n === keys.length);
    }
    loadPhotos(heroGrid);
    get('#hero-results').textContent = !query
      ? ''
      : !visible.length
        ? 'No heroes found. Try a different name.'
        : visible.length + (visible.length === 1 ? ' hero' : ' heroes');
    get('[data-hero-pages]').replaceChildren(
      pageControls(roster.start, size, visible.length, (next) => {
        roster.start = next;
        portraits();
        showFirst(heroGrid);
      }),
    );
  }
  findHero.oninput = () => {
    roster.query = findHero.value;
    roster.start = 0;
    portraits();
  };
  shortcuts(findHero, heroGrid);
  shortcuts(filterList, choices);

  function list(g: Group) {
    const state = filter(g.id);
    const all = [...g.keys, ...(g.guest ?? [])];
    const label = get('[data-list-count]');
    get('[data-list-filter]').hidden = all.length <= pageSize;
    filterList.value = state.query;
    function populate() {
      const keys = state.query.trim() ? search(state.query, undefined, all) : all;
      label.textContent = !keys.length
        ? 'No matching games. Try another search.'
        : state.query.trim()
          ? keys.length + (keys.length === 1 ? ' game' : ' games')
          : '';
      showGames(choices, keys, state, g);
    }
    filterList.oninput = () => {
      state.query = filterList.value;
      state.start = 0;
      populate();
    };
    populate();
  }
  // Explicit topics keep their curated order. Other searches, including
  // an ability shared by several heroes, play through the whole result list.
  function selection(group: Group, key: string, from?: string) {
    if (from === 'find') {
      const query = result.query.trim();
      const name = normalizeSearch(query);
      if (!query || findBattle(name)) return;
      const exact = namedGroup(groups, name);
      if (exact?.id === group.id || exact?.more === group.id) return;
      const keys = search(query);
      if (keys.includes(key))
        return { keys, label: 'Search', route: (id: string) => searchRoute(rows.get(id)!, groups, query) };
    }
    if (from !== listId(group)) return;
    const query = filters.get(group.id)?.query.trim();
    if (!query) return;
    const keys = search(query, undefined, [...group.keys, ...(group.guest ?? [])]);
    if (keys.includes(key))
      return {
        keys,
        filtered: true,
        label: group.label + ' matches',
        route: (id: string) => group.id + '/' + id,
      };
  }
  return { home, list, portraits, selection, hasSearch: () => !!result.query.trim() };
}
