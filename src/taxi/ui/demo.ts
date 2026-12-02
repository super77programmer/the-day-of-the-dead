/**
 * A ready-made taxi run.
 *
 * The HUD does not need this to work - the game publishes its own state - but a seeded run
 * makes the module usable on its own (a preview page, a rehearsal, a test) and gives the
 * 2D view something honest to draw.
 *
 * The passengers are invented characters for this project. They are not real people and the
 * places they ask for are the town's own invented places.
 */

import { createTownLayout, routeBetween } from './town';
import { createTaxiPassenger } from './state';
import type { TaxiPassenger, TaxiPoint, TaxiState } from './state';

/** The fare the meter is set to for this run. */
export const DEMO_FARE = { base: 35, perKm: 68, waitPerMinute: 12 };

/** The standing cast of fictional passengers, with the fare they are quoted. */
export const DEMO_PASSENGERS: TaxiPassenger[] = [
  createTaxiPassenger({
    id: 'marisol',
    name: 'Marisol Vega',
    motif: 'lantern',
    hue: 34,
    destination: 'Plazuela de las Flores',
    destinationPoint: { x: 30, y: 20 },
    pickupPoint: { x: -250, y: -240 },
    estimate: 70,
    promptKind: 'change',
    change: 30,
    note: 'Quoted fare 70 pesos',
  }),
  createTaxiPassenger({
    id: 'nicanor',
    name: 'Nicanor Ruiz',
    motif: 'basket',
    hue: 12,
    destination: 'The lantern market',
    destinationPoint: { x: 170, y: -110 },
    pickupPoint: { x: -120, y: -110 },
    estimate: 60,
    promptKind: 'coins',
    note: 'Quoted fare 60 pesos',
  }),
  createTaxiPassenger({
    id: 'ximena',
    name: 'Ximena Pardo',
    motif: 'umbrella',
    hue: 46,
    destination: 'The marigold crossing',
    destinationPoint: { x: 280, y: 20 },
    pickupPoint: { x: 30, y: 20 },
    estimate: 50,
    promptKind: 'tip',
    note: 'Quoted fare 50 pesos',
  }),
  createTaxiPassenger({
    id: 'teo',
    name: 'Teo Cadena',
    motif: 'letters',
    hue: 8,
    destination: 'An open home',
    destinationPoint: { x: -120, y: 140 },
    pickupPoint: { x: 280, y: 20 },
    estimate: 60,
    promptKind: 'twin',
    note: 'Quoted fare 60 pesos per seat',
  }),
];

/** Length of a route in metres. */
export function routeLength(points: TaxiPoint[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1];
    const b = points[index];
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return Math.round(total);
}

/** A complete taxi state with a passenger waiting at the kerb. */
export function createDemoTaxiState(): TaxiState {
  const layout = createTownLayout();
  const passenger = DEMO_PASSENGERS[0];
  const taxi = { at: { ...passenger.pickupPoint }, heading: Math.PI / 2, speedKmh: 0 };
  const route = routeBetween(layout.streets, taxi.at, passenger.destinationPoint);
  return {
    taxi,
    fare: { ...DEMO_FARE, distanceKm: 0, waitMinutes: 0 },
    passenger,
    streets: layout.streets,
    blocks: layout.blocks,
    landmarks: layout.landmarks,
    obstacles: layout.obstacles,
    route,
    tripDistanceM: routeLength(route),
  };
}
