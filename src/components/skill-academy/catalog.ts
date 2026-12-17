import { guides, replayTargets, type Guide } from '../battle-tips/guides.ts';
import { token } from '../battle-tips/pieces.ts';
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

export const skills = sections.map(({ maps, ...section }) => ({
  ...section,
  art: skillArt[section.slug],
  maps: maps.map(([key, goal, aliases, context]) => {
    const source = sources.get(key);
    if (!source) throw new Error('Missing or repeated Academy map: ' + key);
    sources.delete(key);
    const { lesson, guide } = source;
    const origin = guide
      ? { name: campaignNames[guide], path: '/campaigns/' + guide + '/' }
      : { name: 'Your first 7 days', path: '/beginner-guide/' };
    // Toth takes the shot, but the named ability and its portrait belong to Abraxas.
    const hero = key === 'toth-shot' ? 'Toth & Abraxas' : guide ? lesson.ability.split(' · ')[0] : 'Bellator';
    const portrait = token(lesson.icon.split('-')[0]).src;
    const terms = [
      hero,
      goal,
      section.title,
      origin.name,
      lesson.ability,
      aliases,
      context,
      lesson.question,
      ...lesson.legend.map((name) => token(name).name),
    ].join(' ');
    return {
      lesson,
      hero,
      portrait,
      goal,
      terms,
      origin: { ...origin, context },
      beginner: !guide,
      // Elite 39 illustrates only the swap and Toth's follow-up. Neither requires a prior solve here.
      replayKey:
        guide && (guide !== 'saim-hann-mirror' || key === 'swap' || key === 'toth-shot')
          ? replayTargets[guide]
          : undefined,
    };
  }),
}));

if (sources.size)
  throw new Error('Add these battle maps to Skill Academy: ' + [...sources.keys()].join(', '));
