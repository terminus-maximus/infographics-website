import { library } from './library';
import { currentPracticeHash } from './courses';
import { splitArrival, type StepSource } from '../../scripts/academyJourney';

const page = document.querySelector<HTMLElement>('.academy')!;
const address = () => splitArrival(location.hash.slice(1)).route || 'home';
type Visit = {
  hash: string;
  from?: string;
  first?: string;
  switched?: boolean;
  scroll?: number;
  selected?: string;
};
// Continue and a search result can point to the same game. Identify the
// control the player used even if solving a game changes its destination.
function control(a: HTMLAnchorElement) {
  if (a.hasAttribute('data-quick-play')) return 'quick';
  if (a.dataset.course) return 'course:' + a.dataset.course;
  if (a.dataset.game) return 'result:' + a.dataset.game;
  return a.hash;
}
function visit(): Visit {
  const saved = history.state?.academy;
  return saved?.hash === address() ? saved : { hash: address() };
}
function save(v: Visit, push = false) {
  const state = { ...history.state, academy: v };
  const url = '#' + v.hash;
  if (push) history.pushState(state, '', url);
  else history.replaceState(state, '', v.hash === address() ? location.href : url);
}

// The support reminder stays in the flow on narrow screens. It must never
// obscure the last choice or the explanation after a player taps a hex.
const phone = matchMedia('(max-width: 1120px)');
const dock = document.querySelector<HTMLElement>('.floating-widgets:has([data-referral-widget])');
const dockParent = dock?.parentElement;
function placeReminder() {
  if (!dock || !dockParent) return;
  (phone.matches ? page.querySelector('[data-support]')! : dockParent).append(dock);
}
placeReminder();
phone.addEventListener('change', placeReminder);

// Search text lives only in the open page. A fresh link always resolves to
// the game itself, including when opened from the results in another tab.
function setFinding(active: boolean) {
  if (active && address() !== 'find') save({ hash: 'find' });
  else if (!active && address() === 'find') save({ hash: 'home' });
}
// One history entry per play session. Back after several games still goes
// straight to the choice that started the session.
function advance(hash: string, switched: boolean, source: StepSource = 'related') {
  const v = visit();
  if (hash === v.from) {
    history.back();
    return;
  }
  save({ hash, from: v.from, first: v.first ?? v.hash, switched: switched || v.switched });
  follow(true, true, source);
}
const navigation = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
const fresh = navigation?.type !== 'reload' && navigation?.type !== 'back_forward';
const browser = library(page, advance, setFinding, fresh);
// Consume the guide label exactly once without adding a Back entry. The
// underlying route works even if the browser blocks URL replacement.
const landing = splitArrival(location.hash.slice(1));
if (landing.route !== location.hash.slice(1)) {
  try {
    history.replaceState(
      history.state,
      '',
      location.pathname + location.search + (landing.route ? '#' + landing.route : ''),
    );
  } catch {
    /* The player can still read the clean route through address(). */
  }
}

history.scrollRestoration = 'manual';
function follow(focus: boolean, advancing = false, source: StepSource = 'history') {
  const v = visit();
  const hash = currentPracticeHash(v.hash);
  if (hash !== v.hash) save({ ...v, hash });
  const { heading, target } = browser.show(
    hash,
    focus,
    v.from && browser.accepts(v.from) ? v.from : undefined,
    {
      first: v.first,
      switched: v.switched,
      advancing,
      source,
    },
  );
  const selected =
    v.selected &&
    Array.from(page.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')).find(
      (a) => control(a) === v.selected && a.offsetWidth,
    );
  if (focus) (selected || heading).focus({ preventScroll: true });
  const home = target.hasAttribute('data-home');
  const position = () => {
    const top = v.scroll ?? (home ? 0 : Math.max(0, target.getBoundingClientRect().top + scrollY));
    window.scrollTo({ top, behavior: 'instant' });
  };
  position();
  // Initial native fragment scrolling happens again during page load.
  if (!focus && !home && document.readyState !== 'complete') {
    window.addEventListener(
      'load',
      () =>
        requestAnimationFrame(() => {
          if (address() === hash && target.getBoundingClientRect().top < 0 && scrollY < 240) position();
        }),
      { once: true },
    );
  }
}

page.addEventListener('click', (event) => {
  if (
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button ||
    !(event.target instanceof Element)
  )
    return;
  const a = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!a?.hash) return;
  const hash = a.hash.slice(1);
  if (!browser.accepts(hash)) return;
  event.preventDefault();
  const v = visit();
  if (hash === v.from && (a.hasAttribute('data-back') || a.hasAttribute('data-academy-home'))) {
    history.back();
    return;
  }
  if (hash !== v.hash) {
    if (a.hasAttribute('data-next-mode')) return advance(hash, true);
    const inGame = !page.querySelector<HTMLElement>('[data-current]')!.hidden;
    save({ ...v, scroll: scrollY, selected: control(a) });
    save({ hash, from: inGame ? undefined : v.hash }, true);
  }
  const quick = a.hasAttribute('data-quick-play');
  const related = a.hasAttribute('data-play-on');
  follow(true, quick || related, quick ? 'quick' : related ? 'related' : 'manual');
});
window.addEventListener('hashchange', () => follow(true));
follow(false, false, fresh ? 'entry' : 'history');
