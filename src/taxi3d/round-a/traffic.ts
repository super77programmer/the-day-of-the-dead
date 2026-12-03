/**
 * Traffic: cars that circulate around closed ring loops in the right-hand lane. Each car keeps a
 * headway gap to the car ahead on its own loop. Pure model, so it can be tested without a renderer.
 */
import {forwardOf} from './physics';
import type {Rng} from './rng';
import type {TrafficRingPoints} from './city';
import type {Vec2} from './types';

export interface TrafficRing {
  points: Vec2[];
  /** Cumulative arc length at each point. The first entry is 0. */
  offsets: number[];
  length: number;
}

export interface TrafficCar {
  id: number;
  ring: number;
  /** Distance travelled along the ring, in metres, in [0, ring.length). */
  s: number;
  speed: number;
  cruise: number;
  pos: Vec2;
  yaw: number;
  tint: number;
}

/** Gap (m) at which a car starts to pay attention to the car ahead, and the bumper-to-bumper minimum. */
const HEADWAY_RANGE = 30;
const HEADWAY_MIN = 4;
const ACCEL = 2.5;
const BRAKE = 6;
/** The follower plans to brake at 80% of BRAKE, leaving margin for the rate limit. */
const PLANNED_BRAKE = 0.8 * BRAKE;
export const TRAFFIC_TINTS = 6;

export function makeRing(source: TrafficRingPoints): TrafficRing {
  const pts = source.points;
  const offsets = [0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    offsets.push(offsets[i]! + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const length = offsets[pts.length]!;
  return {points: pts, offsets: offsets.slice(0, pts.length), length};
}

/** Position and yaw on a ring at arc length s. The yaw faces the direction of travel. */
export function pointOnRing(ring: TrafficRing, s: number): {pos: Vec2; yaw: number} {
  const n = ring.points.length;
  const d = ((s % ring.length) + ring.length) % ring.length;
  let seg = 0;
  while (seg < n - 1 && ring.offsets[seg + 1]! <= d) seg++;
  const a = ring.points[seg]!;
  const b = ring.points[(seg + 1) % n]!;
  const segLen = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const t = (d - ring.offsets[seg]!) / segLen;
  const dx = b.x - a.x, dz = b.z - a.z;
  const pos = {x: a.x + dx * t, z: a.z + dz * t};
  // forwardOf(yaw) = (-sin yaw, -cos yaw), so yaw = atan2(-dx, -dz).
  const yaw = Math.atan2(-dx, -dz);
  return {pos, yaw};
}

export function createTraffic(rings: TrafficRingPoints[], rng: Rng, count: number): TrafficCar[] {
  const built = rings.map(makeRing);
  const cars: TrafficCar[] = [];
  for (let i = 0; i < count; i++) {
    const ring = i % built.length;
    const r = built[ring]!;
    const cruise = 9 + rng.next() * 4;
    const s = rng.next() * r.length;
    const {pos, yaw} = pointOnRing(r, s);
    cars.push({id: i, ring, s, speed: cruise, cruise, pos, yaw, tint: rng.int(TRAFFIC_TINTS)});
  }
  return cars;
}

/** Advances every car by dt. Returns a new array and keeps the inputs unchanged. */
export function stepTraffic(cars: TrafficCar[], rings: TrafficRing[], dt: number): TrafficCar[] {
  if (!(dt > 0)) return cars;
  return cars.map((car) => {
    const ring = rings[car.ring]!;
    let ahead = Infinity;
    let aheadSpeed = 0;
    for (const other of cars) {
      if (other.id === car.id || other.ring !== car.ring) continue;
      const gap = (((other.s - car.s) % ring.length) + ring.length) % ring.length;
      if (gap > 0 && gap < ahead) {
        ahead = gap;
        aheadSpeed = other.speed;
      }
    }
    let target = car.cruise;
    if (ahead < HEADWAY_RANGE) {
      // Safe speed: the one from which the car can stop in the room left, plus the leader's speed.
      const room = Math.max(0, ahead - HEADWAY_MIN);
      target = Math.min(target, aheadSpeed + Math.sqrt(2 * PLANNED_BRAKE * room));
    }
    const rate = target < car.speed ? BRAKE : ACCEL;
    const speed = car.speed + Math.max(-rate * dt, Math.min(rate * dt, target - car.speed));
    const s = (((car.s + speed * dt) % ring.length) + ring.length) % ring.length;
    const {pos, yaw} = pointOnRing(ring, s);
    return {...car, s, speed, pos, yaw};
  });
}

/** Forward vector of a traffic car, for code that treats traffic like the player's car. */
export function trafficForward(car: TrafficCar): Vec2 {
  return forwardOf(car.yaw);
}
