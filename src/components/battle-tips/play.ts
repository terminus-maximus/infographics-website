import { buildBoard, letters, make } from './board';
import { replayLesson, type Lesson, type Choice } from './position';
import { exerciseRun } from '../../scripts/campaignMeasurement';

// The host owns persistence, routing and scoring. A restore is silent.
export interface BoardState {
  selected?: number;
  solved: boolean;
  misses: number;
  assisted: boolean;
  shown?: boolean;
  attempts?: number;
  firstChoice?: number;
  firstCorrect?: boolean;
}
export interface BattleAction {
  action: 'answer' | 'retry' | 'reveal' | 'next';
  key: string;
  choice?: number;
  correct?: boolean;
  assisted: boolean;
  mirrored: boolean;
  wasSolved: boolean;
  state: BoardState;
}
export interface BattleMap {
  lesson: Lesson;
  portrait?: string;
  beginner?: boolean;
  origin?: { name: string; path: string; context?: string };
  replayKey?: string;
  replayPath?: string;
}
export interface BoardOptions {
  restore?: BoardState;
  focus?: boolean;
  mirrored?: boolean;
  allowSkip?: boolean;
  advanceAfterReveal?: boolean;
  onNext?: () => void;
  nextLabel?: string;
  nextPreview?: string;
  finish?: { title: string; other: string; onOther: () => void };
}

type Progress = BoardState & { scores: Map<number, string> };
const fresh = (): Progress => ({ solved: false, misses: 0, assisted: false, attempts: 0, scores: new Map() });
const instances = new WeakMap<HTMLElement, () => void>();

/** One player with a replaceable position, shared by the Hero Guide, Academy and Arcade. */
export function mountLesson(root: HTMLElement, map: BattleMap, options: BoardOptions = {}) {
  instances.get(root)?.();
  return play(root, map, options);
}

/** Existing server-rendered Campaign and Beginner Guide sequences. */
export function connect(root: HTMLElement) {
  if (!instances.has(root) && !root.hasAttribute('data-board-shell')) play(root);
}

function play(root: HTMLElement, map?: BattleMap, options: BoardOptions = {}) {
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  const get = <T extends HTMLElement = HTMLElement>(key: string) =>
    root.querySelector<T>('[data-' + key + ']')!;
  const maps: Lesson[] = map ? [map.lesson] : JSON.parse(get('positions').textContent!);
  const beginner = map ? !!map.beginner : root.dataset.beginner === 'true';
  const mapButtons = Array.from(root.querySelectorAll<HTMLElement>('[data-go]'));
  const steps = get('steps'),
    frames = get('frames');
  const retry = get('retry'),
    next = get('next'),
    reveal = get('reveal'),
    status = get('status');
  const finish = options.finish;
  const endTitle = finish && make('span', 'bt-end', finish.title);
  const other = finish && make('button', 'bt-other', finish.other);
  if (map) {
    next.textContent = options.nextLabel || 'Next map →';
    if (options.nextPreview) next.append(make('small', 'bt-preview', options.nextPreview));
    if (endTitle && other) {
      other.type = 'button';
      next.before(endTitle);
      next.after(other);
    }
  }
  const progress = maps.map(fresh);
  if (map && options.restore) {
    const state = options.restore;
    const p = progress[0];
    const valid = (n?: number) => Number.isInteger(n) && n !== undefined && !!map.lesson.choices[n];
    if (valid(state.selected)) p.selected = state.selected;
    if (valid(state.firstChoice)) {
      p.firstChoice = state.firstChoice;
      p.firstCorrect = !!state.firstCorrect;
    }
    p.solved = state.solved === true;
    p.assisted = state.assisted === true;
    p.shown = p.assisted && state.shown === true;
    p.misses = Number.isSafeInteger(state.misses) && state.misses > 0 ? state.misses : 0;
    p.attempts = Math.max(p.misses + Number(p.solved), Number.isSafeInteger(state.attempts) ? state.attempts! : 0);
  }
  let runNumber = 1;
  let runs = map ? [] : maps.map((map) => exerciseRun(map.key, runNumber, false));
  const stageLink = get<HTMLAnchorElement>('tip-stage');
  const academyLink = get<HTMLAnchorElement>('academy-link');
  const continueGuide = get<HTMLAnchorElement>('continue-guide');
  const mapIndex = get('index');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0,
    mirrored = !!options.mirrored,
    timer: number | undefined;
  let lesson: Lesson, board: ReturnType<typeof buildBoard>, answer: Choice | undefined;

  function publish(action: BattleAction['action'], wasSolved: boolean, choice?: number) {
    if (!map) return;
    const { scores: _scores, ...state } = progress[index];
    const detail: BattleAction = {
      action, key: lesson.key, assisted: state.assisted, mirrored, wasSolved, state,
      ...(choice !== undefined ? { choice, correct: lesson.choices[choice].correct } : {}),
    };
    root.dispatchEvent(new CustomEvent<BattleAction>('battle:action', { detail, bubbles: true }));
  }

  if (map) {
    const { lesson, origin, replayKey, portrait } = map;
    root.dataset.beginner = String(beginner);
    root.classList.toggle('summon-challenge', beginner);
    const face = get<HTMLImageElement>('board-portrait');
    face.hidden = !portrait;
    if (portrait) face.src = portrait;
    else face.removeAttribute('src');
    const inceptors = root.querySelector<HTMLElement>('.bt-inceptors')!;
    inceptors.hidden = !beginner;
    inceptors.replaceChildren();
    if (beginner) {
      for (let i = 0; i < 3; i++) {
        const img = make('img', '');
        img.src = '/design/first-week/summon-ae8ce8d60f.webp';
        img.alt = '';
        inceptors.append(img);
      }
    }
    const link = get<HTMLAnchorElement>('origin');
    link.hidden = !origin;
    link.removeAttribute('href');
    link.removeAttribute('aria-label');
    link.textContent = '';
    if (origin) {
      link.href = origin.path + '?practice=' + encodeURIComponent(lesson.key) + (beginner ? '#practice' : '#battle-tips');
      link.textContent = origin.name + ' ↗';
      link.setAttribute('aria-label', 'Open ' + origin.name + ' in a new tab');
    }
    stageLink.removeAttribute('href');
    stageLink.dataset.tipStage = '';
    stageLink.textContent = '';
    const replayPath = map.replayPath ?? origin?.path;
    if (replayPath && replayKey) {
      const [mode, stage] = replayKey.split(':');
      const swap = replayPath === '/campaigns/saim-hann-mirror/' && replayKey === 'elite:39';
      stageLink.dataset.tipStage = replayKey;
      stageLink.href = replayPath + '?mode=' + mode + '&stage=' + encodeURIComponent(replayKey) +
        (swap ? '#stage-help' : '#campaign-replays');
      stageLink.textContent = swap ? 'See Caoryn’s Elite 39 swap →' :
        'See ' + (mode === 'normal' ? 'Normal' : 'Elite') + ' ' + stage + ' replays →';
    }
  }

  // Measure the real bottom obstruction, including when the player enlarges text.
  // Only move a clipped view, and never move focus away from a tapped answer.
  function topInset() {
    return parseFloat(getComputedStyle(root).getPropertyValue('--practice-inset')) || 0;
  }
  function availableHeight() {
    const reminder = document.querySelector('[data-referral-reminder]:not(.phone-bar *)')?.getBoundingClientRect();
    return Math.min(innerHeight, reminder?.height ? reminder.top : innerHeight) - 10;
  }
  function keepVisible(el: HTMLElement, ...extras: HTMLElement[]) {
    const r = el.getBoundingClientRect();
    const bottom = availableHeight();
    const top = 8 + topInset();
    let start = r.top,
      end = r.bottom;
    for (const extra of extras) {
      const other = extra.getBoundingClientRect();
      if (Math.max(end, other.bottom) - Math.min(start, other.top) <= bottom - top) {
        start = Math.min(start, other.top);
        end = Math.max(end, other.bottom);
      }
    }
    const dy = start < top ? start - top : end > bottom ? end - bottom : 0;
    if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: 'instant' });
  }

  function progressLabels() {
    mapButtons.forEach((b, i) => {
      const solved = progress[i].solved;
      b.dataset.solved = String(solved);
      b.setAttribute('aria-current', i === index ? 'step' : 'false');
      b.setAttribute('aria-label', `Map ${i + 1}. ${maps[i].ability}.${solved ? ' Solved.' : ''}`);
    });
    root.dataset.solved = String(progress[index].solved);
    if (mapIndex) mapIndex.textContent = String(index + 1);
    if (map) {
      const p = progress[index];
      next.hidden = !options.onNext ||
        !(p.solved || (options.allowSkip && p.attempts) || (options.advanceAfterReveal && p.shown));
      if (endTitle && other) endTitle.hidden = other.hidden = next.hidden;
      stageLink.hidden = !p.solved || !stageLink.dataset.tipStage;
      return;
    }
    next.hidden = !progress[index].solved;
    if (continueGuide) {
      continueGuide.hidden = index !== maps.length - 1 || !progress.every((p) => p.solved);
      academyLink.hidden = !continueGuide.hidden;
    }
    next.textContent =
      index < maps.length - 1
        ? 'Next map →'
        : progress.every((p) => p.solved)
          ? 'Play again ↻'
          : 'Next map →';
    // The three-map Maelstrom lesson is complete at the first new Screamer.
    if (stageLink) stageLink.hidden = stageLink.hasAttribute('data-elite')
      ? !progress.slice(0, 3).every((p) => p.solved) || index < 2
      : !progress[index].solved;
    if (get('follow')) get('follow').hidden = !progress.every((p) => p.solved);
  }

  function showFrame(n: number, auto = false) {
    clearTimeout(timer);
    if (!answer) return;
    const f = answer.frames[n];
    board.draw(f);
    board.positionFlag();
    get('caption').textContent = f.text;
    for (const b of frames.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(Number(b.dataset.frame) === n));
    if (auto && n < answer.frames.length - 1) timer = window.setTimeout(() => showFrame(n + 1, true), 1650);
  }

  function choose(i: number, mode: 'try' | 'solution' | 'restore' = 'try') {
    const p = progress[index],
      wasSolved = p.solved,
      demo = mode === 'solution' || (mode === 'restore' && p.shown);
    p.selected = i;
    p.shown = !!demo;
    const c = lesson.choices[i];
    answer = c;
    const grade = demo ? '★ Solution' : c.correct ? '✓ Correct' : '✕ Incorrect';
    if (mode === 'solution') {
      runs[index]?.reveal();
      p.assisted = true;
    }
    if (mode === 'try') {
      runs[index]?.answer(c.correct);
      if (!p.attempts) {
        p.firstChoice = i;
        p.firstCorrect = c.correct;
      }
      p.attempts = (p.attempts || 0) + 1;
      if (c.correct) p.solved = true;
      else p.misses++;
      p.scores.set(i, c.count == null ? (c.correct ? '✓' : '✕') : c.count + ' / 3');
    }
    root.dataset.grade = demo ? 'shown' : c.correct ? 'right' : 'wrong';
    progressLabels();
    board.select(i, grade, p.scores);
    retry.hidden = p.solved && !!(options.nextPreview || finish || (continueGuide && !continueGuide.hidden));
    if (endTitle && finish) endTitle.textContent = p.solved ? finish.title : 'Keep playing';
    reveal.hidden = p.solved || demo || p.misses < 2;
    const practice = options.allowSkip && ((p.attempts ?? 0)>1 || demo)
      ? (p.firstCorrect ? ' Practice · first hit counts.' : ' Practice · first miss counts.') : '';
    const result = grade + ' · ' + c.result + practice;
    get('result').textContent = result;
    get('reason').textContent = c.reason;
    const quip = get('quip');
    if (quip) {
      quip.textContent = c.quip ?? '';
      quip.hidden = !c.quip;
    }
    root
      .querySelectorAll('.bt-inceptors img')
      .forEach((img, n) => img.classList.toggle('landed', n < (c.count ?? 0)));
    steps.hidden = c.frames.length < 2;
    frames.replaceChildren(
      ...c.frames.map((f, j) => {
        const b = make('button', 'bt-step', String(j + 1));
        b.append(make('span', 'bt-step-name', ' · ' + f.title));
        b.setAttribute('aria-label', 'Step ' + (j + 1) + ' · ' + f.title);
        b.title = f.title;
        b.type = 'button';
        b.dataset.frame = String(j);
        b.setAttribute('aria-description', f.text);
        return b;
      }),
    );
    // Only this status node announces answers. The illustrated steps stay silent.
    if (mode !== 'restore') {
      status.replaceChildren(
        document.createTextNode(
          letters[i] +
            ' · ' +
            c.label +
            '. ' +
            result +
            ' ' +
            c.reason + (c.quip ? ' ' + c.quip : '') +
            (!reveal.hidden ? ' Show me why is available.' : '') +
            (!p.solved || c.correct ? '' : ' Map already solved.') +
            (next.hidden || !options.nextLabel ? '' : ' ' +
              (finish ? endTitle!.textContent + '. ' + options.nextLabel + ' or ' + finish.other : options.nextLabel)),
        ),
      );
    }
    const auto = !reduced.matches && mode !== 'restore';
    showFrame(auto ? 0 : c.frames.length - 1, auto);
    if (mode !== 'restore') {
      publish(mode === 'solution' ? 'reveal' : 'answer', wasSolved, i);
      if (signal.aborted) return;
      const line = root.querySelector<HTMLElement>('.bt-line')!;
      const actions = root.querySelector<HTMLElement>('.bt-actions')!;
      const grid = get('grid');
      if (mode === 'solution') retry.focus({ preventScroll: true });
      // Keep the whole board when possible. Prioritize the verdict and the selected hex at zoom.
      const box = grid.getBoundingClientRect(),
        floor = availableHeight();
      const selected = grid.querySelector<HTMLElement>('[aria-pressed="true"]')!;
      if (matchMedia('(max-width: 800px)').matches) {
        const link = root.querySelector<HTMLElement>('.bt-link:not([hidden])');
        const candidates = [line, actions, get('choices'), get('reason')];
        if (quip && !quip.hidden) candidates.push(quip);
        if (link) candidates.push(link);
        if (!steps.hidden) candidates.push(get('caption'), frames);
        candidates.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
        const span = floor - 8 - topInset();
        const fit = candidates.find((el) => el.getBoundingClientRect().bottom - box.top <= span);
        if (!next.hidden && actions.getBoundingClientRect().bottom - box.top > span) {
          keepVisible(actions, line, selected);
          return;
        }
        if (fit) keepVisible(fit, grid);
        else keepVisible(line, selected);
      } else {
        keepVisible(actions, grid, ...(!steps.hidden ? [frames] : []));
      }
    }
  }

  function reset() {
    clearTimeout(timer);
    answer = undefined;
    const p = progress[index];
    delete p.selected;
    p.shown = false;
    p.scores.clear();
    if (!map && p.solved)
      p.scores.set(
        lesson.choices.findIndex((c) => c.correct),
        '✓',
      );
    root.dataset.grade = 'ready';
    status.replaceChildren();
    board.select(-1, '', p.scores);
    board.draw(lesson.start);
    steps.hidden = true;
    frames.replaceChildren();
    get('caption').textContent = '';
    if (get('quip')) {
      get('quip').hidden = true;
      get('quip').textContent = '';
    }
    retry.hidden = true;
    reveal.hidden = p.solved || p.misses < 2;
    get('result').textContent = options.allowSkip && p.attempts
      ? (p.firstCorrect ? 'Practice · first hit counts' : 'Practice · first miss counts')
      : p.solved ? '✓ Solved · Compare another choice' : 'Tap a gold hex or a letter';
    get('reason').textContent = lesson.hint ?? 'Each choice starts from the same position.';
    root.querySelectorAll('.bt-inceptors img').forEach((img) => img.classList.remove('landed'));
    progressLabels();
  }

  function start(n: number, moveFocus = true) {
    index = n;
    const original = maps[n];
    // Directional deployments have a second solution for the reflected units.
    lesson = mirrored ? replayLesson(original) : original;
    root.dataset.map = lesson.key;
    if (academyLink && !beginner) academyLink.hash = lesson.key;
    root.dataset.sequence = String(lesson.choices.some((c) => c.frames.length > 1));
    get('ability').textContent = lesson.ability;
    get('when').textContent = [lesson.when, map?.origin?.context].filter(Boolean).join(' · ');
    get<HTMLImageElement>('ability-icon').src = lesson.iconSrc ?? '/images/abilities/' + lesson.icon + '.webp';
    get('setup').textContent = lesson.setup;
    get('reading').textContent = lesson.reading;
    if (get('question')) get('question').textContent = lesson.question;
    board = buildBoard(root, lesson, mirrored);
    const { selected, shown } = progress[index];
    reset();
    if (map && selected !== undefined) {
      progress[index].shown = shown;
      choose(selected, 'restore');
    } else if (!map && progress[index].solved)
      choose(
        lesson.choices.findIndex((c) => c.correct),
        'restore',
      );
    if (moveFocus) {
      const heading = get('question') ?? document.getElementById('btitle')!;
      heading.focus({ preventScroll: true });
      const anchor = root.closest<HTMLElement>('[data-current]') ?? (beginner && academyLink ? heading : root);
      const y = anchor.getBoundingClientRect().top - topInset();
      if (y < 0 || y > 90) window.scrollBy({ top: y - 12, behavior: 'instant' });
    }
  }

  // Reuse the campaign guide’s stage picker so players can return to their solved maps.
  // The native URL still works in a new tab and when the table isn't present.
  if (!map) stageLink?.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey
    )
      return;
    const stageKey = stageLink.dataset.tipStage!;
    const lessonId = progress[index].solved ? lesson.key : maps[2]?.key;
    // The Maelstrom example has a time-coded clip on its battle advice card.
    if (stageLink.dataset.pick) {
      stageLink.dataset.tipLesson = lessonId;
      return;
    }
    const row = document.querySelector<HTMLDetailsElement>('[data-stage-row][data-stage="' + stageKey + '"]');
    if (!row) return;
    document.dispatchEvent(new CustomEvent('campaign:filter-stage', {
      detail: { modeId: stageKey.split(':')[0], stageKey, lessonId },
    }));
    if (row.open && !row.hidden) event.preventDefault();
  }, { signal });

  root.addEventListener('click', (event) => {
    const b = (event.target as Element).closest('button');
    if (!b || b.hidden || b.disabled) return;
    const { choice, go, frame } = b.dataset;
    if (choice !== undefined) return choose(Number(choice));
    if (go !== undefined) return start(Number(go));
    if (frame !== undefined) {
      showFrame(Number(frame));
      const link = root.querySelector<HTMLElement>('.bt-link:not([hidden])');
      keepVisible(get('grid'), get('result'), frames, get('caption'), ...(link ? [link] : []));
      return;
    }
    if (b === retry) {
      runs[index]?.retry();
      reset();
      publish('retry', progress[index].solved);
      if (signal.aborted) return;
      get('grid').querySelector<HTMLButtonElement>('[data-choice="0"]')!.focus({ preventScroll: true });
      keepVisible(get('grid'), get('setup'));
    }
    if (b === reveal)
      choose(
        lesson.choices.findIndex((c) => c.correct),
        'solution',
      );
    if (b === next || b === other) {
      if (map) {
        publish('next', progress[index].solved);
        if (!signal.aborted) (b === other ? finish?.onOther : options.onNext)?.();
        return;
      }
      if (index < maps.length - 1) return start(index + 1);
      const unanswered = progress.findIndex((p) => !p.solved);
      if (unanswered !== -1) return start(unanswered);
      mirrored = !mirrored;
      runNumber++;
      runs = maps.map((map) => exerciseRun(map.key, runNumber, mirrored));
      progress.forEach((_, i) => (progress[i] = fresh()));
      start(0);
    }
  }, { signal });
  root.querySelectorAll<HTMLElement>('[data-interactive]').forEach((el) => (el.hidden = false));
  // Academy links return to the matching map within the original guide.
  const follow = location.hash === '#bellator-next-turn';
  const key = follow ? 'shock' : new URLSearchParams(location.search).get('practice');
  const jump = academyLink && key ? maps.findIndex((map) => map.key === key) : -1;
  start(Math.max(0, jump), !!options.focus);
  if (follow && jump >= 0) root.scrollIntoView({ block: 'start', behavior: 'instant' });
  const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => board.positionFlag()) : undefined;
  resize?.observe(get('grid'));
  reduced.addEventListener('change', () => {
    if (reduced.matches && answer) showFrame(answer.frames.length - 1);
  }, { signal });
  function dispose() {
    if (signal.aborted) return;
    lifecycle.abort();
    clearTimeout(timer);
    resize?.disconnect();
    other?.remove();
    endTitle?.remove();
    instances.delete(root);
    if (map) delete root.dataset.map;
  }
  instances.set(root, dispose);
  return dispose;
}
