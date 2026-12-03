/**
 * AI traffic for Calle Taxi.
 *
 * Traffic cars drive along road segments at a steady speed, despawning when
 * they leave the world bounds. Pure simulation — the caller renders each car
 * with its own mesh. Colliders are AABBs in the XZ plane.
 */

import type { CarState, Vec3, Collider, RoadSegment } from './types.ts';
import { laneCenter } from './road.ts';

export interface TrafficCar {
  id: string;
  road: RoadSegment;
  lane: number;        // lane index on the road
  pos: Vec3;           // position along the road (y = 0)
  speed: number;       // m/s along the road axis
  active: boolean;
}

export interface TrafficOptions {
  count: number;
  minSpeed: number;
  maxSpeed: number;
}

/** Default traffic options. */
export const DEFAULT_TRAFFIC: TrafficOptions = Object.freeze({
  count: 12,
  minSpeed: 6,
  maxSpeed: 12,
});

const nextId = (() => {
  let n = 0;
  return () => `traffic-${n++}`;
})();

/** Spawn traffic cars distributed across the road network. */
export function spawnTraffic(
  roads: readonly RoadSegment[],
  options: TrafficOptions = DEFAULT_TRAFFIC,
): TrafficCar[] {
  const cars: TrafficCar[] = [];
  const perRoad = Math.max(1, Math.floor(options.count / roads.length));
  for (const road of roads) {
    const laneCount = road.lanes;
    for (let i = 0; i < perRoad; i++) {
      const lane = i % laneCount;
      const t = (i + 1) / (perRoad + 1); // position along road 0..1
      const along = road.start + t * (road.end - road.start);
      let x = 0, z = 0;
      if (road.axis === 'z') {
        x = along;
        z = road.fixed + laneCenter(road, lane);
      } else {
        x = road.fixed + laneCenter(road, lane);
        z = along;
      }
      const speed = options.minSpeed + Math.random() * (options.maxSpeed - options.minSpeed);
      cars.push({
        id: nextId(),
        road,
        lane,
        pos: { x, y: 0, z },
        speed,
        active: true,
      });
    }
  }
  return cars;
}

/** Step one traffic car forward along its road (pure, returns new state). */
export function stepTraffic(car: TrafficCar, dt: number): TrafficCar {
  const next: TrafficCar = { ...car, pos: { ...car.pos } };
  const dist = next.speed * dt;
  if (next.road.axis === 'z') {
    next.pos.x += dist;
    if (next.pos.x > next.road.end) next.pos.x = next.road.start;
  } else {
    next.pos.z += dist;
    if (next.pos.z > next.road.end) next.pos.z = next.road.start;
  }
  return next;
}

/** Build an AABB collider for a traffic car. */
export function trafficCollider(car: TrafficCar): Collider {
  const halfW = 1.0;
  const halfL = 1.75;
  return {
    min: { x: car.pos.x - halfW, z: car.pos.z - halfL },
    max: { x: car.pos.x + halfW, z: car.pos.z + halfL },
    kind: 'car',
    id: car.id,
  };
}
