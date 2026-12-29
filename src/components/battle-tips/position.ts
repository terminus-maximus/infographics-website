// Axial coordinates. Positions and outcomes are built in Astro, one guide at a time.
export type Hex = [number, number];
export type Piece = [Hex, string];
export type Tint = 'reach' | 'ring' | 'hit' | 'miss' | 'lane' | 'aura' | 'outline';
export type Layer = [Tint, Hex[]];
export type Arrow = [Hex, Hex, 'path' | 'attack' | 'swap' | 'safe' | 'power'];
export type Tag = [Hex, string];
export interface Position {
  pieces?: Piece[];
  layers?: Layer[];
  arrows?: Arrow[];
  tags?: Tag[];
}
export interface Frame extends Position {
  title: string;
  text: string;
}
export interface Choice {
  at: Hex;
  label: string;
  describe: string;
  correct: boolean;
  result: string;
  reason: string;
  quip?: string;
  frames: Frame[];
  icon?: string;
  count?: number;
}
export interface Lesson {
  key: string;
  ability: string;
  icon: string;
  iconSrc?: string;
  portraits?: Record<string, {name: string; src: string}>;
  when: string;
  question: string;
  setup: string;
  start: Position & { pieces: Piece[] };
  choices: Choice[];
  // Explicit playable boundary for the summon and deployment puzzles.
  crop?: Hex[];
  // The units reflect, but a machine still prefers north and northeast.
  // Its legal taps and results are solved separately for the second board.
  deploymentReplay?: Pick<Lesson, 'start' | 'choices' | 'hint'>;
  hint?: string;
  legend: string[];
  reading: string;
  lettered?: boolean;
}
export const hex = (q: number, r: number): Hex => [q, r];
export const id = ([q, r]: Hex) => q + ',' + r;
export const same = (a: Hex, b: Hex) => a[0] === b[0] && a[1] === b[1];
export function distance([q, r]: Hex, [s, t]: Hex) {
  return Math.max(Math.abs(q - s), Math.abs(r - t), Math.abs(q + r - s - t));
}
export function area([q, r]: Hex, radius = 1, inner = 1) {
  const cells: Hex[] = [];
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      const d = distance([0, 0], [x, y]);
      if (d >= inner && d <= radius) cells.push([q + x, r + y]);
    }
  }
  return cells;
}
export const near = (a: Hex, b: Hex) => distance(a, b) === 1;
export const unit = (name: string, at: Hex): Piece => [at, name];
export const group = (name: string, cells: Hex[]) => cells.map((at) => unit(name, at));
export const mark = (tint: Tint, cells: Hex[]): Layer => [tint, cells];
export const frame = (title: string, text: string, position: Position): Frame => ({
  title,
  text,
  ...position,
});
export function choice(
  at: Hex,
  label: string,
  describe: string,
  correct: boolean,
  result: string,
  reason: string,
  frames: Frame[],
  icon?: string,
): Choice {
  return { at, label, describe, correct, result, reason, frames, icon };
}

// Give every step of a lesson the same camera. Include overlays outside the opening formation.
export function boardCells(lesson: Lesson): Hex[] {
  if (lesson.crop) return lesson.crop;
  const scenes = [lesson.start, ...lesson.choices.flatMap((c) => c.frames)];
  const points = [
    ...lesson.choices.map((c) => c.at),
    ...scenes.flatMap((s) => [
      ...(s.pieces ?? []).map((p) => p[0]),
      ...(s.tags ?? []).map((t) => t[0]),
      ...(s.layers ?? []).flatMap((l) => l[1]),
      ...(s.arrows ?? []).flatMap(([a, b]) => [a, b]),
    ]),
  ];
  const xs = points.map(([q, r]) => 2 * q + r);
  const ys = points.map((h) => h[1]);
  let left = Math.min(...xs),
    right = Math.max(...xs);
  let top = Math.min(...ys),
    bottom = Math.max(...ys);
  // Pad small crops without shrinking the larger positioning puzzles.
  if (right - left < 10) {
    left--;
    right++;
  }
  if (bottom - top < 4) {
    top--;
    bottom++;
  }
  while (bottom - top < 3) bottom++;
  const cells: Hex[] = [];
  for (let r = top; r <= bottom; r++) {
    for (let x = left; x <= right; x++) {
      if ((x - r) % 2 === 0) cells.push([(x - r) / 2, r]);
    }
  }
  return cells;
}

/** Rotate labels with the options when replaying a lettered position. */
export function replayLesson(lesson: Lesson): Lesson {
  const position = lesson.deploymentReplay ?? lesson;
  const choices = [...position.choices.slice(1), position.choices[0]];
  const reading = lesson.lettered
    ? choices.map((c, i) => 'ABC'[i] + '. ' + c.describe).join(' ')
    : lesson.reading;
  return { ...lesson, start: position.start, hint: position.hint, choices, reading };
}
