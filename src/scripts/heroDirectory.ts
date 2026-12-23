import { matchesHero, sortHeroes } from '../lib/hero-scoring.mjs';
import type { HeroReference } from '../lib/hero-types';

type DirectoryRow = Pick<HeroReference, 'unit_id' | 'name' | 'full_name' | 'aliases' | 'faction'>;

// A search for “Rotbone” should visibly confirm Nauseous Rotbone. Only use
// a source name that contains the short name players see on the profile.
function matchedName(hero: DirectoryRow, query: string) {
  const term = query.trim().toLowerCase();
  if (!term || hero.name.toLowerCase().includes(term)) return hero.name;
  return (
    [hero.full_name, ...hero.aliases].find(
      (name) => name.includes(hero.name) && name.toLowerCase().includes(term)
    ) ?? hero.name
  );
}

export function initHeroDirectory(root: HTMLElement) {
  const tools = root.querySelector<HTMLElement>('.roster-tools')!;
  const form = root.querySelector<HTMLFormElement>('[data-filters]')!;
  const search = form.elements.namedItem('q') as HTMLInputElement;
  const result = form.querySelector<HTMLElement>('[data-result-count]')!;
  const reset = form.querySelector<HTMLButtonElement>('.reset-button')!;
  const empty = root.querySelector<HTMLElement>('[data-empty]')!;
  const picker = root.querySelector<HTMLSelectElement>('.roster-sort select')!;
  const reverse = root.querySelector<HTMLButtonElement>('[data-direction]')!;
  const table = root.querySelector<HTMLTableElement>('.roster-table')!;
  const headings = [...table.querySelectorAll<HTMLButtonElement>('[data-sort]')];
  const nodes = new Map([...table.tBodies[0].rows].map((row) => [row.dataset.unitId, row]));
  const rows: DirectoryRow[] = JSON.parse(root.querySelector('[data-directory-json]')!.textContent!);
  const trigger = form.querySelector<HTMLButtonElement>('.show-filters')!;
  const panel = form.querySelector<HTMLDialogElement>('#roster-filters')!;
  const boxes = [...panel.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
  const groups = [...panel.querySelectorAll<HTMLElement>('[data-filter-count]')];
  const tags = root.querySelector<HTMLElement>('[data-filter-tags]')!;
  const clear = panel.querySelector<HTMLButtonElement>('[data-clear-filters]')!;
  const show = panel.querySelector<HTMLButtonElement>('[data-show-results]')!;
  let field = 'overall';
  let direction = 'desc';
  let order = 'overall-desc';

  function syncSort() {
    const ascending = direction === 'asc';
    picker.value = field;
    reverse.textContent = ascending ? '↑' : '↓';
    reverse.setAttribute('aria-label', ascending ? 'Sort descending' : 'Sort ascending');
    for (const button of headings) {
      const active = button.dataset.sort === field;
      const th = button.closest('th')!;
      if (active) th.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
      else th.removeAttribute('aria-sort');
      button.querySelector('[data-sort-icon]')!.textContent = active ? reverse.textContent : '↕';
    }
    // Searching should neither move focused rows nor rebuild the full table.
    if (order === field + '-' + direction) return;
    order = field + '-' + direction;
    for (const hero of sortHeroes(rows, field, direction)) table.tBodies[0].append(nodes.get(hero.unit_id)!);
  }

  function syncTags(selected: HTMLInputElement[]) {
    tags.hidden = !selected.length;
    tags.replaceChildren(
      ...selected.map((box) => {
        const tag = document.createElement('button');
        tag.type = 'button';
        tag.textContent = box.value + ' ×';
        tag.setAttribute('aria-label', 'Remove ' + box.value + ' filter');
        if (box.name === 'faction') tag.dataset.faction = box.value;
        tag.addEventListener('click', () => {
          const next = tag.nextElementSibling || tag.previousElementSibling;
          const label = next?.getAttribute('aria-label');
          box.checked = false;
          render(true);
          (
            [...tags.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === label) ??
            trigger
          ).focus({ preventScroll: true });
        });
        return tag;
      })
    );
  }

  function render(save: boolean) {
    syncSort();
    const selected = boxes.filter((box) => box.checked);
    const filters: Record<string, string[]> = {};
    for (const group of groups) {
      const key = group.dataset.filterCount!;
      const values = selected.filter((box) => box.name === key).map((box) => box.value);
      filters[key] = values;
      group.textContent = values.length ? `(${values.length})` : '';
    }
    trigger.querySelector('[data-active-filters]')!.textContent = selected.length
      ? String(selected.length)
      : '';
    clear.disabled = !selected.length;
    syncTags(selected);
    const ordered = field !== 'overall' || direction !== 'desc';
    reset.hidden = !selected.length && !search.value && !ordered;
    const query = search.value.replace(/[‘’]/g, "'");
    for (const hero of rows) {
      const row = nodes.get(hero.unit_id)!;
      row.hidden = !matchesHero(hero, query, filters);
      if (row.hidden) continue;
      const name = matchedName(hero, query);
      const label = row.querySelector('b')!;
      if (label.textContent !== name) {
        label.textContent = name;
        row.querySelector('a')!.setAttribute('aria-label', name + ' · ' + hero.faction);
      }
    }
    // The visible table order includes the existing name tiebreak and any filters.
    const positions = table.querySelectorAll('tbody tr:not([hidden]) [data-position]');
    positions.forEach((cell, index) => {
      const number = String(index + 1);
      if (cell.textContent !== number) cell.textContent = number;
    });
    const count = positions.length;
    const label = count === 1 ? '1 hero' : count + ' heroes';
    result.textContent = label;
    show.textContent = 'Show ' + label;
    empty.hidden = count !== 0;

    if (!save) return;
    const state = new URLSearchParams();
    if (search.value.trim()) state.set('q', search.value.trim());
    for (const box of selected) state.append(box.name, box.value);
    if (ordered || state.size) {
      state.set('sort', field);
      state.set('direction', direction);
    }
    history.replaceState(
      history.state,
      '',
      location.pathname + location.search + (state.size ? '#' + state : '')
    );
    // When using the pinned controls halfway down the list, show the first match.
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
  }

  function showFirstMatch() {
    const first = table.querySelector('tbody tr:not([hidden])') ?? empty;
    if (first.getBoundingClientRect().bottom <= innerHeight) return;
    root.scrollIntoView({ block: 'start' });
    if (first.getBoundingClientRect().bottom > innerHeight) first.scrollIntoView({ block: 'nearest' });
  }

  function sortBy(key: string) {
    direction = key === field ? (direction === 'asc' ? 'desc' : 'asc') : key === 'name' ? 'asc' : 'desc';
    field = key;
    render(true);
    showFirstMatch();
  }

  function restore() {
    const params = new URLSearchParams(location.hash.slice(1));
    search.value = params.get('q') || '';
    for (const box of boxes) box.checked = params.getAll(box.name).includes(box.value);
    // Older shared searches without an explicit order were alphabetical.
    const legacy = params.has('q') || groups.some((group) => params.has(group.dataset.filterCount!));
    field =
      headings.find((button) => button.dataset.sort === params.get('sort'))?.dataset.sort ??
      (legacy ? 'name' : 'overall');
    direction =
      params.has('direction') || params.has('sort') || legacy
        ? params.get('direction') === 'desc'
          ? 'desc'
          : 'asc'
        : 'desc';
    render(false);
  }

  for (const button of headings) {
    button.disabled = false;
    button.addEventListener('click', () => sortBy(button.dataset.sort!));
  }
  picker.addEventListener('change', () => sortBy(picker.value));
  reverse.addEventListener('click', () => sortBy(field));
  trigger.addEventListener('click', () => {
    trigger.setAttribute('aria-expanded', 'true');
    panel.showModal();
  });
  for (const close of panel.querySelectorAll('[data-close-filters]'))
    close.addEventListener('click', () => panel.close());
  show.addEventListener('click', () => requestAnimationFrame(showFirstMatch));
  panel.addEventListener('close', () => trigger.setAttribute('aria-expanded', 'false'));
  panel.addEventListener('click', (event) => {
    if (event.target !== panel) return;
    const { top, bottom, left, right } = panel.getBoundingClientRect();
    if (event.clientY < top || event.clientY > bottom || event.clientX < left || event.clientX > right)
      panel.close();
  });
  clear.addEventListener('click', () => {
    for (const box of boxes) box.checked = false;
    render(true);
    show.focus();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    search.blur();
    showFirstMatch();
  });
  form.addEventListener('input', () => render(true));
  form.addEventListener('reset', (event) => {
    event.preventDefault();
    search.value = '';
    for (const box of boxes) box.checked = false;
    field = 'overall';
    direction = 'desc';
    render(true);
    search.focus({ preventScroll: true });
  });
  root.querySelector('[data-reset]')!.addEventListener('click', () => form.reset());
  // A link to the scoring explanation must not clear a comparison.
  function readLocation() {
    if (!location.hash || location.hash.includes('=')) restore();
  }
  window.addEventListener('hashchange', readLocation);
  window.addEventListener('pageshow', () => requestAnimationFrame(readLocation));
  restore();
  tools.hidden = false;

  // Reserve a slot beside the filters. The shared widget still handles eligibility,
  // the header trigger, expansion, dismissal, focus restoration and measurement.
  const support = document.querySelector<HTMLElement>('.floating-widgets:has([data-referral-widget])');
  if (support) tools.append(support);
  new ResizeObserver(() => {
    root.style.setProperty('--tools-height', tools.offsetHeight + 'px');
  }).observe(tools);
}
