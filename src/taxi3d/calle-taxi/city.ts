/**
 * CALLE TAXI — procedural city description. Pure data (metres).
 * No DOM, no Three.js. The view layer turns these into meshes.
 *
 * Day of the Dead theme (Calle Taxi, Mexico): pastel façades, marigold
 * garlands and papel picado flags, all authored here as original data.
 */

import {
  LANE_WIDTH,
  ROAD_SPACING,
  WORLD_HALF,
  WORLD_MIN,
  WORLD_MAX,
  CITY_PALETTE,
} from './constants';
import { seededRandom } from './vec';

export interface Building {
  id: string;
  kind: 'apartment' | 'shop' | 'taqueria' | 'ofrenda';
  pos: { x: number; y: number; z: number };
  size: { x: number; y: number; z: number };
  color: number;
  hasMarigold: boolean;
  hasPapelPicado: boolean;
}

export function buildCity(seed = 0): Building[] {
  const rng = seededRandom(seed);
  const pick = (n: number): number => Math.floor(rng() * n);
  const buildings: Building[] = [];
  let id = 0;

  // One block of buildings sits between each pair of grid roads.
  const step = ROAD_SPACING;
  for (let z = WORLD_MIN + step; z < WORLD_MAX; z += step) {
    for (let x = WORLD_MIN + step; x < WORLD_MAX; x += step) {
      const bx = x + step / 2;
      const bz = z + step / 2;
      const count = 1 + pick(3);
      for (let c = 0; c < count; c++) {
        const px = bx + (pick(40) - 20);
        const pz = bz + (pick(40) - 20);
        const w = 6 + pick(14);
        const d = 6 + pick(14);
        const h = 8 + pick(22);
        const KINDS = ['apartment', 'shop', 'taqueria', 'ofrenda'] as const;
        const kind = KINDS[pick(4)];
        const color = CITY_PALETTE[pick(CITY_PALETTE.length)];
        buildings.push({
          id: `bld-${++id}`,
          kind,
          pos: { x: px, y: h / 2, z: pz },
          size: { x: w, y: h, z: d },
          color,
          hasMarigold: pick(3) === 0,
          hasPapelPicado: pick(4) === 0,
        });
      }
    }
  }
  return buildings;
}

export function buildingBounds(b: Building): {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
} {
  return {
    minX: b.pos.x - b.size.x / 2,
    maxX: b.pos.x + b.size.x / 2,
    minZ: b.pos.z - b.size.z / 2,
    maxZ: b.pos.z + b.size.z / 2,
  };
}
