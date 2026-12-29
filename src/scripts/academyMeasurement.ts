// New practice surfaces only. Campaign and Beginner Guide keep campaignMeasurement v1.
import type { BattleAction } from '../components/battle-tips/play';
import { arrival, siteOrigin, validStep, type Step, type StepSource } from './academyJourney.ts';

export type AcademyContext = {
  surface: 'hero' | 'academy' | 'daily' | 'fun';
  hero: string;
  machine?: boolean;
  day?: string;
  position?: number;
  run?: number;
  variant?: 'original' | 'mirrored';
  family?: string;
  step?: Step & { step_source: StepSource };
};
type Fields = Record<string, string | number>;
type Tag = (action: 'event', name: string, fields: Fields) => void;
type Measure = {
  enter: (referrer: string, hash: string, fresh: boolean, known: (route: string) => boolean) => void;
  record: (detail: BattleAction, context: AcademyContext) => void;
  complete: (day: string, score: number) => void;
  copy: (day: string, score: number) => void;
  stats: (hero: string, placement?: 'ratings' | 'tips') => void;
};

const disabled: Measure = { enter() {}, record() {}, complete() {}, copy() {}, stats() {} };

const slug = (value: string) => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(value);
const count = (n: number) => Number.isSafeInteger(n) && n > 0;
function isDay(day?: string): day is string {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === day;
}

// One instance per document, independent of the player's storage and navigation.
// Tests inject a recorder. The browser uses only the existing site tag.
export function createAcademyMeasurement(pathname: string, tag?: Tag): Measure {
  const academy = /^\/beginner-guide\/skill-academy\/?$/.test(pathname);
  const guide = /^\/heroes\/([a-z0-9-]+)\/?$/.exec(pathname)?.[1];
  if (typeof tag !== 'function' || (!academy && (!guide || ['top-10','scoring','index','factions'].includes(guide))))
    return disabled;

  const seen = new Set<string>();
  let entry: Fields | undefined;
  const journeys = new Map<string, Set<string>>();
  const viewId = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  function once(name: string, id: string, fields: Fields) {
    const token = name + ':' + id;
    if (seen.has(token)) return;
    seen.add(token);
    try {
      tag!('event', name, {
        measurement_version: 2, page_kind: academy ? 'academy' : 'hero', guide_view_id: viewId,
        ...fields,
      });
    } catch {
      // Do not queue, resend or block practice if measurement is unavailable.
    }
  }

  function enter(referrer: string, hash: string, fresh: boolean, known: (route: string) => boolean) {
    if (!academy || entry) return;
    entry = { journey_version: 1, ...arrival(referrer, hash, fresh, known) };
    once('academy_entry', 'document', entry);
  }

  function record(detail: BattleAction, context: AcademyContext) {
    const { hero, surface, day, position, run = 1, family } = context;
    const { action, key, state, wasSolved, mirrored, correct } = detail;
    const variant = mirrored ? 'mirrored' : 'original';
    const attempt = state.attempts ?? 0;
    if (wasSolved || action === 'next' || !count(attempt) || !count(run) || !slug(hero) || !slug(key)) return;
    if (guide ? surface !== 'hero' || hero !== guide : !['academy','daily','fun'].includes(surface)) return;
    if (context.machine && surface !== 'academy') return;
    if ((context.variant && context.variant !== variant) || (family && !slug(family))) return;
    if (surface === 'daily' && (!isDay(day) || !position || !count(position) || position > 5)) return;

    // Hero, Academy and Fun use the same underlying practice attempt across routes.
    // Daily answers have their own clock, first attempts and scores.
    const scope = surface === 'daily' ? 'daily:' + day : 'practice';
    const id = [scope, key, run].join(':');
    const fields: Fields = {
      surface, [context.machine ? 'machine_slug' : 'hero_slug']: hero, lesson_id: key, run_number: run, variant, attempt,
      assisted: Number(detail.assisted || state.assisted),
    };
    if (family) fields.lesson_family = family;
    if (surface === 'daily') {
      fields.challenge_day = day!;
      fields.map_number = position!;
    }
    if (action === 'retry') return once('academy_retry', id + ':' + attempt, fields);
    if (action === 'reveal') {
      if (attempt >= 2 && fields.assisted) once('academy_reveal', id, fields);
      return;
    }
    if (action !== 'answer' || typeof correct !== 'boolean' || seen.has('academy_solve:' + id)) return;
    const answerId = id + ':' + attempt;
    if (seen.has('academy_answer:' + answerId)) return;
    const answer = { ...fields, first_answer: Number(attempt === 1), correct: Number(correct) };
    if (attempt === 1) once('academy_start', id, fields);
    const step = context.step;
    // Keep the original answer, run and distinct-lesson definitions. Only
    // answers in the main player carry a journey, never preloads or Next taps.
    const withStep = surface === 'academy' && entry && step && slug(step.topic_id) && validStep(step);
    once('academy_answer', answerId, withStep ? {
      ...answer, ...entry, topic_id: step.topic_id, step_mode: step.step_mode,
      step_number: step.step_number, step_source: step.step_source,
    } : answer);
    if (correct) once('academy_solve', id, answer);

    // Count a different map only when the player actually answers it. Tab changes,
    // "Next map", restores, repeated runs of the same map and comparisons are silent.
    const journey = surface === 'daily' ? scope : surface;
    const distinct = journeys.get(journey) ?? new Set<string>();
    if (!distinct.has(key)) {
      const prior = [...distinct].at(-1);
      distinct.add(key);
      journeys.set(journey, distinct);
      if (prior) once('academy_next_lesson', journey + ':' + key,
        { ...fields, previous_lesson_id: prior, distinct_lessons: distinct.size });
    }
  }

  // Call only on the first transition to five answered maps, or after copy succeeds.
  // An in-progress round retains the day it started even when it crosses reset.
  function result(name: 'academy_round_complete' | 'academy_result_copy', day: string, score: number) {
    if (academy && isDay(day) && Number.isInteger(score) && score >= 0 && score <= 5)
      once(name, day, { surface: 'daily', challenge_day: day, round_score: score, round_size: 5 });
  }
  return {
    enter,
    record,
    complete(day, score) { result('academy_round_complete', day, score); },
    copy(day, score) { result('academy_result_copy', day, score); },
    stats(hero, placement = 'ratings') {
      if (!guide || hero !== guide || !slug(hero) || !['ratings', 'tips'].includes(placement)) return;
      once('academy_stats_link', placement, {
        surface: 'hero', hero_slug: hero, placement, elapsed_ms: Math.round(globalThis.performance?.now() ?? 0),
      });
    },
  };
}

// All entry points import this same ES module after the practice area has rendered.
function productionMeasurement(): Measure {
  try {
    if (import.meta.env?.DEV || typeof window === 'undefined' ||
        window.location.origin !== siteOrigin) return disabled;
    const area = document.querySelector<HTMLElement>('[data-practice-area]');
    if (!area) return disabled;
    const hero = area.dataset.practiceHero;
    const route = hero ? '/heroes/' + hero : '/beginner-guide/skill-academy';
    const { pathname } = window.location;
    if (pathname !== route && pathname !== route + '/') return disabled;
    return createAcademyMeasurement(pathname, (...args) => {
      // Respect the tag's current consent and configuration. Never queue or retry here.
      const tag = (window as Window & { gtag?: Tag }).gtag;
      if (typeof tag === 'function') tag(...args);
    });
  } catch {
    return disabled;
  }
}

export const academyMeasurement = productionMeasurement();
