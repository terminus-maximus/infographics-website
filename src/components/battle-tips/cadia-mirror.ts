import { area, choice, distance, frame, group, hex, mark, near, unit } from './position.ts';
import type { Layer, Lesson, Piece, Tag } from './position.ts';

const kut = hex(0, 0),
  thaddeus = hex(0, 2),
  sibyll = hex(-1, 3);
const havoc = hex(3, 0);
const lane: Layer = mark(
  'lane',
  area(havoc, 2).filter(([q, r]) => q >= 1 && r >= -1 && r <= 3 && q + r / 2 <= 4),
);
const heroes = [
  { at: kut, end: hex(1, 0), icon: 'Kut', name: 'Kut' },
  { at: thaddeus, end: hex(1, 2), icon: 'Thad', name: 'Thaddeus' },
];
const opening: Piece[] = [
  unit('Sibyll', sibyll),
  ...heroes.map(({ icon, at }) => unit(icon, at)),
  unit('havoc', havoc),
];
const infiltrate: Tag[] = heroes.filter(({ at }) => near(sibyll, at)).map(({ at }) => [at, 'infiltrate']);
const nightshroud = frame('Nightshroud', 'Thaddeus starts next to Sibyll and gains Infiltrate.', {
  layers: [lane, mark('aura', area(sibyll))],
  tags: infiltrate,
});
const shroud: Lesson = {
  key: 'nightshroud',
  ability: 'Sibyll Devine · Nightshroud',
  icon: 'Sibyll-Passive',
  when: 'Start of turn',
  question: 'Who can enter the striped lane safely?',
  setup:
    'Allies who start the turn next to Sibyll gain Infiltrate. They can move without triggering Overwatch.',
  start: {
    pieces: opening,
    layers: [lane],
    arrows: heroes.map(({ at, end }) => [at, end, 'path']),
  },
  legend: ['Sibyll', 'Kut', 'Thad', 'havoc'],
  reading:
    'Thaddeus is next to Sibyll. Kut is three hexes away. Both can step into the Havoc’s Overwatch lane.',
  choices: heroes.map(({ at, end, icon, name }) => {
    const safe = near(sibyll, at);
    const crossed = opening.map((piece) => (piece[1] === icon ? unit(icon, end) : piece));
    return choice(
      at,
      name,
      safe ? 'Next to Sibyll.' : distance(sibyll, at) + ' hexes from Sibyll.',
      safe,
      safe ? 'Thaddeus crosses safely.' : 'Kut triggers Overwatch.',
      safe
        ? 'Thaddeus started next to Sibyll, so Nightshroud gave him Infiltrate.'
        : 'Kut started too far from Sibyll to gain Infiltrate.',
      [
        nightshroud,
        frame(
          'Crossing',
          safe ? 'Thaddeus moves through. The Havoc stays on Overwatch.' : 'The Havoc fires at Kut.',
          {
            pieces: crossed,
            layers: [...(safe ? [lane] : []), mark(safe ? 'hit' : 'miss', [end])],
            tags: safe
              ? [
                  [end, 'infiltrate'],
                  [havoc, 'overwatch'],
                ]
              : infiltrate,
            arrows: safe ? [[at, end, 'safe']] : [[havoc, end, 'attack']],
          },
        ),
      ],
      icon,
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
