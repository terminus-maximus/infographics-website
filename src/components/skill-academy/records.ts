import type { Guide } from '../battle-tips/guides.ts';
import type { Lesson } from '../battle-tips/position.ts';
import type { skillArt } from '../../data/skillAcademy.ts';

export type Skill = keyof typeof skillArt;
export type Difficulty = 'Starter' | 'Intermediate' | 'Advanced';
export type Placement = 'hero' | 'academy' | 'daily' | 'fun' | 'campaign' | 'beginner';
export interface Review {
  primary: string[];
  supporting: string[];
  difficulty: Difficulty;
  takeaway: string;
  // Include supporting units even when a change to their rules might only affect the setup.
  rules: string[];
  verified: string;
  family?: string;
  places: Placement[];
  /** Rank on each eligible guide. Other variations remain in Academy. */
  feature: Record<string, number>;
}
export interface Addition extends Review {
  lesson: Lesson;
  goal: string;
  skill: Skill;
  aliases?: string;
  /** The guide that first teaches this map. */
  originHero: string;
  /** Only use a reviewed stage in the shared replay index. */
  replayGuide?: Guide;
  funTitle?: string;
}
export const verified = '1.45.68';
export const skillNames: Record<Skill, string> = {
  targeting: 'Targeting', overwatch: 'Overwatch', positioning: 'Positioning',
  summons: 'Summons', 'turn-order': 'Turn order',
  survival: 'Survival', counterplay: 'Counterplay', synergy: 'Team synergies',
};
