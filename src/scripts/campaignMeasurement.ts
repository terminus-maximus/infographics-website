// Page-local campaign and practice events. Nothing here persists data or loads a tracker.
type Value = string | number;
type SelectionInput = {
  modeId: string;
  stageKey: string;
  resultCount: number;
  entryType: string;
  lessonId?: string;
};
type Selection = SelectionInput & { id: string; root: HTMLElement; heading: HTMLElement; viewed: boolean };
const campaignPath = /^\/campaigns\/((?:indomitus|fall-of-cadia|octarius|saim-hann)(?:-mirror)?)\/?$/;
const campaign =
  typeof location === 'undefined'
    ? ''
    : (campaignPath.exec(location.pathname)?.[1] ??
      (/^\/beginner-guide\/?$/.test(location.pathname) ? 'beginner' : ''));
const randomKey = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
const guideViewId = randomKey();
const solved = new Set<string>();
let active: Selection | undefined;
let observer: IntersectionObserver | undefined;

function emit(event: string, fields: Record<string, Value>): boolean {
  if (!campaign) return false;
  try {
    const tag = (window as Window & { gtag?: (action: string, name: string, data: object) => void }).gtag;
    if (typeof tag !== 'function') return false;
    tag('event', event, {
      measurement_version: 1,
      campaign_id: campaign,
      guide_view_id: guideViewId,
      ...fields,
    });
    return true;
  } catch {
    // A blocked or broken analytics library must never change the exercise or the link.
    return false;
  }
}

export function validStage(mode: string, key: string) {
  const m = /^(normal|elite):([1-9][0-9]?)$/.exec(key);
  return !!m && m[1] === mode && Number(m[2]) <= (mode === 'elite' ? 40 : 75);
}

function context(s: Selection) {
  return {
    mode: s.modeId,
    stage_number: Number(s.stageKey.split(':')[1]),
    selection_id: s.id,
    result_count: s.root.hasAttribute('data-stage-row')
      ? s.root.querySelectorAll('[data-evidence-card]:not([hidden])').length
      : s.resultCount,
    ...(s.lessonId && solved.has(s.lessonId) ? { lesson_id: s.lessonId } : {}),
  };
}

function visible(el: HTMLElement) {
  const box = el.getBoundingClientRect();
  return (
    box.width > 0 &&
    box.height > 0 &&
    box.top < innerHeight &&
    box.bottom > 0 &&
    box.left < innerWidth &&
    box.right > 0 &&
    getComputedStyle(el).visibility === 'visible'
  );
}

function recordView(s: Selection, action?: HTMLAnchorElement) {
  if (
    s !== active ||
    s.viewed ||
    document.visibilityState !== 'visible' ||
    s.root.hidden ||
    (s.root instanceof HTMLDetailsElement && !s.root.open) ||
    !visible(action ?? s.heading)
  )
    return;
  s.viewed = emit('campaign_stage_view', {
    ...context(s),
    entry_type: s.entryType,
    elapsed_ms: Math.round(performance.now()),
  });
  if (s.viewed) observer?.disconnect();
}

export function clearSelection(surface?: 'table' | 'help') {
  if (surface && active && (surface === 'table') !== active.root.hasAttribute('data-stage-row')) return;
  observer?.disconnect();
  active = undefined;
}

function select(input: SelectionInput, root: HTMLElement | null) {
  if (
    !root ||
    !validStage(input.modeId, input.stageKey) ||
    !Number.isInteger(input.resultCount) ||
    input.resultCount < 0 ||
    !['finder', 'picker', 'direct', 'example', 'history', 'tip', 'link'].includes(input.entryType)
  )
    return;
  const heading = root.querySelector<HTMLElement>('summary, [data-stage-visible], h3') ?? root;
  // A comparison or same-battle hash change keeps one selection through Back and Forward.
  const keep =
    active?.stageKey === input.stageKey &&
    !input.lessonId &&
    (input.entryType === 'link' || input.entryType === 'history')
      ? active
      : undefined;
  if (
    active &&
    active.root === root &&
    active.stageKey === input.stageKey &&
    (keep || active.lessonId === input.lessonId)
  )
    return;
  clearSelection();
  const selected: Selection = {
    ...input,
    lessonId: input.lessonId ?? keep?.lessonId,
    id: keep?.id ?? randomKey(),
    root,
    heading,
    viewed: keep?.viewed ?? false,
  };
  active = selected;
  if (selected.viewed) return;
  if (typeof IntersectionObserver === 'function') {
    observer ??= new IntersectionObserver(() => {
      if (active) recordView(active);
    });
    observer.observe(heading);
  } else {
    requestAnimationFrame(() => recordView(selected));
  }
}

// Called by the stage guide only for an intentional selection or a valid deep link.
export function selectHelp(input: SelectionInput) {
  if (!validStage(input.modeId, input.stageKey)) return;
  select(input, document.querySelector<HTMLElement>('[data-help-stage="' + input.stageKey + '"]'));
}

export function selectReplay(
  row: HTMLDetailsElement,
  entryType: 'picker' | 'direct' | 'history' | 'link' | 'tip',
  lessonId?: string,
) {
  select(
    {
      stageKey: row.dataset.stage ?? '',
      modeId: row.dataset.mode ?? '',
      resultCount: row.querySelectorAll('[data-evidence-card]:not([hidden])').length,
      entryType,
      lessonId,
    },
    row,
  );
}

function recordOpen(event: MouseEvent) {
  const s = active;
  if (
    !s ||
    event.defaultPrevented ||
    !(event.target instanceof Element) ||
    document.visibilityState !== 'visible'
  )
    return;
  const link = event.target.closest<HTMLAnchorElement>(
    'a[data-help-replay], [data-evidence-card] a.video-link',
  );
  if (!link || !s.root.contains(link) || !visible(link) || !context(s).result_count) return;
  const url = new URL(link.href);
  const video_id = url.searchParams.get('v');
  if (
    url.protocol !== 'https:' ||
    !['www.youtube.com', 'm.youtube.com', 'youtube.com'].includes(url.hostname) ||
    !video_id ||
    !/^[a-zA-Z0-9_-]{11}$/.test(video_id)
  )
    return;
  recordView(s, link);
  if (s.viewed) emit('campaign_replay_open', { ...context(s), video_id });
}

if (typeof document !== 'undefined' && campaign && campaign !== 'beginner') {
  document.addEventListener('visibilitychange', () => {
    if (active) recordView(active);
  });
  document.addEventListener('click', recordOpen);
  document.addEventListener('auxclick', (event) => {
    if (event.button === 1) recordOpen(event);
  });
  if (typeof IntersectionObserver !== 'function') {
    window.addEventListener(
      'scroll',
      () => {
        if (active && !active.viewed) recordView(active);
      },
      { passive: true },
    );
  }
}

// Per-map counters survive retries, comparisons, substeps and tab changes, exactly like the board.
export function exerciseRun(lesson_id: string, run_number: number, mirrored: boolean) {
  let attempt = 0,
    assisted = false,
    complete = false,
    resetAttempt = 0;
  const base = { lesson_id, run_number, variant: mirrored ? 'mirrored' : 'original' };
  return {
    reveal() {
      assisted = true;
    },
    retry() {
      if (complete || attempt === resetAttempt) return;
      resetAttempt = attempt;
      emit('battle_tip_retry', { ...base, attempt });
    },
    answer(correct: boolean) {
      if (complete) return;
      if (!attempt) emit('battle_tip_start', base);
      const fields = { ...base, attempt: ++attempt, assisted: Number(assisted) };
      emit('battle_tip_answer', { ...fields, correct: Number(correct) });
      if (correct) {
        complete = true;
        if (emit('battle_tip_solve', fields)) solved.add(lesson_id);
      }
    },
  };
}
