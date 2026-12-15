import { area, choice, distance, frame, group, hex, mark, unit } from './position.ts';
import type { Hex, Lesson, Tag } from './position.ts';

const calandis = hex(-2, 0);
const aethana = hex(3, 0);
const marines = [hex(0, 0), hex(2, 0)];
const team = [unit('Calandis', calandis), ...group('rubric', marines)];
const best = hex(0, 2);
const doom = (at: Hex) => mark('ring', area(at, 2, 2));
const legend = ['Eldy', 'Calandis', 'Aethana', 'rubric'];

const enemies: Lesson = {
  key: 'doom',
  ability: 'Eldryon · Doom',
  icon: 'Eldy-Passive',
  when: 'Normal attacks',
  question: 'Where should Eldryon stand to boost both attacks?',
  setup: 'Calandis and Aethana will each attack a different Rubric Marine. Pick a hex for Eldryon.',
  start: {
    pieces: [...team, unit('Aethana', aethana), unit('Eldy', [-1, 3])],
    arrows: [
      [calandis, marines[0], 'path'],
      [aethana, marines[1], 'path'],
    ],
  },
  legend,
  reading:
    'Calandis is two hexes from the first Marine. Aethana is next to the second. Both will make normal attacks. Only Eldryon moves.',
  choices: [hex(0, 1), hex(-1, 2), best].map((at) => {
    const distances = marines.map((m) => distance(at, m));
    const affected = marines.filter((_, i) => distances[i] === 2);
    const wrong = marines.filter((_, i) => distances[i] !== 2);
    const win = affected.length === 2;
    const tags: Tag[] = marines.map((m, i) => [m, String(distances[i])]);
    return choice(
      at,
      'Move here',
      'First Marine ' + distances[0] + ' away, second ' + distances[1] + ' away.',
      win,
      affected.length + ' of 2 enemies affected.',
      win
        ? 'Both Marines stand on Doom’s ring, exactly two hexes from Eldryon.'
        : distances[0] === 1
          ? 'The first Marine is only one hex from Eldryon, and Doom needs exactly two.'
          : 'The second Marine is three hexes from Eldryon, one beyond Doom’s ring.',
      [
        frame('Doom', '', {
          pieces: [...team, unit('Aethana', aethana), unit('Eldy', at)],
          layers: [doom(at), mark('hit', affected), mark('miss', wrong)],
          tags,
        }),
      ],
    );
  }),
};

const ally: Lesson = {
  key: 'command',
  ability: 'Aethana · Path of Command',
  icon: 'Aethana-Passive',
  when: 'Same targets',
  question: 'Where can Aethana help Calandis?',
  setup: 'Both Marines stand on Doom’s purple ring, exactly two hexes from Eldryon. Move Aethana so her blue area covers Calandis too.',
  start: { pieces: [...team, unit('Aethana', aethana), unit('Eldy', best)], layers: [doom(best)] },
  legend,
  reading:
    'Calandis and her target have stayed in place. Eldryon is exactly two hexes from the target. Only Aethana moves.',
  choices: [hex(0, -1), hex(1, -1), hex(2, -1)].map((at) => {
    const d = distance(at, calandis),
      win = d <= 2;
    return choice(
      at,
      'Move here',
      d + ' hexes from Calandis. ' + distance(at, marines[0]) + ' from her target.',
      win,
      win ? 'Both bonuses apply.' : 'Only Doom applies.',
      win
        ? 'Calandis is two hexes from Aethana, and her target stays on Eldryon’s Doom ring.'
        : 'Calandis is ' + d + ' hexes from Aethana, beyond the two-hex reach of Path of Command.',
      [
        frame('Both ranges', '', {
          pieces: [...team, unit('Eldy', best), unit('Aethana', at)],
          layers: [mark('aura', area(at, 2)), doom(best), mark(win ? 'hit' : 'miss', [calandis])],
          tags: [
            [calandis, String(d)],
            [marines[0], '2'],
          ],
          arrows: [[calandis, marines[0], 'attack']],
        }),
      ],
    );
  }),
};

export const saimHann = [enemies, ally];
