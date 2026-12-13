import {
  createSearchMeasurement,
  destinationType,
  matchGuides,
  normalizeSearch,
  type GuideEntry,
} from '../lib/guideSearch';

declare const gtag: (action: string, name: string, data: object) => void;

const menu = document.querySelector<HTMLDetailsElement>('.tm-menu');
const finder = document.querySelector<HTMLDialogElement>('.tm-finder');
const openSearch = document.querySelector<HTMLButtonElement>('[data-open-search]');
if (menu && finder && openSearch) {
  const field = finder.querySelector('input')!;
  const results = finder.querySelector<HTMLElement>('.tm-results')!;
  const status = finder.querySelector<HTMLElement>('.tm-search-status')!;
  let entries: GuideEntry[] = [];
  let request = 0;
  let composing = false;
  const measurement = createSearchMeasurement(
    () => finder.open && !document.hidden && !composing,
    (view) => {
      if (typeof gtag !== 'function') return false;
      gtag('event', 'guide_search_view', view);
      return true;
    },
  );

  function render() {
    if (!entries.length || !finder?.open || composing) return;
    const q = normalizeSearch(field.value);
    const rows = matchGuides(entries, q);
    measurement.update(q, rows.length);
    status.textContent = !rows.length
      ? 'No matches. Try another name.'
      : q
        ? rows.length + ' matching ' + (rows.length === 1 ? 'result' : 'results')
        : 'Browse guides';
    results.replaceChildren();
    for (const entry of rows) {
      const [name, path] = entry;
      const link = document.createElement('a');
      link.textContent = name;
      link.href = path;
      link.dataset.ga4NavSection = 'search';
      link.dataset.destinationType = destinationType(entry);
      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      link.append(arrow);
      results.append(link);
    }
    results.scrollTop = 0;
  }
  async function show() {
    if (!menu || !finder || finder.open) return;
    const current = ++request;
    measurement.reset();
    composing = false;
    menu.open = false;
    field.value = '';
    finder.showModal();
    field.focus();
    if (!entries.length) {
      status.textContent = 'Loading guides…';
      try {
        const response = await fetch('/guide-index.json');
        if (!response.ok) throw Error('Index unavailable');
        const index = await response.json();
        if (!Array.isArray(index) || !index.length) throw Error('Index empty');
        if (current !== request || !finder.open) return;
        entries = index;
      } catch {
        if (current !== request || !finder.open) return;
        status.textContent = 'Search is unavailable. Close this window and use the menu to browse guides.';
        return;
      }
    }
    render();
  }
  field.addEventListener('compositionstart', () => {
    composing = true;
    measurement.reset();
  });
  field.addEventListener('compositionend', () => {
    composing = false;
    render();
  });
  field.oninput = render;
  field.onkeydown = (e) => {
    if (composing || e.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      results.querySelector('a')?.click();
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      results.querySelector('a')?.focus();
    }
  };
  results.addEventListener('keydown', (e) => {
    if (!(e.target instanceof HTMLAnchorElement)) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next =
        e.key === 'ArrowDown' ? e.target.nextElementSibling : (e.target.previousElementSibling ?? field);
      if (next instanceof HTMLElement) next.focus();
    }
  });
  results.addEventListener('click', (e) => {
    const link = e.target instanceof Element && e.target.closest('a');
    if (!link || e.defaultPrevented) return;
    // Flush an immediate selection before Layout's document-level nav_click listener runs.
    const id = measurement.flush();
    if (id) link.dataset.searchStateId = id;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    finder.close();
    if (link.hash && link.pathname === location.pathname && link.search === location.search) {
      // Native hash navigation keeps history. Move keyboard focus past the closed modal as well.
      const target = document.getElementById(link.hash.slice(1));
      if (target)
        requestAnimationFrame(() => {
          if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: 'start' });
        });
    }
  });
  finder.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.isComposing && !composing) {
      e.preventDefault();
      finder.close();
    }
  });
  finder.addEventListener('close', () => {
    if (finder.open) return;
    ++request;
    measurement.reset();
  });
  document.addEventListener('visibilitychange', measurement.schedule);
  openSearch.hidden = !finder.showModal;
  openSearch.onclick = show;
  finder.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => finder.close();
  finder.onclick = (e) => {
    const r = finder.getBoundingClientRect();
    if (
      e.target === finder &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      finder.close();
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
    if (
      e.key === '/' &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.defaultPrevented &&
      !document.querySelector('dialog[open]') &&
      e.target instanceof Element &&
      !e.target.closest('input,textarea,select,[contenteditable]')
    ) {
      e.preventDefault();
      show();
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target instanceof Element && (!menu.contains(e.target) || e.target.closest('a'))) menu.open = false;
  });
  menu.addEventListener('focusout', () => {
    requestAnimationFrame(() => {
      if (!menu.contains(document.activeElement)) menu.open = false;
    });
  });
}
export {};
