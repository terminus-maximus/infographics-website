import { type Choice, type Lesson, type Piece, type Position } from '../../battle-tips/position.ts';
import { verified, type Skill } from '../records.ts';
import { hero, cast, labels, art, abilityArt, type Drill } from './field.ts';
export interface Puzzle {
  key: string;
  track: string;
  lead: string;
  goal: string;
  question: string;
  setup: string;
  takeaway: string;
  skill: Skill;
  rules: string[];
  actors?: string[];
  opponents?: string[];
  start: Position & { pieces: Piece[] };
  choices: Choice[];
  advanced?: boolean;
}
export function puzzle({
  key,
  track,
  lead,
  goal,
  question,
  setup,
  takeaway,
  skill,
  rules,
  actors = [],
  opponents = [],
  start,
  choices,
  advanced,
}: Puzzle): Drill {
  const owner = hero(lead);
  const a = owner.abilities.find((x) => rules.includes(x.id));
  const portrait = cast([lead, ...actors, ...opponents], opponents);
  const lesson: Lesson = {
    key,
    question,
    setup,
    choices,
    start,
    portraits: portrait,
    when: track + ' · Practice',
    ability: a?.name ?? owner.name,
    icon: a?.id ?? owner.unit_id,
    iconSrc: a ? abilityArt[a.id].src : art[owner.unit_id].src,
    reading: choices.map((c, i) => labels[i] + '. ' + c.describe).join(' '),
    legend: [...new Set(start.pieces.map((p) => p[1]))],
  };
  return {
    lesson,
    goal,
    skill,
    track,
    verified,
    aliases: track + ' ' + question,
    places: ['academy'],
    feature: {},
    rules,
    takeaway,
    difficulty: advanced ? 'Advanced' : 'Intermediate',
    primary: [owner.unit_id],
    originHero: owner.unit_id,
    supporting: Object.keys(portrait).filter((t) => t !== owner.unit_id),
  };
}
