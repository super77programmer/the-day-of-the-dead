import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Procedural, low-poly wheel geometry: one merged, vertex-coloured mesh of a
 * black tire, a silver rim and a paintable hubcap. All three parts are
 * concentric cylinders standing on Y, so a consumer mounts a wheel by placing
 * it at a wheel offset, rotating it 90° about Z (so its local Y becomes the
 * car axle) and spinning it about its local Y.
 *
 * Mounting convention (car faces +Z, Y up):
 *   wheel.position.set(x, y, z);
 *   wheel.rotation.z = side < 0 ? -Math.PI / 2 : Math.PI / 2;
 *   // each frame: wheel.rotation.y += spin;
 *
 * Triangle budget: roughly 60 triangles per wheel at 12 radial segments.
 */

const tireGeo = new T.CylinderGeometry(1, 1, 1, 12, 1);
const rimGeo = new T.CylinderGeometry(0.62, 0.62, 0.85, 12, 1);
const hubGeo = new T.CylinderGeometry(0.32, 0.32, 0.5, 12, 1);

function scaled(geo: T.BufferGeometry, sx: number, sy: number, sz: number): T.BufferGeometry {
  const g = geo.clone();
  g.scale(sx, sy, sz);
  return g;
}

function tint(g: T.BufferGeometry, color: string): T.BufferGeometry {
  const c = new T.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new T.BufferAttribute(arr, 3));
  return g;
}

export interface WheelSpec {
  radius?: number;
  width?: number;
  radialSegments?: number;
}

/** Build one procedural wheel geometry (tire + rim + hubcap), vertex coloured. */
export function wheelGeometry(spec: WheelSpec = {}): T.BufferGeometry {
  const {radius = 0.3, width = 0.17, radialSegments = 12} = spec;
  const parts = [
    tint(scaled(tireGeo, radius, width / 2, radius), '#16181c'),        // tire
    tint(scaled(rimGeo, radius * 0.62, width * 0.42, radius * 0.62), '#8d929b'), // rim
    tint(scaled(hubGeo, radius * 0.32, width * 0.25, radius * 0.32), '#e8e4d8'), // hubcap
  ];
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('wheel geometry did not merge');
  merged.deleteAttribute('uv');
  return merged;
}
