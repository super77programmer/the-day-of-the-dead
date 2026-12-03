/**
 * The town grid: roads, building footprints, plazas, passenger kerbs, speed-camera spots and the
 * traffic rings. Pure data, generated from one seed, so the same city comes back every time.
 */
import {
  AVENUE_HALF, ROAD_CENTRES, SIDEWALK, STREET_HALF, TRAFFIC_LANE_OFFSET, WORLD_HALF,
  SPEED_LIMIT_AVENUE, SPEED_LIMIT_STREET,
} from './constants';
import {createRng, type Rng} from './rng';
import type {Box2, Surface, Vec2} from './types';

export interface Road {
  /** 'ns' runs along Z at x = at; 'ew' runs along X at z = at. */
  axis: 'ns' | 'ew';
  at: number;
  half: number;
  avenue: boolean;
}

export interface Building {
  box: Box2;
  height: number;
  /** Index into the building palette. */
  tint: number;
}

export interface CameraSpot {
  pos: Vec2;
  limit: number;
}

export interface TrafficRingPoints {
  points: Vec2[];
}

export interface World {
  seed: number;
  roads: Road[];
  buildings: Building[];
  plazas: Box2[];
  /** Passenger kerb points: sidewalk corners at intersections. */
  stops: Vec2[];
  cameraSpots: CameraSpot[];
  /** Closed traffic loops, each already offset into the right-hand lane. */
  rings: TrafficRingPoints[];
}

const LOT_TARGET = 36;
const LOT_GAP = 1.5;
const PLAZA_CHANCE = 0.12;
const STOP_COUNT = 10;
export const DEFAULT_WORLD_SEED = 2026;

export function roadHalfFor(centre: number): number {
  return centre === 0 ? AVENUE_HALF : STREET_HALF;
}

function makeRoads(): Road[] {
  const roads: Road[] = [];
  for (const c of ROAD_CENTRES) {
    roads.push({axis: 'ns', at: c, half: roadHalfFor(c), avenue: c === 0});
    roads.push({axis: 'ew', at: c, half: roadHalfFor(c), avenue: c === 0});
  }
  return roads;
}

/** Free intervals along one axis between road edges, from one world edge to the other. */
export function gapsBetween(roads: Road[], axis: 'ns' | 'ew'): Array<[number, number]> {
  const edges = roads
    .filter((r) => r.axis === axis)
    .map((r): [number, number] => [r.at - r.half, r.at + r.half])
    .sort((a, b) => a[0] - b[0]);
  const gaps: Array<[number, number]> = [];
  let prev = -WORLD_HALF;
  for (const [lo, hi] of edges) {
    if (lo > prev) gaps.push([prev, lo]);
    prev = Math.max(prev, hi);
  }
  if (prev < WORLD_HALF) gaps.push([prev, WORLD_HALF]);
  return gaps;
}

function makeBuildings(roads: Road[], rng: Rng): {buildings: Building[]; plazas: Box2[]} {
  const buildings: Building[] = [];
  const plazas: Box2[] = [];
  for (const [x0, x1] of gapsBetween(roads, 'ns')) {
    for (const [z0, z1] of gapsBetween(roads, 'ew')) {
      const bx0 = x0 + SIDEWALK, bx1 = x1 - SIDEWALK, bz0 = z0 + SIDEWALK, bz1 = z1 - SIDEWALK;
      if (bx1 - bx0 < 8 || bz1 - bz0 < 8) continue;
      const nx = Math.max(1, Math.round((bx1 - bx0) / LOT_TARGET));
      const nz = Math.max(1, Math.round((bz1 - bz0) / LOT_TARGET));
      const cw = (bx1 - bx0) / nx, ch = (bz1 - bz0) / nz;
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < nz; j++) {
          const box: Box2 = {
            min: {x: bx0 + i * cw + LOT_GAP, z: bz0 + j * ch + LOT_GAP},
            max: {x: bx0 + (i + 1) * cw - LOT_GAP, z: bz0 + (j + 1) * ch - LOT_GAP},
          };
          if (rng.next() < PLAZA_CHANCE) {
            plazas.push(box);
          } else {
            buildings.push({box, height: 8 + rng.next() * 22, tint: rng.int(5)});
          }
        }
      }
    }
  }
  return {buildings, plazas};
}

function makeStops(roads: Road[], rng: Rng): Vec2[] {
  const candidates: Vec2[] = [];
  const ns = roads.filter((r) => r.axis === 'ns');
  const ew = roads.filter((r) => r.axis === 'ew');
  for (const a of ns) {
    for (const b of ew) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          candidates.push({
            x: a.at + sx * (a.half + SIDEWALK / 2),
            z: b.at + sz * (b.half + SIDEWALK / 2),
          });
        }
      }
    }
  }
  // Fisher-Yates with the seeded rng, then keep the first STOP_COUNT.
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [candidates[i], candidates[j]] = [candidates[j]!, candidates[i]!];
  }
  return candidates.slice(0, STOP_COUNT);
}

/** Speed cameras sit on the roads. Avenues are 50 km/h; the streets are school-zone 30 km/h. */
function makeCameraSpots(): CameraSpot[] {
  return [
    {pos: {x: 0, z: -180}, limit: SPEED_LIMIT_AVENUE},
    {pos: {x: 0, z: 180}, limit: SPEED_LIMIT_AVENUE},
    {pos: {x: -180, z: 0}, limit: SPEED_LIMIT_AVENUE},
    {pos: {x: 180, z: 0}, limit: SPEED_LIMIT_AVENUE},
    {pos: {x: -120, z: 60}, limit: SPEED_LIMIT_STREET},
    {pos: {x: 120, z: -60}, limit: SPEED_LIMIT_STREET},
  ];
}

/**
 * Traffic rings run around the two ring streets (|x| = |z| = 120 and 240).
 * Each ring is the road rectangle pulled in by one traffic-lane offset, driven counter-clockwise
 * (right-hand traffic), so every lane sits on the right of its own direction of travel.
 */
export function makeRings(): TrafficRingPoints[] {
  return [laneRing(ROAD_CENTRES[1]), laneRing(ROAD_CENTRES[4])];
}

/** Lane rectangle for the ring street at |centre| = roadHalf (the sign of the centre is irrelevant). */
function laneRing(roadCentre: number): TrafficRingPoints {
  const h = Math.abs(roadCentre) - TRAFFIC_LANE_OFFSET;
  return {points: [{x: -h, z: -h}, {x: h, z: -h}, {x: h, z: h}, {x: -h, z: h}]};
}

export function createWorld(seed: number = DEFAULT_WORLD_SEED): World {
  const rng = createRng(seed);
  const roads = makeRoads();
  const {buildings, plazas} = makeBuildings(roads, rng);
  return {
    seed,
    roads,
    buildings,
    plazas,
    stops: makeStops(roads, rng),
    cameraSpots: makeCameraSpots(),
    rings: makeRings(),
  };
}

/** True when the point lies on the paved carriageway of any road. */
export function isOnRoad(world: World, x: number, z: number): boolean {
  return world.roads.some((r) => (r.axis === 'ns' ? Math.abs(x - r.at) <= r.half : Math.abs(z - r.at) <= r.half));
}

export function surfaceAt(world: World, x: number, z: number): Surface {
  return isOnRoad(world, x, z) ? 'road' : 'verge';
}

/** Solid footprints the car and traffic cannot pass through. */
export function colliderBoxes(world: World): Box2[] {
  return world.buildings.map((b) => b.box);
}

