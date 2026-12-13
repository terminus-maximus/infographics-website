// Odd rows sit half a hex to the right. @ starts the move, # is impassable,
// v and c are Varro and Certus. Each choice starts from the original map.
export const maps = [
  [
    '..#.#..',
    '#.#B..',
    '#A.....',
    '##@.#.',
    '.....C#',
    '.#...#',
  ],
  [
    '....#..',
    '..#..C',
    'A..v.#.',
    '.@....',
    '.#cB#..',
    '..##..',
  ],
  [
    '.##....',
    '#C..v.',
    '.c...A#',
    '......',
    '..#B.#.',
    '..##@.',
  ],
];

export const round = 3;
export const enemies = {
  A: { name: 'Scarab Swarm', art: 'scarab' },
  B: { name: 'Aleph-Null', art: 'Aleph' },
  C: { name: 'Makhotep', art: 'Makho' },
};

export function readMap(rows) {
  return rows.flatMap((row, r) =>
    [...row].map((unit, column) => ({ unit, q: column - Math.floor(r / 2), r })),
  );
}

// Axial hex coordinates. Flying lets Bellator cross occupied hexes.
export function distance(a, b) {
  const q = a.q - b.q;
  const r = a.r - b.r;
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}

export function summon(cells, letter) {
  const start = cells.find((cell) => cell.unit === '@');
  const target = cells.find((cell) => cell.unit === letter);
  const adjacent = cells.filter((cell) => distance(cell, target) === 1);
  const open = adjacent.filter((cell) => cell.unit === '.' || cell === start);
  const bellator = open
    .filter((cell) => distance(cell, start) <= 4)
    .sort((a, b) => distance(a, start) - distance(b, start))[0];
  if (!bellator) throw new Error(`Bellator cannot reach target ${letter}`);
  const landings = open.filter((cell) => cell !== bellator).slice(0, round);
  return { target, adjacent, open, bellator, landings };
}
