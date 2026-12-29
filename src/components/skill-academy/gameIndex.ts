import { stageLabels } from './stages.ts';
import { skills, identity } from './catalog.ts';
import type { Game } from './directory.ts';

// Keep the text index available offline after the first load. Only the chosen
// game needs a board. Never build thousands of hidden links or portrait nodes.
export const games: Game[] = skills.flatMap(({ maps }) =>
  maps.map((m) => ({
    key: m.lesson.key,
    goal: m.goal,
    hero: m.hero,
    portrait: m.portrait,
    primary: m.primary.map((id) => identity(id).slug),
    support: m.supporting.length ? m.supporting.map((id) => identity(id).slug) : undefined,
    level: m.difficulty,
    skill: m.skill,
    terms: m.terms,
    track: m.track,
    family: m.family,
    stage: stageLabels.get(m.lesson.key),
    machine: m.origin.kind === 'machine' ? m.origin.path : undefined,
    fun: m.funTitle,
    why: m.lesson.choices.find((c) => c.correct)?.reason,
  })),
);
