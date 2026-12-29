import {
  area,
  choice,
  distance,
  frame,
  id,
  mark,
  type Arrow,
  type Hex,
  type Piece,
} from '../../battle-tips/position.ts';
import { art as images, cast, compact, hero, labels, lengthText, random, type Drill } from './field.ts';
import { roster } from './roster.ts';
import { verified } from '../records.ts';

const origin: Hex = [0, 0];
// Shortest walks on level ground. An enemy or a rock can be crossed only in flight.
function paths(occupied: Hex[], flight: boolean, limit: number) {
  const blocked = new Set(occupied.map(id));
  const found = new Map<string, Hex[]>([[id(origin), [origin]]]);
  for (const path of found.values()) {
    if (path.length > limit) continue;
    for (const step of area(path.at(-1)!)) {
      const k = id(step);
      if (!found.has(k) && (flight || !blocked.has(k))) found.set(k, [...path, step]);
    }
  }
  return found;
}

export function approach(slug: string): Drill {
  const h = hero(slug),
    key = slug + '-approach',
    rand = random(key);
  const traits = h.traits.map((t) => t.id);
  const flight = traits.includes('Flying');
  const healer = traits.includes('Healer'),
    tech = traits.includes('Mechanic');
  const partner = tech ? 'revas' : healer ? 'bellator' : '';
  const ranged = h.weapons.find((w) => w.kind === 'ranged');
  const shot = !partner && ranged && rand(3) !== 0 ? ranged : undefined;
  const reach = shot?.range ?? 1;
  const budget = h.movement;
  const target = partner ? hero(partner).unit_id : 'guard';
  const name = partner ? hero(partner).name : 'the Guardsman';
  const action = tech ? 'repair' : healer ? 'heal' : shot ? 'shoot' : 'engage';
  const track = 'Movement';
  const job = action + ' ' + name;
  const rule = tech ? 'Mechanic' : healer ? 'Healer' : undefined;
  const instructions =
    reach === 2
      ? 'Finish exactly two hexes away for a shot.'
      : shot
        ? 'Finish 2–' + reach + ' hexes away for a ranged attack.'
        : 'Finish next to ' + name + '.';
  const setup =
    'The movement display shows ' +
    budget +
    '. ' +
    (flight ? 'Fly across rocks, but land on open ground.' : 'Walk around rocks. Each step costs one.') +
    (partner ? ' Your ally is wounded.' : '') +
    ' ' +
    instructions;
  const rules = [...(flight ? ['Flying'] : []), ...(rule ? [rule] : [])];
  const locations = area(origin, budget + 1);
  const rocks = area(origin, Math.max(1, budget - 1));
  const goals = area(origin, Math.min(6, budget + reach), budget + reach - 1);
  for (let n = 0; n < 300; n++) {
    const aim = goals[rand(goals.length)];
    const walls = Array.from({ length: budget === 2 ? 1 : 2 }, () => rocks[rand(rocks.length)]);
    const taken = [aim, ...walls];
    if (new Set(taken.map(id)).size !== taken.length || !compact([origin, ...taken])) continue;
    // A clear line to every offered firing hex, even if rocks would block sight.
    const possible = locations.filter(
      (p) =>
        !taken.some((t) => id(t) === id(p)) &&
        (!shot || walls.every((w) => distance(p, w) + distance(w, aim) > distance(p, aim))),
    );
    const routes = paths(taken, flight, budget + 2);
    const within = (p: Hex) => distance(aim, p) >= Math.min(2, reach) && distance(aim, p) <= reach;
    const steps = (p: Hex) => routes.get(id(p))!.length - 1;
    const open = possible.filter((p) => routes.has(id(p)));
    const right = open.filter((p) => within(p) && steps(p) === budget);
    const far = open.filter((p) => within(p) && steps(p) > budget && (flight || distance(p, origin) <= budget));
    const short = open.filter((p) => !within(p) && steps(p) <= budget && distance(p, aim) <= reach + 2);
    if (!right.length || !far.length || !short.length) continue;
    const at = right[rand(right.length)];
    if (flight && !routes.get(id(at))!.some((p) => walls.some((w) => id(w) === id(p)))) continue;
    const options = [far[rand(far.length)], short[rand(short.length)]];
    if (rand(2)) options.reverse();
    options.splice(rand(3), 0, at);
    if (!compact([...taken, ...options.flatMap((p) => routes.get(id(p))!)])) continue;
    const pieces: Piece[] = [[origin, h.unit_id], [aim, target], ...walls.map((p): Piece => [p, 'rock'])];
    const choices = options.map((p) => {
      const path = routes.get(id(p))!,
        cost = steps(p),
        gap = distance(p, aim);
      const ok = cost <= budget && within(p);
      const describe =
        'Shortest route ' + lengthText(cost) + ', destination to ' + name + ' ' + lengthText(gap) + '.';
      const result = ok ? 'In position' : cost > budget ? 'Too far to move' : 'Out of position';
      const reason =
        (flight ? 'Flying covers ' : 'The shortest open route takes ') +
        lengthText(cost) +
        '. ' +
        (cost > budget
          ? 'You only have ' + budget + ' movement.'
          : 'That leaves ' + lengthText(gap) + ' to ' + name + '. ' + instructions);
      const arrows = path.slice(1).map((to, i): Arrow => [path[i], to, i >= budget ? 'attack' : 'path']);
      return choice(p, flight ? 'Fly' : 'Move', describe, ok, result, reason, [
        frame(result, reason, { arrows, layers: [mark(ok ? 'hit' : 'miss', [p])], tags: [[p, String(cost)]] }),
      ]);
    });
    const actors = partner ? [slug, partner] : [slug];
    return {
      track,
      originHero: h.unit_id,
      primary: [h.unit_id],
      supporting: partner ? [target] : [],
      verified,
      places: ['academy'],
      feature: {},
      rules: rules.length ? rules : ['Hero'],
      skill: 'positioning',
      difficulty: flight ? 'Starter' : 'Intermediate',
      takeaway: setup,
      aliases: 'Movement routes rocks flight ' + job,
      goal: (flight ? 'Fly' : 'Move') + ' to ' + job,
      lesson: {
        key,
        icon: h.unit_id,
        iconSrc: images[h.unit_id].src,
        ability: flight ? 'Flying' : 'Movement ' + budget,
        portraits: cast(actors),
        when: 'Level ground · Normal movement',
        question: 'Where can ' + h.name + ' move to ' + job + ' this turn?',
        setup,
        start: { pieces },
        legend: [h.unit_id, target, 'rock'],
        choices,
        reading: choices.map((c, i) => labels[i] + '. ' + c.describe).join(' '),
      },
    };
  }
  throw Error('No route for ' + slug);
}
export const routeDrills = roster.map(approach);
