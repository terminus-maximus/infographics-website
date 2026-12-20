import boardStyle from '../battle-tips/battle-tips.css?inline';
import { mountLesson, type BattleAction } from '../battle-tips/play';
import { progress, type Practice } from './progress.ts';
import type { boardData } from './catalog.ts';
import { academyMeasurement } from '../../scripts/academyMeasurement';

type Data = ReturnType<typeof boardData>;
type Options = {
  key: string; hero: string; family?: string;
  surface: 'hero' | 'academy' | 'daily' | 'fun';
  day?: string; position?: number;
  focus: boolean;
  round?: Practice;
  onAction?: (detail: BattleAction) => void;
  onNext: () => void;
  nextLabel: string;
};
const cache = new Map<string, Promise<Data>>();
function load(key: string) {
  if (!cache.has(key)) {
    const url = '/practice/' + key + '.json' + (import.meta.env.DEV ? '/' : '');
    cache.set(key, fetch(url).then(async response => {
      if (!response.ok) throw new Error('Map unavailable');
      const data: Data = await response.json();
      if (data?.lesson?.key !== key) throw new Error('Unexpected map');
      return data;
    }).catch(err => { cache.delete(key); throw err; }));
  }
  return cache.get(key)!;
}
export function player(container: HTMLElement) {
  // Keep the page with no exercises free of both the renderer and its stylesheet.
  if (!container.querySelector('[data-player-style]')) {
    const css = document.createElement('style');
    css.setAttribute('data-player-style','');
    css.textContent = boardStyle;
    container.prepend(css);
  }
  const board = container.querySelector<HTMLElement>('[data-board-shell]')!;
  const loading = container.querySelector<HTMLElement>('[data-loading]')!;
  const error = container.querySelector<HTMLElement>('[data-load-error]')!;
  const fallback = container.querySelector<HTMLElement>('[data-fallback]');
  let dispose: (() => void) | undefined;
  let attempt = 0;
  let latest: Options | undefined;
  function close() {
    attempt++;
    dispose?.();
    dispose = undefined;
    board.hidden = true;
    loading.hidden = true;
    error.hidden = true;
    container.removeAttribute('aria-busy');
  }
  async function open(options: Options) {
    close();
    latest = options;
    const token = attempt;
    const {key, surface, hero, family, focus} = options;
    const daily = surface === 'daily';
    container.setAttribute('aria-busy','true');
    loading.hidden = false;
    if (fallback) fallback.hidden = true;
    try {
      const map = await load(key);
      if (attempt !== token) return;
      const { state, run } = options.round ?? progress.current(key);
      const mirrored = run % 2 === 0;
      const restore = state?.selected !== undefined && state.selected >= map.lesson.choices.length ? undefined : state;
      board.hidden = false;
      const action = (event: Event) => {
        const detail = (event as CustomEvent<BattleAction>).detail;
        if (!detail || detail.key !== key || token !== attempt) return;
        // Only the round controller knows which answer has already been scored.
        if (!daily && detail.action !== 'next') {
          const before = progress.current(key);
          progress.save(key, detail.state, run, detail.action === 'answer');
          const saved = progress.current(key);
          if (saved.run === run && saved.state) {
            try {
              academyMeasurement.record({...detail, state:saved.state,
                wasSolved:detail.wasSolved || !!before.state?.solved}, {surface, hero, family, run,
                variant: mirrored ? 'mirrored' : 'original'});
            } catch { /* Measurement is optional. */ }
          }
        }
        options.onAction?.(detail);
      };
      loading.hidden = true;
      const unmount = mountLesson(board, map, {focus, restore, mirrored, onNext: options.onNext,
        nextLabel: options.nextLabel, allowSkip: daily});
      board.addEventListener('battle:action', action);
      dispose = () => { board.removeEventListener('battle:action', action); unmount(); };
    } catch (err) {
      if (token !== attempt) return;
      board.hidden = true;
      if (fallback) fallback.hidden = false;
      error.hidden = false;
      if (focus) error.querySelector('button')?.focus();
      if (import.meta.env.DEV) console.warn(err);
    } finally {
      if (attempt === token) {
        loading.hidden = true;
        container.removeAttribute('aria-busy');
      }
    }
  }
  error.querySelector('button')!.onclick = () => { if (latest) void open({ ...latest, focus: true }); };
  return { open, close };
}
