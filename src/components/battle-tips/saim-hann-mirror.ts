import { area, choice, distance, frame, group, hex, mark, near, unit } from './position.ts';
import type { Hex, Lesson, Piece } from './position.ts';

const centre = hex(0, 0);
const toth = hex(0, -2);
const foe = hex(2, -1);
const shot = hex(0, -1);
const landing = hex(1, 0);
const active = 'This turn · Maelstrom active';

function firstScreamer(): Lesson {
  const target = hex(2, 0);
  const pink = hex(0, 1);
  const start = [unit('Abrax', centre), unit('pink', pink), unit('enemy', target)];
  const aura = area(centre);
  const spots = [hex(2, -1), hex(-1, 1), landing];
  return {
    key: 'first-screamer',
    ability: 'Abraxas · Malefic Maelstrom',
    icon: 'Abrax-Active',
    when: active,
    question: 'Where will the first Screamer appear?',
    setup:
      'The Pink Horror just dealt Psychic damage. Pick the hex where the Screamer can land and attack right away.',
    start: { pieces: start, arrows: [[pink, target, 'power']] },
    legend: ['Abrax', 'pink', 'enemy'],
    reading:
      'The enemy is two hexes from Abraxas. The Pink Horror occupies one of the six hexes around him. The rest are free.',
    choices: spots.map((at) => {
      const byCaster = near(at, centre),
        byTarget = near(at, target);
      const win = byCaster && byTarget;
      const pieces = [...start, unit('screamer', at)];
      return choice(
        at,
        'Landing hex',
        byCaster
          ? byTarget
            ? 'Beside Abraxas and the enemy.'
            : 'Beside Abraxas, two hexes from the enemy.'
          : 'Beside the enemy, two hexes from Abraxas.',
        win,
        win ? 'A Screamer lands.' : byCaster ? 'Lower priority.' : 'Out of reach.',
        win
          ? 'It lands beside both units. The Screamer is a Daemon, so Infernal Pacts adds a Psychic hit to its normal melee attack. That can summon another Screamer.'
          : byCaster
            ? 'The Screamer can’t move on arrival. A free hex beside Abraxas and an enemy takes priority.'
            : 'A Screamer has to land next to Abraxas. This hex only touches the enemy.',
        win
          ? [
              frame('Psychic hit', 'The Pink Horror triggers Malefic Maelstrom.', {
                layers: [mark('aura', aura)],
                arrows: [[pink, target, 'power']],
              }),
              frame('Landing', 'Only one free hex touches Abraxas and the enemy.', {
                pieces,
                layers: [mark('aura', aura), mark('hit', [at])],
              }),
              frame(
                'Next hit',
                'Infernal Pacts adds a Psychic hit. The chain can continue while there’s room.',
                {
                  pieces,
                  arrows: [[at, target, 'power']],
                  layers: [mark('hit', [at]), mark('ring', [target])],
                },
              ),
            ]
          : [
              frame('Landing', '', {
                layers: [mark('aura', aura), mark('miss', [at])],
                tags: [[byCaster ? target : centre, byCaster ? 'Far' : '2']],
              }),
            ],
      );
    }),
  };
}

function swap(): Lesson {
  const old = hex(-4, 0);
  const ring = area(old);
  const blocked = [...group('rock', [ring[0], ring[5]]), ...group('screamer', ring.slice(1, 5))];
  const fixed = [unit('enemy', foe), ...blocked];
  const start = [...fixed, unit('Abrax', old), unit('Yaz', centre), unit('Toth', toth)];
  const full = mark('miss', ring);
  return {
    key: 'swap',
    ability: 'Yazaghor · Sorcerous Facade',
    icon: 'Yaz-Active',
    when: active,
    question: 'Who acts first to restart the chain?',
    setup:
      'Later this turn, all six hexes around Abraxas are full. Yazaghor has a target and Toth can still shoot.',
    start: { pieces: start, layers: [mark('outline', ring)] },
    legend: ['Abrax', 'Yaz', 'Toth', 'screamer', 'enemy', 'rock'],
    reading:
      'Abraxas has four summons and two rocks beside him. Yazaghor is four hexes away with open ground around him. Toth can move up and shoot.',
    choices: [
      choice(
        centre,
        'Yazaghor',
        'Attack and swap with Abraxas.',
        true,
        'Yazaghor makes room.',
        'Yazaghor attacks first, while the ring is full. Then he swaps with Abraxas. Maelstrom is still active. The swap itself adds no hit, so you still need Toth’s shot.',
        [
          frame('Attack', 'Yazaghor’s hit comes before the swap. There’s nowhere to summon.', {
            layers: [full],
            arrows: [[centre, foe, 'power']],
          }),
          frame('Swap', 'Abraxas changes places with Yazaghor. His active moves with him.', {
            pieces: [...fixed, unit('Abrax', centre), unit('Yaz', old), unit('Toth', toth)],
            arrows: [[old, centre, 'swap']],
            layers: [mark('aura', area(centre))],
          }),
          frame('Room', 'Space is open. Toth still has a normal attack.', {
            pieces: [...fixed, unit('Abrax', centre), unit('Yaz', old), unit('Toth', toth)],
            layers: [mark('aura', area(centre)), mark('hit', [toth])],
          }),
        ],
        'Yaz',
      ),
      choice(
        toth,
        'Toth',
        'Move up and shoot before the swap.',
        false,
        'Toth spent his shot too early.',
        'Toth fired outside Abraxas’s aura. Every landing hex was full, too. Swap first so he can fire from beside Abraxas.',
        [
          frame('Shot', '', {
            pieces: [...fixed, unit('Abrax', old), unit('Yaz', centre), unit('Toth', shot)],
            layers: [full, mark('miss', [shot])],
            arrows: [[shot, foe, 'attack']],
          }),
        ],
        'Toth',
      ),
    ],
  };
}

function followUp(): Lesson {
  const fixed = [unit('Abrax', centre), unit('enemy', foe)];
  const aura = mark('aura', area(centre));
  return {
    key: 'toth-shot',
    ability: 'Abraxas · Infernal Pacts',
    icon: 'Abrax-Passive',
    when: active,
    question: 'Where can Toth trigger one more Screamer?',
    setup:
      'After the swap, Toth has a normal attack left. The enemy will survive his Flame hits. Pick his firing hex.',
    start: { pieces: [...fixed, unit('Toth', toth)] },
    legend: ['Abrax', 'Toth', 'enemy'],
    reading:
      'Toth can reach all three hexes. He is a Chaos unit with a range of two. He isn’t a Daemon. There is space for a summon.',
    choices: [hex(1, -2), hex(1, -1), shot].map((at) => {
      const d = distance(at, foe),
        inAura = near(at, centre);
      const win = d === 2 && inAura;
      const pieces = [...fixed, unit('Toth', at)];
      return choice(
        at,
        'Attack hex',
        distance(at, centre) + ' from Abraxas, ' + d + ' from the enemy.',
        win,
        win ? 'Another Screamer!' : inAura ? 'Toth used melee.' : 'No Psychic hit.',
        win
          ? 'Toth shoots from beside Abraxas. Infernal Pacts adds a Psychic hit to his normal ranged attack. Further summons depend on targets, damage and space.'
          : inAura
            ? 'Next to the enemy, Toth uses melee. Only Daemons get this bonus in melee. Step back one hex and stay beside Abraxas.'
            : 'Toth can shoot, but he’s two hexes from Abraxas. He needs to stand beside him for Infernal Pacts.',
        win
          ? [
              frame('Flame', 'The enemy survives Toth’s five Flame hits.', {
                pieces,
                layers: [aura],
                arrows: [[at, foe, 'attack']],
              }),
              frame('Psychic', 'Infernal Pacts adds one Psychic hit to the shot.', {
                pieces,
                layers: [aura],
                arrows: [
                  [centre, at, 'power'],
                  [at, foe, 'power'],
                ],
              }),
              frame('Summon', 'One possible landing. The first new Screamer completes the goal.', {
                pieces: [...pieces, unit('screamer', landing)],
                layers: [aura, mark('hit', [landing])],
              }),
            ]
          : [
              frame('Attack', '', {
                pieces,
                layers: [aura, mark('miss', [at, inAura ? foe : centre])],
                arrows: [[at, foe, 'attack']],
                tags: [[inAura ? foe : centre, inAura ? '1' : '2']],
              }),
            ],
      );
    }),
  };
}

function missiles(): Lesson {
  const origin = hex(-2, 0);
  const enemies = [hex(0, -1), hex(1, 0), hex(-1, 1)];
  const marked = enemies[1];
  const distant = hex(2, 0);
  const pieces: Piece[] = [unit('Toth', origin), ...group('enemy', [...enemies, distant])];
  const tags: [Hex, string][] = [
    [marked, 'Ψ'],
    [distant, 'Ψ'],
  ];
  return {
    key: 'missiles',
    ability: 'Toth · Hellfyre Missile Rack',
    icon: 'Toth-Active',
    when: 'New position · This turn',
    question: 'Which enemy can take two missile hits?',
    setup:
      'A Ψ marks enemies that took Psychic damage this turn. Choose the direct target within range three. All four survive.',
    start: { pieces, tags, layers: [mark('reach', area(origin, 3))] },
    legend: ['Toth', 'enemy'],
    reading:
      'The far enemy also took Psychic damage. It is four hexes away, outside the direct targeting range.',
    choices: enemies.map((at) => {
      const win = at === marked;
      return choice(
        at,
        'Target',
        distance(at, origin) + ' hexes away. ' + (win ? 'Took Psychic damage.' : 'No Psychic damage.'),
        win,
        win ? 'Two hits on one enemy.' : 'Only one hit on this target.',
        win
          ? 'One hit comes from selecting it. The earlier Psychic damage adds a second. The marked enemy beyond range also gets one.'
          : 'The direct hit lands here. The extra hits go to the two marked enemies. Pick one of them within range.',
        [
          frame('Hits', '', {
            layers: [mark('hit', [marked, distant]), ...(!win ? [mark('miss', [at])] : [])],
            arrows: [[origin, at, 'attack']],
            tags: [
              [marked, win ? '×2' : '×1'],
              [distant, '×1'],
              ...(!win ? [[at, '×1'] as [Hex, string]] : []),
            ],
          }),
        ],
      );
    }),
  };
}

export const saimHannMirror = [firstScreamer(), swap(), followUp(), missiles()];
