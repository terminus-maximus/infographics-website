import { guides, replayTargets, type Guide } from '../battle-tips/guides.ts';
import { heroes, heroHref, heroById } from '../../lib/heroes.mjs';
import portraits from '../../data/heroes/round-portraits.json' with { type: 'json' };
import { drills } from './training/index.ts';
import { machineSubjects } from './training/machines.ts';
import { originals } from './originals.ts';
import { additions } from './additions.ts';
import { skillNames, type Review, type Skill, type Placement } from './records.ts';
import type { Lesson } from '../battle-tips/position.ts';
import { summonLessons } from '../new-player/summon-challenge.js';
import { skillArt } from '../../data/skillAcademy.ts';

const campaignNames: Record<Guide, string> = {
  indomitus: 'Indomitus',
  'indomitus-mirror': 'Indomitus Mirror',
  'fall-of-cadia': 'Fall of Cadia',
  'fall-of-cadia-mirror': 'Fall of Cadia Mirror',
  octarius: 'Octarius',
  'octarius-mirror': 'Octarius Mirror',
  'saim-hann': 'Saim-Hann',
  'saim-hann-mirror': 'Saim-Hann Mirror',
};

type MapLabel = [key: string, goal: string, aliases?: string, context?: string];
interface Section {
  title: string;
  slug: keyof typeof skillArt;
  maps: MapLabel[];
}

// Only the browsing order, labels and search terms belong to the Academy.
// Each game has one home even if someone can find it under several skills.
const sections: Section[] = [
  {
    title: 'Targeting',
    slug: 'targeting',
    maps: [
      ['wrath', 'Hit four Necrons', 'chain lightning area damage'],
      ['boltstorm', 'Suppress three Orks', 'range shooting'],
      ['frag-bomb', 'Keep Sibyll out of the blast', 'friendly fire'],
      ['missiles', 'Land two missile hits', 'psychic damage'],
    ],
  },
  {
    title: 'Overwatch',
    slug: 'overwatch',
    maps: [
      ['overwatch', 'Intercept both Guardsmen', 'hold fire turn order'],
      ['nightshroud', 'Cross an Overwatch lane', 'infiltrate positioning turn order'],
    ],
  },
  {
    title: 'Positioning',
    slug: 'positioning',
    maps: [
      ['doom', 'Boost both attacks', 'buff ring'],
      ['command', 'Boost Calandis', 'buff range'],
      ['assault', 'Trigger two attacks', 'movement opportunity'],
      ['push', 'Predict where the push ends', 'knockback movement'],
    ],
  },
  {
    title: 'Summons',
    slug: 'summons',
    maps: [
      ['bellator-1', 'Land all three Inceptors', 'targeting round', 'Rocky ground'],
      ['bellator-2', 'Landings with allies', 'targeting round', 'Varro and Certus'],
      ['bellator-3', 'Landings near the edge', 'targeting round', 'Map edges'],
      ['shock', 'Trigger both Inceptors', 'positioning follow up next turn'],
      ['strategy', 'Give both swarms another action', 'positioning scarab extra turn'],
      ['horror', 'Summon a Blue Horror', 'ranged melee'],
      ['bloodletter', 'Summon a Bloodletter', 'melee ranged'],
    ],
  },
  {
    title: 'Turn order',
    slug: 'turn-order',
    maps: [
      ['power-trip', 'Time the repair', 'armour shoot'],
      ['waaagh', 'Summon two Boyz and charge', 'summons move'],
      ['first-screamer', 'Find the first Screamer', 'summons chain placement positioning psychic'],
      ['swap', 'Restart the summon chain', 'summons swap positioning'],
      ['toth-shot', 'Trigger one more Screamer', 'summons positioning flame shot chain'],
    ],
  },
];

const sources = new Map<string, { lesson: Lesson; guide?: Guide }>();
function register(lessons: Lesson[], guide?: Guide) {
  for (const lesson of lessons) {
    if (sources.has(lesson.key)) throw new Error('Duplicate battle map key: ' + lesson.key);
    sources.set(lesson.key, { lesson, guide });
  }
}
register(summonLessons);
for (const key of Object.keys(guides) as Guide[]) register(guides[key], key);

type Origin = { kind: 'machine' | 'hero' | 'campaign' | 'beginner'; name: string; path: string; context?: string };
export interface Exercise extends Review {
  lesson: Lesson;
  skill: Skill;
  hero: string;
  portrait: string;
  goal: string;
  terms: string;
  track?: string;
  origin: Origin;
  beginner: boolean;
  replayKey?: string;
  replayPath?: string;
  funTitle?: string;
}
const portraitsById: Record<string, { src: string }> = portraits;
export function identity(unitId: string) {
  const machine=machineSubjects.get(unitId);
  if(machine)return machine;
  const hero = heroById.get(unitId);
  if (!hero || !portraitsById[unitId]) throw new Error('Unknown lesson unit or portrait: ' + unitId);
  return { id: unitId, name: hero.name, aliases: [hero.full_name, ...hero.aliases].join(' '), slug: hero.slug, path: heroHref(hero), portrait: portraitsById[unitId].src };
}

const entries: Exercise[] = [];
function add(review: Review, lesson: Lesson, skill: Skill, goal: string, origin: Origin,
  aliases?: string, replayKey?: string, funTitle?: string, replayPath?: string, track?:string) {
  const { primary, supporting } = review;
  const hero = primary.map(id => identity(id).name).join(' & ');
  const terms = [hero, goal, skillNames[skill], origin.name, lesson.ability, aliases, origin.context,
    ...[...primary,...supporting].flatMap(id => {
      const unit = heroById.get(id);
      if(!unit)return [identity(id).aliases];
      return [unit.full_name, ...unit.aliases];
    })].filter(Boolean).join(' ');
  entries.push({ ...review, track, lesson, skill, hero, goal, terms, origin, replayKey, funTitle, replayPath,
    portrait: identity(primary[0]).portrait, beginner: origin.kind === 'beginner' });
}

// Preserve the campaign and first-week objects and their source URLs. Replay availability
// is editorial, including specific steps of longer sequences.
const replayOmissions = new Set(['missiles', 'first-screamer']);
for (const section of sections) {
  for (const [key, goal, aliases, context] of section.maps) {
    const source = sources.get(key);
    const meta = originals[key];
    if (!source || !meta) throw new Error('Missing or repeated Academy map: ' + key);
    sources.delete(key);
    const { lesson, guide } = source;
    const origin: Origin = guide
      ? { kind: 'campaign', name: campaignNames[guide], path: '/campaigns/' + guide + '/' }
      : { kind: 'beginner', name: 'Your first 7 days', path: '/beginner-guide/', context };
    add({ ...meta, places: [...meta.places, guide ? 'campaign' : 'beginner'] }, lesson, section.slug, goal, origin,
      aliases, guide && !replayOmissions.has(key) ? replayTargets[guide] : undefined,
      undefined, undefined, guide ? campaignNames[guide] : undefined);
  }
}
if (sources.size) throw new Error('Unlisted maps: ' + [...sources.keys()].join(', '));

for (const {lesson, skill, goal, aliases, originHero, replayGuide, funTitle, ...meta} of additions) {
  const owner = identity(originHero);
  add(meta, lesson, skill, goal, { kind: 'hero', name: owner.name + ' Hero Guide', path: owner.path },
      aliases, replayGuide ? replayTargets[replayGuide] : undefined, funTitle,
      replayGuide ? '/campaigns/' + replayGuide + '/' : undefined);
}

// Keep the original ID order and the frozen daily pool independent of new practice.
const ranks=new Map(heroes.map(h=>[h.unit_id,entries.filter(m=>m.feature[h.unit_id]).length]));
// A second board from the same series belongs in the full Academy.
const themes = new Map<string,Set<string>>();
for(const {lesson,goal,skill,originHero,aliases,track,requirements: _requirements,...meta} of drills){
  const owner=identity(originHero);
  const machine=machineSubjects.has(originHero);
  const n=ranks.get(originHero)??3;
  const seen=themes.get(originHero)??new Set<string>();
  if(n<3 && !seen.has(track)){
    seen.add(track);
    if (track==='Guild War')seen.add('Teamwork');
    themes.set(originHero,seen);
    ranks.set(originHero,n+1);
    meta.feature={[originHero]:n+1};
    meta.places=['academy','hero'];
  }
  add(meta,lesson,skill,goal,{kind:machine?'machine':'hero',name:owner.name+(machine?' Machine of War':' Hero Guide'),path:owner.path},aliases,undefined,undefined,undefined,track);
}
export const exercises = entries;
export const byKey = new Map(entries.map(map => [map.lesson.key, map]));
if (byKey.size !== entries.length) throw new Error('Duplicate exercise ID');
export const eligible = (map: Exercise, place: Placement) => map.places.includes(place);
export const skills = (Object.keys(skillNames) as Skill[]).map(slug => ({
  slug, title: skillNames[slug], art: skillArt[slug],
  maps: entries.filter(m => m.skill === slug && eligible(m, 'academy')),
})).filter(s => s.maps.length);
export const aboutHero = (id: string) => entries.filter(m => m.primary.includes(id) && eligible(m, 'academy'));
export const featuringHero = (id: string) => entries.filter(m => m.supporting.includes(id) && eligible(m, 'academy'));
export const forGuide = (id: string) => entries.filter(m => eligible(m, 'hero') && m.feature[id])
  .sort((a,b) => a.feature[id] - b.feature[id]);
// The short path can include an older guide game outside this track.
// Count it once, just as the client does when it builds the complete list.
export function collectionSize(path: {keys: string[]; track?: string}) {
  if (!path.track) return path.keys.length;
  const included = new Set(path.keys);
  for (const m of entries) {
    if (m.track === path.track && eligible(m, 'academy')) included.add(m.lesson.key);
  }
  return included.size;
}
export const availableHeroes = heroes.map(h => identity(h.unit_id))
  .filter(h => aboutHero(h.id).length || featuringHero(h.id).length);

// This is the only part of an exercise fetched for actual play. The index carries no positions.
export function boardData(map: Exercise) {
  const { lesson, beginner, origin, replayKey, portrait, replayPath } = map;
  return { lesson, beginner, portrait, replayKey, replayPath, origin: origin.kind === 'hero' || origin.kind === 'machine' ? undefined : origin };
}
