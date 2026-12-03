/**
 * Passenger system for Calle Taxi.
 *
 * Passengers wait at pickup locations around the city. The player picks them
 * up (drives within radius) and delivers them to their destination for a fare.
 * Pure state machine — no DOM or scene graph.
 */

import type { Vec3 } from './types.ts';
import { distanceTo } from './collider.ts';

export interface Passenger {
  id: string;
  pos: Vec3;           // pickup location
  destination: Vec3;   // dropoff location
  pickedUp: boolean;
  droppedOff: boolean;
  fare: number;        // pesos awarded on dropoff
}

export interface PassengerOptions {
  count: number;
  pickupRadius: number;   // metres to count as a pickup
  dropoffRadius: number;  // metres to count as a dropoff
  baseFare: number;       // base pesos per passenger
  farePerMeter: number;   // pesos per metre of trip distance
}

/** Default passenger options. */
export const DEFAULT_PASSENGERS: PassengerOptions = Object.freeze({
  count: 6,
  pickupRadius: 5,
  dropoffRadius: 5,
  baseFare: 40,
  farePerMeter: 0.5,
});

const nextId = (() => {
  let n = 0;
  return () => `passenger-${n++}`;
})();

/** Distance between two points in the XZ plane. */
export function dist(x1: number, z1: number, x2: number, z2: number): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  return Math.sqrt(dx * dx + dz * dz);
}

/** Generate passengers at random world positions within the city bounds. */
export function generatePassengers(
  options: PassengerOptions = DEFAULT_PASSENGERS,
  worldHalf = 280,
): Passenger[] {
  const passengers: Passenger[] = [];
  for (let i = 0; i < options.count; i++) {
    const px = -worldHalf + Math.random() * (worldHalf * 2);
    const pz = -worldHalf + Math.random() * (worldHalf * 2);
    const dx = -worldHalf + Math.random() * (worldHalf * 2);
    const dz = -worldHalf + Math.random() * (worldHalf * 2);
    const tripDist = dist(px, pz, dx, dz);
    passengers.push({
      id: nextId(),
      pos: { x: px, y: 0, z: pz },
      destination: { x: dx, y: 0, z: dz },
      pickedUp: false,
      droppedOff: false,
      fare: options.baseFare + tripDist * options.farePerMeter,
    });
  }
  return passengers;
}

/** Try to pick up a passenger: returns the passenger index if within radius, else -1. */
export function tryPickup(
  passengers: Passenger[],
  carX: number,
  carZ: number,
  options: PassengerOptions,
): number {
  for (let i = 0; i < passengers.length; i++) {
    const p = passengers[i];
    if (p.pickedUp || p.droppedOff) continue;
    if (distanceTo({ min: { x: p.pos.x, z: p.pos.z }, max: { x: p.pos.x, z: p.pos.z }, kind: 'passenger' }, carX, carZ) <= options.pickupRadius) {
      return i;
    }
  }
  return -1;
}

/** Mark a passenger as picked up (pure, returns new array). */
export function pickupPassenger(passengers: Passenger[], index: number): Passenger[] {
  if (index < 0 || index >= passengers.length) return passengers;
  const next = [...passengers];
  next[index] = { ...next[index], pickedUp: true };
  return next;
}

/** Try to dropoff the currently carried passenger. Returns fare earned (0 if none). */
export function tryDropoff(
  passengers: Passenger[],
  carX: number,
  carZ: number,
  options: PassengerOptions,
): { passengers: Passenger[]; fare: number } {
  const carried = passengers.findIndex(p => p.pickedUp && !p.droppedOff);
  if (carried < 0) return { passengers, fare: 0 };
  const p = passengers[carried];
  if (distanceTo({ min: { x: p.destination.x, z: p.destination.z }, max: { x: p.destination.x, z: p.destination.z }, kind: 'passenger' }, carX, carZ) > options.dropoffRadius) {
    return { passengers, fare: 0 };
  }
  const next = [...passengers];
  next[carried] = { ...p, droppedOff: true };
  return { passengers: next, fare: p.fare };
}

/** Get the currently carried passenger, if any. */
export function carriedPassenger(passengers: Passenger[]): Passenger | null {
  const p = passengers.find(pass => pass.pickedUp && !pass.droppedOff);
  return p ?? null;
}

/** Count of active (not yet dropped off) passengers. */
export function activeCount(passengers: Passenger[]): number {
  return passengers.filter(p => !p.droppedOff).length;
}

/** Count of picked-up-but-not-dropped-off passengers currently in the car. */
export function carriedCount(passengers: Passenger[]): number {
  return passengers.filter(p => p.pickedUp && !p.droppedOff).length;
}
