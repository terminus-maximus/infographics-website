import { buildBoard, letters, make } from './board';
import type { Lesson, Choice } from './position';
import { exerciseRun } from '../../scripts/campaignMeasurement';

type Progress = { solved: boolean; misses: number; scores: Map<number, string> };
const fresh = (): Progress => ({ solved: false, misses: 0, scores: new Map() });

export function connect(root: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(key: string) =>
    root.querySelector<T>('[data-' + key + ']')!;
  const maps: Lesson[] = JSON.parse(get('positions').textContent!);
  const beginner = root.dataset.beginner === 'true';
  const mapButtons = Array.from(root.querySelectorAll<HTMLElement>('[data-go]'));
  const steps = get('steps'),
    frames = get('frames'),
    formation = get('switch');
  const retry = get('retry'),
    next = get('next'),
    reveal = get('reveal'),
    status = get('status');
  const progress = maps.map(fresh);
  let runNumber = 1;
  let runs = maps.map((map) => exerciseRun(map.key, runNumber, false));
  const stageLink = get<HTMLAnchorElement>('tip-stage');
  const academyLink = get<HTMLAnchorElement>('academy-link');
  const mapIndex = get('index');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0,
    mirrored = false,
    timer: number | undefined;
  let lesson: Lesson, board: ReturnType<typeof buildBoard>, answer: Choice | undefined;

  // Measure the real bottom obstruction, including when the player enlarges text.
  // Only move a clipped view, and never move focus away from a tapped answer.
  function topInset() {
    return parseFloat(getComputedStyle(root).getPropertyValue('--practice-inset')) || 0;
  }
  function availableHeight() {
    const reminder = document.querySelector('[data-referral-reminder]')?.getBoundingClientRect();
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
    next.hidden = !progress[index].solved;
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

  function formationLabels(earlier: boolean | null) {
    for (const b of formation.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(earlier !== null && (b.dataset.time === 'start') === earlier));
  }
  function showFrame(n: number, auto = false) {
    clearTimeout(timer);
    if (!answer) return;
    const f = answer.frames[n];
    board.draw(f);
    board.positionFlag();
    if (lesson.earlier) formationLabels(n === 0 ? true : null);
    get('caption').textContent = f.text;
    for (const b of frames.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(Number(b.dataset.frame) === n));
    if (auto && n < answer.frames.length - 1) timer = window.setTimeout(() => showFrame(n + 1, true), 1650);
  }

  function choose(i: number, mode: 'try' | 'solution' | 'restore' = 'try') {
    const p = progress[index],
      demo = mode === 'solution';
    const c = lesson.choices[i];
    answer = c;
    const grade = demo ? '★ Solution' : c.correct ? '✓ Correct' : '✕ Incorrect';
    if (demo) runs[index].reveal();
    if (mode === 'try') {
      runs[index].answer(c.correct);
      if (c.correct) p.solved = true;
      else p.misses++;
      p.scores.set(i, c.count == null ? (c.correct ? '✓' : '✕') : c.count + ' / 3');
    }
    root.dataset.grade = demo ? 'shown' : c.correct ? 'right' : 'wrong';
    progressLabels();
    board.select(i, grade, p.scores);
    retry.hidden = false;
    reveal.hidden = p.solved || demo || p.misses < 2;
    const result = grade + ' — ' + c.result;
    get('result').textContent = result;
    get('reason').textContent = c.reason;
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
            c.reason +
            (!reveal.hidden ? ' Show me why is available.' : '') +
            (!p.solved || c.correct ? '' : ' Map already solved.'),
        ),
      );
    }
    const auto = !reduced.matches && mode !== 'restore';
    showFrame(auto ? 0 : c.frames.length - 1, auto);
    if (mode !== 'restore') {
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
        if (link) candidates.push(link);
        if (!steps.hidden) candidates.push(get('caption'), frames);
        candidates.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
        const span = floor - 8 - topInset();
        const fit = candidates.find((el) => el.getBoundingClientRect().bottom - box.top <= span);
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
    p.scores.clear();
    if (p.solved)
      p.scores.set(
        lesson.choices.findIndex((c) => c.correct),
        '✓',
      );
    root.dataset.grade = 'ready';
    status.replaceChildren();
    board.select(-1, '', p.scores);
    board.draw(lesson.start);
    formationLabels(false);
    steps.hidden = true;
    retry.hidden = true;
    reveal.hidden = p.solved || p.misses < 2;
    get('result').textContent = p.solved ? '✓ Solved · Compare another choice' : 'Tap a gold hex or a letter';
    get('reason').textContent = 'Each choice starts from the same position.';
    root.querySelectorAll('.bt-inceptors img').forEach((img) => img.classList.remove('landed'));
    progressLabels();
  }

  function start(n: number, moveFocus = true) {
    index = n;
    const original = maps[n];
    const choices = original.choices;
    // A replay reflects every coordinate together and changes which letter wins.
    lesson = mirrored ? { ...original, choices: [...choices.slice(1), choices[0]] } : original;
    root.dataset.map = lesson.key;
    if (academyLink) academyLink.hash = lesson.key;
    root.dataset.sequence = String(lesson.choices.some((c) => c.frames.length > 1));
    get('ability').textContent = lesson.ability;
    get('when').textContent = lesson.when;
    get<HTMLImageElement>('ability-icon').src = '/images/abilities/' + lesson.icon + '.webp';
    get('setup').textContent = lesson.setup;
    get('reading').textContent = lesson.reading;
    if (!beginner) get('question').textContent = lesson.question;
    formation.hidden = !lesson.earlier;
    board = buildBoard(root, lesson, mirrored);
    reset();
    if (progress[index].solved)
      choose(
        lesson.choices.findIndex((c) => c.correct),
        'restore',
      );
    if (moveFocus) {
      const heading = get('question') ?? document.getElementById('btitle')!;
      heading.focus({ preventScroll: true });
      const y = (beginner && academyLink ? heading : root).getBoundingClientRect().top - topInset();
      if (y < 0 || y > 90) window.scrollBy({ top: y - 12, behavior: 'instant' });
    }
  }

  // Reuse the campaign guide’s stage picker so players can return to their solved maps.
  // The native URL still works in a new tab and when the table isn't present.
  stageLink?.addEventListener('click', (event) => {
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
  });

  root.addEventListener('click', (event) => {
    const b = (event.target as Element).closest('button');
    if (!b) return;
    const { choice, go, frame, time } = b.dataset;
    if (choice !== undefined) return choose(Number(choice));
    if (go !== undefined) return start(Number(go));
    if (frame !== undefined) {
      showFrame(Number(frame));
      const link = root.querySelector<HTMLElement>('.bt-link:not([hidden])');
      keepVisible(get('grid'), get('result'), frames, get('caption'), ...(link ? [link] : []));
      return;
    }
    if (time && lesson.earlier) {
      clearTimeout(timer);
      const early = time === 'start';
      if (answer && !early) {
        board.draw(lesson.start);
        board.positionFlag();
        formationLabels(false);
        get('caption').textContent = 'Sibyll is beside Thaddeus now. The turn has already started.';
        for (const step of frames.querySelectorAll('button')) step.setAttribute('aria-pressed', 'false');
      } else if (answer) showFrame(0);
      else {
        board.draw(early ? lesson.earlier : lesson.start);
        formationLabels(early);
      }
    }
    if (b === retry) {
      runs[index].retry();
      reset();
      get('grid').querySelector<HTMLButtonElement>('[data-choice="0"]')!.focus({ preventScroll: true });
      keepVisible(get('grid'), get('setup'));
    }
    if (b === reveal)
      choose(
        lesson.choices.findIndex((c) => c.correct),
        'solution',
      );
    if (b === next) {
      if (index < maps.length - 1) return start(index + 1);
      const unanswered = progress.findIndex((p) => !p.solved);
      if (unanswered !== -1) return start(unanswered);
      mirrored = !mirrored;
      runNumber++;
      runs = maps.map((map) => exerciseRun(map.key, runNumber, mirrored));
      progress.forEach((_, i) => (progress[i] = fresh()));
      start(0);
    }
  });
  root.querySelectorAll<HTMLElement>('[data-interactive]').forEach((el) => (el.hidden = false));
  // Academy links return to the matching map within the original guide.
  const follow = location.hash === '#bellator-next-turn';
  const key = follow ? 'shock' : new URLSearchParams(location.search).get('practice');
  const jump = academyLink && key ? maps.findIndex((map) => map.key === key) : -1;
  start(Math.max(0, jump), false);
  if (follow && jump >= 0) root.scrollIntoView({ block: 'start', behavior: 'instant' });
  new ResizeObserver(() => board.positionFlag()).observe(get('grid'));
  reduced.addEventListener('change', () => {
    if (reduced.matches && answer) showFrame(answer.frames.length - 1);
  });
}
