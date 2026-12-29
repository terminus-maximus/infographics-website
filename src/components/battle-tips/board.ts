import { boardCells, id } from './position.ts';
import type { Lesson, Hex, Arrow, Position } from './position.ts';
import { portrait, token } from './pieces';

export const letters = 'ABC';
export function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') {
  const e = document.createElement(tag);
  e.className = className;
  e.textContent = text;
  return e;
}
const svg = 'http://www.w3.org/2000/svg';
type Point = { x: number; y: number };
type Tile = { el: HTMLElement; contents: HTMLElement; centre: Point };
const root3 = Math.sqrt(3);

export function buildBoard(root: HTMLElement, lesson: Lesson, mirrored: boolean) {
  const grid = root.querySelector<HTMLElement>('[data-grid]')!;
  const stage = grid.parentElement!;
  const flag = root.querySelector<HTMLElement>('[data-flag]')!;
  const arrows = root.querySelector<SVGSVGElement>('[data-arrows]')!;
  const options = root.querySelector<HTMLElement>('[data-choices]')!;
  const legend = root.querySelector<HTMLElement>('[data-legend]')!;
  const cells = boardCells(lesson);
  // The deployment compass needs a true vertical neighbour. Use flat tops
  // for these boards, leaving the existing row layout on the other maps.
  const columns = !!lesson.deploymentReplay;
  grid.toggleAttribute('data-deployment', columns);
  const xs = cells.map(([q, r]) => columns ? 3 * q : 2 * q + r),
    ys = cells.map(([q, r]) => columns ? 2 * r + q : 3 * r);
  const spanX = columns ? 4 : 2, spanY = columns ? 2 : 4;
  const unitX = columns ? 50 / root3 : 50, unitY = columns ? 50 : 50 / root3;
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...ys);
  const width = right - left + spanX,
    rows = Math.max(...ys) - top + spanY;
  const ratio = (width * unitX) / (rows * unitY);
  stage.style.setProperty('--ratio', String(ratio));
  stage.style.setProperty('--columns', String(width));
  stage.style.setProperty('--rows', String(rows));
  grid.replaceChildren();
  arrows.setAttribute('viewBox', `0 0 ${width * unitX} ${rows * unitY}`);
  const lookup = new Map<string, Tile>();
  const beginner = !!lesson.crop && !columns;
  const choices = lesson.choices;
  function button(i: number, className: string) {
    const c = choices[i],
      letter = letters[i];
    const b = make('button', className);
    b.type = 'button';
    b.dataset.choice = String(i);
    if (beginner) b.dataset.enemy = letter;
    b.setAttribute('aria-label', letter + ' · ' + c.label);
    b.setAttribute('aria-description', c.describe);
    b.setAttribute('aria-pressed', 'false');
    b.append(make('span', 'bt-letter', letter));
    return b;
  }

  for (const [index, h] of cells.entries()) {
    // Deployment replays already have their own reflected unit positions.
    const x = mirrored && !columns ? right - xs[index] : xs[index] - left;
    const y = ys[index] - top;
    const i = choices.findIndex((c) => id(c.at) === id(h));
    const el = i === -1 ? make('div', 'bt-hex') : button(i, 'bt-hex');
    if (i === -1) el.setAttribute('aria-hidden', 'true');
    el.style.gridColumn = x + 1 + ' / span ' + spanX;
    el.style.gridRow = y + 1 + ' / span ' + spanY;
    const contents = make('span', 'bt-contents');
    el.prepend(contents);
    lookup.set(id(h), { el, contents, centre: { x: (x + spanX / 2) * unitX, y: (y + spanY / 2) * unitY } });
    grid.append(el);
  }
  legend.replaceChildren(
    ...lesson.legend.map((key) => {
      const item = make('span', 'bt-key', token(key, lesson.portraits).name);
      item.prepend(portrait(key, lesson.portraits));
      return item;
    }),
  );
  options.replaceChildren(
    ...choices.map((c, i) => {
      const b = button(i, 'bt-option');
      if (c.icon) b.append(portrait(c.icon, lesson.portraits));
      b.append(make('span', 'bt-label', c.label), make('span', 'bt-outcome'));
      return b;
    }),
  );
  options.dataset.compact = String(choices.every((c) => c.label === choices[0].label));
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-choice]'));
  const tile = (h: Hex) => lookup.get(id(h))!;

  function line([a, b, kind]: Arrow) {
    const from = tile(a).centre,
      to = tile(b).centre;
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    const g = document.createElementNS(svg, 'g');
    g.setAttribute(
      'transform',
      `translate(${from.x} ${from.y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`,
    );
    g.setAttribute('class', 'bt-' + kind);
    const shape = document.createElementNS(svg, 'path');
    // Keep the arrowhead clear of the verdict on an emptied target hex.
    const tip = length - (tile(b).el.hasAttribute('data-choice') && !tile(b).el.dataset.occupied && length > 150 ? 42 : 19),
      base = tip - 24;
    shape.setAttribute('d', `M21 -6 H${base} V-17 L${tip} 0 ${base} 17 V6 H21Z`);
    g.append(shape);
    return g;
  }

  function draw(scene: Position) {
    for (const { el, contents } of lookup.values()) {
      el.classList.remove('reach', 'ring', 'hit', 'miss', 'lane', 'aura', 'outline');
      for (const badge of el.querySelectorAll('.bt-tag')) badge.remove();
      delete el.dataset.occupied;
      delete el.dataset.blocked;
      contents.hidden = true;
    }
    for (const [h, key] of scene.pieces ?? lesson.start.pieces) {
      const { el, contents } = tile(h);
      el.dataset.occupied = key;
      if (key === 'rock') el.dataset.blocked = 'true';
      if (contents.dataset.piece !== key) {
        contents.replaceChildren(portrait(key, lesson.portraits));
        contents.dataset.piece = key;
      }
      contents.hidden = false;
    }
    for (const [tone, points] of scene.layers ?? []) for (const h of points) tile(h).el.classList.add(tone);
    arrows.replaceChildren(...(scene.arrows ?? []).map(line));
    for (const [h, text] of scene.tags ?? []) {
      const badge = make('span', 'bt-tag', text);
      if (text === 'Ψ') badge.classList.add('bt-psychic');
      if (text === 'Alive') badge.classList.add('bt-survivor');
      if (text === 'infiltrate' || text === 'overwatch') {
        const img = make('img', 'bt-trait');
        img.alt = '';
        img.src =
          '/images/hero-filters/traits/' + (text === 'infiltrate' ? 'Infiltrate' : 'Overwatch') + '.webp';
        badge.title = text === 'infiltrate' ? 'Infiltrate' : 'Overwatch';
        badge.replaceChildren(img);
      }
      tile(h).el.append(badge);
    }
  }

  // Keep the word by the chosen hex without hiding a second choice, a unit or a distance.
  function positionFlag() {
    const current = grid.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!current || flag.hidden) return;
    const box = stage.getBoundingClientRect(),
      c = current.getBoundingClientRect();
    const w = flag.offsetWidth,
      h = flag.offsetHeight;
    const x = c.left - box.left + c.width / 2,
      y = c.top - box.top + c.height / 2;
    const avoid = [
      ...grid.querySelectorAll<HTMLElement>(
        'button,[data-occupied],.bt-tag,.hit,.miss,.ring,.bt-piece,.bt-letter',
      ),
    ].map((el) => ({
      r: el.getBoundingClientRect(),
      weight: el.matches('.bt-letter,.bt-tag,.bt-piece:not([data-side="rock"])')
        ? 150
        : el.matches('button')
          ? 20
          : el.matches('[data-occupied]:not([data-blocked])')
            ? 10
            : 0.3,
    }));
    for (const arrow of arrows.querySelectorAll('path'))
      avoid.push({ r: arrow.getBoundingClientRect(), weight: 0.4 });
    // Try corners as well as the four sides. On crowded boards give the badge a
    // little more space so the player can still see the unit that earned the result.
    const candidates: number[][] = [];
    for (const pad of [0, 0.27, 0.62, 0.95, 1.35, 1.85]) {
      const dx = c.width * (0.49 + pad) + w / 2,
        dy = c.height * (0.47 + pad) + h / 2;
      for (const dir of [-1, 1]) {
        candidates.push([x, y + dir * dy], [x + dir * dx, y]);
        for (const side of [-1, 1]) {
          candidates.push(
            [x + side * dx * 0.62, y + dir * dy * 0.91],
            [x + side * dx * 0.92, y + dir * dy * 0.64],
          );
        }
      }
    }
    let best = Infinity;
    for (const [cx, cy] of candidates) {
      const l = Math.min(Math.max(0, cx - w / 2), box.width - w),
        t = Math.min(Math.max(-7, cy - h / 2), box.height - h + 7);
      const distance = Math.hypot(l + w / 2 - x, t + h / 2 - y);
      const score = avoid.reduce(
        (sum, { r, weight }) =>
          sum +
          weight *
            Math.max(0, Math.min(r.right - box.left, l + w) - Math.max(r.left - box.left, l)) *
            Math.max(0, Math.min(r.bottom - box.top, t + h) - Math.max(r.top - box.top, t)),
        distance * 6,
      );
      if (score >= best) continue;
      best = score;
      flag.style.left = l + 'px';
      flag.style.top = t + 'px';
    }
  }
  function select(index: number, grade: string, history: Map<number, string>) {
    for (const b of buttons) {
      const i = Number(b.dataset.choice);
      b.setAttribute('aria-pressed', String(i === index));
      const badge = b.querySelector<HTMLElement>('.bt-letter')!;
      badge.textContent = i === index && !columns ? grade[0] : letters[i];
      if (columns) badge.dataset.mark = i === index ? grade[0] : '';
      const output = b.querySelector<HTMLElement>('.bt-outcome');
      if (output) output.textContent = i === index ? grade : (history.get(i) ?? '');
    }
    flag.textContent = grade ? letters[index] + ' · ' + grade : '';
    // A floating verdict can hide one of the two direction labels. Keep it
    // inside the tapped tile instead, with the full result in the report.
    flag.hidden = !grade || columns;
  }
  return { draw, select, positionFlag };
}
