/**
 * Road tile template for taxi maps.
 *
 * `buildRoadTileGeometry` bakes ONE merged, vertex-coloured geometry per map:
 * the asphalt carriageway, both kerbs and the lane dashes between lanes. A
 * renderer draws the whole road network with a single InstancedMesh of this
 * geometry — one instance per tile along each edge centreline — so every map
 * costs a single draw call regardless of its length. No textures, no point
 * lights and no shadow casters.
 *
 * The tile is authored flat along local +Z so `edgeMatrices` can aim each
 * instance at the next point of the centreline, following grades and bridge
 * arches without any per-vertex animation.
 */

import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {
  edgeLength,
  laneX,
  pointAlong,
  resampleCenterline,
  tangentAlong,
  type Vec3,
} from './types';

export {edgeLength, laneX, pointAlong, resampleCenterline, tangentAlong};
export type {Vec3} from './types';

export interface RoadTileOptions {
  width: number;
  lanes: number;
  tileLength: number;
}

/** Approximate triangle count of one merged tile instance (lanes = 3 -> ~52). */
export function tileTriangleCount({width, lanes, tileLength}: RoadTileOptions): number {
  // One merged tile: asphalt box 12 + two kerb boxes 24 + lane dashes. Each
  // dash is a full box (12 triangles), ~tileLength/5.4 per lane boundary.
  const dashesPerBoundary = Math.max(1, Math.ceil(tileLength / 5.4));
  return 12 + 24 + (lanes - 1) * dashesPerBoundary * 12;
}

/**
 * Merged road tile geometry. Local space: x across the road, y up, z along
 * the road from -tileLength/2 to +tileLength/2. Colours:
 *   asphalt #2a2835, kerb #e83c78 marigold, lane dashes #ffcf48.
 */
export function buildRoadTileGeometry(options: RoadTileOptions): T.BufferGeometry {
  const {width, lanes, tileLength} = options;
  const parts: T.BufferGeometry[] = [];

  const colour = (geometry: T.BufferGeometry, hex: number): T.BufferGeometry => {
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const c = new T.Color(hex);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    return geometry;
  };

  // Asphalt carriageway.
  parts.push(colour(new T.BoxGeometry(width, 0.1, tileLength).translate(0, 0.05, 0), 0x2a2835));

  // Kerbs at each side of the carriageway.
  const kerbX = width / 2 - 0.11;
  for (const side of [-1, 1]) {
    parts.push(colour(new T.BoxGeometry(0.22, 0.14, tileLength).translate(side * kerbX, 0.12, 0), 0xe83c78));
  }

  // Lane dashes between lanes, spaced along the tile.
  const laneStep = width / lanes;
  for (let li = 1; li < lanes; li++) {
    const x = laneX(li - 1, lanes, width) + laneStep / 2;
    for (let dz = -tileLength / 2 + 1.8; dz < tileLength / 2; dz += 5.4) {
      const dashLen = Math.min(3.6, tileLength / 2 - dz);
      parts.push(colour(new T.BoxGeometry(0.14, 0.02, dashLen).translate(x, 0.07, dz), 0xffcf48));
    }
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((part) => part.dispose());
  if (!merged) throw new Error('road tile geometry did not merge');
  merged.computeVertexNormals();
  merged.deleteAttribute('uv');
  return merged;
}

/** Material for the merged tile geometry: one material, vertex colours. */
export function roadTileMaterial(): T.MeshStandardMaterial {
  return new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    color: '#ffffff',
  });
}

/** Marker material for spawn points (green, available taxi). */
export function spawnMarkerMaterial(): T.MeshBasicMaterial {
  return new T.MeshBasicMaterial({color: '#2ecc71'});
}

/** Marker material for passenger stops (marigold). */
export function stopMarkerMaterial(): T.MeshBasicMaterial {
  return new T.MeshBasicMaterial({color: '#f29821'});
}

/**
 * One model matrix per tile along an edge centreline. Tiles start at 0 and
 * step by `tileLength`; the last tile is scaled down if the edge is not a
 * whole number of tiles. Each instance follows the centreline tangent so
 * grades and the marigold bridge arch come for free.
 */
export function edgeMatrices(centerline: Vec3[], tileLength: number): T.Matrix4[] {
  const length = edgeLength(centerline);
  const count = Math.max(1, Math.ceil(length / tileLength));
  const matrices: T.Matrix4[] = [];
  const up = new T.Vector3(0, 1, 0);
  const localForward = new T.Vector3(0, 0, 1);
  for (let i = 0; i < count; i++) {
    const start = Math.min(i * tileLength, length);
    const segmentEnd = Math.min(start + tileLength, length);
    const segmentLength = segmentEnd - start;
    const position = pointAlong(centerline, start);
    const target = pointAlong(centerline, segmentEnd);
    const direction = new T.Vector3(target[0] - position[0], target[1] - position[1], target[2] - position[2]);
    let quaternion = new T.Quaternion().setFromUnitVectors(localForward, direction);
    if (direction.dot(localForward) < -0.9999) {
      // 180-degree turnaround: flip around the up axis instead.
      quaternion = new T.Quaternion().setFromAxisAngle(up, Math.PI);
    }
    const matrix = new T.Matrix4().compose(
      new T.Vector3(position[0], position[1], position[2]),
      quaternion,
      new T.Vector3(1, 1, segmentLength / tileLength),
    );
    matrices.push(matrix);
  }
  return matrices;
}

/** Model matrix for a spawn point or stop marker at an edge position and lane. */
export function markerMatrix(
  centerline: Vec3[],
  distance: number,
  lane: number,
  lanes: number,
  width: number,
  headingYaw?: number,
): T.Matrix4 {
  const position = pointAlong(centerline, distance);
  const tangent = tangentAlong(centerline, distance);
  // Local forward is local +Z, rotated around Y gives (sin yaw, 0, cos yaw).
  const yaw = headingYaw ?? Math.atan2(tangent[0], tangent[2]);
  const quaternion = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw);
  return new T.Matrix4().compose(
    new T.Vector3(position[0] + laneX(lane, lanes, width), position[1] + 0.55, position[2]),
    quaternion,
    new T.Vector3(1, 1, 1),
  );
}
