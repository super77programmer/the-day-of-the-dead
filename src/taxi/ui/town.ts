/**
 * An original, fictional street plan for the taxi.
 *
 * This is authored geometry, not surveyed data and not taken from any map service: five
 * north-south streets and five east-west streets, the blocks between them, and a dozen named
 * places that borrow the town's own invented names. It exists so the low-end 2D view has
 * something honest to draw and so the minimap pointer has real distances to point at.
 *
 * Metres, origin at the town centre: +x is east, +y is north.
 */

import type { TaxiBlock, TaxiLandmark, TaxiObstacle, TaxiPoint, TaxiStreet } from './state';

const VERTICAL: { x: number; name: string; id: string }[] = [
  { x: -250, name: 'Calle del Umbral', id: 'street-umbral' },
  { x: -120, name: 'Travesía de los Artesanos', id: 'street-artesanos' },
  { x: 30, name: 'Calle de las Flores', id: 'street-flores' },
  { x: 170, name: 'Camino de las Luces', id: 'street-luces' },
  { x: 280, name: 'Paseo del Puente', id: 'street-puente' },
];

const HORIZONTAL: { y: number; name: string; id: string }[] = [
  { y: -240, name: 'Ronda del Mercado', id: 'street-mercado' },
  { y: -110, name: 'Callejón del Cempasúchil', id: 'street-cempasuchil' },
  { y: 20, name: 'Avenida de las Velas', id: 'street-velas' },
  { y: 140, name: 'Sendero del Cementerio', id: 'street-cementerio' },
  { y: 250, name: 'Mirador Alto', id: 'street-mirador' },
];

/** Half-width of a carriageway, in metres. */
const ROAD_HALF = 9;

const BLOCK_NAMES: { name: string; kind: TaxiBlock['kind'] }[][] = [
  [
    { name: 'Patio de los Claveles', kind: 'block' },
    { name: 'Mercado de los Artesanos', kind: 'market' },
    { name: 'Taller de Papel', kind: 'block' },
    { name: 'Bodega del Puente', kind: 'block' },
  ],
  [
    { name: 'Casa de la Vela', kind: 'block' },
    { name: 'Plazuela de las Flores', kind: 'plaza' },
    { name: 'Patio de los Artesanos', kind: 'block' },
    { name: 'Café del Reencuentro', kind: 'block' },
  ],
  [
    { name: 'Teatro de los Recuerdos', kind: 'block' },
    { name: 'Jardín de las Velas', kind: 'park' },
    { name: 'Florería del Cempasúchil', kind: 'block' },
    { name: 'Panadería de los Recuerdos', kind: 'block' },
  ],
  [
    { name: 'Taller de Barro', kind: 'block' },
    { name: 'An open home', kind: 'block' },
    { name: 'Sendero Alto', kind: 'park' },
    { name: 'Cementerio de Luz', kind: 'block' },
  ],
];

/** The whole plan: streets, blocks, places and a few things to drive around. */
export interface TownLayout {
  streets: TaxiStreet[];
  blocks: TaxiBlock[];
  landmarks: TaxiLandmark[];
  obstacles: TaxiObstacle[];
}

/** Build the town plan. Every call returns a fresh copy so a caller may edit it safely. */
export function createTownLayout(): TownLayout {
  const streets: TaxiStreet[] = [];
  // A small kink at each end keeps the plan from reading as graph paper.
  for (const line of VERTICAL) {
    streets.push({
      id: line.id,
      name: line.name,
      a: { x: line.x - 7, y: -250 },
      b: { x: line.x + 7, y: 260 },
      width: ROAD_HALF * 2,
    });
  }
  for (const line of HORIZONTAL) {
    streets.push({
      id: line.id,
      name: line.name,
      a: { x: -260, y: line.y - 6 },
      b: { x: 290, y: line.y + 6 },
      width: ROAD_HALF * 2,
    });
  }

  const blocks: TaxiBlock[] = [];
  for (let column = 0; column < VERTICAL.length - 1; column++) {
    for (let row = 0; row < HORIZONTAL.length - 1; row++) {
      const left = VERTICAL[column].x + ROAD_HALF;
      const right = VERTICAL[column + 1].x - ROAD_HALF;
      const bottom = HORIZONTAL[row].y + ROAD_HALF;
      const top = HORIZONTAL[row + 1].y - ROAD_HALF;
      const spec = BLOCK_NAMES[row][column];
      blocks.push({
        id: `block-${column}-${row}`,
        name: spec.name,
        kind: spec.kind,
        polygon: [
          { x: left, y: bottom },
          { x: right, y: bottom },
          { x: right, y: top },
          { x: left, y: top },
        ],
      });
    }
  }

  const landmarks: TaxiLandmark[] = [
    { id: 'threshold', name: 'The threshold', kind: 'home', at: { x: -250, y: -240 } },
    { id: 'home', name: 'An open home', kind: 'home', at: { x: -120, y: 140 } },
    { id: 'salon', name: 'Villa music salon', kind: 'home', at: { x: -120, y: -110 } },
    { id: 'theatre', name: 'Teatro de los Recuerdos', kind: 'theatre', at: { x: -250, y: 20 } },
    { id: 'plazuela', name: 'Plazuela de las Flores', kind: 'plaza', at: { x: 30, y: 20 } },
    { id: 'floreria', name: 'Florería del Cempasúchil', kind: 'market', at: { x: 30, y: 140 } },
    { id: 'cafe', name: 'Café del Reencuentro', kind: 'market', at: { x: 30, y: -110 } },
    { id: 'market', name: 'The lantern market', kind: 'market', at: { x: 170, y: -110 } },
    { id: 'bakery', name: 'Panadería de los Recuerdos', kind: 'market', at: { x: 280, y: -110 } },
    { id: 'crossing', name: 'The marigold crossing', kind: 'bridge', at: { x: 280, y: 20 } },
    { id: 'cemetery', name: 'The cemetery of light', kind: 'cemetery', at: { x: 170, y: 250 } },
  ];

  const obstacles: TaxiObstacle[] = [
    { id: 'cart-1', at: { x: 12, y: 42 }, radius: 5, kind: 'cart' },
    { id: 'cart-2', at: { x: 158, y: 2 }, radius: 5, kind: 'cart' },
    { id: 'stand-1', at: { x: -108, y: -96 }, radius: 4, kind: 'stand' },
    { id: 'stand-2', at: { x: 44, y: 128 }, radius: 4, kind: 'stand' },
    { id: 'barrier-1', at: { x: 268, y: 46 }, radius: 6, kind: 'barrier' },
    { id: 'barrier-2', at: { x: -236, y: 132 }, radius: 6, kind: 'barrier' },
  ];

  return { streets, blocks, landmarks, obstacles };
}

/** Nearest north-south street line to an x coordinate. */
export function nearestVerticalX(streets: TaxiStreet[], x: number): number {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const street of streets) {
    const line = (street.a.x + street.b.x) / 2;
    const distance = Math.abs(line - x);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = line;
    }
  }
  return best;
}

/** Nearest east-west street line to a y coordinate. */
export function nearestHorizontalY(streets: TaxiStreet[], y: number): number {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const street of streets) {
    const line = (street.a.y + street.b.y) / 2;
    const distance = Math.abs(line - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = line;
    }
  }
  return best;
}

/**
 * A plausible drive from one point to another, following the street grid.
 *
 * The result is a short polyline: out to the nearest north-south street, along it, across on
 * the nearest east-west street, and in again. It is a route for the map to draw, not a
 * navigation solution.
 */
export function routeBetween(streets: TaxiStreet[], from: TaxiPoint, to: TaxiPoint): TaxiPoint[] {
  // A street running mostly north-south is a vertical line for routing purposes.
  const vertical = streets.filter((street) => Math.abs(street.b.y - street.a.y) > Math.abs(street.b.x - street.a.x));
  const horizontal = streets.filter((street) => Math.abs(street.b.y - street.a.y) <= Math.abs(street.b.x - street.a.x));
  const x1 = nearestVerticalX(vertical, from.x);
  const y2 = nearestHorizontalY(horizontal, to.y);
  const x2 = nearestVerticalX(vertical, to.x);
  const points: TaxiPoint[] = [{ x: from.x, y: from.y }];
  const push = (x: number, y: number) => {
    const last = points[points.length - 1];
    if (last.x === x && last.y === y) return;
    points.push({ x, y });
  };
  push(x1, from.y);
  push(x1, y2);
  push(x2, y2);
  push(to.x, to.y);
  return points;
}
