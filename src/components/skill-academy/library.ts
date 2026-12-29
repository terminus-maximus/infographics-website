import { battleFinder, type CampaignMode } from './battleFinder';
import { academyMeasurement } from '../../scripts/academyMeasurement';
import { splitArrival, type StepSource } from '../../scripts/academyJourney';
import { beyondCampaign, currentPracticeHash, returnToBattle } from './courses';
import { arcade } from './arcade';
import { directory, listId, nextOpen, sections, starter, warTeam, type Game, type Group } from './directory';
import { link, loadPhotos, picker, text } from './picker';
import { playLoop, type Target, type Selection } from './playLoop';
import { practicePrefix, progress } from './progress';
import { deferredPlayer, keepReminderCompact } from './practiceView';

const resumeKey = 'tm.academy.resume.v1';
type Route = { heading: HTMLElement; target?: HTMLElement; back?: string; label?: string };
type Move = (hash: string, switched: boolean, source: StepSource) => void;
type Session = { first?: string; switched?: boolean; advancing?: boolean; source?: StepSource };

export function library(
  root: HTMLElement,
  nextPage: Move,
  setFinding: (active: boolean) => void,
  fresh: boolean,
) {
  const get = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const all = <T extends HTMLElement = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
  const home = get('[data-home]'),
    heroGrid = get('[data-heroes]'),
    playlists = get('[data-paths]');
  const skills = get('[data-skills]'),
    list = get('[data-list]'),
    current = get('[data-current]');
  const currentTitle = get('[data-current-title]'),
    listTitle = get('#list-title');
  const trail = get('[data-current-trail]'),
    back = get<HTMLAnchorElement>('[data-back]');
  const gameInfo = get('[data-current-progress]');
  const morePractice = get<HTMLAnchorElement>('[data-next-mode]');
  const shell = deferredPlayer(get('[data-player]'));
  keepReminderCompact(get('[data-practice-area]'));
  const heroes = all<HTMLAnchorElement>('[data-hero]').map((a) => ({
    name: a.querySelector('strong')!.textContent!,
    slug: a.dataset.hero!,
    aliases: a.dataset.aliases!,
    portrait: a.querySelector('img')!.dataset.src!,
    featured: a.dataset.feature?.split(' ') ?? [],
  }));
  const games: Game[] = JSON.parse(get('#academy-games').textContent!);
  const referrer = document.referrer ? new URL(document.referrer) : undefined;
  const entry = referrer?.origin === location.origin ? referrer.pathname : '';
  const entryHash = splitArrival(location.hash.slice(1)).route;
  const fun = all<HTMLAnchorElement>('.fun-games a').map((a) => a.hash.split('/')[1]);
  const { rows, groups, groupFor, resolve } = directory(games, heroes, fun);
  const rounds = arcade(root, shell, rows, groups);
  const { findBattle, order } = battleFinder(
    root,
    (key) => rows.get(key)!.goal,
    (guide, key) => groups.get('path-' + guide)!.keys.includes(key),
  );
  academyMeasurement.enter(document.referrer, location.hash.slice(1), fresh, (route) => {
    if (rows.has(route) || groups.has(route)) return true;
    const game = resolve(route);
    if (!game) return false;
    if (!game.stage) return route === game.group.id + '/' + game.key;
    const mode = game.stage.split('-')[0] as CampaignMode;
    return (
      ['normal', 'elite', 'boss'].includes(mode) &&
      order(game.group.id.slice(game.group.id.indexOf('-') + 1), mode).some((b) => b.hash === route)
    );
  });
  const browse = picker(root, rows, groups, heroes, findBattle, setFinding);
  const title = (slug: string) => groups.get('hero-' + slug)!.label;
  const guide = (slug: string) => link('/heroes/' + slug + '/', title(slug) + ' Hero Guide ↗');
  const names = new Map(
    Object.entries({
      ...sections,
      heroes: 'Heroes',
      skills: 'Battle skills',
      arcade: 'Arcade',
      daily: 'Daily result',
      find: 'Search results',
      home: 'Skill Academy',
      paths: 'Skill Academy',
    }),
  );
  const solved = (key: string) => !!progress.current(key).state?.solved;
  const plan = playLoop(rows, groups, order, solved);
  let lastSelection: { hash: string; selection: Selection } | undefined;
  let resumeSelection: Selection | undefined;
  const pathBookmark = (g: Group) =>
    progress.read(
      'tm.path.' + g.id,
      (x: unknown): x is string => typeof x === 'string' && g.keys.includes(x),
    );
  const bookmark = () =>
    progress.read(resumeKey, (x: unknown): x is string => typeof x === 'string' && x.length < 256);

  // Use the same attempt records as the Hero Guides. Opening a category alone
  // never starts a run, clears answers or changes the next game on the home page.
  function quickPlay() {
    const saved = bookmark();
    const last = saved && resolve(currentPracticeHash(saved));
    const start = groups.get(starter)!;
    let key: string | undefined;
    let dest: string | undefined;
    resumeSelection = undefined;
    if (last && last.group.id !== 'fun') {
      key = last.key;
      dest = currentPracticeHash(saved!);
      resumeSelection = lastSelection?.hash === dest ? lastSelection.selection : undefined;
      if (solved(key)) {
        const { next, end } = plan(last.group, key, last.stage, resumeSelection);
        if (end && !next.earlier) resumeSelection = undefined;
        key = next.key;
        dest = next.hash;
      }
    }
    if (!key) {
      key = nextOpen(start.keys, solved, pathBookmark(start));
      if (key) dest = start.id + '/' + key;
    }
    if (!key) {
      key = games.find((game) => !solved(game.key))?.key;
      dest = key;
    }
    const quick = get<HTMLAnchorElement>('[data-quick-play]');
    const row = rows.get(key ?? start.keys[0])!;
    quick.href = '#' + (dest ?? start.id + '/' + row.key);
    get('[data-quick-action]').textContent = !key
      ? 'Play again'
      : last || key !== start.keys[0]
        ? 'Continue'
        : 'Play now';
    const resume = dest && resolve(dest);
    const battle = resume && returnToBattle(resume.group.source, resume.stage);
    get('[data-quick-subject]').textContent =
      resume && battle
        ? resume.group.label + ' · ' + battle.label.replace(/^Back to (the )?| ↗$/g, '')
        : row.hero;
    get('[data-quick-title]').textContent = row.goal;
  }

  function updateNote() {
    if (!progress.persistent())
      get('[data-store]').textContent = 'Storage is off. Progress lasts while this page stays open.';
    // Only show the number solved, without a catalogue-wide target.
    if (!home.hidden) {
      const n = games.filter((game) => progress.current(game.key).cleared).length;
      get('[data-progress]').textContent = n ? n + (n === 1 ? ' game solved. ' : ' games solved. ') : '';
    } else get('[data-progress]').textContent = '';
  }

  const courseCards = all<HTMLAnchorElement>('[data-course]');
  function recommendations() {
    for (const a of courseCards) {
      if (a.closest('[hidden]')) continue;
      const g = groups.get(a.dataset.course!)!;
      const key = nextOpen(g.keys, solved, pathBookmark(g));
      const game = key && rows.get(key);
      a.href = '#' + (key ? g.id + '/' + key : listId(g));
      a.querySelector('small')!.textContent = game ? game.goal : 'All games solved · Review';
      a.setAttribute('aria-label', game ? 'Play ' + g.label + ' · ' + game.goal : 'Review ' + g.label);
    }
  }
  function coursePage(base: string): Route {
    playlists.hidden = false;
    const heading = get('#paths');
    heading.textContent =
      base === 'modes'
        ? 'Battle modes'
        : base === 'campaigns'
          ? 'Campaign battles'
          : base === 'foundations'
            ? 'Short practice sets'
            : names.get(base)!;
    get('[data-battle-finder]').hidden = base !== 'campaigns';
    for (const panel of all('[data-section]')) {
      const id = panel.dataset.section!;
      panel.hidden = id !== base && !(base === 'modes' && id === 'raids');
      const subtitle = panel.querySelector('h3')!;
      subtitle.hidden = base !== 'campaigns' && base !== 'modes';
      subtitle.textContent =
        base === 'campaigns'
          ? 'Practise a campaign'
          : id === 'modes'
            ? 'Guild War and Survival'
            : 'Guild Raid';
    }
    recommendations();
    loadPhotos(playlists);
    return { heading, back: base === 'foundations' ? 'skills' : 'home' };
  }

  function groupView(g: Group, from?: string): Route {
    list.hidden = false;
    listTitle.textContent = g.label;
    if (g.guide || g.parent === 'machines') {
      const portrait = document.createElement('img');
      portrait.alt = '';
      portrait.width = portrait.height = 48;
      portrait.src = g.guide
        ? heroes.find((h) => h.slug === g.guide)!.portrait
        : rows.get(g.keys[0])!.portrait;
      listTitle.prepend(portrait);
    }
    const full = g.id.startsWith('set-');
    get('[data-summary]').textContent = g.intro ?? (full ? 'All games' : '');
    for (const a of all<HTMLAnchorElement>('.set-link')) a.hidden = a.hash !== '#' + g.more;
    const related = get<HTMLAnchorElement>('[data-related-guide]');
    related.hidden = !g.guide && !g.source;
    if (g.guide || g.source) {
      related.href = g.source ?? '/heroes/' + g.guide + '/';
      related.textContent = g.guide ? g.label + ' Hero Guide ↗' : 'Read the guide ↗';
    }
    browse.list(g);
    // A guide may enter the Academy at a hero or set, skipping the directory.
    // Only link back to known guide routes, never to a raw referrer URL.
    if (!from && entry && entryHash === g.id) {
      const campaign = Array.from(groups.values()).find(
        (p) => p.parent === 'campaigns' && p.source?.split('#')[0] === entry,
      );
      if (g.guide && campaign)
        return { heading: listTitle, back: entry + '#practice-' + g.guide, label: campaign.label + ' guide' };
      if (g.guide && entry === '/heroes/' + g.guide + '/') {
        related.hidden = true;
        return { heading: listTitle, back: entry + '#battle-tips', label: g.label + ' Hero Guide' };
      }
      if (g.source && entry === g.source.split('#')[0]) {
        related.hidden = true;
        return { heading: listTitle, back: g.source, label: g.label + ' guide' };
      }
    }
    return { heading: listTitle, back: g.parent, label: full ? g.label + ' practice set' : undefined };
  }

  function suggestMode(g: Group, primary: string[], key: string) {
    morePractice.hidden = true;
    if (!g.source?.startsWith('/campaigns/') || !progress.current(key).cleared) return;
    const slug = primary.find((id) => Object.hasOwn(beyondCampaign, id));
    if (!slug) return;
    const [path, other] = beyondCampaign[slug];
    const row = rows.get(other)!;
    const short = groups.get('path-' + path)!;
    const group = short.keys.includes(other) ? short.id : 'set-' + path;
    morePractice.href = '#' + group + '/' + other;
    const name = row.machine ? row.hero : row.track;
    morePractice.replaceChildren(text('small', title(slug) + ' · ' + name), text('strong', row.goal + ' →'));
    morePractice.hidden = false;
  }

  function originOf(g: Group, key: string, stage?: string) {
    if (g.guide && entry === '/heroes/' + g.guide + '/' && entryHash === g.id + '/' + key) {
      return { source: entry + '#battle-tips', label: g.label + ' Hero Guide', backToGuide: true };
    }
    const battle = returnToBattle(g.source, stage);
    const wave = g.id === 'path-last-stand' ? g.keys.indexOf(key) + 1 : undefined;
    const team = warTeam(g, key);
    const source = wave
      ? g.source!.split('#')[0] + '#survival-wave-' + wave
      : (battle?.href ?? team ?? g.source);
    const label = wave
      ? 'Wave ' + wave
      : battle
        ? g.label + ' · ' + battle.label.replace(/^Back to (the )?| ↗$/g, '')
        : g.label + (team ? ' team' : ' guide');
    const backToGuide = battle || wave || (g.id.startsWith('path-') && source && !rows.get(key)!.machine);
    return { source, label, battle, backToGuide };
  }

  function practise(
    key: string,
    g: Group,
    focus: boolean,
    from?: string,
    stage?: string,
    session: Session = {},
  ): Route {
    const row = rows.get(key)!;
    const fun = g.id === 'fun';
    const collection = listId(g);
    const { source, label: sourceName, battle } = originOf(g, key, stage);
    const first = session.first && resolve(session.first);
    const start = first || { group: g, key, stage };
    const origin = originOf(start.group, start.key, start.stage);
    const directGuide = !from && origin.backToGuide;
    const destination = directGuide ? origin.source! : (from ?? listId(start.group));
    const hash = g.id + '/' + key + (battle ? '/' + stage : '');
    // A new battle can reuse the previous puzzle. Keep an unfinished reveal
    // when resuming it, but never open the answer on the next battle.
    const attempt = progress.current(key);
    const repeat =
      session.advancing && (attempt.state?.solved || (attempt.state?.shown && bookmark() !== hash));
    const selection = session.switched
      ? undefined
      : from === 'home' && resumeSelection?.keys.includes(key)
        ? resumeSelection
        : browse.selection(g, key, from);
    const { position, step, next, end } = plan(g, key, stage, selection);
    if (g.id.startsWith('path-') || g.id.startsWith('skill-')) progress.write('tm.path.' + g.id, key);
    if (!fun) {
      progress.write(resumeKey, hash);
      lastSelection = selection ? { hash, selection } : undefined;
    }
    current.hidden = false;
    currentTitle.textContent = fun ? row.fun! : row.goal;
    gameInfo.replaceChildren();
    if (!battle && !fun && !selection && collection !== destination) {
      const choose = link('#' + collection, position + ' ›');
      choose.setAttribute('aria-label', position + '. Choose a game');
      gameInfo.append(choose);
    } else gameInfo.textContent = position;
    get('[data-fallback]').textContent = row.why ?? '';
    if (!end) suggestMode(g, row.primary, key);
    else morePractice.hidden = true;
    const primary = [...new Set([...(g.guide ? [g.guide] : []), ...row.primary])];
    const links = row.machine ? [link(row.machine, row.hero + ' Machine of War ↗')] : primary.map(guide);
    if (source && source !== destination && source !== row.machine)
      links.unshift(link(source, sourceName + ' ↗'));
    get('[data-guide-links]').replaceChildren(
      ...links.filter(
        (a) =>
          a.getAttribute('href') !== destination && a.getAttribute('href') + '#battle-tips' !== destination,
      ),
    );
    get('#timing').hidden = key !== 'bellator-3';
    const again = get<HTMLButtonElement>('[data-again]');
    again.hidden = !!repeat || !attempt.state?.attempts;
    again.onclick = () => {
      progress.repeat(key);
      practise(key, g, true, from, stage, { ...session, source: 'replay' });
    };
    const advance = (target: Target) =>
      nextPage(target.hash, !!end && !target.earlier, end ? 'related' : 'next');
    const upcoming = rows.get(next.key)!;
    const preview =
      g.id === 'path-last-stand' && !selection ? upcoming.goal.replace(/^Wave \d+ · /, '') : upcoming.goal;
    void shell.open({
      key,
      repeatRun: repeat ? attempt.run : undefined,
      hero: row.machine ? row.primary[0] : (g.guide ?? row.primary[0]),
      machine: !!row.machine,
      family: row.family,
      surface: fun ? 'fun' : 'academy',
      step: { ...step, step_source: session.source ?? 'entry' },
      focus,
      nextLabel: (end ? '' : 'Next · ') + next.label + ' →',
      nextPreview: end ? undefined : fun ? upcoming.fun : preview,
      nextKey: end ? undefined : next.key,
      finish: end && { title: end.title, other: end.other.label + ' →', onOther: () => advance(end.other) },
      onAction: (detail) => {
        if (detail.action === 'answer') again.hidden = false;
        if (!end && morePractice.hidden) suggestMode(g, row.primary, key);
        if (!progress.persistent()) updateNote();
      },
      onNext: () => advance(next),
    });
    return { heading: currentTitle, back: destination, label: directGuide ? origin.label : undefined };
  }

  const panels = [home, heroGrid, playlists, skills, list, current];
  function render(hash: string, focus: boolean, from?: string, session?: Session): Route {
    const base = hash.split('/')[0];
    if (base === 'daily') return { ...rounds.daily(focus), back: 'arcade' };
    const game = resolve(hash);
    if (game) return practise(game.key, game.group, focus, from, game.stage, session);
    if (base === 'arcade' || base === 'fun') return rounds.lobby();
    const group = groupFor(base);
    if (group) return groupView(group, from);
    if (base === 'timing') {
      const route = practise('bellator-3', groups.get('skill-summons')!, false, from, undefined, session);
      get<HTMLDetailsElement>('#timing details').open = true;
      return { ...route, heading: get('#timing summary'), target: get('#timing') };
    }
    if (Object.hasOwn(sections, base)) return coursePage(base);
    if (base === 'skills') {
      skills.hidden = false;
      recommendations();
      loadPhotos(skills);
      return { heading: get('#skills') };
    }
    if (base === 'heroes') {
      heroGrid.hidden = false;
      browse.portraits();
      return { heading: get('#heroes') };
    }
    home.hidden = false;
    quickPlay();
    browse.home(base === 'find');
    return { heading: get('#academy-title'), target: home };
  }

  function show(hash: string, focus: boolean, origin?: string, session?: Session) {
    shell.close();
    rounds.clear();
    morePractice.hidden = true;
    for (const panel of panels) panel.hidden = true;
    const from = origin === 'find' && !browse.hasSearch() ? undefined : origin;
    const route = render(hash, focus, from, session);
    trail.hidden = !home.hidden;
    const parent = route.back ?? 'home';
    const label = route.label ?? names.get(parent) ?? groupFor(parent)?.label ?? 'Skill Academy';
    back.href = parent.startsWith('/') ? parent : '#' + parent;
    back.textContent = '← ' + label;
    get('[data-academy-home]').hidden = parent === 'home' || parent === 'paths';
    updateNote();
    return { heading: route.heading, target: hash === 'timing' ? route.target! : home.hidden ? trail : home };
  }

  window.addEventListener('storage', ({ key }) => {
    if (key && !key.startsWith(practicePrefix) && key !== resumeKey) return;
    if (!home.hidden) {
      quickPlay();
      updateNote();
    }
    if (!heroGrid.hidden) browse.portraits();
    if (!playlists.hidden || !skills.hidden) recommendations();
    if (!list.hidden) {
      const group = groupFor(location.hash.slice(1));
      if (group) browse.list(group);
    }
  });
  return {
    show,
    accepts: (hash: string) => {
      const base = hash.split('/')[0];
      return rows.has(base) || !!groupFor(base) || names.has(base) || ['daily', 'timing'].includes(base);
    },
  };
}
