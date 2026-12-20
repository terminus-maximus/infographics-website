// These are stand-alone teaching positions, not reconstructions of a replay.
import { area, choice, distance, frame, group, hex, mark, near, same, unit } from '../battle-tips/position.ts';
import type { Arrow, Choice, Hex, Lesson, Piece, Tag } from '../battle-tips/position.ts';
import { verified, type Addition } from './records.ts';

const aside = (move: Choice, quip: string) => ({ ...move, quip });
const positions = (units: Piece[]) => (at: Hex) => units.some(([h]) => same(h, at));

function singleFile(): Lesson {
  const start = hex(1, 1);
  // The lead Guard vacates a hex for the next one. Each move is a single step.
  const guards = [hex(1, 0), hex(1, -1), hex(0, -1)];
  const exits = [hex(2, 0), guards[0], guards[1]];
  const arrows: Arrow[] = guards.map((from, i) => [from, exits[i], 'path']);
  const reasons = [
    '',
    'Only the first Guardsman leaves a hex beside Angrax, so the other two walk past unharmed.',
    'The first two leave adjacent hexes, but the third only comes into reach at the end of his move.',
    'Each Guardsman starts his step beside Angrax, even when he finishes beside him too.',
  ];
  return {
    key: 'single-file',
    ability: 'Angrax · Hateful Assault',
    icon: 'Angrax-Passive',
    when: 'Turn 2 · Normal movement',
    question: 'Where can Angrax catch all three Guardsmen?',
    setup: 'Walk Angrax into place. The Guardsmen then take one step each, in order, following the arrows. All three survive.',
    start: {
      pieces: [unit('Angrax', start), ...group('guard', guards)],
      arrows, tags: guards.map((h, i) => [h, String(i + 1)]),
    },
    reading: 'The first Guardsman steps onto empty ground. The other two step into the hex each man ahead has just vacated.',
    legend: ['Angrax', 'guard'],
    choices: [hex(0, 1), hex(2, -1), hex(0, 0)].map(at => {
      const reactions = guards.map(h => near(at, h));
      const hits = reactions.filter(Boolean).length;
      const describe = 'Starting distances for Guardsmen 1, 2 and 3 in hexes. ' +
        guards.map(h => distance(at, h)).join(', ') + '.';
      const frames = guards.map((_, i) => {
        const now = guards.map((h, j) => j <= i ? exits[j] : h);
        const moved = now.slice(0, i + 1);
        return frame('Step ' + (i + 1), 'Guard ' + (i + 1) +
          (reactions[i] ? ' leaves an adjacent hex. Angrax attacks.' : ' starts too far away. No attack.'), {
          pieces: [unit('Angrax', at), ...group('guard', now)],
          arrows: [arrows[i]],
          layers: moved.map((h, j) => mark(reactions[j] ? 'hit' : 'miss', [h])),
          tags: now.map((h, j) => [h, j > i ? String(j + 1) : reactions[j] ? 'Hit' : 'Safe']),
        });
      });
      return aside(choice(at, 'Walk here', describe, hits === 3, hits + '/3 reactions.', reasons[hits], frames),
        hits === 3 ? 'The queue is moving beautifully.' : hits === 2 ? 'One customer slipped past reception.' : 'Two Guardsmen would like to use this entrance again.');
    }),
  };
}

function flightCancelled(): Lesson {
  const target = hex(0, 0), bellator = hex(-1, 2), landing = hex(0, 1);
  const certus = hex(-1, 0), varro = hex(2, 0);
  const leave = hex(-2, 0), join = hex(1, 0);
  const fixed = [unit('enemy', target), unit('rock', hex(0, -1))];
  const allies = (at: Hex) => [
    ...fixed, unit('Certus', same(at, certus) ? leave : certus), unit('Tiggy', same(at, varro) ? join : varro),
  ];
  const ring = area(target);
  return {
    key: 'flight-cancelled',
    ability: 'Bellator · Death From Above',
    icon: 'Bella-Active',
    when: 'Round 4 · Before takeoff',
    question: 'Who should act first so all four Inceptors can land?',
    setup: 'Launch now or move one ally along his arrow first. Bellator takes the outlined hex next to the target. The target survives.',
    start: {
      pieces: [...allies(bellator), unit('Bella', bellator)],
      arrows: [[certus, leave, 'safe'], [varro, join, 'safe']],
      layers: [mark('outline', [landing])],
    },
    reading: 'A rock and Certus occupy two of the six neighbouring hexes. Varro starts two hexes away. Neither ally attacks.',
    legend: ['Bella', 'Certus', 'Tiggy', 'enemy', 'rock', 'inceptor'],
    choices: [
      { at: bellator, label: 'Launch now', detail: 'Leave both allies in place.', icon: 'Bella' },
      { at: certus, label: 'Move Certus', detail: 'Move from one to two hexes away from the target.', icon: 'Certus' },
      { at: varro, label: 'Move Varro', detail: 'Move from two hexes away to a hex beside the target.', icon: 'Tiggy' },
    ].map(({ at, label, detail, icon }) => {
      const placed = allies(at);
      const taken = positions(placed);
      const open = ring.filter(h => !taken(h));
      const spaces = open.filter(h => !same(h, landing)).slice(0, 4);
      const count = spaces.length;
      const reason = count === 4
        ? 'Certus frees a fifth hex, leaving four for the squad once Bellator lands.'
        : count === 3
          ? 'Bellator takes one of four free hexes, leaving only three for the squad.'
          : 'Varro takes another landing spot, leaving only two for the squad after Bellator lands.';
      return aside(choice(at, label, detail, count === 4, count + '/4 Inceptors landed.', reason, [
        frame('Space', open.length + ' landing hexes are free before Bellator moves.', {
          pieces: [...placed, unit('Bella', bellator)],
          layers: [mark('reach', open), mark('miss', ring.filter(taken)), mark('outline', [landing])],
        }),
        frame('Landing', 'Round four allows four Inceptors if each has somewhere to land.', {
          pieces: [...placed, unit('Bella', landing), ...group('inceptor', spaces)],
          layers: [mark('hit', spaces), mark('outline', [landing]), mark('miss', ring.filter(taken))],
        }),
      ], icon), count === 4 ? 'Everyone made the flight. Even the luggage.' :
        count === 3 ? 'One Inceptor is still circling.' : 'Two Inceptors have been rebooked for Thursday.');
    }),
  };
}

function someOfYou(): Lesson {
  const kut = hex(0, 0), thad = hex(2, -2), brute = hex(1, 0);
  const guards = [hex(1, -1), hex(0, 1)];
  const enemies = [brute, ...guards];
  const targets = [...enemies, thad];
  return {
    key: 'some-of-you',
    ability: 'Kut Skoden · Frag Bomb',
    icon: 'Kut-Active',
    when: 'Three enemies · One ally',
    question: 'Which throw clears all three enemies and spares Thaddeus?',
    setup: 'Six hits kill the brute. Three kill either Guardsman or Thaddeus. Frag Bomb deals six hits to the target and three to each neighbour except Kut.',
    start: {
      pieces: [unit('Kut', kut), unit('Thad', thad), unit('enemy', brute), ...group('guard', guards)],
      tags: [[brute, '6'], ...guards.map((h): Tag => [h, '3']), [thad, '3']],
    },
    reading: 'The numbers show hits needed to kill. All three enemies are beside Kut. Thaddeus is a friendly unit and cannot move.',
    legend: ['Kut', 'Thad', 'guard', 'enemy'],
    choices: enemies.map(at => {
      const hits = (h: Hex) => same(at, h) ? 6 : near(at, h) ? 3 : 0;
      const killed = (h: Hex) => hits(h) >= (same(h, brute) ? 6 : 3);
      const lostAlly = killed(thad);
      const kills = enemies.filter(killed);
      const win = kills.length === 3 && !lostAlly;
      const survivors = enemies.filter(h => !killed(h));
      const reason = win
        ? 'The brute takes six hits and each Guardsman takes three, while Kut is exempt and Thaddeus stands clear.'
        : lostAlly
          ? 'Thaddeus catches three hits beside this Guardsman, while the brute survives the splash.'
          : 'Thaddeus is safe, but the brute only takes three hits and the other Guardsman is outside the blast.';
      const label = same(at, brute) ? 'Brute' : 'Guardsman';
      const describe = (same(at, brute) ? 'Both Guardsmen are adjacent.' : 'Only the brute is adjacent among the other enemies.') +
        (near(at, thad) ? ' Thaddeus is adjacent.' : ' Thaddeus is out of the blast.');
      return aside(choice(at, label, describe, win,
        kills.length + '/3 enemies down. Thaddeus ' + (lostAlly ? 'falls.' : 'survives.'), reason, [
          frame('Blast', 'Kut stands in the blast and takes no hits from his own bomb.', {
            layers: [mark('lane', area(at, 1, 0)), mark('hit', [kut])],
            tags: [[kut, 'Safe'], ...targets.map((h): Tag => [h, hits(h) ? '×' + hits(h) : 'Safe'])],
          }),
          frame('Survivors', lostAlly ? 'The blast catches a friendly unit.' : 'Thaddeus is clear of the blast.', {
            pieces: [unit('Kut', kut), ...group('guard', guards.filter(h => !killed(h))),
              ...(!killed(brute) ? [unit('enemy', brute)] : []), ...(!lostAlly ? [unit('Thad', thad)] : [])],
            layers: [mark('hit', kills), mark('miss', [...survivors, ...(lostAlly ? [thad] : [])])],
            tags: [[kut, 'Safe'], [thad, lostAlly ? 'Out' : 'Safe'], ...survivors.map((h): Tag => [h, 'Alive'])],
          }),
        ]), win ? 'Thaddeus has withdrawn his transfer request.' :
          lostAlly ? 'Thaddeus had assumed “some of you” meant the enemy.' : 'The brute is prepared to accept another donation.');
    }),
  };
}

function secondSummoning(): Lesson {
  const old = hex(-2, 0), yaz = hex(1, 0), enemy = hex(3, 0), archi = hex(2, 2);
  const oldRing = area(old);
  const pink = hex(-1, 0);
  const fixed = [unit('pink', pink), ...group('rock', oldRing.filter(h => !same(h, pink))),
    unit('enemy', enemy), unit('Archi', archi)];
  const before = [...fixed, unit('Abrax', old), unit('Yaz', yaz)];
  const after = [...fixed, unit('Abrax', yaz), unit('Yaz', old)];
  const taken = positions(after);
  const free = area(yaz).filter(h => !taken(h));
  const landing = free.find(h => near(h, enemy))!;
  const timeline = [
    frame('Attack', 'Yazaghor’s bonus Psychic hit comes before the swap. The Pink Horror and five rocks fill the old ring.', {
      pieces: before, layers: [mark('miss', oldRing)], arrows: [[yaz, enemy, 'power']],
    }),
    frame('Swap', 'Abraxas gets open ground. Trading places deals no damage.', {
      pieces: after, layers: [mark('aura', free)], arrows: [[old, yaz, 'swap']],
    }),
    frame('Shot', 'The first Screamer lands beside Abraxas and the enemy. Stop here, before it attacks.', {
      pieces: [...after, unit('screamer', landing)], layers: [mark('aura', free), mark('hit', [landing])],
      arrows: [[archi, enemy, 'power']],
    }),
  ];
  return {
    key: 'second-summoning',
    ability: 'Abraxas · Malefic Maelstrom',
    icon: 'Abrax-Active',
    when: 'Same turn · Maelstrom active',
    question: 'Which step summons the next Screamer?',
    setup: 'Yazaghor attacks, then swaps with Abraxas. Archimatos shoots next. Both attacks deal Psychic damage and the enemy survives. No relics.',
    start: { pieces: before, layers: [mark('outline', oldRing)] },
    reading: 'A Pink Horror and five rocks surround Abraxas. Yazaghor has open ground around him. Both shooters are two hexes from the only enemy.',
    legend: ['Abrax', 'Yaz', 'Archi', 'pink', 'rock', 'enemy', 'screamer'],
    choices: [
      aside(choice(enemy, 'First hit', 'Yazaghor attacks before swapping.', false, 'No room.',
        'Yazaghor’s Psychic hit comes while all six hexes around Abraxas are occupied.', timeline.slice(0, 1)),
        'The Pink Horror has booked the last room.'),
      aside(choice(old, 'The swap', 'Abraxas and Yazaghor trade places.', false, 'Room, but no hit.',
        'The swap opens landing space without dealing the Psychic damage needed to call a Screamer.', timeline.slice(0, 2)),
        'The vacancy has been advertised.'),
      aside(choice(archi, 'Next shot', 'Archimatos shoots after the swap.', true, 'The next Screamer lands.',
        'Archimatos deals Psychic damage while Maelstrom is active and Abraxas finally has room.', timeline),
        'The Pink Horror’s request for a colleague has been approved.'),
    ],
  };
}

function timeGhost(): Lesson {
  const toth = hex(1, 0), ghost = hex(-1, 0), path = hex(0, 0);
  const varro = hex(-1, 1), certus = hex(3, -1);
  const allies = (at: Hex): Piece[] => [unit('Tiggy', at), unit('Certus', certus)];
  return {
    key: 'deny-time-flux',
    ability: 'Toth · Time Flux',
    icon: 'Toth-Passive',
    when: 'Counterplay · First kill',
    question: 'How do you stop Toth reviving?',
    setup: 'Ghost marks the hex Toth just left. He hasn’t died yet. Certus’s normal shot will Overkill him. Fire now or move Varro one step first. Toth can’t move again before the shot.',
    start: { pieces: [unit('Toth', toth), ...allies(varro)], tags: [[ghost, 'Ghost']], layers: [mark('miss', [toth])] },
    reading: 'Toth is the enemy. His time ghost is two hexes behind him. Varro can reach the ghost or the intervening hex. Certus is two hexes from Toth.',
    legend: ['Toth', 'Tiggy', 'Certus'],
    choices: [
      { at: certus, label: 'Shoot now', describe: 'Certus fires before Varro moves.' },
      { at: ghost, label: 'Cover ghost', describe: 'Varro occupies the time ghost, then Certus fires.' },
      { at: path, label: 'Block path', describe: 'Varro stands between Toth and his time ghost, then Certus fires.' },
    ].map(({at, label, describe}) => {
      const stop = same(at, ghost);
      const placed = allies(same(at, certus) ? varro : at);
      const reason = stop
        ? 'Varro erases the time ghost by occupying its hex, so Toth has nowhere to revive when Certus fires.'
        : same(at, certus)
          ? 'Even Overkill lets Toth revive on his first death if his time ghost is still there.'
          : 'Toth revives at the ghost without walking back, so blocking the route leaves his revival intact.';
      return choice(at, label, describe, stop, stop ? 'Toth stays down.' : 'Toth revives.', reason, [
        frame('Shot', stop ? 'Varro removes the ghost before the killing shot.' : 'The ghost is still present when Certus fires.', {
          pieces: [...placed, unit('Toth', toth)], arrows: [[certus, toth, 'attack']],
          tags: [[ghost, stop ? 'Gone' : 'Ghost']], layers: [mark('miss', [toth])],
        }),
        frame('Time Flux', stop ? 'No ghost remains for Time Flux.' : 'Toth returns on his old hex, even after Overkill.', {
          pieces: [...placed, ...(stop ? [] : [unit('Toth', ghost)])], layers: [mark(stop ? 'hit' : 'miss', [ghost])],
          tags: [[toth, 'Out'], [ghost, stop ? 'Gone' : 'Back']],
        }),
      ]);
    }),
  };
}

const angrax = 'blackTerminator', bellator = 'ultraInceptorSgt', kut = 'astraBullgryn';
const abraxas = 'thousInfernalMaster', yazaghor = 'thousTzaangor', toth = 'thousTerminator';
const certus = 'ultraEliminatorSgt', varro = 'ultraTigurius';

export const funMaps: Addition[] = [
  {
    lesson: singleFile(), goal: 'Catch three Guardsmen in a queue', funTitle: 'Please Form a Single File',
    primary: [angrax], supporting: [], originHero: angrax, skill: 'positioning', difficulty: 'Intermediate',
    takeaway: 'Check where each enemy starts its move, even when the queue closes up.',
    rules: ['HatefulAssault'], family: 'departure', verified, places: ['academy', 'fun'], feature: {},
  },
  {
    lesson: flightCancelled(), goal: 'Make room for the fourth Inceptor', funTitle: 'Your Flight Has Been Cancelled',
    primary: [bellator], supporting: [certus, varro], originHero: bellator, skill: 'summons', difficulty: 'Intermediate',
    takeaway: 'Free five landing hexes for Bellator and four Inceptors before you take off.',
    rules: ['DeathFromAbove', 'Flying'], family: 'inceptor-landings', verified, places: ['academy', 'fun'], feature: {},
  },
  {
    lesson: someOfYou(), goal: 'Clear three enemies and spare Thaddeus', funTitle: 'Some of You May Die',
    primary: [kut], supporting: ['astraOrdnance'], originHero: kut, skill: 'targeting', difficulty: 'Intermediate',
    takeaway: 'Give the toughest enemy the direct hits and check every other neighbour for friendly fire.',
    rules: ['FragBomb'], family: 'blast-radius', verified, places: ['academy', 'fun'], feature: {},
  },
  {
    lesson: secondSummoning(), goal: 'Find the first summon after the swap', funTitle: 'We’ve Had One Summoning, Yes',
    primary: [abraxas, yazaghor], supporting: ['blackPossession'], originHero: abraxas,
    skill: 'turn-order', difficulty: 'Advanced', takeaway: 'Keep a Psychic hit in reserve for the open landing hexes after the swap.',
    rules: ['MasterOfTheTutelaries', 'SorcerousFacade', 'Psyker'], verified, places: ['academy', 'fun'], feature: {},
  },
];

export const ghost: Addition = {
  lesson: timeGhost(), goal: 'Deny Toth his first revival', aliases: 'time ghost overkill',
  primary: [toth], supporting: [varro, certus], originHero: toth, skill: 'counterplay', difficulty: 'Starter',
  takeaway: 'Occupy the ghost hex, then finish Toth with a second unit before he can move again.',
  rules: ['TimeFlux', 'TerminatorArmour'], verified, places: ['academy'], feature: {},
};
