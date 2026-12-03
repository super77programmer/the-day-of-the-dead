/**
 * CALLE TAXI — passengers and fares. Pure logic (metres, seconds).
 * No DOM, no Three.js.
 */

import { WORLD_MIN, WORLD_MAX, PASSENGER_PICKUP_RADIUS, PASSENGER_DROPOFF_RADIUS, FARE_BONUS } from './constants';
import { seededRandom } from './vec';

export interface Passenger {
  id: string;
  pickup: { x: number; z: number };
  dropoff: { x: number; z: number };
  state: 'waiting' | 'in-car' | 'delivered';
  fare: number;
}

export function createPassengers(count = 6, seed = 3): Passenger[] {
  const rng = seededRandom(seed);
  const pick = (n: number): number => Math.floor(rng() * n);
  const passengers: Passenger[] = [];
  for (let i = 0; i < count; i++) {
    const px = WORLD_MIN + pick(600);
    const pz = WORLD_MIN + pick(600);
    let dx = WORLD_MIN + pick(600);
    let dz = WORLD_MIN + pick(600);
    while (Math.abs(dx - px) < 40 && Math.abs(dz - pz) < 40) {
      dx = WORLD_MIN + pick(600);
      dz = WORLD_MIN + pick(600);
    }
    passengers.push({
      id: `psg-${i}`,
      pickup: { x: px, z: pz },
      dropoff: { x: dx, z: dz },
      state: 'waiting',
      fare: 40 + pick(60),
    });
  }
  return passengers;
}

export function tryPickup(
  taxiPos: { x: number; z: number },
  passengers: Passenger[]
): Passenger | null {
  const r = PASSENGER_PICKUP_RADIUS;
  for (const p of passengers) {
    if (p.state !== 'waiting') continue;
    const dx = taxiPos.x - p.pickup.x;
    const dz = taxiPos.z - p.pickup.z;
    if (dx * dx + dz * dz <= r * r) {
      p.state = 'in-car';
      return p;
    }
  }
  return null;
}

export function tryDropoff(
  taxiPos: { x: number; z: number },
  passenger: Passenger
): boolean {
  if (passenger.state !== 'in-car') return false;
  const r = PASSENGER_DROPOFF_RADIUS;
  const dx = taxiPos.x - passenger.dropoff.x;
  const dz = taxiPos.z - passenger.dropoff.z;
  const ok = dx * dx + dz * dz <= r * r;
  if (ok) passenger.state = 'delivered';
  return ok;
}

export function totalFares(passengers: readonly Passenger[]): number {
  let total = 0;
  for (const p of passengers) {
    if (p.state === 'delivered') total += p.fare;
  }
  return total;
}

export function deliveredCount(passengers: readonly Passenger[]): number {
  let n = 0;
  for (const p of passengers) {
    if (p.state === 'delivered') n += 1;
  }
  return n;
}
