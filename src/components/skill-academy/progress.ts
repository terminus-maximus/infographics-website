import type { BoardState } from '../battle-tips/play';

export interface Practice {
  // A clear remains a clear when practising again. The new position has its own attempt history.
  cleared: boolean;
  run: number;
  state?: BoardState;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const practicePrefix = 'tm.practice.v1.';
export const emptyPractice = (): Practice => ({ cleared: false, run: 1 });

export function validBoard(value: unknown): value is BoardState {
  if (!value || typeof value !== 'object') return false;
  const state = value as BoardState;
  const pick = (n: unknown) => n === undefined || (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 3);
  return typeof state.solved === 'boolean' && Number.isSafeInteger(state.misses) && state.misses >= 0 &&
    typeof state.assisted === 'boolean' && pick(state.selected) && pick(state.firstChoice) &&
    (state.attempts === undefined || Number.isSafeInteger(state.attempts) && state.attempts >= 0);
}
export function validPractice(value: unknown): value is Practice {
  const p = value as Practice;
  return !!p && typeof p.cleared === 'boolean' && Number.isSafeInteger(p.run) && p.run > 0 &&
     (p.state === undefined || validBoard(p.state));
}
export function deviceStore(): Store | undefined {
  try { return window.localStorage; } catch { return undefined; }
}
export function makeStore(storage: Store | undefined) {
  // Each lesson has a separate key so two open guides cannot overwrite each other's progress.
  const memory = new Map<string, string>();
  let available = !!storage;
  function read<T>(key: string, valid: (x: unknown) => x is T): T | undefined {
    let raw: string | undefined;
    if (available) {
      try {
        raw = storage!.getItem(key) ?? undefined;
        if (raw === undefined) memory.delete(key);
        else memory.set(key, raw);
      } catch { available = false; }
    }
    if (raw === undefined) raw = memory.get(key);
    if (raw) {
      try { const parsed: unknown = JSON.parse(raw); if (valid(parsed)) return parsed; }
      catch { /* A damaged record cannot lock the player out. */ }
    }
  }
  function write(key: string, value: unknown) {
    const raw = JSON.stringify(value);
    memory.set(key, raw);
    if (available) {
      try { storage!.setItem(key, raw); } catch { available = false; }
    }
  }
  const practiceKey = (key: string) => practicePrefix + key;
  const current = (key: string) => read(practiceKey(key), validPractice) ?? emptyPractice();
  function save(key: string, state: BoardState, run: number, answer = false) {
    const p = current(key);
    // A stale tab may report a solve but may not overwrite the active rerun.
    const cleared = p.cleared || state.solved;
    const previous = run === p.run ? p.state : undefined;
    if (previous) {
      const attempts = Math.max(state.attempts ?? 0, (previous.attempts ?? 0) + Number(answer));
      const solved = state.solved || previous.solved;
      const misses = Math.max(state.misses, previous.misses + Number(answer && !state.solved && !previous.solved));
      state = { ...state, attempts:Math.max(attempts, misses+Number(solved)), misses, solved,
        assisted:state.assisted || previous.assisted, firstChoice:previous.firstChoice ?? state.firstChoice,
        firstCorrect:previous.firstCorrect ?? state.firstCorrect };
    }
    write(practiceKey(key), run < p.run ? { ...p, cleared } : { cleared, run, state });
  }
  function repeat(key: string) {
    const p = current(key);
    write(practiceKey(key), { cleared: p.cleared, run: p.run + 1 });
  }
  return { read, write, current, save, repeat, persistent: () => available };
}
export const progress = makeStore(deviceStore());
