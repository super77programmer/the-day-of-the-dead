/** Original fantasy entrance: ground, eye tunnel, then the inhabited street. */
export const marigoldRoute = [
  [0, .065, 15], [-.28, .065, 9], [.12, .075, 5],
  [.42, .42, 2.6], [.58, 1.65, 1.25], [.58, 2.78, .35],
  [.58, 2.78, -.85], [.35, 1.25, -2.6], [0, .075, -5.5],
  [-.25, .065, -11], [.2, .065, -18], [-.2, .065, -27],
  [0, .075, -35], [.3, .075, -43],
];

/** Keep the luminous ribbon inside the actual open eye, including its bevel. */
export function marigoldWidth(z) {
  if (z >= -1.35 && z <= 1.1) return .13;
  if (z > 1.1 && z < 3.8) return .13 + (z - 1.1) / 2.7 * 1.1;
  if (z < -1.35 && z > -5.5) return .13 + (-z - 1.35) / 4.15 * .65;
  return z > 3.8 ? 1.23 + Math.min(1, (z - 3.8) / 10) * .9 : .78;
}

/** Sixty additional residents, separated into paved lanes beside the camera rail. */
const streetRows = [-10.5, -15.7, -18, -25, -27.5, -30, -32];
export const paradeWalkers = [
  ...streetRows.flatMap((z, row) => [-1, 1].map(side => ({
    id: `welcome-${row}-${side}`, axis: 'z', x: side * 1.95, z,
    reach: .36, height: row % 4 === 0 ? 1.28 : 1.62 + row % 3 * .06,
  }))),
  ...Array.from({length: 4}, (_, row) => [-1, 1].flatMap(side =>
    [0, 1, 2].map(column => ({
      id: `parade-${row}-${side}-${column}`, axis: 'z',
      x: side * (5.8 + column * .82), z: -37 - row * 1.85,
      reach: .24, height: (row + column) % 5 === 0 ? 1.22 : 1.61 + column * .065,
    })))).flat(),
  ...[-1, 1].flatMap(side => Array.from({length: 6}, (_, row) => ({
    id: `plaza-family-${side}-${row}`, axis: 'x',
    x: side * (4.2 + row % 3 * 1.15), z: -47.7 - Math.floor(row / 3) * 1.0,
    reach: .16, height: row % 3 === 0 ? 1.25 : 1.68,
  }))),
  ...[-1, 1].flatMap(side => Array.from({length: 5}, (_, row) => ({
    id: `arrival-${side}-${row}`, axis: 'z', x: side * 2.65,
    z: [-9.9, -17.8, -24.4, -26.5, -32.5][row], reach: .20, height: row % 4 === 0 ? 1.30 : 1.72,
  }))),
].map((person, i) => ({
  ...person, corridor: 'parade', period: 12 + i % 7 * 1.7,
  phase: i * 1.37, variant: i % 10,
  sidewalk: [person.x - (person.axis === 'x' ? person.reach : 0) - .4,
    person.x + (person.axis === 'x' ? person.reach : 0) + .4,
    person.z - (person.axis === 'z' ? person.reach : 0) - .4,
    person.z + (person.axis === 'z' ? person.reach : 0) + .4],
}));
