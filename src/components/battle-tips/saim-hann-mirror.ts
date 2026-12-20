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
            : 'Beside Abraxas, three hexes from the enemy.'
          : 'Beside the enemy, two hexes from Abraxas.',
        win,
        win ? 'A Screamer lands.' : byCaster ? 'Lower priority.' : 'Out of reach.',
        win
          ? 'The Screamer lands beside both Abraxas and the enemy, so it can attack immediately without moving.'
          : byCaster
            ? 'Screamers can’t move on arrival, so a free hex beside both Abraxas and an enemy takes priority.'
            : 'This hex touches the enemy, but the Screamer has to land beside Abraxas.',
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
                'Infernal Pacts adds a Psychic hit to this Daemon’s normal melee attack. That can summon another Screamer if there’s room.',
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
      'All six hexes around Abraxas are full. Toth can still shoot. The enemy can survive Yazaghor’s attack and Toth’s Flame hits.',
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
        'Yazaghor hits before he swaps, so save Toth’s shot for when Abraxas has room to summon.',
        [
          frame('Attack', 'Yazaghor’s hit comes before the swap. There’s nowhere to summon.', {
            layers: [full],
            arrows: [[centre, foe, 'power']],
          }),
          frame('Swap', 'Abraxas takes Maelstrom with him when he swaps places with Yazaghor.', {
            pieces: [...fixed, unit('Abrax', centre), unit('Yaz', old), unit('Toth', toth)],
            arrows: [[old, centre, 'swap']],
            layers: [mark('aura', area(centre))],
          }),
          frame('Room', 'The swap adds no hit, so use Toth’s normal attack now that there’s space.', {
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
        'Before the swap, Toth fires outside Abraxas’s aura while all six landing hexes are full.',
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
      'Maelstrom is active. Yazaghor has swapped with Abraxas. Toth still has his normal shot. The enemy survives the Flame hits. Pick his firing hex.',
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
          ? 'At range two, Toth’s normal shot gains a Psychic hit from Infernal Pacts because he’s beside Abraxas.'
          : inAura
            ? 'Only Daemons get this bonus in melee, so keep Toth beside Abraxas and two hexes from the enemy.'
            : 'Toth is two hexes from Abraxas, but Infernal Pacts only boosts his shot when they stand side by side.',
        win
          ? [
              frame('Flame', 'Toth fires five Flame hits. In this example the enemy survives.', {
                pieces,
                layers: [aura],
                arrows: [[at, foe, 'attack']],
              }),
              frame('Psychic', 'Infernal Pacts adds one Psychic hit to the shot. The next step shows one possible landing.', {
                pieces,
                layers: [aura],
                arrows: [
                  [centre, at, 'power'],
                  [at, foe, 'power'],
                ],
              }),
              frame('Summon', 'The first new Screamer completes the goal. In Caoryn’s Elite 39 replay at 13:09, Toth’s normal shot drops the target and a Screamer still lands.', {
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
          ? 'The marked target takes both hits, while the marked enemy beyond range takes only the extra hit.'
          : 'Only the two enemies marked Ψ get an extra hit, so target the one within range three.',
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
