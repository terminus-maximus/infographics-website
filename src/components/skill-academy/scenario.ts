// Build-time adapter. The browser receives just one reviewed Lesson, never the roster.
import icons from '../../data/heroes/profile-icons.json' with { type: 'json' };
import photos from '../../data/heroes/round-portraits.json' with { type: 'json' };
import { heroById } from '../../lib/heroes.mjs';
import { choice, frame, hex, mark, unit, type Frame, type Tag } from '../battle-tips/position.ts';
import { skillNames, verified, type Addition, type Skill, type Difficulty } from './records.ts';

type Token = [number, number, string];
type Option = [number, number, string, string, string, string];
export interface Scenario {
  key: string;
  unit: string;
  supporting: string[];
  opponents?: string[];
  ability: string;
  rules: string[];
  skill: Skill;
  difficulty: Difficulty;
  goal: string;
  question: string;
  setup: string;
  takeaway: string;
  pieces: Token[];
  tags?: Token[];
  choices: Option[];
  answer: number;
  outcomes?: Frame[];
  reading?: string;
}
const artwork: Record<string,{src:string}> = photos;
const images: Record<string,{src:string}> = icons.abilities;
export function scenario(m: Scenario): Addition {
  const hero = heroById.get(m.unit);
  const ability = hero?.abilities.find(a => a.id === m.ability);
  if (!ability || !images[m.ability] || !Object.hasOwn(skillNames,m.skill)) throw new Error('Bad practice metadata for ' + m.key);
  const portraits = Object.fromEntries([m.unit,...m.supporting].map(id => {
    const other = heroById.get(id);
    if (!other || !artwork[id]) throw new Error('Missing hero ' + id + ' in ' + m.key);
    return [id, { name:other.name, src:artwork[id].src, side:m.opponents?.includes(id) ? 'enemy' : 'ally' }];
  }));
  const pieces = m.pieces.map(([q,r,id]) => unit(id,hex(q,r)));
  const tags = m.tags?.map(([q,r,s]):Tag => [hex(q,r),s]);
  if (m.outcomes && m.outcomes.length !== m.choices.length) throw new Error('Missing outcome for ' + m.key);
  const choices = m.choices.map(([q,r,label,description,result,reason],i) => {
    const at = hex(q,r);
    const correct = i === m.answer;
    const outcome = m.outcomes?.[i] ?? frame(result,reason, {
      layers:[mark(correct?'hit':'miss',[at])], tags,
    });
    return choice(at,label,description,correct,result,reason,[outcome]);
  });
  return {
    primary:[m.unit], supporting:m.supporting, goal:m.goal, difficulty:m.difficulty, rules:m.rules,
    skill:m.skill, originHero:m.unit, places:['hero','academy'], feature:{[m.unit]:1}, takeaway:m.takeaway, verified,
    lesson:{
      key:m.key, icon:m.ability, iconSrc:images[m.ability].src, ability:ability.name, portraits,
      when:skillNames[m.skill] + ' · Level 60 · No relics', setup:m.setup, question:m.question, start:{pieces,tags}, choices,
      legend:[...new Set(pieces.map(([,id])=>id))],
      reading:m.reading ?? m.choices.map(c => c[2] + '. ' + c[3]).join(' '),
    },
  };
}
