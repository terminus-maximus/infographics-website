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
  unit,
  type Hex,
  type Piece,
} from '../../battle-tips/position.ts';
import { hero, random, compact, lengthText, type Drill } from './field.ts';
import { puzzle } from './puzzle.ts';

const zero: Hex = [0, 0];
const free = (options: Hex[], taken: Hex[]) => options.filter((p) => !taken.some((h) => same(p, h)));
const distinct = (options: Hex[]) => new Set(options.map(id)).size === options.length;
const times = <T>(n: number, fn: (index: number) => T) => Array.from({ length: n }, (_, i) => fn(i));
const mult = ([x, y]: Hex, k: number): Hex => [x * k, y * k];
const squad = (slug: string, at: Hex) => unit(hero(slug).unit_id, at);
const ring = area(zero);

// Separate lines through a front-line hero. Two placements fail, one behind
// the first target and another either out of support range or in a second lane.
function line(
  track: string,
  lead: string,
  front: string,
  weapon: string,
  pierce: number,
  limit: number,
  n: number,
) {
  const key = lead + '-offset-' + front + '-' + n;
  const rand = random(key);
  const target = squad(front, zero);
  const step = ring[rand(6)];
  const at = mult(step, -(weapon === 'Screamer' ? 1 : 2));
  const danger = times(pierce, (i) => mult(step, i + 1));
  const second = ring.filter((p) => !same(p, step) && !same(p, mult(step, -1)))[rand(4)];
  const extra = n % 2 === 1;
  const threat = mult(second, -(weapon === 'Screamer' ? 1 : 2));
  const rays = extra ? [...danger, ...times(pierce, (i) => mult(second, i + 1))] : danger;
  const reserved = [at, zero, ...rays, ...(extra ? [threat] : [])];
  const acceptable = free(area(zero, limit), reserved);
  const tooFar = free(area(zero, limit + 1, limit + 1), reserved);
  const options = [step, extra ? second : tooFar[rand(tooFar.length)]];
  if (rand(2)) options.reverse();
  options.splice(rand(3), 0, acceptable[rand(acceptable.length)]);
  const attackers = extra ? [at, threat] : [at];
  const pieces: Piece[] = [
    target,
    ...group(weapon === 'Screamer' ? 'screamer' : weapon === 'Tanksmasha' ? 'ork' : 'gun', attackers),
  ];
  const shots = attackers.map((p) => [p, zero, 'attack'] as [Hex, Hex, 'attack']);
  const name = hero(front).name;
  const why =
    weapon === 'Tanksmasha'
      ? 'The charge carries on along the same line.'
      : weapon === 'Screamer'
        ? 'The dive can hit two more hexes beyond the first victim.'
        : 'The shot also hits the hex directly behind the target.';
  const choices = options.map((p) => {
    const hit = rays.some((h) => same(h, p)),
      d = distance(zero, p),
      ok = !hit && d <= limit;
    const result = hit ? 'In line' : ok ? 'Protected flank' : 'Too far away';
    const reason = hit
      ? why + ' This hex is directly behind ' + name + '.'
      : d > limit
        ? 'The line misses, but ' + name + ' is ' + lengthText(d) + ' away.'
        : 'The attack passes beside this hex and ' + name + ' stays within reach.';
    return choice(
      p,
      'Stand here',
      lengthText(d) + ' from ' + name + (hit ? ', in the line of fire.' : ', clear of the line.'),
      ok,
      result,
      reason,
      [
        frame(result, reason, {
          pieces: [...pieces, squad(lead, p)],
          arrows: shots,
          layers: [mark('lane', rays), mark(ok ? 'hit' : 'miss', [p])],
        }),
      ],
    );
  });
  return puzzle({
    key,
    track,
    lead,
    actors: [front],
    goal: 'Offset from ' + name + ' · ' + (extra ? 'two lines' : 'one line') + ' · ' + weapon,
    skill: 'counterplay',
    rules: weapon === 'Tanksmasha' ? ['UnstoppableMomentumReworked'] : ['Hero'],
    question: 'Where can ' + hero(lead).name + ' avoid the follow-through?',
    setup:
      (extra
        ? 'Either approach could send ' + (weapon === 'Tanksmasha' ? 'Tanksmasha' : 'a ' + weapon)
        : (weapon === 'Tanksmasha' ? 'Tanksmasha' : 'The ' + weapon) + ' aims') +
      ' straight through ' +
      name +
      '. Stay within ' +
      lengthText(limit) +
      ' of ' +
      name +
      '. ' +
      why,
    start: { pieces, arrows: shots },
    choices,
    takeaway: why,
    advanced: extra,
  });
}

// Aim from a fixed hero. Resolve each target independently, including the range
// check on Burchard's neighbours and allied collateral for grenades and fire.
function cluster(lead: string, track: string, kind: string, total: number, want: number) {
  const key = lead + '-' + kind + '-' + total + '-' + want,
    rand = random(key);
  const melee = lead === 'kut',
    bolts = lead === 'burchard',
    flame = lead === 'vindicta';
  const danger = melee || flame || lead === 'morvenn-vahl';
  const token =
    track === 'Survival'
      ? 'ork'
      : track === 'Indomitus'
        ? 'warrior'
        : track === 'Octarius Mirror'
          ? 'ork'
          : track === 'Fall of Cadia Mirror'
            ? 'enemy'
            : 'guard';
  const friend =
    track === 'Indomitus'
      ? 'bellator'
      : track === 'Octarius Mirror'
        ? 'godswyl'
        : track === 'Survival'
          ? 'actus'
          : 'sibyll';
  const range = melee ? 1 : lead === 'morvenn-vahl' ? 3 : 2;
  const rule: Record<string, string> = {
    kut: 'FragBomb',
    burchard: 'Boltstorm',
    vindicta: 'FireOfAbsolution',
    tigurius: 'StormOfWrath',
    'morvenn-vahl': 'SanctorumMissile',
    njal: 'Stormcaller',
    typhus: 'PlagueWind',
  };
  const ruleId = rule[lead];
  const pool = area(zero, range, range);
  for (let attempt = 0; attempt < 5000; attempt++) {
    const options = times(3, () => pool[rand(pool.length)]);
    if (!distinct(options)) continue;
    const neighbours = free(
      options.flatMap((p) => area(p)),
      [zero, ...options],
    ).filter((p) => melee || !near(zero, p));
    const add = times(total - 3 + Number(danger), () => neighbours[rand(neighbours.length)]);
    if (!distinct(add) || !compact([zero, ...add, ...options])) continue;
    const ally = danger ? add.pop() : undefined;
    const enemies = options.concat(add);
    const pieces: Piece[] = [squad(lead, zero), ...group(token, enemies), ...(ally ? [squad(friend, ally)] : [])];
    const outcome = options.map((p) => {
      const adjacent = enemies.filter((h) => near(h, p));
      const targets = enemies.filter(
        (h) =>
          same(h, p) ||
          (near(h, p) && (!bolts || distance(zero, h) <= range)) ||
          (lead === 'typhus' && adjacent.some((a) => near(h, a))),
      );
      const friendly = !!ally && near(ally, p);
      return {
        p,
        targets,
        friendly,
        ok: targets.length === want && !friendly,
        excluded: adjacent.filter((h) => !targets.includes(h)),
      };
    });
    if (
      outcome.filter((c) => c.ok).length !== 1 ||
      outcome.some((c) => c.targets.length > want) ||
      (danger && !outcome.some((c) => c.friendly)) ||
      (bolts && !outcome.some((c) => c.excluded.length))
    )
      continue;
    const why = melee
      ? 'Kut is exempt from his own grenade. Other neighbours are not.'
      : bolts
        ? 'A neighbour also has to be within two hexes of Burchard.'
        : lead === 'typhus'
          ? 'The wave reaches the target, its neighbours and their neighbours.'
          : danger
            ? 'The splash can damage your ally as well.'
            : 'Count the target and its neighbours, even beyond casting range.';
    const choices = outcome.map(({ p, targets, friendly, ok, excluded }) => {
      const result = targets.length + ' enemies' + (friendly ? ' and ' + hero(friend).name : '');
      const reason =
        (friendly
          ? 'This would catch ' + hero(friend).name + '. '
          : excluded.length
            ? 'Outside range, ' + excluded.length + ' neighbours escape. '
            : 'The attack reaches ' + targets.length + ' enemies. ') + why;
      return choice(p, 'Aim', result + ' in the effect.', ok, result, reason, [
        frame(result, reason, {
          arrows: [[zero, p, 'attack']],
          layers: [mark('hit', targets), mark('miss', friendly ? [ally!] : excluded)],
        }),
      ]);
    });
    return puzzle({
      key,
      lead,
      track,
      actors: ally ? [friend] : [],
      rules: [ruleId],
      goal:
        hero(lead).name +
        ' · Catch ' +
        want +
        ' of ' +
        total +
        (danger ? ' without friendly fire' : ' in one attack'),
      skill: 'targeting',
      question: 'Which target lets ' + hero(lead).name + ' hit ' + want + ' enemies' + (danger ? ' safely?' : '?'),
      setup:
        (bolts
          ? 'Use a normal ranged attack. '
          : flame
            ? 'Use a normal shot. '
            : lead === 'njal'
              ? 'Cast Stormcaller. No hex is already covered in Ice. '
              : 'Use the level 60 active. ') + why,
      takeaway: why,
      start: { pieces },
      choices,
      advanced: danger || bolts,
    });
  }
  throw Error(key);
}

// Count free adjacent spaces after the hero is in place. A blocked hex is a
// real obstruction. Do not infer preferred spawn order or random tie breaks.
function room(lead: string, track: string, required: number, blocks: number, rule: string) {
  const key = lead + '-space-' + required + '-' + blocks,
    rand = random(key);
  const target = ['aleph-null', 'archimatos', 'mataneo'].includes(lead);
  const optionsPool = target
    ? area(zero, lead === 'archimatos' ? 2 : 1, lead === 'archimatos' ? 2 : 1)
    : area(zero, 2, 0);
  for (let n = 0; n < 3000; n++) {
    const options = times(3, () => optionsPool[rand(optionsPool.length)]);
    if (!distinct(options)) continue;
    const pool = free(
      options.flatMap((p) => area(p)),
      target ? [...options, zero] : options,
    );
    const candidates = [...new Map(pool.map((p) => [id(p), p])).values()];
    if (candidates.length < blocks) continue;
    const rocks = times(blocks, () => candidates.splice(rand(candidates.length), 1)[0]);
    if (!distinct(rocks)) continue;
    const taken = target ? [zero, ...rocks, ...options] : rocks;
    const open = options.map((p) => free(area(p), taken));
    if (open.filter((c) => c.length >= required).length !== 1 || !compact(options.flatMap((p) => area(p))))
      continue;
    const pieces: Piece[] = [
      ...group('rock', rocks),
      ...(target ? [squad(lead, zero), ...group('guard', options)] : []),
    ];
    const name = hero(lead).name;
    const labels: Record<string, string> = {
      'aleph-null': 'both Scarabs',
      archimatos: required + ' Bloodletters',
      mataneo: 'two Jump Pack Intercessors',
      gulgortz: 'both Boyz',
      abraxas: 'a Pink Horror and ' + (required - 1) + ' Screamers',
      anuphet: required === 6 ? 'a revival and five Warriors' : required + ' Warriors',
      revas: 'both Shield Drones',
    };
    const purpose = labels[lead];
    const why = 'Count empty neighbours only. Other units and rocks take up landing spots.';
    const choices = options.map((p, i) => {
      const ok = open[i].length >= required;
      const result = open[i].length + ' open';
      const reason = 'You need ' + required + ' free hexes and have ' + open[i].length + '. ' + why;
      return choice(p, target ? 'Target' : 'Place', result + ' adjacent hexes.', ok, result, reason, [
        frame(result, reason, {
          pieces: target ? pieces : [...pieces, squad(lead, p)],
          layers: [mark('hit', open[i]), mark('miss', free(area(p), open[i]))],
        }),
      ]);
    });
    return puzzle({
      key,
      lead,
      track,
      skill: 'summons',
      rules: [rule],
      goal: 'Fit ' + purpose + ' · ' + blocks + ' rocks',
      question: target
        ? 'Which target has space for ' + purpose + '?'
        : 'Where can ' + name + ' fit ' + purpose + '?',
      setup:
        (target ? name + ' is in position. ' : 'Choose a starting position. ') +
        (lead === 'archimatos'
          ? 'The target survives every hit. '
          : lead === 'abraxas'
            ? 'Assume enough Psychic triggers. '
            : lead === 'anuphet'
              ? required === 6
                ? 'One fallen Mechanical character returns. Five Warriors are ready. '
                : 'No characters have fallen. Enough rounds have passed. '
              : '') +
        'Check space only. All unoccupied neighbours are open.',
      start: { pieces },
      choices,
      takeaway: why,
      advanced: blocks > 6,
    });
  }
  throw Error(key);
}
export const tactics: Drill[] = [];
for (const [track, weapon, depth, front, partners] of [
  ['Octarius', 'Pyreblaster', 1, 'gulgortz', ['gibbascrapz', 'snappawrecka', 'snotflogga']],
  ['Saim-Hann', 'Screamer', 2, 'aethana', ['eldryon', 'calandis', 'maugan-ra']],
  ['Saim-Hann Mirror', 'Wraithguard', 1, 'toth', ['yazaghor', 'abraxas', 'archimatos']],
  ['Octarius Mirror', 'Tanksmasha', 3, 'burchard', ['thoread', 'godswyl', 'isabella']],
] as const)
  for (const lead of partners)
    for (let i = 0; i < 2; i++)
      tactics.push(line(track, lead, front, weapon, depth, ['thoread', 'eldryon'].includes(lead) ? 2 : 1, i));

for (const [lead, track] of [
  ['tigurius', 'Indomitus'],
  ['burchard', 'Octarius Mirror'],
  ['kut', 'Fall of Cadia Mirror'],
  ['vindicta', 'Indomitus'],
  ['morvenn-vahl', 'Survival'],
  ['njal', 'Guild War'],
  ['typhus', 'Guild War'],
])
  for (const [total, want] of [
    [5, 3],
    [6, 3],
    [6, 4],
    [7, 4],
    [8, 4],
    [8, 5],
  ]) {
    if ((lead === 'typhus' && want < 4) || (lead === 'burchard' && want > 3)) continue;
    tactics.push(cluster(lead, track, 'cluster', total, want));
  }
for (const [lead, track, rule, counts] of [
  ['aleph-null', 'Indomitus Mirror', 'ScarabHive', [2]],
  ['archimatos', 'Fall of Cadia', 'Incursion', [3, 4, 5]],
  ['gulgortz', 'Octarius', 'Waaagh', [2]],
  ['abraxas', 'Saim-Hann Mirror', 'MasterOfTheTutelaries', [3, 4, 5, 6]],
  ['anuphet', 'Indomitus Mirror', 'ResurrectionOrb', [3, 4, 5, 6]],
  ['revas', 'Guild War', 'EarlyWarningOverride', [2]],
] as const)
  for (const count of counts)
    for (let extra = 0; extra < 3; extra++) {
      tactics.push(
        room(lead, track, count, (lead === 'aleph-null' ? 5 : count <= 2 ? 8 : count <= 4 ? 6 : 4) + extra, rule),
      );
    }
