// Build-time only. Each brief specifies observable requirements on a flat, open board.
// The seed belongs to the lesson ID. Changing another brief cannot move a saved choice.
import { heroes } from '../../../lib/heroes.mjs';
import portraits from '../../../data/heroes/round-portraits.json' with { type: 'json' };
import icons from '../../../data/heroes/profile-icons.json' with { type: 'json' };
import {
  area,
  distance,
  id,
  type Hex,
  type Lesson,
  type Piece,
  type Tag,
  choice,
  frame,
  mark,
} from '../../battle-tips/position.ts';
import { verified, type Addition, type Skill } from '../records.ts';

const roster = new Map(heroes.map((h) => [h.slug, h]));
export function hero(slug: string) {
  const h = roster.get(slug);
  if (!h) throw Error('Unknown practice hero ' + slug);
  return h;
}
export const art: Record<string, { src: string }> = portraits;
export const abilityArt: Record<string, { src: string }> = icons.abilities;
export function cast(slugs: string[], hostile: string[] = []) {
  return Object.fromEntries(
    [...new Set(slugs)].map((slug) => {
      const h = hero(slug);
      return [
        h.unit_id,
        { name: h.name, src: art[h.unit_id].src, side: hostile.includes(slug) ? 'enemy' : 'ally' },
      ];
    }),
  );
}
export function random(key: string) {
  let n = 2166136261;
  for (const c of key) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return (limit: number) => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0;
    return Math.floor(((n >>> 0) / 4294967296) * limit);
  };
}
export function compact(cells: Hex[]) {
  const x = cells.map(([q, r]) => 2 * q + r),
    y = cells.map((h) => h[1]);
  return Math.max(...x) - Math.min(...x) <= 13 && Math.max(...y) - Math.min(...y) <= 6;
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const lengthText = (d: number) => (d === 1 ? '1 hex' : d + ' hexes');
export const labels = ['A', 'B', 'C'];
export type Drill = Addition & { track: string; requirements?: readonly Check[] };
export interface Check {
  token: string;
  name: string;
  tag?: string;
  hostile?: boolean;
  low: number;
  high: number;
  task: string;
  why: string;
  rule?: string;
}
export const ally = (slug: string, radius: number, task: string, why: string, rule?: string): Check => ({
  token: slug,
  name: hero(slug).name,
  low: 1,
  high: radius,
  task,
  why,
  rule,
});
export const foe = (
  token: string,
  name: string,
  low: number,
  high: number,
  task: string,
  why: string,
  tag?: string,
  rule?: string,
): Check => ({ token, name, low, high, task, why, tag, rule, hostile: true });
export const avoid = (name: string, radius: number, tag: string, token = 'enemy') =>
  foe(
    token,
    name,
    radius + 1,
    99,
    'Stay outside ' + name + '’s ' + radius + '-hex range.',
    cap(name) + ' covers up to ' + lengthText(radius) + '.',
    tag,
  );
export const smoke = () =>
  foe(
    'warning',
    'Red smoke',
    2,
    99,
    'Clear the red smoke and its neighbours.',
    'The strike can also hit neighbours of the smoke.',
    'Smoke',
  );
export const splash = (slug: string) => ({
  ...ally(
    slug,
    99,
    'Keep clear of the blast around ' + hero(slug).name + '.',
    'The blast reaches every adjacent hex.',
  ),
  low: 2,
});
export const band = (c: Check, d: number) => d >= c.low && d <= c.high;
const center: Hex = [0, 0];
const field = area(center, 5, 0);
const nearby = area(center, 3);
// Produce a clean near miss for each option. Wrong choices must fail different tests.
// Shuffle the candidate labels independently for each permanent key.
export function layout(key: string, checks: Check[], accept?: (points: Hex[]) => boolean) {
  const rand = random(key);
  const pools = checks.map((c) => field.filter((p) => band(c, distance(p, center))));
  for (let attempt = 0; attempt < (accept ? 5000 : 500); attempt++) {
    const points = pools.map((p) => p[rand(p.length)]);
    if (
      points.some((p) => !p) ||
      new Set(points.map(id)).size !== points.length ||
      !compact([...points, center]) ||
      (accept && !accept(points))
    )
      continue;
    const buckets: Hex[][] = checks.map(() => []);
    for (const p of nearby) {
      if (!compact([...points, center, p])) continue;
      let miss = -1;
      for (let j = 0; j < checks.length; j++) {
        const d = distance(p, points[j]);
        if (!d) {
          miss = -2;
          break;
        }
        if (!band(checks[j], d)) {
          if (miss !== -1) {
            miss = -2;
            break;
          }
          miss = j;
        }
      }
      if (miss >= 0) buckets[miss].push(p);
    }
    // The last condition distinguishes advanced exercises from the introductory pair.
    const b = buckets.at(-1)!;
    const others = buckets.slice(0, -1).filter((x) => x.length);
    if (!b.length || !others.length) continue;
    const a = others[rand(others.length)];
    const options = [a[rand(a.length)], b[rand(b.length)]];
    if (!compact([...points, center, ...options])) continue;
    if (rand(2)) options.reverse();
    options.splice(rand(3), 0, center);
    return { points, options };
  }
  throw Error('Cannot place ' + key);
}
export interface Brief {
  key: string;
  track: string;
  lead: string;
  goal: string;
  skill: Skill;
  checks: Check[];
  accept?: (points: Hex[]) => boolean;
  rule?: string;
  intro?: string;
  title?: string;
}
export function formation({ key, track, lead, goal, skill, checks, rule, intro, title, accept }: Brief): Drill {
  const h = hero(lead);
  const { points, options } = layout(key, checks, accept);
  const actors = checks.filter((c) => roster.has(c.token)).map((c) => c.token);
  const portraits = cast(
    [lead, ...actors],
    checks.filter((c) => c.hostile).map((c) => c.token),
  );
  const rules = [...new Set([rule, ...checks.map((c) => c.rule)].filter((s): s is string => !!s))];
  const ability = h.abilities.find((a) => rules.includes(a.id));
  const pieces: Piece[] = checks.map((c, i) => [points[i], roster.get(c.token)?.unit_id ?? c.token]);
  const tags: Tag[] = checks.flatMap((c, i): Tag[] => (c.tag ? [[points[i], c.tag]] : []));
  const choices = options.map((at) => {
    const distances = points.map((p) => distance(p, at));
    const miss = checks.findIndex((c, i) => !band(c, distances[i]));
    const ok = miss === -1;
    const describe = cap(checks.map((c, i) => c.name + ' at ' + lengthText(distances[i])).join(', ')) + '.';
    const result = ok ? 'All conditions met' : cap(checks[miss].name) + ' · ' + lengthText(distances[miss]);
    const reason = ok
      ? describe + ' ' + checks[0].why
      : 'That leaves ' + lengthText(distances[miss]) + ' to ' + checks[miss].name + '. ' + checks[miss].why;
    return choice(at, 'Place ' + h.name, describe, ok, result, reason, [
      frame(result, reason, {
        pieces: [...pieces, [at, h.unit_id]],
        tags,
        layers: [
          mark(
            'hit',
            points.filter((_, i) => i !== miss),
          ),
          mark(ok ? 'hit' : 'miss', ok ? [at] : [at, points[miss]]),
        ],
      }),
    ]);
  });
  const lesson: Lesson = {
    key,
    ability: ability?.name ?? title ?? 'Formation',
    icon: ability?.id ?? h.unit_id,
    iconSrc: ability ? abilityArt[ability.id].src : art[h.unit_id].src,
    portraits,
    when: track + ' · Open ground',
    question: 'Where should ' + h.name + ' stand?',
    setup: [intro, ...checks.map((c) => c.task)].filter(Boolean).join(' '),
    start: { pieces, tags },
    choices,
    legend: [...new Set(pieces.map((p) => p[1]))],
    reading: choices.map((c, i) => labels[i] + '. ' + c.describe).join(' '),
  };
  return {
    track,
    lesson,
    goal,
    skill,
    verified,
    requirements: checks,
    aliases: track + ' ' + checks.map((c) => c.name).join(' '),
    primary: [h.unit_id],
    supporting: [...new Set(actors.map((s) => hero(s).unit_id))],
    originHero: h.unit_id,
    places: ['academy'],
    feature: {},
    takeaway: checks[0].why,
    rules: rules.length ? rules : ['Hero'],
    difficulty:
      checks.length > 2
        ? 'Advanced'
        : checks.some((c) => c.low === c.high && c.low > 1)
          ? 'Intermediate'
          : 'Starter',
  };
}
