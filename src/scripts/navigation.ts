import {
  createSearchMeasurement,
  destinationType,
  matchGuides,
  normalizeSearch,
  type GuideEntry,
} from '../lib/guideSearch';

declare const gtag: (action: string, name: string, data: object) => void;

// Let native links handle history and navigation. Keep focus on same-page destinations.
function followLink(dialog: HTMLDialogElement, link: HTMLAnchorElement, event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  dialog.close();
  if (link.hash && link.pathname === location.pathname && link.search === location.search) {
    const target = document.getElementById(link.hash.slice(1));
    if (target)
      requestAnimationFrame(() => {
        if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start' });
      });
  }
}

function setupDrawer() {
  const fallback = document.querySelector<HTMLDetailsElement>('.tm-menu');
  const icon = fallback?.querySelector('summary svg');
  const nav = fallback?.querySelector<HTMLElement>('#explore-menu');
  const trigger = document.querySelector<HTMLButtonElement>('.tm-menu-toggle');
  const drawer = document.querySelector<HTMLDialogElement>('.tm-drawer');
  if (!fallback || !icon || !nav || !trigger || !drawer?.showModal) return;

  // Reuse the server-rendered links, including their section IDs and analytics attributes.
  trigger.append(icon);
  drawer.append(nav);
  fallback.remove();
  trigger.hidden = false;
  trigger.onclick = () => {
    trigger.focus({ preventScroll: true });
    drawer.showModal();
  };
  drawer.querySelector('button')!.onclick = () => drawer.close();
  drawer.onclick = (event) => {
    if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) {
      drawer.close();
      return;
    }
    const link = event.target instanceof Element && event.target.closest('a');
    if (link && !event.defaultPrevented) followLink(drawer, link, event);
  };
  nav.addEventListener('toggle', (event) => {
    if (event.target instanceof HTMLDetailsElement && event.target.open) {
      event.target.closest('.tm-menu-row')?.scrollIntoView({ block: 'nearest' });
    }
  }, true);
}

setupDrawer();

const finder = document.querySelector<HTMLDialogElement>('.tm-finder');
const openSearch = document.querySelector<HTMLButtonElement>('[data-open-search]');
if (finder && openSearch) {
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
    if (!finder || finder.open) return;
    const current = ++request;
    measurement.reset();
    composing = false;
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
    followLink(finder, link, e);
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
}
export {};
