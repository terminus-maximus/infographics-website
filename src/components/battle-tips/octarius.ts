import { area, choice, distance, frame, group, hex, mark, near, unit } from './position.ts';
import type { Lesson, Piece } from './position.ts';

const origin = hex(0, 0),
  gibba = hex(-1, 0),
  armour = hex(3, 0);
const shot: Lesson = {
  key: 'power-trip',
  ability: 'Snappawrecka · Power Trip',
  icon: 'Snappa-Passive',
  when: 'Normal shot · Range 3',
  question: 'Who acts first to lower the enemy’s armour for the next Ork?',
  setup:
    'Snappa is at 95% health. Gibbascrapz can repair him to full. Snappa will take a normal shot, and the enemy will survive.',
  start: {
    pieces: [unit('Snappa', origin), unit('Gibba', gibba), unit('enemy', armour)],
    tags: [
      [origin, '95%'],
      [armour, 'Full'],
    ],
  },
  legend: ['Snappa', 'Gibba', 'enemy'],
  reading: 'Gibba is next to Snappa. The armoured enemy is three hexes from Snappa. Neither Ork has acted.',
  choices: [
    choice(
      origin,
      'Shoot first',
      'Snappa shoots at 95% health.',
      false,
      'Armour unchanged.',
      'At 95% health, Snappa ignores some armour for his own shot but leaves it intact for the next Ork.',
      [
        frame('Shot', 'Snappa fires at 95%. Enemy armour stays full.', {
          arrows: [[origin, armour, 'attack']],
          layers: [mark('miss', [origin])],
          tags: [
            [origin, '95%'],
            [armour, 'Full'],
          ],
        }),
        frame('Repair', 'A repair after the shot only restores Snappa’s health.', {
          arrows: [[gibba, origin, 'safe']],
          layers: [mark('miss', [armour])],
          tags: [
            [origin, '100%'],
            [armour, 'Full'],
          ],
        }),
      ],
      'Snappa',
    ),
    choice(
      gibba,
      'Repair first',
      'Gibba repairs Snappa to 100%.',
      true,
      'Armour reduced.',
      'Repairing Snappa to 100% lets Power Trip add a hit and lower the target’s armour for the next Ork.',
      [
        frame('Repair', 'Snappa is back at full health. Enemy armour is still full.', {
          arrows: [[gibba, origin, 'safe']],
          layers: [mark('hit', [origin])],
          tags: [
            [origin, '100%'],
            [armour, 'Full'],
          ],
        }),
        frame('Shot', 'The shot costs 5% of Snappa’s maximum health, taking him back to 95%.', {
          arrows: [[origin, armour, 'attack']],
          layers: [mark('hit', [armour])],
          tags: [
            [origin, '95%'],
            [armour, 'Lower'],
          ],
        }),
      ],
      'Gibba',
    ),
  ],
};

function waaagh(): Lesson {
  const openings = [hex(1, 0), hex(-1, 1)];
  // Only the two side spaces are available. Leave a clear route via the Boyz for the charge.
  const rocks = area(origin).filter((h) => !openings.some((open) => distance(open, h) === 0));
  const target = hex(3, 0);
  const staticPieces = [...group('rock', rocks), unit('enemy', target)];
  const boyz = group('boy', openings);
  return {
    key: 'waaagh',
    ability: 'Boss Gulgortz · Waaagh!',
    icon: 'Boss-Active',
    when: 'Before moving',
    question: 'How can Boss summon two Boyz and charge?',
    setup:
      'Boss hasn’t moved. The enemy is in charge range and two hexes beside Boss are free. Choose his first action.',
    start: { pieces: [unit('Boss', origin), ...staticPieces] },
    legend: ['Boss', 'enemy', 'rock'],
    reading:
      'One hex opens towards the enemy and the other behind Boss. He can charge through a friendly unit.',
    choices: [
      choice(
        openings[0],
        'Move first',
        'Walk out before using Waaagh!',
        false,
        'Waaagh! unavailable.',
        'Moving first prevents Boss from using his active this turn.',
        [
          frame('Move', '', {
            pieces: [unit('Boss', openings[0]), ...staticPieces],
            layers: [mark('miss', [origin])],
            arrows: [[origin, openings[0], 'path']],
          }),
        ],
      ),
      choice(
        origin,
        'Activate first',
        'Use Waaagh! from the starting hex.',
        true,
        'Two Boyz before the charge.',
        'Using his active before moving lets Boss summon a Boy in each open hex and then charge.',
        [
          frame('Summon', 'Both Boyz appear beside Boss.', {
            pieces: [unit('Boss', origin), ...boyz, ...staticPieces],
            layers: [mark('hit', openings)],
          }),
          frame('Charge', 'Boss charges and attacks. The Boyz get their turn next.', {
            pieces: [unit('Boss', [2, 0]), ...boyz, ...staticPieces],
            arrows: [[[2, 0], target, 'attack']],
          }),
        ],
        'Boss',
      ),
    ],
  };
}

const orks = [hex(2, 0), hex(1, 1), hex(0, 2), hex(3, 0)];
const reach = area(origin, 2);
const bolts: Lesson = {
  key: 'boltstorm',
  ability: 'Brother Burchard · Boltstorm',
  icon: 'Burchard-Passive',
  when: 'Normal ranged attack',
  question: 'Which Ork should Burchard shoot to suppress three at once?',
  setup: 'All four Orks survive. Burchard has range two. The fourth Ork, D, is just outside it.',
  start: { pieces: [unit('Burchard', origin), ...group('ork', orks)], tags: [[orks[3], 'D']] },
  legend: ['Burchard', 'ork'],
  reading:
    'Three Orks form a chain two hexes from Burchard. D is three hexes away and beside one of the three.',
  choices: orks.slice(0, 3).map((at) => {
    const neighbours = orks.filter((h) => near(h, at));
    const affected = [at, ...neighbours.filter((h) => distance(origin, h) <= 2)];
    const misses = neighbours.filter((h) => distance(origin, h) > 2);
    const win = affected.length === 3;
    return choice(
      at,
      'Ork',
      neighbours.map((h) => 'Neighbour at range ' + distance(origin, h) + '.').join(' '),
      win,
      affected.length + ' of 3 suppressed.',
      win
        ? 'Both neighbours are within range two, so Boltstorm suppresses all three Orks for one round.'
        : misses.length
          ? 'D stands beside the target but is three hexes from Burchard, beyond Boltstorm’s range of two.'
          : 'Only the middle Ork stands beside this target, and Boltstorm can’t spread from one neighbour to the next.',
      [
        frame('Neighbours', 'Check the six hexes beside the target.', {
          layers: [mark('outline', area(at))],
          tags: [[orks[3], 'D']],
        }),
        frame('Range', 'The shaded area is Burchard’s range. The bright outlines show who gets suppressed.', {
          layers: [
            mark('reach', reach),
            mark('outline', area(at)),
            mark('hit', affected),
            mark('miss', misses),
          ],
          tags: [[orks[3], 'D']],
        }),
      ],
    );
  }),
};

function push(): Lesson {
  const orc = hex(1, 0),
    behind = hex(2, 0);
  const pieces: Piece[] = [unit('Godswyl', origin), unit('ork', orc)];
  return {
    key: 'push',
    ability: 'Godswyl · Thunderous Assault',
    icon: 'Godswyl-Active',
    when: 'Clear, level ground',
    question: 'Where does Godswyl finish after Thunderous Assault?',
    setup: 'The Ork survives and can be pushed. The hex behind it is open, and nothing stops Godswyl moving.',
    start: { pieces },
    legend: ['Godswyl', 'ork'],
    reading: 'Godswyl, the Ork and the empty hex behind it stand in a straight line.',
    choices: [origin, orc, behind].map((at, i) =>
      choice(
        at,
        ['His starting hex', 'The Ork’s hex', 'Behind the Ork'][i],
        ['Godswyl starts here.', 'The Ork starts here.', 'This hex is empty.'][i],
        i === 1,
        i === 1 ? 'He takes the Ork’s hex.' : i === 0 ? 'He steps forward.' : 'The Ork lands there.',
        'With room to follow, Godswyl pushes the Ork back, stuns it for one round and steps into its old hex.',
        [
          frame('Push', 'The Ork is pushed back one hex and stunned.', {
            pieces: [unit('Godswyl', origin), unit('ork', behind)],
            arrows: [[orc, behind, 'attack']],
            tags: [[behind, 'Stun']],
          }),
          frame('Step', 'Godswyl steps into the vacated hex.', {
            pieces: [unit('Godswyl', orc), unit('ork', behind)],
            layers: [mark('hit', [orc]), mark('miss', i === 1 ? [] : [at])],
            arrows: [[origin, orc, 'safe']],
            tags: [[behind, 'Stun']],
          }),
        ],
      ),
    ),
  };
}
export const octarius = [shot, waaagh()];
export const octariusMirror = [bolts, push()];
