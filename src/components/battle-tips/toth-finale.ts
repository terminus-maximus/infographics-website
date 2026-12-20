import { choice, distance, frame, group, hex, id, mark, unit } from './position.ts';
import type { Hex, Lesson, Tag } from './position.ts';

// Final turn only. The incoming damage example has no bearing on this formation.
const toth = hex(-2, 0);
const targets = [hex(1, -2), hex(0, 0), hex(-1, 2)];
const far = [hex(3, -2), hex(2, 0), hex(1, 2)];
const marked = [targets[0], targets[2], ...far];
const enemies = [...targets, ...far];
const player = unit('Toth', toth);

function allocate(at: Hex) {
  // The direct and Psychic allocations are independent. Two missiles assigned
  // to a one-hit target still account for just one elimination.
  const missiles = [at, ...marked];
  const count = (h: Hex) => missiles.filter((p) => id(h) === id(p)).length;
  const hit = enemies.filter(count);
  const survivors = enemies.filter((p) => !count(p));
  const win = survivors.length === 0;
  const label = win ? 'Unmarked' : 'Ψ Marked';
  const description = distance(toth, at) + ' hexes away. ' +
    (win ? 'No Psychic damage this turn.' : 'Took Psychic damage this turn.');
  const tags: Tag[] = enemies.map((h) => [h, count(h) ? '×' + count(h) : 'Alive']);
  const after = frame('Missiles assigned', '', {
    pieces: [player, ...group('enemy', survivors)],
    layers: [mark('hit', hit), mark('miss', survivors)],
    arrows: [[toth, at, 'attack']],
    tags,
  });
  return {
    ...choice(
      at, label, description, win, hit.length + '/6 eliminated.',
      win
        ? 'The direct missile kills the unmarked enemy and all five marked enemies get a missile, even beyond range three.'
        : 'You sent two missiles to one marked enemy, leaving the unmarked enemy untouched.',
      [after],
    ),
    quip: win
      ? 'Toth has sustained an unfortunate amount of inconvenience.'
      : 'The survivor would like to thank you for your targeting decision.',
  };
}

export const tothFinale: Lesson = {
  key: 'toth-finale',
  ability: 'Toth · Hellfyre Missile Rack',
  icon: 'Toth-Active',
  when: 'Final turn · Level 60',
  opening: { type: 'time-flux', maxHP: 12017, fixed: 1566, cap: 7830, hits: [250, 250, 250, 250, 250, 5000] },
  question: 'Which enemy should Toth target to eliminate all six with Hellfyre Missile Rack?',
  setup: 'Allies dealt Psychic damage to the five enemies marked Ψ this turn. All six are alive. One missile kills each. Pick a target within three hexes.',
  start: { pieces: [player, ...group('enemy', enemies)], tags: marked.map((h) => [h, 'Ψ']) },
  legend: ['Toth', 'enemy'],
  reading: 'Clear ground. No blocks or revivals. Three targets are in range. The other three are marked and four or five hexes away.',
  choices: targets.map(allocate),
};
