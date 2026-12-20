import { arcade } from './arcade';
import { normalizeSearch } from '../../lib/guideSearch';
import { paths } from './paths';
import { progress } from './progress';
import { deferredPlayer, keepReminderCompact } from './practiceView';

function link(href: string, title: string) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = title;
  return a;
}
function text(tag: string, value: string) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}
type Group = { id: string; label: string; keys: string[]; intro?: string; guest?: string[]; guide?: string; };
type Route = { selected?: HTMLAnchorElement; heading: HTMLElement; target: HTMLElement };
export function library(root: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const all = <T extends HTMLElement = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
  const heroGrid = get('[data-heroes]'), playlists = get('[data-paths]');
  const list = get('[data-list]'), cards = get('[data-choices-list]'), current = get('[data-current]');
  const currentTitle = get('[data-current-title]'), listTitle = get('#list-title');
  // Native lazy loading looks far below the fold and into hidden scroll regions.
  // Load portraits only when a player can see them, including in the modal rail.
  function showPhoto(img:HTMLImageElement) {
    if (!img.dataset.src) return;
    img.src = img.dataset.src;
    delete img.dataset.src;
  }
  function observePhotos(selector:string, root:HTMLElement|null, margin:string) {
    const items = all<HTMLImageElement>(selector);
    if (!('IntersectionObserver' in window)) return items.forEach(showPhoto);
    const observer = new IntersectionObserver(changes=>{
      for (const entry of changes) {
        if (!entry.isIntersecting) continue;
        showPhoto(entry.target as HTMLImageElement);
        observer.unobserve(entry.target);
      }
    },{root,rootMargin:margin});
    items.forEach(img=>observer.observe(img));
  }
  observePhotos('[data-hero] img',null,'110px 0px');
  observePhotos('.map-portrait',get('#collection'),'24px 0px');
  keepReminderCompact(get('[data-practice-area]'));
  const shell = deferredPlayer(get('[data-player]'));
  const rows = new Map(all<HTMLAnchorElement>('.map-row').map(a => [a.dataset.key!, a]));
  const heroes = new Map(all<HTMLAnchorElement>('[data-hero]').map(a => [a.dataset.hero!, a]));
  const title = (slug:string) => heroes.get(slug)!.querySelector('strong')!.textContent!;
  const guide = (slug: string) => link('/heroes/' + slug + '/', title(slug) + ' Hero Guide ↗');
  const goal = (row: Element) => row.querySelector('.map-copy span')!.textContent!;
  const subject = (row: Element) => row.querySelector('.map-copy strong')!.textContent!;
  const games = arcade(root,shell,rows);
  const groups = new Map<string, Group>();
  groups.set('fun',{id:'fun',label:'Just for Fun',
    keys:all<HTMLAnchorElement>('.fun-games a').map(a=>a.hash.split('/')[1])});
  const matches = (role: 'primary' | 'support', slug: string) => [...rows].filter(([, a]) =>
    a.dataset[role]?.split(' ').includes(slug)).map(([key])=>key);
  for (const slug of heroes.keys()) {
    const id = 'hero-' + slug;
    const about = matches('primary',slug);
    const ranked = heroes.get(slug)!.dataset.feature?.split(' ').filter(k=>about.includes(k)) ?? [];
    groups.set(id, { id, label: title(slug), keys: [...new Set([...ranked,...about])], guest: matches('support',slug), guide: slug });
  }
  for (const shortcut of all<HTMLAnchorElement>('.shortcut')) {
    const id = shortcut.hash.slice(1);
    groups.set(id, { id, label: shortcut.querySelector('strong')!.textContent!,
      keys: [...rows].filter(([,row]) => row.dataset.skill === id.slice(6)).map(([k])=>k) });
  }
  for (const path of paths) {
    const id = 'path-' + path.slug;
    groups.set(id, {id, keys: path.keys, label: path.title, intro: path.intro});
  }
  const find = get<HTMLInputElement>('#hero-find');
  const aliases = new Map([...heroes].map(([slug]) => [slug,
    normalizeSearch(title(slug) + ' ' + slug + ' ' + (heroes.get(slug)?.dataset.aliases ?? ''))]));
  function filterHeroes() {
    const query = normalizeSearch(find.value);
    let count = 0;
    for (const [slug, hero] of heroes) {
      hero.hidden = !aliases.get(slug)!.includes(query);
      if (!hero.hidden) count++;
    }
    get('#hero-results').textContent = query
      ? count ? count + (count === 1 ? ' matching hero' : ' matching heroes') : 'No heroes found. Try a different name.'
      : '';
  }
  find.oninput = filterHeroes;
  find.onkeydown = e => {
    if (e.key === 'Enter') heroGrid.querySelector<HTMLAnchorElement>('[data-hero]:not([hidden])')?.click();
  };
  const storage = get('[data-store]');
  function updateProgress() {
    const done = new Set<string>();
    for (const [key,row] of rows) {
      const cleared = progress.current(key).cleared;
      if (cleared) done.add(key);
      row.toggleAttribute('data-cleared',cleared);
      row.querySelector('.map-marker')!.textContent = cleared ? '✓' : '›';
    }
    get('[data-progress]').textContent = done.size + ' / ' + rows.size + ' solved';
    const completed = (group: Group) => group.keys.filter(key => done.has(key)).length;
    for (const [slug,hero] of heroes) {
      const g = groups.get('hero-' + slug)!;
      if (g.keys.length) {
        const n = completed(g);
        hero.querySelector('span')!.textContent = n ? n + ' / ' + g.keys.length + ' solved' :
          g.keys.length + (g.keys.length === 1 ? ' map' : ' maps');
        const fresh = hero.querySelector('small');
        if (fresh) fresh.hidden = !g.keys.some(k => rows.get(k)!.hasAttribute('data-new') && !done.has(k));
        hero.toggleAttribute('data-complete',n === g.keys.length);
      }
    }
    for (const a of all<HTMLAnchorElement>('.training-path')) {
      const g = groups.get(a.hash.slice(1))!;
      a.querySelector('small')!.textContent = completed(g) + ' / ' + g.keys.length + ' solved  →';
    }
    if (!progress.persistent()) storage.textContent = 'Storage is off. Progress lasts while this page stays open.';
  }
  updateProgress();
  window.addEventListener('storage', updateProgress);
  const jump = (id:string) => { location.hash = id; };
  function groupView(g: Group): Route {
    list.hidden = false;
    const isPath = g.id.startsWith('path-');
    const trail = get('[data-trail]');
    trail.replaceChildren(g.guide ? link('#heroes','← Heroes') : isPath ? link('#paths','← Learning paths') : link('#skills','← All skills'));
    if (g.guide) trail.append(guide(g.guide));
    listTitle.textContent = g.label;
    get('[data-summary]').textContent = g.intro ?? '';
    cards.replaceChildren();
    function append(keys: string[], label?: string) {
      if (!keys.length) return;
      if (label) cards.append(text('h3', label));
      const ordered = document.createElement('ol');
      for (const [i,key] of keys.entries()) {
        const row = rows.get(key)!;
        const a = link('#' + g.id + '/' + key, '');
        const icon = row.querySelector('img')!.cloneNode() as HTMLImageElement;
        showPhoto(icon);
        const copy = text('span','');
        const label = progress.current(key).cleared ? '✓ Solved' : row.dataset.level!;
        copy.append(text('strong',goal(row)),text('small',subject(row) + ' · ' + label));
        a.append(text('span',String(i+1)),icon,copy,text('b','→'));
        const item = document.createElement('li');
        item.append(a);
        ordered.append(item);
      }
      cards.append(ordered);
    }
    if (isPath) {
      const last = progress.read('tm.path.' + g.id, (x: unknown): x is string => typeof x === 'string' && g.keys.includes(x));
      const open = g.keys.find(k => !progress.current(k).state?.solved);
      const resume = last && !progress.current(last).state?.solved ? last : open;
      const start = link('#' + g.id + '/' + (resume ?? g.keys[0]), !resume ? 'Practise again ↻' : last ? 'Resume path →' : 'Start path →');
      start.className = 'path-start';
      if (!resume) start.onclick = () => { for (const key of g.keys) progress.repeat(key); };
      cards.append(start);
    }
    append(g.keys, g.guide ? 'About ' + g.label : undefined);
    if (g.guest) append(g.guest, 'Featuring ' + g.label);
    return { heading:listTitle, target:list };
  }
  function practise(key:string, context:Group|undefined, focus:boolean): Route {
    const row = rows.get(key)!;
    const g = context ?? groups.get('skill-' + row.dataset.skill)!;
    const keys = g.keys.includes(key) ? g.keys : g.guest!;
    const index = keys.indexOf(key);
    const path = g.id.startsWith('path-');
    const prefix = context ? g.id + '/' : '';
    const fun = g.id === 'fun';
    const back = fun ? '#arcade' : g.id.startsWith('skill-') ? '#maps-' + g.id.slice(6) : '#' + g.id;
    if (path) progress.write('tm.path.' + g.id, key);
    current.hidden = false;
    currentTitle.textContent = fun ? row.dataset.fun! : goal(row);
    get('[data-current-progress]').textContent = row.dataset.level + ' · ' + (index+1) + ' / ' + keys.length;
    get('[data-current-trail]').replaceChildren(link(back, '← ' + (fun ? 'Arcade' : g.label)), link('#heroes','All heroes'));
    get('[data-fallback]').textContent = row.dataset.why!;
    const primary = row.dataset.primary!.split(' ');
    const backTo = [...new Set([...(g.guide ? [g.guide] : []), ...primary])];
    get('[data-guide-links]').replaceChildren(...backTo.map(guide));
    get('#timing').hidden = key !== 'bellator-3';
    const again = get<HTMLButtonElement>('[data-again]');
    again.onclick = () => { progress.repeat(key); practise(key, context, true); };
    const next = keys[index+1];
    void shell.open({ key, hero:g.guide ?? primary[0], family:row.dataset.family,
      surface:fun ? 'fun' : 'academy', focus, nextLabel: next ? 'Next map →' : fun ? 'Back to Arcade →' : path ? 'Review path →' : 'More practice →',
      onAction:updateProgress, onNext:()=>jump(next ? prefix + next : back.slice(1)) });
    return {selected:row, heading:currentTitle, target:current};
  }
  function show(hash:string, focus:boolean): Route {
    shell.close();
    games.clear();
    for (const panel of [heroGrid,playlists,list,current]) panel.hidden = true;
    const [base, requested] = hash.split('/');
    const group = groups.get(base.replace(/^maps-/,'skill-'));
    const active = ['arcade','daily','fun'].includes(base) ? 'arcade' : base.startsWith('path') ? 'paths' : base.startsWith('hero') ? 'heroes' : 'skills';
    for (const a of all<HTMLAnchorElement>('.academy-jumps a')) {
      if (a.hash === '#' + active) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current');
    }
    if (base==='daily') return games.daily(focus);
    if (base==='arcade' || (base==='fun' && !group?.keys.includes(requested))) return games.lobby();
    if (group) {
      if (requested && (group.keys.includes(requested) || group.guest?.includes(requested))) return practise(requested, group, focus);
      if (base.startsWith('skill-')) return practise(group.keys[0], group, focus);
      return groupView(group);
    }
    if (base==='timing') {
      const route = practise('bellator-3',undefined,false);
      const timing = get('#timing');
      get<HTMLDetailsElement>('#timing details').open=true;
      return { ...route, heading:get('#timing summary'), target:timing };
    }
    if (rows.has(base)) return practise(base, undefined, focus);
    if (base === 'paths') {
      playlists.hidden = false;
      return {heading:get('#paths'),target:playlists};
    }
    heroGrid.hidden = false;
    playlists.hidden = false;
    const target = base === 'heroes' ? get('#heroes') : get('#skills');
    return {heading:target,target};
  }
  return {show, accepts: (hash:string) => {
    const key = hash.split('/')[0];
    return rows.has(key) || groups.has(key.replace(/^maps-/,'skill-')) || ['heroes','paths','skills','timing','arcade','daily'].includes(key);
  }};
}
