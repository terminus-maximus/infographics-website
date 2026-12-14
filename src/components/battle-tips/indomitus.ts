import { area, choice, distance, frame, group, hex, mark, near, unit } from './position.ts';
import type { Arrow, Hex, Lesson } from './position.ts';

const caster = hex(0, 0);
const warriors = [hex(2, 0), hex(-2, 2), hex(0, -2)];
const necrons = [...warriors, hex(-3, 2), hex(-3, 3), hex(-2, 3), hex(0, -3)];
const wrath: Lesson = {
  key: 'wrath',
  ability: 'Varro Tigurius · Storm of Wrath',
  icon: 'Tiggy-Active',
  when: 'Ability level 8',
  question: 'Which Warrior should Varro target to hit four Necrons with Storm of Wrath?',
  setup:
    'All three targets are two hexes away. The cast can also hit up to three units next to the target. Count hits, even if the Warriors survive.',
  start: { pieces: [unit('Tiggy', caster), ...group('warrior', necrons)] },
  legend: ['Tiggy', 'warrior'],
  reading:
    'There are three Warriors in casting range. Four more are outside that range. No friendly unit is close to any target.',
  choices: warriors.map((at) => {
    const others = necrons.filter((x) => near(x, at));
    const hits = [at, ...others.slice(0, 3)];
    return choice(
      at,
      'Warrior',
      others.length + ' neighbouring Warriors.',
      hits.length === 4,
      hits.length + ' of 4 hit.',
      hits.length === 4
        ? 'The target and all three Warriors beside it take damage. Those three are outside Varro’s direct casting range.'
        : others.length
          ? 'Only one Warrior stands beside this one. Find a target with three neighbours.'
          : 'This Warrior is alone. Look for a cluster.',
      [
        frame('Hit area', '', {
          layers: [mark('outline', area(at)), mark('hit', hits)],
          tags: hits.map((h, i) => [h, String(i + 1)]),
        }),
      ],
    );
  }),
};

const inceptors = [hex(-1, 0), hex(1, -1)];
const enemy = hex(0, 0);
const follow: Lesson = {
  key: 'shock',
  ability: 'Bellator · Shock Assault',
  icon: 'Bella-Passive',
  when: 'Next turn',
  question: 'Where can Bellator trigger both Inceptors?',
  setup:
    'The Warrior survives all three attacks. Pick the hex Bellator should attack from so both Inceptors attack again.',
  start: { pieces: [unit('Bella', [0, 2]), unit('warrior', enemy), ...group('inceptor', inceptors)] },
  legend: ['Bella', 'inceptor', 'warrior'],
  reading:
    'Both Inceptors are beside the Warrior. Each marked hex is open, reachable and next to the same Warrior.',
  choices: [hex(0, -1), hex(-1, 1), hex(1, 0)].map((at) => {
    const follow = inceptors.filter((h) => near(at, h) && near(h, enemy));
    const win = follow.length === 2;
    const pieces = [unit('Bella', at), unit('warrior', enemy), ...group('inceptor', inceptors)];
    const layers = [
      mark('hit', follow),
      mark(
        'miss',
        inceptors.filter((h) => !near(at, h)),
      ),
    ];
    return choice(
      at,
      'Attack hex',
      inceptors.map((h, i) => 'Inceptor ' + (i + 1) + ' is ' + distance(h, at) + ' away.').join(' '),
      win,
      follow.length + ' of 2 follow-up attacks.',
      win
        ? 'Bellator attacks from beside both Inceptors. Each has an enemy in reach, so both attack again.'
        : 'Both can reach the Warrior, but only one stands next to Bellator. He needs to touch both.',
      [
        frame('Bellator', 'Bellator attacks the Warrior.', {
          pieces,
          layers,
          arrows: [[at, enemy, 'attack']],
        }),
        ...follow.map((h) =>
          frame(
            'Inceptor ' + (inceptors.indexOf(h) + 1),
            'Inceptor ' + (inceptors.indexOf(h) + 1) + ' attacks the Warrior.',
            { pieces, layers, arrows: [[h, enemy, 'safe']] },
          ),
        ),
      ],
    );
  }),
};

const swarms = [hex(1, 0), hex(0, 1)];
const aleph = hex(-1, 1),
  imo = hex(-1, 2);
const allies = [unit('Aleph', aleph), unit('Imo', imo), ...group('scarab', swarms), unit('enemy', [0, 0])];
const march: Lesson = {
  key: 'strategy',
  ability: 'Makhotep · Adaptive Strategy',
  icon: 'Makho-Active',
  when: 'After the summons',
  question: 'Where can Makhotep give both swarms another action?',
  setup:
    'Aleph-Null summoned two Scarab Swarms. Pick where Makhotep should stand before using Adaptive Strategy.',
  start: { pieces: [...allies, unit('Makho', [0, 3])] },
  legend: ['Makho', 'scarab', 'Imo', 'Aleph', 'enemy'],
  reading: 'Two Scarab Swarms are beside the enemy. Imospekh and Aleph-Null are characters.',
  choices: [hex(0, 2), hex(1, 1), hex(-2, 2)].map((at) => {
    const eligible = swarms.filter((h) => near(h, at));
    const characters = [aleph, imo].filter((h) => near(h, at));
    const n = eligible.length;
    const result = ['0 of 2 swarms qualify.', '1 of 2 swarms qualifies.', '2 of 2 swarms act again.'];
    const reason = [
      'Both neighbours are characters. Move beside the summons.',
      'Imospekh is a character. Only the nearby swarm gets another action.',
      'Both swarms are next to Makhotep. Each gets another action. What they do depends on the board.',
    ];
    return choice(
      at,
      'Move here',
      [
        ...eligible.map(() => 'Scarab Swarm'),
        ...characters.map((h) => (h === aleph ? 'Aleph-Null' : 'Imospekh')),
      ].join(' and ') + ' beside this hex.',
      n === 2,
      result[n],
      reason[n],
      [
        frame('Eligible', '', {
          pieces: [...allies, unit('Makho', at)],
          layers: [mark('outline', area(at)), mark('hit', eligible), mark('miss', characters)],
          tags: eligible.map((h) => [h, '+1']),
        }),
      ],
    );
  }),
};

const paths: [Hex, Hex][] = [
  [
    [3, -1],
    [2, -1],
  ],
  [
    [0, 3],
    [0, 2],
  ],
];
const stay = hex(0, 0),
  shoot = hex(-2, 0);
const troops = (moving: Hex[]) => [unit('Imo', stay), ...group('guard', moving)];
const starts = paths.map((p) => p[0]);
const arrows: Arrow[] = paths.map(([a, b]) => [a, b, 'path']);
const watch: Lesson = {
  key: 'overwatch',
  ability: 'Imospekh · Inescapable Death',
  icon: 'Imo-Passive',
  when: 'Before the enemy turn',
  question: 'How can Imospekh intercept both Guardsmen?',
  setup:
    'A third Guardsman is already in range. Two more will follow the arrows. The first moving Guardsman will fall to Overwatch.',
  start: { pieces: troops([shoot, ...starts]), arrows, layers: [mark('reach', area(stay, 2))] },
  legend: ['Imo', 'guard'],
  reading: 'The moving Guardsmen enter range two one at a time. No one else moves or attacks.',
  choices: [
    choice(
      shoot,
      'Shoot now',
      'Fire at the stationary Guardsman.',
      false,
      'No interceptions.',
      'Shooting now spends Imospekh’s attack. He won’t enter Overwatch when you end the turn.',
      [
        frame('No Overwatch', '', {
          layers: [mark('miss', [stay])],
          arrows: [[stay, shoot, 'attack'], ...arrows],
        }),
      ],
      'guard',
    ),
    choice(
      stay,
      'Hold fire',
      'End the turn without attacking.',
      true,
      'Both intercepted.',
      'The first Overwatch kill keeps Imospekh in Overwatch with one fewer hit. The second Guardsman faces five hits instead of six.',
      [
        frame('First', 'Six hits available. The first Guardsman falls.', {
          pieces: troops([shoot, paths[0][1], paths[1][0]]),
          arrows: [[stay, paths[0][1], 'attack']],
          tags: [[stay, '×6']],
        }),
        frame('Second', 'Overwatch fires again with five hits.', {
          pieces: troops([shoot, paths[1][1]]),
          arrows: [[stay, paths[1][1], 'attack']],
          tags: [[stay, '×5']],
        }),
      ],
      'Imo',
    ),
  ],
};

export const indomitus = [wrath, follow];
export const indomitusMirror = [march, watch];
