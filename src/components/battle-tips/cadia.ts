import { choice, distance, frame, group, hex, mark, near, unit } from './position.ts';
import type { Arrow, Hex, Lesson } from './position.ts';

const paths: [Hex, Hex][] = [
  [
    [-1, 0],
    [-2, 0],
  ],
  [
    [1, 0],
    [1, 1],
  ],
];
const arrows: Arrow[] = paths.map(([a, b]) => [a, b, 'path']);
const soldiers = paths.map(([from]) => from);
const angrax: Lesson = {
  key: 'assault',
  ability: 'Angrax · Hateful Assault',
  icon: 'Angrax-Passive',
  when: 'Turn 2 · Normal move',
  question: 'Where can Angrax trigger Hateful Assault twice?',
  setup:
    'Both Guardsmen will move one hex along their arrows. Angrax can walk into position this turn. Deep Strike can’t put him next to an enemy.',
  start: { pieces: [unit('Angrax', [-2, 2]), ...group('guard', soldiers)], arrows },
  legend: ['Angrax', 'guard'],
  reading: 'Each Guardsman takes the marked step and survives any reaction. The moves happen one at a time.',
  choices: [hex(0, 0), hex(-1, 1), hex(-3, 1)].map((at) => {
    const reactions = soldiers.filter((h) => near(at, h)).length;
    const reasons = [
      'The first Guardsman steps into reach, but Hateful Assault checks the hex he leaves.',
      'Only the first Guardsman starts beside Angrax, so check both starting hexes.',
      'Each Guardsman leaves a hex beside Angrax and triggers Hateful Assault.',
    ];
    const describe = paths
      .map(
        ([from, to], i) =>
          'Guard ' +
          (i + 1) +
          ' goes from ' +
          distance(at, from) +
          ' to ' +
          distance(at, to) +
          ' hexes away.',
      )
      .join(' ');
    return choice(
      at,
      'Move here',
      describe,
      reactions === 2,
      reactions + (reactions === 1 ? ' reaction.' : ' reactions.'),
      reasons[reactions],
      paths.map(([from, to], i) => {
        const hit = near(at, from);
        return frame(
          'Move ' + (i + 1),
          'Guardsman ' +
            (i + 1) +
            (hit ? ' leaves a hex beside Angrax. Reaction!' : ' starts outside Angrax’s reach. No reaction.'),
          {
            pieces: [
              unit('Angrax', at),
              ...group(
                'guard',
                paths.map((pair, j) => pair[j <= i ? 1 : 0]),
              ),
            ],
            arrows: [[from, to, 'path']],
            layers: soldiers.slice(0, i + 1).map((h) => mark(near(at, h) ? 'hit' : 'miss', [h])),
            tags: soldiers.slice(0, i + 1).map((h) => [h, near(at, h) ? '!' : '×']),
          },
        );
      }),
    );
  }),
};

function possession(ranged: boolean): Lesson {
  const guard = hex(1, 0);
  const wanted = ranged ? 'Blue Horror' : 'Bloodletter';
  return {
    key: ranged ? 'horror' : 'bloodletter',
    ability: 'Archimatos · Possession',
    icon: 'Archi-Passive',
    when: 'Normal attack',
    question: 'How do you summon a ' + wanted + ' on the Guardsman’s hex?',
    setup: 'The Guardsman will fall to either normal attack. Choose where Archimatos should attack from.',
    start: { pieces: [unit('Archi', [-1, 1]), unit('guard', guard)] },
    legend: ['Archi', 'guard'],
    reading: 'Archimatos can reach either position. There is only one enemy.',
    choices: [hex(0, 0), hex(-1, 0)].map((at) => {
      const melee = near(at, guard);
      const name = melee ? 'Bloodletter' : 'Blue Horror';
      const win = name === wanted;
      return choice(
        at,
        melee ? 'Melee' : 'Ranged',
        melee ? 'Adjacent to the Guardsman.' : 'Two hexes from the Guardsman.',
        win,
        'A ' + name + ' appears.',
        'On the defeated Guardsman’s hex, a melee kill summons a Bloodletter and a ranged kill summons a Blue Horror.',
        [
          frame('Possession', '', {
            pieces: [unit('Archi', at), unit(melee ? 'bloodletter' : 'blue', guard)],
            layers: [mark(win ? 'hit' : 'miss', [guard])],
            arrows: [[at, guard, 'power']],
          }),
        ],
      );
    }),
  };
}
export const cadia = [angrax, possession(true), possession(false)];
