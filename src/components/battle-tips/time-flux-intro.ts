import { make } from './board';
import { portrait } from './pieces';
import { timeFluxRound, type TimeFlux } from './time-flux';
import openingStyle from './time-flux.css?inline';

const n = (x: number) => x.toLocaleString('en-US');

// The opening illustrates post-mitigation hits, not the final targeting formation.
// Only this module owns its timer. A map change, skip or reduced motion ends it.
export function timeFluxIntro(root: HTMLElement, rule: TimeFlux, signal: AbortSignal,
  reduced: MediaQueryList, autoplay: boolean) {
  const q = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const css = document.createElement('style');
  css.textContent = openingStyle;
  root.prepend(css);
  signal.addEventListener('abort', () => css.remove(), {once:true});
  const panel = q('[data-opening]');
  const extra = q('[data-follow-up]');
  const body = q('.bt-body');
  const heading = q('[data-question]');
  const when = q('[data-when]');
  const timing = when.textContent;
  const outcome = timeFluxRound(rule);
  const reverse = timeFluxRound(rule, true);
  const base = n(rule.maxHP);
  const big = n(outcome.last);
  const total = n(outcome.damage);
  const heal = n(outcome.restored);
  const summary = 'Each of three enemy turns costs Toth ' + total + ' HP. Time Flux restores all ' + heal +
    ' at the start of his next turn.';
  const quip = 'The enemy commander has elected to continue with the existing strategy.';
  const sequence = 'Five hits of ' + n(rule.hits[0]) + '. Then one for ' + big + '.';
  const conditions = sequence + ' All six deal Psychic damage. The numbers are after mitigation, at level 60 with Mythic wings, Adamantine II and no equipment.';
  const follow = make('details', 'bt-flux-details');
  const comparison = make('p', 'bt-flux-math');
  comparison.setAttribute('role', 'status');
  const swap = make('button', 'bt-flux-swap', 'Put the big hit first');
  swap.type = 'button';
  swap.dataset.hitOrder = 'last';
  const watch = make('button', 'bt-rewatch', 'Replay opening ↻');
  watch.type = 'button';
  watch.hidden = reduced.matches;
  const actions = make('div', 'bt-flux-buttons');
  actions.append(swap, watch);
  function explain(bigFirst: boolean) {
    const round = bigFirst ? reverse : outcome;
    swap.dataset.hitOrder = bigFirst ? 'first' : 'last';
    swap.textContent = bigFirst ? 'Put the big hit last' : 'Put the big hit first';
    comparison.textContent =
      (bigFirst ? big + ' first' : big + ' last') + ' · ' + n(rule.fixed) + ' + ' + n(round.last) +
      ' = ' + n(rule.fixed + round.last) + '. ' +
      (bigFirst
        ? 'He heals ' + n(round.restored) + ' and starts on ' + n(round.hp) + ' HP, still ' + n(round.short) + ' short.'
        : 'He’s only missing ' + total + ', so he’s back at ' + base + ' HP.');
  }
  swap.addEventListener('click', () => explain(swap.dataset.hitOrder === 'last'), { signal });
  explain(false);
  follow.append(
    make('summary', '', 'Time Flux · Why did he heal to full?'),
    make('p', '', conditions + ' ' + summary),
    make('p', '', 'Only the last hit adds to the fixed heal. The total is capped at ' + n(rule.cap) + ' HP.'),
    comparison, actions,
  );
  extra.replaceChildren(follow);
  extra.hidden = false;

  const screen = make('div', 'bt-flux');
  const graphic = make('div', 'bt-barrage');
  graphic.setAttribute('aria-hidden', 'true');
  const target = portrait('Toth');
  graphic.append(target);
  const attackers = rule.hits.map((hit, i) => {
    const attacker = make('span', 'bt-attacker');
    attacker.style.setProperty('--angle', i * 60 + 30 + 'deg');
    attacker.append(portrait('enemy'), make('b', '', '−' + n(hit)));
    graphic.append(attacker);
    return attacker;
  });
  const text = make('div', 'bt-flux-text');
  const counter = make('div', 'bt-flux-top');
  const turn = make('strong', 'bt-flux-turn');
  const skip = make('button', 'bt-flux-skip', 'Skip opening →');
  skip.type = 'button';
  skip.dataset.skipOpening = '';
  counter.append(turn, skip);
  const hp = make('strong', 'bt-hp');
  const meter = make('div', 'bt-health');
  const bar = make('span', '');
  meter.append(bar);
  const impact = make('div', 'bt-impact');
  const stats = make('div', 'bt-flux-stats');
  stats.setAttribute('aria-hidden', 'true');
  stats.append(hp, meter, impact);
  const log = make('div', 'bt-flux-log');
  const turns = [1, 2, 3].map((t) => {
    const row = make('span', '', 'Turn ' + t);
    log.append(row);
    return row;
  });
  const copy = make('p', 'bt-commander', sequence);
  const reading = make('p', 'bt-sr', summary);
  text.append(make('p', 'bt-flux-info', 'Six Psychic hits each turn · After mitigation'), stats, log, copy, reading);
  screen.append(counter, graphic, text);
  panel.replaceChildren(screen);

  let timer: number | undefined;
  let observer: IntersectionObserver | undefined;
  function stop() {
    clearTimeout(timer);
    observer?.disconnect();
  }
  function finish() {
    stop();
    const moveFocus = panel.contains(document.activeElement);
    panel.hidden = true;
    when.textContent = timing;
    body.hidden = false;
    extra.hidden = false;
    if (moveFocus) heading.focus({ preventScroll: true });
  }
  function showHP(value: number, delta: string) {
    hp.textContent = n(value) + ' / ' + base + ' HP';
    bar.style.width = value / rule.maxHP * 100 + '%';
    impact.textContent = delta;
  }
  function play() {
    if (signal.aborted || reduced.matches) return;
    stop();
    const moveFocus = root.contains(document.activeElement);
    panel.hidden = false;
    when.textContent = 'Time Flux · Level 60';
    copy.textContent = sequence;
    body.hidden = true;
    extra.hidden = true;
    if (moveFocus) skip.focus({ preventScroll: true });
    turns.forEach((row, i) => {
      row.textContent = 'Turn ' + (i + 1);
      delete row.dataset.full;
    });
    attackers.forEach((attacker) => attacker.classList.remove('fired'));
    delete screen.dataset.heal;
    let index = 0;
    function begin() {
      turn.textContent = 'Enemy turn ' + (index + 1) + ' / 3';
      attackers.forEach((attacker) => attacker.classList.remove('fired'));
      delete screen.dataset.heal;
      showHP(rule.maxHP, 'Incoming fire');
      let left = rule.maxHP;
      let shot = 0;
      function fire() {
        const hit = outcome.order[shot];
        left -= hit;
        attackers[shot].classList.add('fired');
        showHP(left, 'Hit ' + (shot + 1) + ' · −' + n(hit));
        if (++shot < outcome.order.length) timer = window.setTimeout(fire, 235);
        else timer = window.setTimeout(healUp, 460);
      }
      function healUp() {
        screen.dataset.heal = 'true';
        copy.textContent = quip;
        turn.textContent = 'Toth’s turn ' + (index + 1) + ' / 3';
        showHP(outcome.hp, 'Time Flux · +' + heal + ' HP');
        turns[index].textContent += ' ✓ Full';
        turns[index].dataset.full = 'true';
        index++;
        timer = window.setTimeout(index < turns.length ? begin : finish, index < turns.length ? 775 : 1250);
      }
      timer = window.setTimeout(fire, 275);
    }
    turn.textContent = 'Enemy turn 1 / 3';
    showHP(rule.maxHP, 'Incoming fire');
    if (typeof IntersectionObserver === 'undefined') return begin();
    observer = new IntersectionObserver(([entry]) => {
      if (!signal.aborted && !panel.hidden && entry.isIntersecting) {
        observer?.disconnect();
        begin();
      }
    });
    observer.observe(panel);
  }

  skip.addEventListener('click', finish, { signal });
  watch.addEventListener('click', () => {
    play();
    panel.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, { signal });
  reduced.addEventListener('change', () => {
    watch.hidden = reduced.matches;
    if (reduced.matches) finish();
  }, { signal });
  signal.addEventListener('abort', stop, { once: true });
  if (autoplay && !reduced.matches) play();
  else finish();
}
