import { coverage, initialPair, rankPairs, type Matchup } from './coverage';

// Read the ranked links from the static guide. No replay data goes to the client.
export function setupComparison(root: HTMLElement) {
  const find = (s:string) => root.querySelector<HTMLElement>(s)!;
  const list = (s:string) => [...root.querySelectorAll<HTMLElement>(s)];
  const rows = list('[data-boss]'), markers = list('[data-marker]');
  const names = new Map(markers.map(el => [el.dataset.marker!,el.dataset.name!]));
  const selects = [...root.querySelectorAll<HTMLSelectElement>('[data-position-team]')];
  const [one,two] = selects;
  const teams = [...one.options].map(o => o.value);
  const scope = list('[data-season]'), filters = list('[data-filter]');
  const info = new Map<HTMLElement,Matchup>(rows.map(row => [row,{
    boss:row.dataset.boss!,
    meta:row.querySelector<HTMLElement>('[data-pick="META"]')?.dataset.team,
    alternate:row.querySelector<HTMLElement>('[data-pick="ALTERNATE"]')?.dataset.team
  }]));
  const text = (key:string,label:string) => {
    const el = find('[data-' + key + ']');
    el.textContent = label;
    el.hidden = !label;
  };
  const pressed = (button:HTMLElement, state:boolean) => button.setAttribute('aria-pressed',String(state));
  const bossList = (keys:string[]) => keys.map(b => names.get(b)).join(', ');
  const params = new URLSearchParams(location.search);
  let season = scope.find(el => el.dataset.season === params.get('season'))?.dataset.season ?? '';
  let filter = 'all';
  const oldTarget = rows.find(row => '#' + row.id === location.hash);
  if (oldTarget && season && !oldTarget.querySelector('[data-loop="' + season + '"]')) season = '';

  function encounters() {
    const slots = new Map(list('.rm-opponent [data-loop="' + season + '"]').map(el =>
      [el.closest<HTMLElement>('[data-boss]')!.dataset.boss!,el.dataset] as const));
    const place = (el:HTMLElement) => Number(slots.get(el.dataset.boss ?? el.dataset.marker!)?.position ?? rows.length);
    const order = (a:HTMLElement,b:HTMLElement) => place(a) - place(b);
    const active = rows.filter(row => season ? slots.has(row.dataset.boss!) : row.dataset.recent === 'true').sort(order);
    find('.rm-meter').append(...[...markers].sort(order));
    find('.rm-matrix').append(...[...rows].sort(order));
    const fights = active.map(row => info.get(row)!);
    return { active, slots, fights, pairs:rankPairs(fights,teams) };
  }

  let view = encounters();
  let { first, second } = initialPair(view.pairs,teams,params.get('team'),params.get('partner'));

  function pairButtons() {
    const buttons = view.pairs.map(pair => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.pair = pair.first + '+' + pair.second;
      const label = document.createElement('span');
      label.textContent = pair.first + ' + ' + pair.second;
      const gold = document.createElement('b');
      gold.textContent = pair.gold.length + '/' + pair.total + ' META';
      const other = document.createElement('span');
      other.textContent = pair.blue.length + ' Alt · ' + pair.gaps.length + (pair.gaps.length === 1 ? ' gap' : ' gaps');
      button.append(label, gold, other);
      button.addEventListener('click', () => {
        first = pair.first;
        second = pair.second;
        choose();
        one.focus({preventScroll:true});
        root.scrollIntoView({block:'start'});
      });
      return button;
    });
    find('.rm-pairs').replaceChildren(...buttons);
  }

  const labels:Record<string,string> = {all:'All',gold:'META',blue:'Alternate only',gaps:'Gaps'};
  function render() {
    const {active,slots,fights,pairs} = view;
    const {gold,blue,gaps,added,upgrades,newGold,total} = coverage(fights,first,second);
    const best = pairs[0];
    const selected = [first,second].filter(Boolean);
    const counts: Record<string,number> = {all:total,gold:gold.length,blue:blue.length,gaps:gaps.length};
    if (!counts[filter]) filter = 'all';
    for (const b of filters) {
      const id = b.dataset.filter!;
      b.textContent = labels[id] + ' (' + counts[id] + ')';
      pressed(b,id === filter);
      b.toggleAttribute('disabled',!counts[id]);
    }
    for (const button of scope) pressed(button,button.dataset.season === season);
    for (const button of list('[data-pair]')) pressed(button,button.dataset.pair!.split('+').every(t => selected.includes(t)));
    for (const [i,select] of selects.entries()) {
      select.value = i ? second : first;
      const holder = select.closest<HTMLElement>('.rm-field')!;
      holder.dataset.team = select.value;
      for (const img of holder.querySelectorAll<HTMLElement>('[data-portrait]')) img.hidden = img.dataset.portrait !== select.value;
    }
    for (const option of two.options) option.disabled = option.value === first;
    const strongest = (key:string) => gold.includes(key) ? 'gold' : blue.includes(key) ? 'blue' : 'gaps';
    const label = (key:string) => gold.includes(key) ? 'META' : blue.includes(key) ? 'Alt' : 'Gap';
    for (const row of rows) {
      const boss = row.dataset.boss!;
      row.hidden = !active.includes(row) || filter !== 'all' && strongest(boss) !== filter;
      for (const pick of row.querySelectorAll<HTMLElement>('.rm-pick')) {
        pick.classList.toggle('mine',selected.includes(pick.dataset.team!));
      }
      const links = [...row.querySelectorAll<HTMLElement>('[data-maps]')];
      for (const link of links) link.hidden = !!season && !link.dataset.maps!.split(' ').includes(season);
      const group = row.querySelector<HTMLElement>('.rm-limited');
      if (group) group.hidden = !links.some(link => !link.hidden);
    }
    for (const flag of list('[data-loop]')) flag.hidden = flag.dataset.loop !== season;
    for (const marker of markers) {
      const boss = marker.dataset.marker!;
      const pair = fights.find(f => f.boss === boss);
      marker.hidden = !pair;
      if (!pair) continue;
      const role = label(boss);
      const tier = slots.get(boss)?.tier;
      marker.dataset.role = strongest(boss);
      marker.querySelector<HTMLElement>('.rm-short')!.textContent = tier || boss;
      marker.querySelector<HTMLElement>('[data-role-name]')!.textContent = role;
      const title = [tier,names.get(boss),role === 'Alt' ? 'Alternate' : role,
        role === 'META' ? pair.meta : role === 'Alt' ? pair.alternate : undefined].filter(Boolean).join(' · ');
      marker.setAttribute('aria-label',title);
      marker.title = title;
    }
    find('.rm-meter').classList.toggle('rm-loop',!!season);
    const full = gold.length === total && total > 0;
    text('tally',gold.length + ' / ' + total + ' META');
    text('alt',blue.length + ' Alternate only');
    text('missing',gaps.length + (gaps.length === 1 ? ' gap' : ' gaps'));
    text('ceiling',full ? 'All bosses in gold' : best && gold.length === best.gold.length ? 'Best possible with two teams' :
      best ? 'Best pair · ' + best.gold.length + ' / ' + total + ' META' : '');
    text('best',best ? best.first + ' + ' + best.second + ' · ' + best.gold.length + '/' + total + ' META' : '');
    text('gain',second ? second + ' adds ' + newGold.length + ' META ' + (newGold.length === 1 ? 'pick' : 'picks') : first + ' on its own');
    text('extra',second ? added.length ? 'New matchups · ' + added.map(b => names.get(b) + ' (' + label(b) + ')').join(', ') :
      'No additional bosses.' : 'Pick a second team to see what changes.');
    text('upgrade',upgrades.length ? 'Alternate → META · ' + bossList(upgrades) : '');
    text('missing-title',full ? 'Every boss has a META pick' : 'Who takes the remaining gold?');
    const needed = find('[data-needed]');
    needed.replaceChildren();
    if (full) needed.textContent = 'Open a portrait to check its lineup and replays.';
    else {
      const groups = new Map<string,string[]>();
      for (const {boss,meta} of fights.filter(f => !gold.includes(f.boss))) {
        const team = meta || 'No recent pick';
        groups.set(team,[...(groups.get(team) ?? []),boss]);
      }
      for (const [team,bosses] of groups) {
        const line = document.createElement('span');
        line.textContent = team + ' · ' + bossList(bosses);
        needed.append(line);
      }
    }
    const exact = active.filter(row => gold.includes(row.dataset.boss!) &&
      Number(row.querySelector<HTMLElement>('[data-pick="META"] [data-exact-runs]:not([hidden])')?.dataset.exactRuns) > 0).length;
    const proof = season && gold.length ? 'Exact tier and map replays for ' + exact + ' of your ' + gold.length + ' META ' +
      (gold.length === 1 ? 'pick.' : 'picks.') : '';
    text('proof',proof);
    text('context',(season ? 'Season ' + season + ' uses the L4–M3 bosses. ' : '') +
      'Gold counts each boss’s top lineup once. A blue Alternate or a map-specific Viable swap earns no gold.');
    for (const card of list('[data-choice]')) {
      card.hidden = !selected.includes(card.dataset.choice!);
      const group = card.querySelector<HTMLElement>('.rt-map-links');
      if (group) {
        const links = [...group.querySelectorAll<HTMLElement>('[data-map-seasons]')];
        for (const link of links) link.hidden = !!season && !link.dataset.mapSeasons!.split(' ').includes(season);
        group.hidden = !links.some(link => !link.hidden);
      }
    }
    for (const link of root.querySelectorAll<HTMLAnchorElement>('[data-check]')) {
      link.href = link.dataset.check + (season ? '?season=' + season : '') + '#roster';
    }
    text('announce',selected.join(' and ') + (season ? ', season ' + season : '') + '. ' +
      gold.length + ' of ' + total + ' META, ' + blue.length + ' Alternate only, ' + gaps.length + ' gaps. ' + proof +
      (filter !== 'all' ? ' Showing ' + counts[filter] + ' ' + labels[filter] + ' matchups.' : ''));
  }

  function choose(persist = true) {
    filter = 'all';
    const builds = find('.rm-builds');
    for (const team of [first,second]) {
      const card = list('[data-choice]').find(el => el.dataset.choice === team);
      if (card) builds.append(card);
    }
    if (persist && location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.set('team',first);
      url.searchParams.set('partner',second || 'none');
      if (season) url.searchParams.set('season',season);
      else url.searchParams.delete('season');
      if (url.hash.startsWith('#fight-') && !view.active.some(r => '#' + r.id === url.hash)) url.hash = 'compare';
      if (location.href !== url.href) history.replaceState(history.state,'',url);
    }
    render();
  }
  one.addEventListener('change', () => {
    if (one.value === second) second = first;
    first = one.value;
    choose();
  });
  two.addEventListener('change', () => {
    second = two.value === first ? '' : two.value;
    choose();
  });
  for (const el of scope) el.addEventListener('click', () => {
    season = el.dataset.season!;
    view = encounters();
    pairButtons();
    choose();
  });
  for (const el of filters) el.addEventListener('click', () => { filter = el.dataset.filter!; render(); });
  for (const el of markers) el.addEventListener('click', () => {
    if (filter !== 'all') { filter = 'all'; render(); }
  });
  pairButtons();
  find('[data-planner]').hidden = false;
  find('.rm-filter').hidden = false;
  choose(false);
}
