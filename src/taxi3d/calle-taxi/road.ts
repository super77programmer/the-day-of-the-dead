/**
 * CALLE TAXI — road network. Pure geometry (metres).
 * No DOM, no Three.js.
 *
 * A grid of 4-metre-wide lanes centred on the 600 x 600 m world. Roads run
 * along X and Z at fixed centre-lines spaced ROAD_SPACING apart.
 */

import {
  LANE_WIDTH,
  LANE_HALF,
  ROAD_SPACING,
  WORLD_HALF,
  WORLD_MIN,
  WORLD_MAX,
  WORLD_SIZE,
} from './constants';
import { clamp } from './vec';

export interface Road {
  axis: 'x' | 'z';      // the axis the road runs along
  fixed: number;        // the fixed coordinate (centre-line)
  min: number;
  max: number;
  width: number;
}

export interface LanePoint {
  road: Road;
  /** Distance along the road's axis from the world min corner. */
  along: number;
  /** Closest point on the centre-line to the query position. */
  point: { x: number; z: number };
  /** Distance from the query position to the centre-line. */
  offset: number;
}

export function buildRoads(): Road[] {
  const roads: Road[] = [];
  const count = Math.floor(WORLD_SIZE / ROAD_SPACING) + 1;
  for (let i = 0; i < count; i++) {
    const fixed = WORLD_MIN + i * ROAD_SPACING;
    // Road running along X at this Z.
    roads.push({ axis: 'z', fixed, min: WORLD_MIN, max: WORLD_MAX, width: LANE_WIDTH });
    // Road running along Z at this X.
    roads.push({ axis: 'x', fixed, min: WORLD_MIN, max: WORLD_MAX, width: LANE_WIDTH });
  }
  return roads;
}

export function nearestLanePoint(
  pos: { x: number; z: number },
  roads: Road[]
): LanePoint | null {
  let best: LanePoint | null = null;
  let bestOffset = Infinity;
  for (const road of roads) {
    const along =
      road.axis === 'z' ? clamp(pos.x, road.min, road.max) : clamp(pos.z, road.min, road.max);
    const point =
      road.axis === 'z' ? { x: along, z: road.fixed } : { x: road.fixed, z: along };
    const offset =
      road.axis === 'z' ? Math.abs(pos.z - road.fixed) : Math.abs(pos.x - road.fixed);
    if (offset < bestOffset) {
      bestOffset = offset;
      best = { road, along, point, offset };
    }
  }
  return best;
}

export function snapToRoad(
  pos: { x: number; z: number },
  roads: Road[]
): { x: number; z: number } | null {
  const lane = nearestLanePoint(pos, roads);
  return lane ? lane.point : null;
}

export function isOnRoad(
  pos: { x: number; z: number },
  roads: Road[],
  tolerance: number = LANE_HALF + 1
): boolean {
  const lane = nearestLanePoint(pos, roads);
  return lane !== null && lane.offset <= tolerance;
}
