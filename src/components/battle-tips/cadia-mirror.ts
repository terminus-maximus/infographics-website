import { area, choice, distance, frame, group, hex, mark, near, unit } from './position.ts';
import type { Hex, Layer, Lesson, Piece, Tag } from './position.ts';

const kut = hex(0, 0),
  thaddeus = hex(0, 2),
  earlier = hex(-1, 1),
  now = hex(-1, 3);
const havoc = hex(3, 0);
const lane: Layer = mark(
  'lane',
  area(havoc, 2).filter(([q, r]) => q >= 1 && r >= -1 && r <= 3 && q + r / 2 <= 4),
);
const heroes = [kut, thaddeus];
const to = [hex(1, 0), hex(1, 2)];
const line = (sibyll: Hex, k = kut, t = thaddeus): Piece[] => [
  unit('Sibyll', sibyll),
  unit('Kut', k),
  unit('Thad', t),
  unit('havoc', havoc),
];
const infiltrate: Tag = [kut, 'infiltrate'];
const formation = frame('Start of turn', 'Kut started next to Sibyll and gained Infiltrate.', {
  pieces: line(earlier),
  layers: [lane, mark('aura', area(earlier))],
  tags: [infiltrate],
});
const shroud: Lesson = {
  key: 'nightshroud',
  ability: 'Sibyll Devine · Nightshroud',
  icon: 'Sibyll-Passive',
  when: 'Movement only',
  question: 'Who can enter the lane without triggering Overwatch?',
  setup:
    'Sibyll has moved. Check both formations, then move one ally into the striped lane. The Havoc is still watching.',
  earlier: frame('Start of turn', 'Kut is beside Sibyll.', { pieces: line(earlier), layers: [lane] }),
  start: {
    pieces: line(now),
    layers: [lane],
    arrows: [
      [kut, to[0], 'path'],
      [thaddeus, to[1], 'path'],
    ],
  },
  legend: ['Sibyll', 'Kut', 'Thad', 'havoc'],
  reading:
    'Kut began beside Sibyll. After moving, Sibyll stands beside Thaddeus instead. Both allies can step into the same Overwatch lane.',
  choices: heroes.map((hero, i) => {
    const safe = near(earlier, hero);
    const end = to[i];
    const crossed = line(now, i === 0 ? end : kut, i === 1 ? end : thaddeus);
    return choice(
      hero,
      i ? 'Thaddeus' : 'Kut',
      i ? 'Beside Sibyll now.' : 'Beside Sibyll at the start.',
      safe,
      safe ? 'Kut crosses safely.' : 'Thaddeus triggers Overwatch.',
      safe
        ? 'Kut started beside Sibyll and keeps Infiltrate all turn, leaving the Havoc’s Overwatch ready for Thaddeus.'
        : 'Thaddeus started too far from Sibyll to gain Infiltrate, even though she’s beside him now.',
      [
        formation,
        frame(
          'Crossing',
          safe ? 'Kut keeps Infiltrate. The striped lane stays active.' : 'The Havoc fires at Thaddeus.',
          {
            pieces: crossed,
            layers: [...(safe ? [lane] : []), mark(safe ? 'hit' : 'miss', [end])],
            tags: safe
              ? [
                  [end, 'infiltrate'],
                  [havoc, 'overwatch'],
                ]
              : [infiltrate],
            arrows: safe ? [[hero, end, 'safe']] : [[havoc, end, 'attack']],
          },
        ),
      ],
      i ? 'Thad' : 'Kut',
    );
  }),
};

function fragBomb(): Lesson {
  const targets = [hex(-1, 0), hex(1, 0)];
  const guards = [hex(-2, 0), hex(2, 0)];
  const ally = hex(-1, 1);
  const all = [...targets, ...guards];
  return {
    key: 'frag-bomb',
    ability: 'Kut Skoden · Frag Bomb',
    icon: 'Kut-Active',
    when: 'New position',
    question: 'Which blast leaves Sibyll safe?',
    setup:
      'Each blast catches two enemies and spares Kut, who stands beside both targets. Pick a target that keeps Sibyll safe.',
    start: { pieces: [unit('Kut', kut), unit('Sibyll', ally), ...group('enemy', all)] },
    legend: ['Kut', 'Sibyll', 'enemy'],
    reading:
      'Both targets are next to Kut. Each has another enemy behind it. All other conditions are equal.',
    choices: targets.map((at) => {
      const safe = !near(at, ally);
      const blast = area(at, 1, 0);
      return choice(
        at,
        'Target',
        distance(at, ally) + ' hexes from Sibyll.',
        safe,
        safe ? 'Sibyll is safe.' : 'Sibyll gets hit.',
        safe
          ? 'Frag Bomb hits the target and its neighbours, so Sibyll is safe two hexes away.'
          : 'Sibyll stands beside the target, so the blast catches her along with both enemies.',
        [
          frame('Blast', '', {
            layers: [mark('lane', blast), mark(safe ? 'hit' : 'miss', [ally])],
            tags: [
              [kut, 'Safe'],
              [ally, safe ? 'Safe' : 'Hit'],
            ],
          }),
        ],
      );
    }),
  };
}

export const cadiaMirror = [shroud, fragBomb()];
