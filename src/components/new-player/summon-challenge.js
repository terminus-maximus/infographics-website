import { enemies, maps, readMap, round, summon } from './summon-map.js';

// Keep the original board, flight and landing rules shared with the existing tests.
const coords = ({ q, r }) => [q, r];
const names = { '@': 'Bella', '#': 'rock', v: 'Tiggy', c: 'Certus', A: 'scarab', B: 'Aleph', C: 'Makho' };
const neighbours = { '.': 'open', '#': 'rock', v: 'Varro', c: 'Certus', '@': 'Bellator' };
const pieces = (cells) => cells.filter((c) => names[c.unit]).map((c) => [coords(c), names[c.unit]]);
const numbers = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

/** @type {import('../battle-tips/position').Lesson[]} */
export const summonLessons = maps.map((rows, index) => {
  const cells = readMap(rows);
  return {
    key: 'bellator-' + (index + 1),
    ability: 'Death From Above',
    icon: 'Bella-Active',
    when: 'Round 3',
    question: 'Which target lets all three Inceptors land this round?',
    setup: 'Count the open hexes beside each enemy. Bellator takes one. Each Inceptor needs another.',
    start: { pieces: pieces(cells) },
    crop: cells.map(coords),
    legend: ['Bella', 'open', 'rock', ...(index ? ['Tiggy', 'Certus'] : [])],
    reading: 'Rocks, allies and the edge of the map block landings. Each try starts from the same positions.',
    choices: Object.entries(enemies).map(([letter, enemy]) => {
      const { target, adjacent, open, bellator, landings } = summon(cells, letter);
      const count = landings.length;
      const correct = count === round;
      const limits = adjacent.filter((c) => !open.includes(c));
      const edge = adjacent.length < 6;
      const start = pieces(cells.filter((c) => c.unit !== '@'));
      const explain = correct
        ? 'One went to Bellator and three went to Inceptors.'
        : count === 1
          ? 'Bellator took one. Look for four open spaces.'
          : 'Bellator took one, leaving two for Inceptors.';
      return {
        at: coords(target),
        label: enemy.name,
        icon: names[letter],
        count,
        correct,
        describe:
          'Starting hexes beside this enemy, row by row. ' +
          adjacent.map((c) => neighbours[c.unit]).join(', ') +
          (edge ? '. The map ends here.' : '.'),
        result: correct ? 'all 3 Inceptors landed.' : count + ' of ' + round + ' Inceptors landed.',
        reason:
          numbers[open.length] +
          ' spaces were open. ' +
          explain +
          (edge ? ' The map edge blocks the other side.' : ''),
        frames: [
          {
            title: 'Landing',
            text: '',
            pieces: [...start, [coords(bellator), 'Bella'], ...landings.map((h) => [coords(h), 'inceptor'])],
            layers: [
              ['hit', open.map(coords)],
              ['miss', limits.map(coords)],
            ],
            tags: edge ? [[coords(target), 'Edge']] : [],
          },
        ],
      };
    }),
  };
});
