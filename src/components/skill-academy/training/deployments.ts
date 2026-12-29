import { id, type Hex, type Piece } from '../../battle-tips/position.ts';

// Flat-topped columns on one elevation. This exact boundary is also drawn by
// the player. Another letter on the board is empty ground until a unit lands.
export const deploymentCells: Hex[] = [];
for (let q = -3; q <= 3; q++) {
  for (let r = -4; r <= 4; r++) {
    if (Math.abs(q + 2 * r) <= 5) deploymentCells.push([q, r]);
  }
}

export const reflectUnit = ([q, r]: Hex): Hex => [0 - q, r + q];

const steps = {
  N: [0, -1], NE: [1, -1], SE: [1, 0],
  S: [0, 1], SW: [-1, 1], NW: [-1, 0],
} satisfies Record<string, Hex>;
type Direction = keyof typeof steps;
export const directionName = {
  N: 'north', NE: 'northeast', SE: 'southeast',
  S: 'south', SW: 'southwest', NW: 'northwest',
};
export function neighbour([q, r]: Hex, direction: Direction): Hex {
  const [dq, dr] = steps[direction];
  return [q + dq, r + dr];
}

// Prefer a vertical pair through the tap. Within that group try north
// before south and east before west. See docs/academy-expansion.md for
// the replay observations and the narrower set of Boudicari examples.
const pairs: [Direction, Direction][] = [
  ['N', 'NE'], ['N', 'NW'], ['S', 'SE'], ['S', 'SW'], ['NE', 'SE'], ['NW', 'SW'],
];

export function landings(at: Hex, free: ReadonlySet<string>) {
  if (!free.has(id(at))) return [];
  return pairs.flatMap(([first, second]) => {
    const a = neighbour(at, first), b = neighbour(at, second);
    if (!free.has(id(a)) || !free.has(id(b))) return [];
    return [{ tiles: [at, a, b], first, second }];
  });
}

export function openGround(pieces: Piece[]) {
  const free = new Set(deploymentCells.map(id));
  for (const [at] of pieces) free.delete(id(at));
  return free;
}

export type Machine = 'zkar' | 'galatian' | 'boudicari';
type Three = [Hex, Hex, Hex];
export type Deployment = {
  partner: string;
  // Partner, second contact, decoy and any impassable rocks.
  units: [Hex, Hex, Hex, ...Hex[]];
  taps: Three;
  // A fresh set of legal taps after the units reflect. The compass stays fixed.
  replay: Three;
};

// Only the scenario and the offered taps are authored. The deployment,
// contacts, winning answer and hints are calculated from the visible map.
export const deployments: Record<Machine, Deployment[]> = {
  zkar: [
    { partner: 'abraxas', units: [[-1,0], [0,1], [3,-1]],
      taps: [[1,-1], [-2,2], [1,1]], replay: [[-2,2], [1,1], [3,-2]] },
    { partner: 'archimatos', units: [[0,2], [0,0], [1,-2]],
      taps: [[1,1], [-2,3], [-1,0]], replay: [[1,1], [-2,3], [-2,1]] },
    { partner: 'neurothrope', units: [[-1,0], [2,-2], [1,1], [-1,2]],
      taps: [[-2,2], [2,-1], [1,-1]], replay: [[1,0], [-2,2], [0,0]] },
    { partner: 'ahriman', units: [[-1,-1], [1,-1], [3,0]],
      taps: [[2,0], [-2,0], [0,-2]], replay: [[1,-1], [-2,2], [0,-2]] },
    { partner: 'eldryon', units: [[2,-2], [1,0], [3,1]],
      taps: [[0,-2], [3,-2], [2,1]], replay: [[-1,-2], [-3,2], [-2,3]] },
    { partner: 'tigurius', units: [[-2,2], [0,1], [1,-2], [0,-1]],
      taps: [[-2,3], [1,-1], [-2,1]], replay: [[0,2], [-1,0], [2,-1]] },
    { partner: 'mephiston', units: [[1,0], [-1,0], [-3,3]],
      taps: [[2,0], [-3,2], [0,1]], replay: [[1,0], [-2,2], [-1,0]] },
    { partner: 'njal', units: [[-2,0], [-1,1], [0,2], [2,-1]],
      taps: [[-2,-1], [-3,1], [0,1]], replay: [[-1,2], [3,-1], [0,-2]] },
    { partner: 'sibyll', units: [[-1,-1], [0,1], [-3,3]],
      taps: [[0,0], [-2,3], [-2,1]], replay: [[1,-1], [-1,-1], [2,1]] },
    { partner: 'typhus', units: [[0,1], [-2,2], [-1,-1], [1,1]],
      taps: [[-2,1], [0,2], [1,0]], replay: [[-2,2], [0,2], [2,-1]] },
    { partner: 'thaumachus', units: [[0,-2], [-2,0], [-2,2]],
      taps: [[-1,-2], [1,-1], [-2,1]], replay: [[0,0], [2,-1], [-2,-1]] },
    { partner: 'xybia', units: [[2,-1], [0,-1], [2,-3], [3,0]],
      taps: [[0,-2], [2,0], [1,0]], replay: [[-1,-1], [-2,2], [-1,1]] },
  ],
  galatian: [
    { partner: 'bellator', units: [[0,-1], [-1,2], [-2,3]],
      taps: [[-2,2], [-1,0], [0,1]], replay: [[3,0], [-2,1], [0,0]] },
    { partner: 'calgar', units: [[2,-2], [0,0], [-1,2]],
      taps: [[2,0], [0,-1], [0,2]], replay: [[-1,-1], [-2,2], [1,0]] },
    { partner: 'certus', units: [[1,-1], [-2,0], [-2,2]],
      taps: [[0,0], [2,0], [-3,1]], replay: [[1,-1], [2,-1], [-2,2]] },
    { partner: 'tigurius', units: [[0,1], [-2,1], [-3,0]],
      taps: [[-2,0], [-2,2], [0,2]], replay: [[2,-3], [0,0], [-1,2]] },
    { partner: 'thaddeus', units: [[0,-2], [-2,1], [-2,-1], [1,-1]],
      taps: [[1,-2], [-3,0], [0,-1]], replay: [[-2,-1], [2,-2], [0,0]] },
    { partner: 'actus', units: [[0,-2], [-2,0], [0,1]],
      taps: [[-2,-1], [1,-1], [-2,1]], replay: [[1,-3], [1,0], [-1,-1]] },
    { partner: 'revas', units: [[1,0], [-2,2], [-3,1], [3,0]],
      taps: [[0,1], [3,-1], [-2,1]], replay: [[0,1], [2,-1], [-3,2]] },
    { partner: 'farsight', units: [[2,-2], [0,-1], [-1,-2], [3,-3]],
      taps: [[-1,-1], [2,0], [1,-3]], replay: [[-2,2], [1,-2], [-2,-1]] },
    { partner: 'isabella', units: [[-2,3], [0,0], [1,-3]],
      taps: [[-3,3], [-1,2], [0,-1]], replay: [[3,0], [0,2], [-1,-1]] },
    { partner: 'burchard', units: [[1,1], [-2,3], [-2,1], [1,2], [0,1]],
      taps: [[0,2], [1,0], [-3,2]], replay: [[0,2], [-1,1], [3,-1]] },
    { partner: 'exitor-rho', units: [[2,-2], [1,0], [-1,2], [3,0]],
      taps: [[0,2], [0,-2], [3,-2]], replay: [[0,2], [-1,-2], [-3,2]] },
    { partner: 'tan-gida', units: [[-1,0], [2,-1], [1,2], [-3,0]],
      taps: [[-2,-1], [1,0], [2,1]], replay: [[-2,3], [0,0], [2,-3]] },
  ],
  boudicari: [
    { partner: 'trajann', units: [[-2,0], [-1,2], [2,-1]],
      taps: [[-2,2], [0,1], [-1,0]], replay: [[1,0], [-1,2], [0,-1]] },
    { partner: 'kariyan', units: [[0,2], [1,0], [3,-3]],
      taps: [[-2,3], [1,-1], [1,2]], replay: [[-3,2], [1,1], [-2,3]] },
    { partner: 'aesoth', units: [[-1,2], [-2,1], [-1,-2], [-3,4], [-2,-1]],
      taps: [[-1,0], [-2,3], [0,1]], replay: [[-1,2], [3,-1], [1,-1]] },
    { partner: 'laviscus', units: [[-2,-1], [1,-2], [1,0], [-2,2]],
      taps: [[-1,-2], [2,-1], [-2,1]], replay: [[1,-3], [-2,1], [2,-1]] },
    { partner: 'gulgortz', units: [[2,0], [1,-1], [2,-3]],
      taps: [[0,-1], [1,2], [0,1]], replay: [[-1,-2], [-3,4], [-1,2]] },
    { partner: 'helbrecht', units: [[-1,2], [2,0], [3,-3], [2,1], [0,-1], [0,1]],
      taps: [[2,-1], [1,1], [-1,1]], replay: [[-2,1], [-1,2], [3,1]] },
    { partner: 'bellator', units: [[0,-2], [-1,1], [1,0]],
      taps: [[-1,0], [1,-2], [0,2]], replay: [[1,-1], [-2,0], [0,2]] },
    { partner: 'godswyl', units: [[1,0], [-2,0], [-2,2], [-1,1], [1,-1]],
      taps: [[-2,1], [0,0], [2,1]], replay: [[3,-1], [0,0], [-2,3]] },
    { partner: 'ragnar', units: [[2,-2], [0,-2], [-1,0], [-3,-1], [0,-1]],
      taps: [[2,0], [-2,0], [1,-3]], replay: [[-2,2], [1,-2], [-1,-2]] },
    { partner: 'vitruvius', units: [[0,-1], [2,-2], [2,0], [-1,-2]],
      taps: [[3,-1], [0,-2], [-1,1]], replay: [[0,1], [0,-2], [-3,1]] },
    { partner: 'dante', units: [[0,-2], [2,-1], [0,2], [2,-3], [3,-3]],
      taps: [[2,-2], [1,1], [-1,0]], replay: [[-2,0], [-2,3], [1,-1]] },
    { partner: 'kharn', units: [[0,-2], [-2,0], [-1,2], [1,-3], [-2,3]],
      taps: [[-2,2], [1,-1], [-1,-2]], replay: [[-2,0], [2,0], [0,0]] },
  ],
};
