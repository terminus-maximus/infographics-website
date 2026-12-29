import type { Game, Group } from './directory';
import { createDaily, dayUTC, nextReset, rank, shareText, type Round } from './daily';
import { progress } from './progress';
import { academyMeasurement } from '../../scripts/academyMeasurement';
import type { player } from './player';

// The URL opens the local round. It never carries choices, answers or a player identifier.
export function arcade(root: HTMLElement, shell: ReturnType<typeof player>, rows: Map<string,Game>, groups: Map<string, Group>) {
  const get = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const home = get('[data-arcade]');
  const article = get('[data-current]');
  const summary = get('[data-round-result]');
  const bar = get('[data-round-bar]');
  const engine = createDaily();
  const store = get('[data-store]');
  const practiceNote = store.textContent;
  const copy = get<HTMLButtonElement>('[data-copy]');
  const dayText = (r:Round) => '#' + r.number + ' · ' + r.day + ' UTC';
  const cursor = (r:Round) => 'tm.daily.v1.' + r.day + '.current';
  let ongoing: Round | undefined;
  let timer: number | undefined;
  let currentIndex = 0;
  function storage() {
    if (!engine.persistent()) store.textContent = 'Storage is off. This round lasts while the page stays open.';
  }
  function scores(target:string, round:Round, current = -1) {
    const slots = get(target);
    slots.setAttribute('role','img');
    slots.setAttribute('aria-label',round.results.map((answer,i) =>
      'Map ' + (i+1) + (answer === null ? ' unanswered' : answer ? ' right' : ' missed')).join('. '));
    slots.replaceChildren(...round.results.map((right, i) => {
      const slot = document.createElement('span');
      slot.dataset.status = right === null ? 'pending' : right ? 'hit' : 'miss';
      if (i === current) slot.setAttribute('aria-current','step');
      slot.textContent = right === null ? String(i+1) : right ? '✓' : '×';
      return slot;
    }));
  }
  function clock() {
    window.clearTimeout(timer);
    const now = Date.now();
    const mins = Math.ceil((nextReset(now)-now)/60000);
    const time = 'New maps at 00:00 UTC · ' + Math.floor(mins/60) + 'h ' + mins%60 + 'm left';
    if (!home.hidden) {
      const r = engine.current();
      const held = r.day < dayUTC(now);
      get('[data-round-id]').textContent = dayText(r);
      get('[data-home-count]').textContent = r.finished ? r.score + ' / 5 · ' + rank(r.score) :
        r.answered ? r.answered + ' / 5 answered' : 'About 2 minutes';
      scores('[data-home-score]',r);
      get('[data-daily-link]').textContent = r.finished ? 'See your result →' :
        held || r.answered ? 'Resume round #' + r.number + ' →' : 'Play today’s five →';
      get('[data-arcade] [data-reset]').textContent = held ?
        'A new round is ready. Finish this one first. Reset at 00:00 UTC.' : time;
    } else if (ongoing) {
      const old = ongoing.day < dayUTC(now);
      get('[data-round-reset]').textContent = old ?
        'The day changed at 00:00 UTC. Finish this round, then play today’s five.' : time;
      get('[data-round-result] [data-reset]').textContent = old ? 'Today’s round is ready.' : time;
      get('[data-back-arcade]').hidden = !old;
    }
    storage();
    timer = window.setTimeout(clock, Math.min(60000, nextReset(now)-now+30));
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && (!home.hidden || ongoing)) clock();
  });
  function clear() {
    window.clearTimeout(timer);
    home.hidden = summary.hidden = bar.hidden = true;
    ongoing = undefined;
    copy.onclick = null;
    get('[data-again]').hidden = false;
    if (progress.persistent()) store.textContent = practiceNote;
    else store.textContent = 'Storage is off. Progress lasts while this page stays open.';
  }
  function lobby() {
    home.hidden = false;
    clock();
    return {heading:get('#arcade'),target:home};
  }
  function showScore(round:Round) {
    scores('[data-round-score]',round,currentIndex);
    get('[data-round-count]').textContent = round.score + '/5';
    get('[data-round-number]').textContent = 'Daily #' + round.number;
    const answer = round.results[currentIndex];
    get('[data-round-note]').textContent = answer === null ? 'Your first answer counts. Practice progress stays separate.' :
      (answer ? 'First answer right. ' : 'First answer missed. ') + 'Retries are practice. Your score stays the same.';
    clock();
  }
  function keepCopyVisible() {
    const reminder = document.querySelector('[data-referral-reminder]')?.getBoundingClientRect();
    const bottom = Math.min(innerHeight, reminder?.height ? reminder.top : innerHeight) - 12;
    const gap = get('[data-round-result] [data-reset]').getBoundingClientRect().bottom - bottom;
    if (gap > 0) window.scrollBy({top:gap,behavior:'instant'});
  }
  function results(round:Round) {
    shell.close();
    ongoing = round;
    article.hidden = true;
    summary.hidden = false;
    const heading = get('#round-title');
    heading.textContent = round.score + '/5 · ' + rank(round.score);
    get('[data-result-day]').textContent = dayText(round);
    scores('[data-final-score]',round);
    // After a miss, practise the same decision without changing the round.
    // A perfect score leads to a fresh position for one of today's heroes.
    const miss = round.results.indexOf(false);
    const key = round.keys[miss < 0 ? 0 : miss];
    const hero = groups.get('hero-' + rows.get(key)!.primary[0])!;
    const fun = groups.get('fun')!;
    const fresh = (k: string) => !round.keys.includes(k) && !progress.current(k).state?.solved;
    const practice = get<HTMLAnchorElement>('[data-round-practice]');
    const another = miss < 0 ? hero.keys.find(fresh) : undefined;
    practice.href = '#' + hero.id + '/' + (another ?? key);
    practice.textContent = (another ? 'Play as ' : 'Practise with ') + hero.label + ' →';
    get<HTMLAnchorElement>('[data-round-fun]').href = '#fun/' + (fun.keys.find(fresh) ?? fun.keys[0]);
    const output = get<HTMLTextAreaElement>('#result-copy');
    const status = get('[data-copy-state]');
    const message = shareText(round);
    status.textContent = '';
    output.value = message;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(message);
        if (ongoing?.day === round.day) status.textContent = 'Result copied.';
        try { academyMeasurement.copy(round.day,round.score); } catch { /* Optional. */ }
      } catch {
        if (ongoing?.day !== round.day || summary.hidden) return;
        output.focus();
        output.select();
        status.textContent = 'Copy the selected text using your device’s Copy command.';
      }
      if (!summary.hidden) requestAnimationFrame(keepCopyVisible);
    };
    clock();
    return {heading,target:summary};
  }
  function daily(focus:boolean, index?:number) {
    const round = engine.start(ongoing?.day ?? engine.current().day);
    if (round.finished) return results(round);
    ongoing = round;
    const unanswered = round.results.indexOf(null);
    const saved = progress.read(cursor(round), (x:unknown): x is number =>
      typeof x==='number' && Number.isInteger(x) && x>=0 && x<5 && x<=round.answered);
    currentIndex = index ?? saved ?? (unanswered<0 ? 4 : unanswered);
    const n = currentIndex;
    const key = round.keys[n];
    const row = rows.get(key)!;
    progress.write(cursor(round), n);
    article.hidden = bar.hidden = false;
    get('[data-again]').hidden = get('#timing').hidden = true;
    const heading = get('[data-current-title]');
    heading.textContent = row.goal;
    get('[data-current-progress]').textContent = 'Map ' + (n+1) + ' / 5';
    get('[data-fallback]').textContent = row.why ?? '';
    get('[data-guide-links]').replaceChildren();
    showScore(round);
    void shell.open({
      key, hero:row.primary[0], family:row.family, surface:'daily',
      day:round.day, position:n+1, focus, round:round.maps[key], nextLabel:n===4?'See result →':'Next map →',
      onAction(detail) {
        if (!ongoing || detail.action==='next') return;
        const before = engine.start(round.day);
        ongoing = engine.record(round.day,detail);
        showScore(ongoing);
        const saved = ongoing.maps[key].state;
        if (saved) {
          const previous = before.maps[key].state;
          try {
            academyMeasurement.record({...detail, state:saved,
              wasSolved:detail.wasSolved || !!previous?.solved}, {
              surface:'daily', hero:row.primary[0], family:row.family,
              day:round.day, position:n+1, run:1, variant:'original',
            });
          } catch { /* Optional. */ }
          if (detail.action === 'answer' && (saved.attempts ?? 0) > 1) {
            const verdict = get('[data-board-shell] [data-result]');
            verdict.textContent = verdict.textContent!.split(' Practice ·')[0] +
              (saved.firstCorrect ? ' Practice · first hit counts.' : ' Practice · first miss counts.');
          }
        }
        if (before.answered<5 && ongoing.answered===5) {
          try { academyMeasurement.complete(round.day,ongoing.score); } catch { /* Optional. */ }
        }
      },
      onNext() {
        const fresh = engine.start(round.day);
        const missing = fresh.results.indexOf(null);
        if (fresh.results[n]===null) return;
        const target = n<4 ? daily(true,n+1) : missing>=0 ? daily(true,missing) : results(engine.finish(round.day));
        target.heading.focus({preventScroll:true});
        get('[data-current-trail]').scrollIntoView({block:'start',behavior:'instant'});
      },
    });
    return {heading,target:article};
  }
  return {lobby,daily,clear};
}
