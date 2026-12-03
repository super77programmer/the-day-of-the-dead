/**
 * Road network for Calle Taxi.
 *
 * World is 600 x 600 m centered at the origin (x, z in [-300, 300]). Road lanes
 * are 4 m wide. Roads are axis-aligned segments arranged as a grid so the player
 * can drive a continuous route through the city. Each road segment carries its
 * own colliders so traffic and passengers can snap to lanes.
 */

import { LANE_WIDTH, WORLD_HALF } from './types.ts';
import type { Collider, RoadSegment } from './types.ts';
import { makeCollider } from './collider.ts';

/** Spacing between parallel grid roads, in metres. */
export const ROAD_SPACING = 60;

/** Default width of a road (two 4 m lanes). */
export const ROAD_WIDTH = 2 * LANE_WIDTH;

/**
 * Build a grid of axis-aligned road segments covering the world.
 *
 * Roads run along X at fixed Z positions and along Z at fixed X positions,
 * spaced every ROAD_SPACING metres. The centre crossroads at x=0/z=0 is shared.
 */
export function buildRoadNetwork(): RoadSegment[] {
  const roads: RoadSegment[] = [];
  const positions = [];
  for (let p = -WORLD_HALF + ROAD_SPACING; p < WORLD_HALF; p += ROAD_SPACING) {
    positions.push(p);
  }

  // Roads running along the X axis (fixed Z).
  for (const z of positions) {
    roads.push({
      axis: 'z',
      fixed: z,
      start: -WORLD_HALF,
      end: WORLD_HALF,
      width: ROAD_WIDTH,
      lanes: 2,
    });
  }
  // Roads running along the Z axis (fixed X).
  for (const x of positions) {
    roads.push({
      axis: 'x',
      fixed: x,
      start: -WORLD_HALF,
      end: WORLD_HALF,
      width: ROAD_WIDTH,
      lanes: 2,
    });
  }
  return roads;
}

/** The centre lane position for a given lane index on a road segment. */
export function laneCenter(road: RoadSegment, laneIndex: number): number {
  const halfW = road.width / 2;
  // Lane centres are offset from the road centreline by LANE_WIDTH steps.
  const offset = (laneIndex - (road.lanes - 1) / 2) * LANE_WIDTH;
  return offset;
}

/**
 * Build AABB colliders for every road segment (used for road-presence queries
 * and off-road detection). Each road collider is a thin horizontal box.
 */
export function roadColliders(roads: readonly RoadSegment[]): Collider[] {
  const colliders: Collider[] = [];
  roads.forEach((road, i) => {
    const halfW = road.width / 2;
    if (road.axis === 'z') {
      // Road runs along X at fixed Z.
      colliders.push(
        makeCollider(
          -WORLD_HALF, road.fixed - halfW,
          WORLD_HALF, road.fixed + halfW,
          'road',
          `road-z-${i}`,
        ),
      );
    } else {
      // Road runs along Z at fixed X.
      colliders.push(
        makeCollider(
          road.fixed - halfW, -WORLD_HALF,
          road.fixed + halfW, WORLD_HALF,
          'road',
          `road-x-${i}`,
        ),
      );
    }
  });
  return colliders;
}

/** Test whether a world position is on any road segment. */
export function isOnRoad(roads: readonly RoadSegment[], x: number, z: number): boolean {
  for (const road of roads) {
    if (road.axis === 'z') {
      if (Math.abs(z - road.fixed) <= road.width / 2 && x >= -WORLD_HALF && x <= WORLD_HALF) {
        return true;
      }
    } else {
      if (Math.abs(x - road.fixed) <= road.width / 2 && z >= -WORLD_HALF && z <= WORLD_HALF) {
        return true;
      }
    }
  }
  return false;
}

/** Snap a position to the nearest road lane centreline. */
export function snapToRoad(
  roads: readonly RoadSegment[],
  x: number,
  z: number,
): { x: number; z: number; road: RoadSegment; lane: number } | null {
  let best: { x: number; z: number; road: RoadSegment; lane: number; dist: number } | null =
    null;
  for (const road of roads) {
    if (road.axis === 'z') {
      if (Math.abs(z - road.fixed) <= road.width / 2) {
        const dist = Math.abs(z - road.fixed);
        for (let lane = 0; lane < road.lanes; lane++) {
          const lz = road.fixed + laneCenter(road, lane);
          const d = Math.hypot(x - x, z - lz);
          if (d < (best?.dist ?? Infinity)) {
            best = { x, z: lz, road, lane, dist: d };
          }
        }
      }
    } else {
      if (Math.abs(x - road.fixed) <= road.width / 2) {
        const dist = Math.abs(x - road.fixed);
        for (let lane = 0; lane < road.lanes; lane++) {
          const lx = road.fixed + laneCenter(road, lane);
          const d = Math.hypot(x - lx, z - z);
          if (d < (best?.dist ?? Infinity)) {
            best = { x: lx, z, road, lane, dist: d };
          }
        }
      }
    }
  }
  if (!best) return null;
  const { dist, ...rest } = best;
  return rest;
}
