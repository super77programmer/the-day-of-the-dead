/**
 * Procedural Day of the Dead city for Calle Taxi.
 *
 * Builds a 600 x 600 m city of low-poly building blocks around the road grid.
 * Buildings are simple boxes of varying heights with marigold/calavera colours,
 * merged per colour batch for draw-call efficiency. No external assets.
 */

import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WORLD_HALF } from './types.ts';
import type { RoadSegment, Collider } from './types.ts';
import { buildRoadNetwork, ROAD_SPACING } from './road.ts';
import { makeCollider } from './collider.ts';

/** Day of the Dead building palette. */
export const BUILDING_COLOURS = Object.freeze([
  '#fbf2e2', // sugar-skull cream
  '#f29821', // marigold orange
  '#e83c78', // papel picado pink
  '#46b5a4', // papel teal
  '#a34e34', // ofrenda terra
  '#291d29', // skeleton dark
] as const);

/** City generation options. */
export interface CityOptions {
  seed?: number;
  minHeight: number;
  maxHeight: number;
  buildingSize: number;
  streetMargin: number;
}

/** Default city options. */
export const DEFAULT_CITY: CityOptions = Object.freeze({
  seed: 7,
  minHeight: 4,
  maxHeight: 24,
  buildingSize: 14,
  streetMargin: 6,
});

const rngSeed = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s >>> 0) / 4294967296;
  };
};

/** Build the city: returns meshes (one per building colour batch) and colliders. */
export function buildCity(
  roads: readonly RoadSegment[],
  options: CityOptions = DEFAULT_CITY,
): { meshes: T.Mesh[]; colliders: Collider[] } {
  const { seed = 7, minHeight = 4, maxHeight = 24, buildingSize = 14, streetMargin = 6 } = options;
  const rng = rngSeed(seed);

  // Group building geometry by colour for batched drawing.
  const byColour = new Map<string, T.BufferGeometry[]>();
  const colliders: Collider[] = [];

  const half = WORLD_HALF - buildingSize;
  const step = buildingSize + streetMargin;

  for (let x = -half; x <= half; x += step) {
    for (let z = -half; z <= half; z += step) {
      // Skip any cell that intersects a road.
      let onRoad = false;
      for (const road of roads) {
        const halfW = road.width / 2;
        if (road.axis === 'z') {
          if (Math.abs(z - road.fixed) <= halfW / 2 + buildingSize / 2 &&
              x >= road.start - buildingSize && x <= road.end + buildingSize) {
            onRoad = true;
            break;
          }
        } else {
          if (Math.abs(x - road.fixed) <= halfW / 2 + buildingSize / 2 &&
              z >= road.start - buildingSize && z <= road.end + buildingSize) {
            onRoad = true;
            break;
          }
        }
      }
      if (onRoad) continue;

      const height = minHeight + rng() * (maxHeight - minHeight);
      const colour = BUILDING_COLOURS[Math.floor(rng() * BUILDING_COLOURS.length)];
      const bx = x + (rng() - 0.5) * 4;
      const bz = z + (rng() - 0.5) * 4;

      const geo = new T.BoxGeometry(buildingSize * 0.85, height, buildingSize * 0.85);
      // Vertex-colour the whole building its batch colour.
      const n = geo.attributes.position.count;
      const colours = new Float32Array(n * 3);
      const c = new T.Color(colour);
      for (let i = 0; i < n; i++) {
        colours[i * 3] = c.r;
        colours[i * 3 + 1] = c.g;
        colours[i * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new T.BufferAttribute(colours, 3));

      const bucket = byColour.get(colour) ?? [];
      bucket.push(geo);
      byColour.set(colour, bucket);

      colliders.push(
        makeCollider(
          bx - buildingSize * 0.45, bz - buildingSize * 0.45,
          bx + buildingSize * 0.45, bz + buildingSize * 0.45,
          'building',
        ),
      );
    }
  }

  const meshes: T.Mesh[] = [];
  const materialCache = new Map<string, T.MeshStandardMaterial>();
  for (const [colour, geos] of byColour) {
    let mat = materialCache.get(colour);
    if (!mat) {
      mat = new T.MeshStandardMaterial({
        color: colour,
        roughness: 0.85,
        metalness: 0.05,
        vertexColors: true,
      });
      mat.name = `Building · ${colour}`;
      materialCache.set(colour, mat);
    }
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    merged.deleteAttribute('uv');
    merged.computeVertexNormals();
    const mesh = new T.Mesh(merged, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = `BuildingBatch · ${colour}`;
    meshes.push(mesh);
  }

  return { meshes, colliders };
}
