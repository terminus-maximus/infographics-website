import { library } from './library';
import { normalizeSearch } from '../../lib/guideSearch';

const page = document.querySelector<HTMLElement>('.academy')!;
const rail = page.querySelector<HTMLElement>('#library')!;
const home = rail.parentElement!;
const index = rail.querySelector<HTMLElement>('#collection')!;
const dialog = page.querySelector<HTMLDialogElement>('#map-dialog')!;
const bar = page.querySelector<HTMLElement>('.phone-bar')!;
const search = rail.querySelector<HTMLInputElement>('#map-search')!;
const clear = rail.querySelector<HTMLButtonElement>('#clear-find')!;
const empty = index.querySelector<HTMLElement>('.no-rows')!;
const status = rail.querySelector<HTMLElement>('#found')!;
const mobile = matchMedia('(max-width: 1120px)');

const entries = Array.from(index.querySelectorAll<HTMLAnchorElement>('.map-row'), (link) => ({
  link,
  words: normalizeSearch(link.dataset.search!),
}));
const groups = Array.from(index.querySelectorAll<HTMLAnchorElement>('.source-heading'), (heading) => ({
  heading,
  hash: heading.hash,
  list: heading.parentElement!,
}));

// Search narrows shortcuts without moving or resetting the active map.
function filter() {
  const words = search.value.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);
  clear.hidden = !search.value;
  let count = 0;
  for (const entry of entries) {
    entry.link.hidden = !words.every((word) => entry.words.includes(word));
    if (!entry.link.hidden) count++;
  }
  for (const { list, heading, hash } of groups) {
    list.hidden = !list.querySelector('.map-row:not([hidden])');
    // A filtered group title could lead to a map outside the results.
    if (words.length) heading.removeAttribute('href');
    else heading.href = hash;
  }
  empty.hidden = count > 0;
  status.textContent = count + (count === 1 ? ' matching map' : ' matching maps');
  index.scrollTop = 0;
}
function clearSearch() {
  search.value = '';
  filter();
  search.focus({ preventScroll: true });
}
clear.onclick = empty.querySelector('button')!.onclick = clearSearch;
search.addEventListener('input', filter);
search.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && search.value) {
    event.preventDefault();
    clearSearch();
  }
  if (event.key === 'Enter' || event.key === 'ArrowDown') {
    const first = index.querySelector<HTMLAnchorElement>('.map-row:not([hidden])');
    if (!first) return;
    event.preventDefault();
    if (event.key === 'Enter') first.click();
    else first.focus();
  }
});

let current: HTMLAnchorElement | undefined;
function revealCurrent() {
  if (!current?.offsetWidth) return;
  const row = current.getBoundingClientRect();
  const box = index.getBoundingClientRect();
  if (row.top < box.top || row.bottom > box.bottom) {
    index.scrollTop += row.top - box.top - Math.min(70, box.height / 3);
  }
}

let inset = 0;
let frame = 0;
function updatePosition() {
  frame = 0;
  if (dialog.open) return;
  if (!mobile.matches) {
    const top = Math.max(14, home.getBoundingClientRect().top);
    const height = Math.round(Math.max(270, innerHeight - top - 15)) + 'px';
    if (rail.style.getPropertyValue('--rail-h') !== height) rail.style.setProperty('--rail-h', height);
  }

}
function schedule() {
  if (!frame) frame = requestAnimationFrame(updatePosition);
}
function measure() {
  // Leave room for the game in landscape and with enlarged text.
  const stick = mobile.matches && innerHeight >= 510 && bar.offsetHeight < innerHeight * 0.22;
  bar.classList.toggle('floating', stick);
  inset = stick ? bar.offsetHeight : 0;
  page.style.setProperty('--practice-inset', inset + 'px');
  schedule();
}

// Move the same index into a native modal on smaller screens. Preserve focus on dismissal.
bar.querySelector<HTMLButtonElement>('#open-list')!.onclick = () => {
  dialog.append(rail);
  dialog.showModal();
  rail.querySelector<HTMLButtonElement>('#close-list')!.focus({ preventScroll: true });
  revealCurrent();
};
rail.querySelector<HTMLButtonElement>('#close-list')!.onclick = () => dialog.close();
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  home.append(rail);
  measure();
});
mobile.addEventListener('change', () => {
  if (dialog.open) dialog.close();
  measure();
});

const browser = library(page);
function followHash(focus: boolean) {
  if (dialog.open) dialog.close();
  if (search.value) { search.value = ''; filter(); }
  current?.removeAttribute('aria-current');
  const { selected, heading, target } = browser.show(location.hash.slice(1), focus);
  current = selected;
  current?.setAttribute('aria-current','location');
  const top = target.getBoundingClientRect().top + scrollY;
  if (focus) heading.focus({ preventScroll: true });
  if (location.hash) window.scrollTo({top: Math.max(0, top-inset-10), behavior:'instant'});
  else if (focus) window.scrollTo({top:0,behavior:'instant'});
  requestAnimationFrame(() => { schedule(); revealCurrent(); });
  if (!focus && location.hash && document.readyState !== 'complete') {
    // Native fragment navigation runs again as fonts and images finish loading.
    const initial = location.hash;
    window.addEventListener('load', () => requestAnimationFrame(() => {
      const y = target.getBoundingClientRect().top;
      if (location.hash === initial && y >= -5 && y < inset + 8) {
        window.scrollBy({top: y - inset - 10, behavior:'instant'});
      }
    }), { once: true });
  }
}
page.addEventListener('click', event => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey ||
      event.altKey || event.button || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link?.hash || !browser.accepts(link.hash.slice(1))) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  followHash(true);
});
window.addEventListener('hashchange', () => followHash(true));
window.addEventListener('resize', measure);
window.addEventListener('scroll', schedule, { passive: true });
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(measure).observe(bar);
  new ResizeObserver(schedule).observe(page.querySelector('#play-area')!);
}
bar.hidden = false;
rail.querySelector<HTMLElement>('.map-search')!.hidden = false;
measure();
followHash(false);
