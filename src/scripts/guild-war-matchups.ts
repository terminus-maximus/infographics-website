import type { Matchup, Side } from '../lib/guildWarMatchups';

const condition = document.querySelector<HTMLInputElement>('#meds-up')!;
const params = new URLSearchParams(location.search);
if (params.get('meds') === 'up') condition.checked = true;

function setSample(url: URL) {
  if (condition.checked) url.searchParams.set('meds', 'up');
  else url.searchParams.delete('meds');
}

function syncLinks() {
  document.querySelectorAll<HTMLAnchorElement>('.guide-switch a, .pair-lineup, a[data-attack][data-defend]').forEach(link => {
    const url = new URL(link.href);
    setSample(url);
    link.href = url.href;
  });
}
document.querySelector('.battle-condition')!.addEventListener('change', () => {
  syncLinks();
  const url = new URL(location.href);
  setSample(url);
  history.replaceState(history.state, '', url);
});
if (condition.checked) syncLinks();

const picker = document.querySelector<HTMLElement>('[data-matchups]');
if (picker) {
  const pairs: Matchup[] = JSON.parse(picker.dataset.matchups!);
  const sides: Side[] = ['attack', 'defend'];
  const view = document.querySelector<HTMLElement>('.gw-ranked')!.dataset.guide as Side;
  const other = view === 'attack' ? 'defend' : 'attack';
  const select = (side: Side) => picker.querySelector<HTMLSelectElement>(`#pick-${side}`)!;
  const choice = (side: Side, slug: string) => picker.querySelector<HTMLAnchorElement>(
    `[data-side="${side}"] [data-lineup="${slug}"]`
  )!;

  // Keep the original team fragment, including when copied or opened in a new tab.
  // Only public, known lineup slugs enter the URL.
  function linkPair(link: HTMLAnchorElement, pair: Pick<Matchup, Side>) {
    const url = new URL(link.href);
    for (const side of sides) url.searchParams.set(side, pair[side]);
    link.href = url.href;
  }

  function populate(element: HTMLElement, pair: Matchup) {
    element.querySelectorAll<HTMLElement>('[data-field]').forEach(field => {
      field.textContent = String(pair[field.dataset.field as keyof Matchup]);
      if (field.dataset.field === 'evidence') field.toggleAttribute('data-supported', pair.evidence === 'Supported');
    });
  }

  const strips = [...document.querySelectorAll<HTMLAnchorElement>('.matchup-link')].map(link => {
    const original = pairs.find(p => p.attack === link.dataset.attack && p.defend === link.dataset.defend)!;
    const label = link.querySelector('.pair-opponent small')!.textContent;
    return { link, original, label };
  });

  function show(pair: Matchup, selected: boolean) {
    for (const side of sides) {
      const control = select(side);
      control.value = pair[side];
      const box = control.parentElement!;
      box.querySelector('span')!.textContent = control.selectedOptions[0].text;
      box.hidden = false;
      picker!.querySelectorAll<HTMLAnchorElement>(`[data-side="${side}"] [data-lineup]`).forEach(link => {
        link.hidden = link.dataset.lineup !== pair[side];
        if (!link.hidden) linkPair(link, pair);
      });
    }
    populate(picker!, pair);
    if (selected) {
      const switcher = document.querySelector<HTMLAnchorElement>('.guide-switch a')!;
      linkPair(switcher, pair);
      switcher.hash = 'matchup';
    }
    for (const { link, original, label } of strips) {
      const active = selected && original[view] === pair[view];
      const result = active ? pair : original;
      const target = choice(other, result[other]);
      const name = link.querySelector('.pair-opponent b')!;
      link.querySelector('.pair-opponent small')!.textContent = active
        ? view === 'attack' ? 'Selected defense' : 'Selected attack core'
        : label;
      name.querySelector('span')!.textContent = target.querySelector('strong')!.textContent;
      link.querySelector('img')!.src = target.querySelector('img')!.src;
      link.classList.toggle('is-selected', active);
      link.dataset.attack = result.attack;
      link.dataset.defend = result.defend;
      link.hash = result[other];
      linkPair(link, result);
      populate(link, result);
    }
  }

  const saved = pairs.find(p => sides.every(side => p[side] === params.get(side)));
  const start = saved ?? pairs.find(p => sides.every(side => p[side] === select(side).value))!;
  show(start, !!saved);
  for (const side of sides) {
    select(side).addEventListener('change', () => {
      const pair = pairs.find(p => sides.every(key => p[key] === select(key).value))!;
      show(pair, true);
      const url = new URL(location.href);
      for (const key of sides) url.searchParams.set(key, pair[key]);
      url.hash = 'matchup';
      history.replaceState(history.state, '', url);
    });
  }

  // A restored history entry must reveal the table containing the clicked row,
  // including on browsers which reload the page when navigating back.
  document.querySelectorAll<HTMLAnchorElement>('details a[data-attack][data-defend]').forEach(link => {
    linkPair(link, { attack: link.dataset.attack!, defend: link.dataset.defend! });
    link.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const row = link.closest<HTMLElement>('[id]')!;
      history.replaceState(history.state, '', '#' + row.id);
    });
  });
}

function revealTarget() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target || !target.closest('.gw-ranked')) return;
  let ancestor = target.parentElement;
  let revealed = false;
  while (ancestor) {
    if (ancestor instanceof HTMLDetailsElement && !ancestor.open) {
      ancestor.open = true;
      revealed = true;
    }
    ancestor = ancestor.parentElement;
  }
  if (revealed) target.scrollIntoView({ block: 'start' });
}
window.addEventListener('hashchange', revealTarget);
window.addEventListener('pageshow', revealTarget);
revealTarget();
