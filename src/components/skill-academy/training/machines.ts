import { machineReference as data, machines, machineHref } from '../../../lib/machines.mjs';
import {
  area,
  choice,
  distance,
  frame,
  id,
  mark,
  type Hex,
  type Lesson,
  type Piece,
  type Tag,
} from '../../battle-tips/position.ts';
import { verified } from '../records.ts';
import { cast, compact, hero, labels, lengthText, random, type Drill } from './field.ts';
import {
  deploymentCells,
  deployments,
  directionName,
  landings,
  neighbour,
  openGround,
  reflectUnit,
  type Deployment,
  type Machine,
} from './deployments.ts';

export const machineSubjects = new Map(
  data.machines.map((m) => {
    const profile = machines.find((p) => p.unit_id === m.unit_id)!;
    return [
      m.unit_id,
      {
        id: m.unit_id,
        slug: profile.slug,
        path: machineHref(profile),
        name: m.name,
        aliases: 'Machine of War MoW ' + m.full_name,
        portrait: m.round_portrait.src,
      },
    ];
  }),
);
export const machineRules = new Map(data.machines.flatMap((m) => m.abilities.map((a) => [a.id, a] as const)));
const cells = area([0, 0], 3, 0);
const spaced = (points: Hex[]) => new Set(points.map(id)).size === points.length;
function drill(
  slug: string,
  goal: string,
  actors: string[],
  lesson: Omit<Lesson, 'ability' | 'icon' | 'iconSrc'>,
  rules: string[],
  takeaway: string,
  advanced: boolean,
): Drill {
  const machine = [...machineSubjects.values()].find((m) => m.slug === slug)!;
  const ability = machineRules.get(rules[0])!;
  return {
    track: 'Machines of War',
    goal,
    skill: slug === 'plagueburst-crawler' ? 'targeting' : 'positioning',
    originHero: machine.id,
    primary: [machine.id],
    supporting: actors.map((s) => hero(s).unit_id),
    verified,
    places: ['academy'],
    feature: {},
    rules,
    aliases:
      'Machines of War placement ' + (ability.kind === 'active' ? 'primary deploy' : 'secondary mortar PBC'),
    difficulty: advanced ? 'Advanced' : 'Intermediate',
    takeaway,
    lesson: { ...lesson, ability: ability.name, icon: ability.id, iconSrc: ability.icon.src },
  };
}

function deploy(slug: Machine, layout: Deployment, index: number) {
  const { partner, units, taps, replay } = layout;
  const key = slug + '-deploy-' + partner;
  const z = slug === 'zkar',
    g = slug === 'galatian';
  const advanced = index >= 6;
  const friend = hero(partner);
  if (z && !friend.traits.some((t) => t.id === 'Psyker')) throw Error(key);
  const mythic = advanced || (g && index % 2 === 1);
  const decoy = g ? 'cadian' : advanced ? (z ? 'abraxas' : 'trajann') : z ? 'toth' : 'inceptor';
  const decoyHero = z || (advanced && !g);
  const second =
    advanced && g ? ['bellator', 'calgar', 'certus', 'tigurius', 'thaddeus', 'actus'][index - 6] : undefined;
  const focus = second
    ? hero(second).name
    : index % 3 === 0
      ? 'the gun crew'
      : index % 3 === 1
        ? 'the raid target'
        : 'the Ork';
  const target = second ? hero(second).unit_id : index % 3 === 0 ? 'gun' : index % 3 === 1 ? 'raider' : 'ork';
  const primary = z ? 'AetherStride' : g ? 'DutyEternal' : 'WrathfulAdvance';
  const bonus = z ? 'CabalOfSorcerers' : g ? 'WisdomOfTheAncients' : 'DefiantToTheLast';
  const who = friend.name;
  const goal = advanced
    ? g
      ? 'Protect ' + who + ' and ' + focus
      : z
        ? 'Extend the Cabal to ' + who
        : 'Boost ' + who + ' before the active'
    : g
      ? (mythic ? 'Shield ' : 'Screen ') + who + ' beside ' + focus
      : 'Attack beside ' + who;
  const name = g ? 'Galatian' : z ? 'Z’Kar' : 'Boudicari';
  let job: string, reminder: string, why: string;
  if (g) {
    job = advanced
      ? 'Put Galatian beside both Mythic characters to reduce the damage they take.'
      : mythic
        ? 'Protect Mythic ' + who + ' and land beside ' + focus + '. No other Mythic ally is nearby.'
        : 'Place Galatian beside ' + who + ' and ' + focus + '. He stays put and makes no attack on arrival.';
    reminder = mythic
      ? 'Wisdom of the Ancients protects Mythic characters beside Galatian or another friendly Mythic character.'
      : 'Galatian stays there for the rest of the battle unless destroyed.';
    why = mythic
      ? 'The Guardsman cannot grant Wisdom of the Ancients.'
      : 'The Guardsman cannot close that gap.';
  } else if (z) {
    job = advanced
      ? 'Both allies are Psykers. Only ' +
        who +
        ' is Mythic. Give ' +
        who +
        ' the Cabal bonus and open in melee against ' +
        focus +
        '.'
      : 'Land beside ' +
        who +
        ' and ' +
        focus +
        ' to open in melee. A friendly Psyker must be next to Z’Kar.';
    reminder = advanced
      ? 'The Mythic Psyker gains the Cabal bonus and Z’Kar attacks immediately.'
      : 'A friendly Psyker beside Z’Kar triggers an immediate attack if an enemy is in range.';
    why = advanced
      ? 'Abraxas triggers the attack, but ' + who + ' misses the Cabal bonus.'
      : 'Toth is not a Psyker, so Z’Kar waits to attack.';
  } else {
    job = advanced
      ? 'Both allies are Mythic. Trajann has used an active. ' +
        who +
        ' hasn’t. Boost both and open in melee against ' +
        focus +
        '.'
      : 'Land beside ' +
        who +
        ' and ' +
        focus +
        ' to open in melee. Only a friendly character can trigger the attack.';
    reminder = advanced
      ? 'Trajann already qualifies by using an active. Standing beside Boudicari gives ' +
        who +
        ' the same damage bonus.'
      : 'A friendly character beside Boudicari triggers an immediate attack if an enemy is in range.';
    why = advanced
      ? 'Trajann triggers the attack, but ' + who + ' still needs to be beside Boudicari for the bonus.'
      : 'The Inceptor is a summon. Boudicari needs a friendly character to attack on arrival.';
  }

  const actors = [partner, ...(second ? [second] : []), ...(decoyHero ? [decoy] : [])];
  const tokens = [friend.unit_id, target, decoyHero ? hero(decoy).unit_id : decoy];
  const names = [
    who,
    focus[0].toUpperCase() + focus.slice(1),
    decoyHero ? hero(decoy).name : g ? 'The Guardsman' : 'The Inceptor',
  ];
  const pieces: Piece[] = units.map((at, i) => [at, tokens[i] ?? 'rock']);

  function position(formation: Piece[], anchors: Hex[]) {
    const [[ally], [otherContact], [bait]] = formation;
    const free = openGround(formation);
    const hints = new Set<string>();
    const choices = anchors.map((at) => {
      const options = landings(at, free);
      const landing = options[0];
      if (!landing) throw Error(key + ' has an illegal tap at ' + id(at));
      const { tiles, first, second: side } = landing;
      const preferred = first === 'N' && side === 'NE';
      if (slug === 'boudicari' && !preferred && options.length > 1) {
        throw Error('Unverified Boudicari tie at ' + key);
      }

      const pair = directionName[first] + ' and ' + directionName[side];
      let placement = 'The other two hexes are ' + pair + ' of your tap.';
      if (!preferred && options.length === 1) {
        hints.add('forced');
        placement = 'Only one triangle fits. ' + placement;
      } else if (!preferred) {
        if (first === 'N') {
          hints.add('west');
          const blocked = id(neighbour(at, 'NE'));
          const i = formation.findIndex(([p]) => id(p) === blocked);
          const blocker = i < 0 ? 'The map edge' : (names[i] ?? 'A rock');
          placement = blocker + ' blocks northeast. ' + placement;
        } else if (first === 'S') {
          hints.add('south');
          placement = 'Neither northern pair fits. ' + placement;
        } else {
          hints.add('side');
          placement = 'The vertical pair has to sit beside your tap. ' + placement;
        }
      }

      const gap = (to: Hex) => Math.min(...tiles.map((p) => distance(p, to)));
      const a = gap(ally),
        b = gap(otherContact);
      const ok = a === 1 && b === 1;
      const describe =
        placement +
        ' Nearest distances to ' +
        who +
        ' and ' +
        focus +
        ' are ' +
        lengthText(a) +
        ' and ' +
        lengthText(b) +
        '.';
      const result = ok
        ? 'Both contacts'
        : a > 1 && b > 1
          ? 'Missed both'
          : 'Missed ' + (a > 1 ? who : focus);
      let effect: string;
      if (ok) {
        effect = 'The base touches ' + who + ' and ' + focus + '. ' + reminder;
      } else if (a > 1 && b > 1) {
        effect =
          'The base is ' + lengthText(a) + ' from ' + who + ' and ' + lengthText(b) + ' from ' + focus + '.';
        if (z && gap(bait) > 1) effect += ' No adjacent Psyker means no opening attack.';
      } else if (a > 1) {
        effect =
          who + ' is ' + lengthText(a) + ' away. ' + (gap(bait) === 1 ? why : 'Move the landing closer.');
      } else {
        effect = 'The base touches ' + who + ' but sits ' + lengthText(b) + ' from ' + focus + '.';
        if (!g)
          effect += b === 2 ? ' That’s ranged distance. You need melee contact.' : ' That is out of range.';
      }
      const reason = placement + ' ' + effect;
      return choice(at, 'Deploy', describe, ok, result, reason, [
        frame(result, reason, {
          tags: [
            [tiles[1], first],
            [tiles[2], side],
          ],
          layers: [
            mark('aura', tiles),
            mark(
              'hit',
              [ally, otherContact].filter((p) => gap(p) === 1),
            ),
            mark(
              'miss',
              [ally, otherContact].filter((p) => gap(p) > 1),
            ),
          ],
        }),
      ]);
    });
    if (choices.filter((c) => c.correct).length !== 1) throw Error('Ambiguous deployment ' + key);
    const hint = hints.has('side')
      ? 'If the hexes above and below your tap are blocked, look for a vertical pair on the right, then the left.'
      : hints.has('south')
        ? 'Try north with either upper neighbour first. If neither pair fits, try south with southeast, then southwest.'
        : hints.has('west')
          ? 'If northeast is blocked, keep the northern hex and check northwest.'
          : hints.has('forced')
            ? 'Watch the map edge and occupied hexes. If the first pair is blocked here, only one triangle fits.'
            : 'One tap places all three hexes. Any of them can touch a unit.';
    return { start: { pieces: formation }, choices, hint };
  }

  const original = position(pieces, taps);
  const reflected = position(
    pieces.map(([p, token]): Piece => [reflectUnit(p), token]),
    replay,
  );
  return drill(
    slug,
    goal,
    actors,
    {
      key,
      portraits: cast(actors),
      ...original,
      crop: deploymentCells,
      deploymentReplay: reflected,
      legend: [...new Set(pieces.map((p) => p[1]))],
      when: name + (mythic ? ' · Mythic primary' : ' · Primary ready'),
      question: 'Which hex should you tap?',
      setup: job + ' Check north and northeast from your tap first.',
      reading: original.choices.map((c, i) => labels[i] + '. ' + c.describe).join(' '),
    },
    [primary, ...(mythic ? [bonus] : []), ...(z ? ['Psyker'] : [])],
    reminder,
    mythic,
  );
}

function mortar(index: number) {
  const key = 'plagueburst-crossfire-' + (index + 1);
  const rand = random(key);
  const count = 4 + Math.floor(index / 3);
  const goal = 2 + Math.floor(index / 6);
  const priority = index >= 6;
  const marked = index % 3 === 0 ? '−AR' : index % 3 === 1 ? 'Aura' : 'Both';
  const names = ['reduced Armour', 'friendly Contagion', 'mixed marks'];
  const tag = (i: number) =>
    i >= goal + 1 ? 'Clean' : marked === 'Both' ? (i % 2 ? 'Aura' : '−AR') : marked;
  for (let n = 0; n < 5000; n++) {
    const positions = Array.from({ length: count }, () => cells[rand(cells.length)]);
    if (!spaced(positions)) continue;
    const hits = (at: Hex) => positions.filter((p, i) => tag(i) !== 'Clean' && distance(p, at) <= 1);
    const starred = (at: Hex) => distance(positions[0], at) <= 1;
    const eligible = cells.filter((at) => hits(at).length === goal && (!priority || starred(at)));
    const near = cells.filter((at) => hits(at).length === goal - 1);
    const bait = cells.filter((at) =>
      priority
        ? hits(at).length === goal && !starred(at)
        : hits(at).length < goal - 1 && positions.some((p, i) => tag(i) === 'Clean' && distance(at, p) <= 1),
    );
    if (!eligible.length || !near.length || !bait.length) continue;
    const options = [near[rand(near.length)], bait[rand(bait.length)]];
    if (rand(2)) options.reverse();
    options.splice(rand(3), 0, eligible[rand(eligible.length)]);
    if (!compact([...positions, ...options.flatMap((at) => area(at, 1, 0))])) continue;
    const badge = (i: number) => (priority && i === 0 ? '★' : '') + tag(i);
    const tags: Tag[] = positions.map((p, i) => [p, badge(i)]);
    const pieces: Piece[] = positions.map((p) => [p, 'guard']);
    const choices = options.map((at) => {
      const contacts = hits(at),
        ok = contacts.length === goal && (!priority || starred(at));
      const ignored = positions.filter((p, i) => tag(i) === 'Clean' && distance(p, at) <= 1);
      const result = contacts.length + ' suppressed' + (priority && !starred(at) ? ' · missed ★' : '');
      const describe =
        'The blast covers ' +
        positions
          .flatMap((p, i) =>
            distance(p, at) <= 1 ? [badge(i).replace('−AR', 'reduced Armour').replace('★', 'starred ')] : [],
          )
          .join(', ') +
        '.';
      const reason =
        (priority && !starred(at) ? 'The starred shooter is outside the blast. ' : '') +
        'The centre and its neighbours contain ' +
        contacts.length +
        ' eligible and ' +
        ignored.length +
        ' clean. Contamination comes after the damage and suppression.';
      return choice(at, 'Aim here', describe, ok, result, reason, [
        frame(result, reason, {
          tags,
          layers: [mark('outline', area(at, 1, 0)), mark('hit', contacts), mark('miss', ignored)],
        }),
      ]);
    });
    return drill(
      'plagueburst-crawler',
      goal + ' suppressions · ' + names[index % 3] + ' · ' + count + ' Guardsmen',
      [],
      {
        key,
        when: 'Secondary ready · Plagueburst Crawler',
        question:
          'Where can the mortar suppress ' + goal + ' Guardsmen' + (priority ? ', including ★' : '') + '?',
        setup:
          '−AR means reduced Armour. Aura means friendly Contagion. Clean means neither. Count the centre and its six neighbours before the mortar adds Contamination.',
        start: { pieces, tags },
        legend: ['guard'],
        choices,
        reading: choices.map((c, i) => labels[i] + '. ' + c.describe).join(' '),
      },
      ['PlagueburstMortar', 'ContagionsOfNurgle'],
      'Check who qualifies before the mortar adds Contamination.',
      goal === 3,
    );
  }
  throw Error(key);
}
export const machineDrills = [
  ...(['zkar', 'galatian', 'boudicari'] as const).flatMap((slug) =>
    deployments[slug].map((layout, i) => deploy(slug, layout, i)),
  ),
  ...Array.from({ length: 12 }, (_, i) => mortar(i)),
];
