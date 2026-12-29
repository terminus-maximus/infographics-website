import {
  area,
  choice,
  distance,
  frame,
  group,
  id,
  mark,
  near,
  same,
  type Hex,
  type Piece,
  type Tag,
} from '../../battle-tips/position.ts';
import { hero, random, lengthText, type Drill } from './field.ts';
import { puzzle } from './puzzle.ts';
const O: Hex = [0, 0];
const board = area(O, 3);
const ring = area(O);
const many = <T>(n: number, fn: (index: number) => T) => Array.from({ length: n }, (_, i) => fn(i));
const unique = (cells: Hex[]) => new Set(cells.map(id)).size === cells.length;
const rotate = <T>(items: T[], by: number) => [...items.slice(by), ...items.slice(0, by)];
export const reactions: Drill[] = [];

// Which repair gives a real attack? Keep point ownership separate from range.
// One patient can act, a second is out of reach and the third lacks a target
// or loses eligibility when the second point falls.
function repair(slug: string, other: string, points: number, track: string) {
  const raid = track !== 'Survival',
    key = (raid ? 'raid' : 'last-stand') + '-repair-' + slug + '-' + points;
  const rand = random(key);
  const mech = (s: string) => hero(s).traits.some((t) => t.id === 'Mechanical');
  const range = (s: string) => Math.max(...hero(s).weapons.map((w) => w.range));
  const valid = (s: string) => mech(s) || (!raid && points === 2);
  const patient = hero(slug);
  const token = raid ? 'raider' : 'ork';
  const target = raid ? 'the boss' : 'the Ork';
  const living = points === 1 && !raid;
  const candidates = [
    slug,
    other,
    living ? 'kariyan' : raid ? 'farsight' : slug === 'bellator' ? 'dreir' : 'bellator',
  ];
  if (!valid(slug) || new Set(candidates).size !== 3) throw Error(key);
  const active = hero('actus');
  for (let n = 0; n < 2000; n++) {
    const aim = board[rand(board.length)];
    const spots = [ring[rand(6)], board[rand(board.length)], ring[rand(6)]];
    if (
      !unique([...spots, aim]) ||
      near(O, spots[1]) ||
      distance(aim, spots[0]) > range(slug) ||
      distance(aim, spots[1]) > range(other) ||
      valid(candidates[2]) === distance(aim, spots[2]) <= range(candidates[2])
    )
      continue;
    const pieces: Piece[] = [
      [O, active.unit_id],
      [aim, token],
      ...spots.map((p, i): Piece => [p, hero(candidates[i]).unit_id]),
    ];
    const tags: Tag[] = spots.map((p, i) => [p, 'R' + range(candidates[i])]);
    const why = raid
      ? 'Actus can repair a full-health Mechanical ally, but the ally needs a target.'
      : points === 2
        ? 'Both Strategic Points allow repairs on living allies too.'
        : 'With only one point, Actus needs a Mechanical patient.';
    const choices = rotate(
      spots.map((at, i) => {
        const s = candidates[i],
          who = hero(s).name;
        const d = distance(aim, at),
          cost = distance(O, at);
        const ok = cost === 1 && valid(s) && d <= range(s);
        const result = ok
          ? 'Another attack'
          : cost > 1
            ? 'Beyond repair range'
            : !valid(s)
              ? 'Living ally'
              : 'No target';
        const describe =
          who +
          ' is ' +
          lengthText(cost) +
          ' from Actus and ' +
          lengthText(d) +
          ' from ' +
          target +
          '. Maximum range ' +
          range(s) +
          '.';
        const reason = ok
          ? who + ' is next to Actus with ' + target + ' in reach. ' + why
          : cost > 1
            ? who + ' can reach ' + target + ', but Actus needs to be next to the patient.'
            : !valid(s)
              ? who + ' is not Mechanical. ' + why
              : who +
                ' can be repaired, but ' +
                target +
                ' is ' +
                lengthText(d) +
                ' away. The weapon only reaches ' +
                range(s) +
                '.';
        const frames = [
          frame(result, reason, { tags, layers: [mark(ok ? 'hit' : 'miss', [at])], arrows: [[O, at, 'path']] }),
        ];
        if (ok)
          frames.push(
            frame('Galvanic Field', who + ' immediately attacks ' + target + '.', {
              tags,
              arrows: [[at, aim, 'attack']],
              layers: [mark('hit', [aim])],
            }),
          );
        return choice(at, who, describe, ok, result, reason, frames);
      }),
      rand(3),
    );
    if (choices.filter((c) => c.correct).length !== 1) throw Error(key);
    return puzzle({
      key,
      track,
      lead: 'actus',
      actors: candidates,
      skill: 'turn-order',
      rules: ['GalvanicField', 'Mechanic', 'Mechanical'],
      goal:
        (raid ? 'Repeat fire' : points === 2 ? 'Both points held' : 'One point lost') +
        ' · ' +
        candidates
          .map((s) => hero(s).name)
          .sort()
          .join(', '),
      question: 'Which repair produces an attack right now?',
      setup:
        (raid
          ? 'All allies are Mechanical. '
          : points === 2
            ? 'Both Strategic Points are yours. '
            : 'You hold just one Strategic Point. ') +
        'Everyone is at full Health. R shows maximum weapon range. Only ' +
        target +
        ' can be attacked.',
      takeaway: why,
      choices,
      start: { pieces, tags },
      advanced: living,
    });
  }
  throw Error('Repair layout ' + patient.name);
}
for (const [i, s] of [
  'kariyan',
  'bellator',
  'dreir',
  'titus',
  'tyrith',
  'thaddeus',
  'calgar',
  'incisus',
  'isabella',
  'yarrick',
  'kut',
  'vindicta',
].entries()) {
  reactions.push(repair(s, ['tan-gida', 'vitruvius', 'exitor-rho'][i % 3], 2, 'Survival'));
}
for (const s of ['exitor-rho', 'vitruvius', 'tan-gida', 'sy-gex', 'morvenn-vahl', 'ammuk']) {
  reactions.push(
    repair(s, s === 'tan-gida' ? 'vitruvius' : s === 'vitruvius' ? 'sy-gex' : 'tan-gida', 1, 'Survival'),
  );
}
for (const [s, t] of [
  ['revas', 'anuphet'],
  ['vitruvius', 'tan-gida'],
  ['exitor-rho', 'tan-gida'],
  ['tan-gida', 'anuphet'],
  ['aleph-null', 'anuphet'],
]) {
  reactions.push(repair(s, t, 0, 'Guild Raid · ' + (s === 'revas' ? 'Battlesuits' : 'AdMech')));
}

// Stop an enemy revival, an aura or a follow-up by attacking outside the
// defender's radius. Hero and support checks are independent of damage rolls.
function exposed(
  track: string,
  lead: string,
  defender: string,
  rule: string,
  radius: number,
  token: string,
  tag: string,
  goal: string,
  why: string,
) {
  const key = lead + '-isolate-' + defender,
    rand = random(key);
  const h = hero(lead),
    protect = hero(defender);
  const max = Math.max(...h.weapons.map((w) => w.range));
  const pool = area(O, max, max);
  for (let n = 0; n < 1000; n++) {
    const at = board[rand(board.length)];
    const enemies = many(3, () => pool[rand(pool.length)]);
    if (
      !unique([at, ...enemies]) ||
      distance(O, at) < Math.min(2, max) ||
      enemies.filter((p) => distance(at, p) > radius).length !== 1
    )
      continue;
    const pieces: Piece[] = [[O, h.unit_id], [at, protect.unit_id], ...group(token, enemies)];
    const tags: Tag[] = [[at, 'Aura'], ...enemies.map((p): Tag => [p, tag])];
    const choices = enemies.map((p) => {
      const d = distance(p, at),
        ok = d > radius;
      const result = ok ? 'Outside support' : 'Within support';
      const reason = 'The target is ' + lengthText(d) + ' from ' + protect.name + '. ' + why;
      return choice(p, 'Target', lengthText(d) + ' from ' + protect.name + '.', ok, result, reason, [
        frame(result, reason, {
          tags,
          arrows: [[O, p, 'attack']],
          layers: [
            mark(
              'aura',
              enemies.filter((x) => distance(at, x) <= radius),
            ),
            mark(ok ? 'hit' : 'miss', [p]),
          ],
        }),
      ]);
    });
    return puzzle({
      key,
      track,
      lead,
      opponents: [defender],
      skill: 'counterplay',
      rules: [rule],
      goal: goal + ' · ' + h.name,
      question: 'Which marked enemy is outside ' + protect.name + '’s support?',
      setup:
        'Compare the three highlighted targets from ' +
        h.name +
        '’s current position. ' +
        why +
        ' Ignore other effects.',
      start: { pieces, tags },
      choices,
      takeaway: why,
    });
  }
  throw Error(key);
}
for (const [track, team, defender, rule, radius, token, tag, goal, why] of [
  [
    'Indomitus Mirror',
    ['aleph-null', 'imospekh', 'makhotep', 'anuphet', 'thutmose', 'thothmek'],
    'incisus',
    'Narthecium',
    1,
    'guard',
    'Guard',
    'Bypass Incisus',
    'His rescue is unused. A lethal hit without Overkill can revive an adjacent living ally.',
  ],
  [
    'Saim-Hann Mirror',
    ['abraxas', 'toth', 'yazaghor', 'archimatos', 'volk'],
    'aethana',
    'PathOfCommand',
    2,
    'enemy',
    'Eldar',
    'Split the Aeldari',
    'Path of Command buffs allies within two hexes.',
  ],
  [
    'Octarius',
    ['gulgortz', 'snappawrecka', 'gibbascrapz', 'snotflogga', 'zapspitta'],
    'thoread',
    'AstartesBanner',
    2,
    'enemy',
    'Blade',
    'Deny a banner hit',
    'The banner grants an extra melee hit within two hexes.',
  ],
  [
    'Octarius Mirror',
    ['burchard', 'godswyl', 'thoread', 'jaeger', 'helbrecht'],
    'gibbascrapz',
    'KustomForceFieldReworked',
    1,
    'ork',
    'Boy',
    'Bypass the field',
    'Kustom Force Field adds Armour to adjacent Orks.',
  ],
  [
    'Fall of Cadia Mirror',
    ['kut', 'sibyll', 'thaddeus', 'burchard', 'lucien'],
    'abaddon',
    'FirstAmongTraitors',
    2,
    'enemy',
    'Chaos',
    'Isolate a Chaos attacker',
    'Abaddon boosts other Chaos units within two hexes.',
  ],
  [
    'Survival',
    ['kariyan', 'bellator', 'titus', 'tan-gida', 'thaddeus', 'sy-gex'],
    'nauseous',
    'TaintedNarthecium',
    1,
    'enemy',
    'Chaos',
    'Break Rotbone’s formation',
    'Rotbone can attempt to revive an adjacent living Chaos ally even after Overkill.',
  ],
  [
    'Guild War',
    ['revas', 'darkstrider', 'farsight', 'ragnar', 'kharn', 'judh', 'tjark', 'lucien'],
    'isabella',
    'MedicusMinistorum',
    1,
    'guard',
    'Guard',
    'Deny the heal',
    'Adjacent living allies recover Health after a nonlethal hit.',
  ],
  [
    'Guild War',
    ['haarken', 'angrax', 'archimatos', 'yazaghor', 'toth', 'maladus'],
    'calgar',
    'RitesOfBattle',
    1,
    'guard',
    'Guard',
    'Avoid Rites of Battle',
    'Calgar boosts adjacent allies.',
  ],
  [
    'Guild War',
    ['roswitha', 'sarquael', 'cyrus', 'dreir', 'titus', 'ulf', 'mephiston'],
    'thothmek',
    'TimesplinterMantle',
    1,
    'warrior',
    'Mech',
    'Avoid the Mantle',
    'All units held their starting hexes. Thothmek protects adjacent Mechanical units against the first attack.',
  ],
] as const)
  for (const s of team) reactions.push(exposed(track, s, defender, rule, radius, token, tag, goal, why));

// Survival waves. Choose the single placement covering both approaches or
// the one that avoids a melee lock while retaining a ranged retaliation.
function perimeter(lead: string, rule: string, r: number, task: string, n: number) {
  const key = 'wave-' + lead + '-' + n,
    rand = random(key);
  const support = lead === 'isabella';
  const retaliation = lead === 'tyrith';
  const objects = support ? ['bellator', 'titus', 'kariyan'] : ['ork', 'ork', 'ork'];
  const count = n < 3 ? 2 : 3;
  const band = (d: number) => d <= r && (retaliation ? d === 2 : true);
  for (let k = 0; k < 3000; k++) {
    const targets = many(count, () => board[rand(board.length)]);
    if (!unique(targets)) continue;
    const positions = [O, ...board].filter((p) => !targets.some((t) => same(p, t)));
    const hits = (p: Hex) => targets.filter((t) => band(distance(p, t)));
    const full = positions.filter((p) => hits(p).length === count);
    const partial = positions.filter((p) => hits(p).length === count - 1);
    const trap = positions.filter((p) =>
      retaliation ? targets.some((t) => near(t, p)) : hits(p).length < count - 1,
    );
    if (!full.length || !partial.length || !trap.length) continue;
    const options = rotate(
      [full[rand(full.length)], partial[rand(partial.length)], trap[rand(trap.length)]],
      rand(3),
    );
    if (!unique(options)) continue;
    const pieces: Piece[] = targets.map((p, i) => [p, support ? hero(objects[i]).unit_id : objects[i]]);
    const choices = options.map((p) => {
      const covered = retaliation && targets.some((t) => near(t, p)) ? targets.filter((t) => near(t, p)) : hits(p);
      const ok = covered.length === count && (!retaliation || !targets.some((t) => near(t, p)));
      const result = covered.length + ' of ' + count + ' covered';
      const reason =
        retaliation && targets.some((t) => near(t, p))
          ? 'A neighbour reduces Tyrith’s return range to one. The distant shooter is lost.'
          : 'Distances from this hex are ' + targets.map((t) => distance(t, p)).join(', ') + '. ' + task;
      return choice(
        p,
        'Place',
        targets.map((t) => lengthText(distance(t, p))).join(', ') + '.',
        ok,
        result,
        reason,
        [
          frame(result, reason, {
            pieces: [...pieces, [p, hero(lead).unit_id]],
            layers: [
              mark('hit', covered),
              mark(
                'miss',
                targets.filter((t) => !covered.includes(t)),
              ),
            ],
          }),
        ],
      );
    });
    return puzzle({
      key,
      lead,
      track: 'Survival',
      actors: support ? objects.slice(0, count) : [],
      skill: support ? 'synergy' : 'survival',
      goal:
        hero(lead).name +
        ' · ' +
        count +
        ' ' +
        (support ? 'allies' : 'attackers') +
        ' · ' +
        ['Opening', 'Flank', 'Centre'][n % 3],
      question:
        'Where can ' + hero(lead).name + ' cover all ' + count + ' ' + (support ? 'allies' : 'enemies') + '?',
      setup: task + (retaliation ? ' Keep every shooter exactly two hexes away.' : ''),
      choices,
      start: { pieces },
      rules: [rule],
      takeaway: task,
      advanced: count === 3,
    });
  }
  throw Error(key);
}
for (const [s, rule, r, task] of [
  [
    'kariyan',
    'LegacyOfCombat',
    1,
    'After Kariyan’s first attack he can strike each adjacent enemy. No Big Target is present.',
  ],
  [
    'exitor-rho',
    'OptimizedGait',
    1,
    'Stand beside each enemy before Mechanical allies attack them. All targets survive.',
  ],
  ['calgar', 'GauntletsOfUltramar', 2, 'Clear the wave with the active. Count all enemies within two hexes.'],
  [
    'isabella',
    'MedicusMinistorum',
    1,
    'Keep the living heroes beside Isabella to recover after hits they survive.',
  ],
  [
    'tyrith',
    'UnwaveringSentinel',
    2,
    'Each Ork shoots Tyrith in turn. An adjacent enemy shrinks her retaliation range to one.',
  ],
] as const)
  for (let i = 0; i < 6; i++) reactions.push(perimeter(s, rule, r, task, i));
