import { raidRoleNames, type Role } from '../../lib/raidTeams';

type View = Role | 'ALL';
const isRole = (value?: string): value is Role => !!value && Object.hasOwn(raidRoleNames, value);

// Keep every alternative in the HTML. Opening a boss reveals the other eligible
// rows in place, with the requested role first and one set of replays per lineup.
export function setupMatchups(sheet: HTMLElement, rows: HTMLElement[]) {
  const views = [...sheet.querySelectorAll<HTMLButtonElement>('[data-scope]')];
  const stats = sheet.querySelector<HTMLInputElement>('[data-stats]')!;
  const metric = sheet.querySelector<HTMLElement>('[data-metric]')!;
  const total = sheet.querySelector<HTMLElement>('[data-total]')!;
  const selector = sheet.querySelector<HTMLSelectElement>('[data-match-season]');
  const groups = rows.map(row => ({
    row, open:false,
    picks:[...row.querySelectorAll<HTMLElement>('[data-pick]')],
    sources:new Map([...row.querySelectorAll<HTMLElement>('[data-evidence]')].map(el => [el.dataset.evidence!,el])),
    panel:row.querySelector<HTMLElement>('.more')!,
  }));
  let view:View = 'META';
  let active = new Set<HTMLElement>();
  let season = '';
  const eligible = (el:HTMLElement) =>
    !season || !el.hasAttribute('data-maps') || el.dataset.maps!.split(' ').includes(season);
  const matches = (el:HTMLElement) => view === 'ALL' || el.dataset.pick === view;
  function render() {
    const visible:HTMLElement[] = [];
    for (const group of groups) {
      const { row, picks, panel, open } = group;
      const current = active.has(row);
      const shown = picks.filter(p => current && eligible(p) && matches(p));
      const swaps = picks.filter(p => eligible(p) && p.dataset.pick === 'VIABLE').length;
      for (const note of row.querySelectorAll<HTMLElement>('[data-swaps]')) {
        note.hidden = !swaps || open || view === 'ALL';
        note.textContent = '+ ' + swaps + (swaps === 1 ? ' swap' : ' swaps');
      }
      // A historical boss in a season is still a slot. Link it to its older picks.
      row.hidden = !current || (!shown.length && (picks.length > 0 || view === 'VIABLE'));
      row.classList.toggle('expanded', open);
      panel.hidden = picks.length > 0 && !open;
      for (const pick of picks) {
        pick.hidden = row.hidden || !eligible(pick) || (!open && !matches(pick));
        pick.querySelector('button')!.setAttribute('aria-expanded',String(open));
        if (!pick.hidden) visible.push(pick);
      }
    }
    const maps = visible.filter(p => p.dataset.pick === 'VIABLE').length;
    const mixed = maps > 0 && maps < visible.length;
    metric.textContent = mixed ? 'Score / Median' : maps ? 'Median' : 'Score';
    sheet.classList.toggle('mixed', mixed);
    const count = groups.filter(g => !g.row.hidden).length;
    total.textContent = visible.length + (visible.length === 1 ? ' lineup' : ' lineups') +
      ' across ' + count + (count === 1 ? ' boss' : ' bosses');
  }
  function order(group:typeof groups[number], preferred?:HTMLElement) {
    const priority = (p:HTMLElement) => p === preferred ? 2 : Number(matches(p));
    for (const pick of [...group.picks].sort((a,b) => priority(b) - priority(a))) {
      group.row.insertBefore(pick, group.panel);
      const source = group.sources.get(pick.dataset.lineup!)!;
      source.parentElement!.insertBefore(source,group.panel.querySelector('.map-damage'));
    }
  }
  function select(next:View) {
    view = next;
    for (const button of views) button.setAttribute('aria-pressed',String(button.dataset.scope === view));
    for (const group of groups) {
      group.open = false;
      // Sort on a filter change only. Toggling a boss must not detach the focused button.
      order(group);
    }
    render();
  }
  function setSeason(value:string, current:HTMLElement[]) {
    season = value;
    sheet.classList.toggle('season',!!value);
    active = new Set(current);
    if (selector) selector.value = season;
    const available = groups.filter(g => active.has(g.row)).flatMap(g => g.picks.filter(eligible));
    for (const evidence of sheet.querySelectorAll<HTMLElement>('[data-evidence]')) evidence.hidden = !eligible(evidence);
    for (const button of views) {
      const key = button.dataset.scope;
      const n = available.filter(p => key === 'ALL' || p.dataset.pick === key).length;
      button.disabled = !n;
      button.querySelector('b')!.textContent = String(n) + (key === 'VIABLE' ? n === 1 ? ' swap' : ' swaps' : '');
    }
    const next = views.find(b => !b.disabled && b.dataset.scope === view) ?? views.find(b => !b.disabled);
    select(isRole(next?.dataset.scope) ? next.dataset.scope : 'ALL');
  }
  function showBoss(row:HTMLElement, role:Role, teams:string[]) {
    const group = groups.find(g => g.row === row);
    if (!group || !active.has(row)) return;
    const options = group.picks.filter(p => eligible(p) && p.dataset.pick === role);
    const next = options.find(p => teams.includes(p.dataset.team!)) ?? options[0] ?? group.picks.find(eligible);
    if (next && isRole(next.dataset.pick) && (!matches(next) || row.hidden)) select(next.dataset.pick);
    else if (row.hidden) select('ALL');
    order(group,next);
    group.open = true;
    render();
    row.focus({preventScroll:true});
    row.scrollIntoView({block:'start'});
  }
  for (const group of groups) {
    for (const pick of group.picks) {
      pick.querySelector('button')!.hidden = false;
      pick.addEventListener('click', () => {
        group.open = !group.open;
        render();
        if (pick.hidden) {
          group.row.querySelector<HTMLElement>('.pick:not([hidden]) button')?.focus({preventScroll:true});
          group.row.scrollIntoView({block:'nearest'});
        }
      });
    }
  }
  for (const b of views) b.addEventListener('click', () => {
    const key = b.dataset.scope;
    if (key === 'ALL' || isRole(key)) select(key);
  });
  const syncStats = () => sheet.classList.toggle('stats',stats.checked);
  stats.addEventListener('change',syncStats);
  window.addEventListener('pageshow',syncStats);
  syncStats();
  sheet.querySelector<HTMLElement>('.controls')!.hidden = false;
  sheet.classList.add('ready');
  return { setSeason, showBoss, selector };
}
