/**
 * Procedural, low-poly 3D car models for Calle Taxi.
 *
 * All meshes are built from Three.js primitives (BoxGeometry, CylinderGeometry,
 * ConeGeometry) and merged into single vertex-coloured BufferGeometries so each
 * car draws in one draw call. No external assets are used. Colours are driven by
 * the Day of the Dead palette (marigold orange, calavera pink, ofrenda terra,
 * papel picado, skeleton dark).
 */

import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface CarPaint {
  body: string;
  roof: string;
  trim: string;
  wheel: string;
  glass: string;
}

/** Day of the Dead paint schemes for the taxi fleet. */
export const PAINTS: Record<string, CarPaint> = Object.freeze({
  marigold: {
    body: '#f29821',   // cempasúchil orange
    roof: '#ffc852',
    trim: '#bf4f68',
    wheel: '#16181c',
    glass: '#16181c',
  },
  calavera: {
    body: '#fbf2e2',   // sugar-skull cream
    roof: '#fff0cc',
    trim: '#e83c78',
    wheel: '#8d929b',
    glass: '#16181c',
  },
  papel: {
    body: '#e83c78',   // papel picado pink
    roof: '#f29821',
    trim: '#46b5a4',
    wheel: '#16181c',
    glass: '#16181c',
  },
  ofrenda: {
    body: '#a34e34',   // terra cotta
    roof: '#bf4f68',
    trim: '#8d929b',
    wheel: '#16181c',
    glass: '#16181c',
  },
  skeleton: {
    body: '#291d29',   // skeleton dark
    roof: '#1e2024',
    trim: '#f0bd63',
    wheel: '#8d929b',
    glass: '#16181c',
  },
} as const);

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

/** Build one merged, vertex-coloured low-poly car body geometry. One draw call. */
export function carBodyGeometry(): T.BufferGeometry {
  const box = new T.BoxGeometry(1, 1, 1);
  const cyl = new T.CylinderGeometry(1, 1, 1, 10);

  const parts: T.BufferGeometry[] = [];
  // Chassis body.
  parts.push(tint(box.clone(), '#ffffff'));
  parts[0].scale(1.8, 0.6, 3.6);
  parts[0].translate(0, 0.5, 0);
  // Roof / cabin.
  parts.push(tint(box.clone(), '#ffffff'));
  parts[1].scale(1.2, 0.5, 1.8);
  parts[1].translate(0, 0.95, 0);
  // Trim stripe.
  parts.push(tint(box.clone(), '#ffffff'));
  parts[2].scale(1.82, 0.06, 3.62);
  parts[2].translate(0, 0.82, 0);
  // Windows (two panes).
  for (const sx of [-0.78, 0.78]) {
    const g = tint(box.clone(), '#ffffff');
    g.scale(0.04, 0.42, 1.3);
    g.translate(sx, 0.95, 0);
    parts.push(g);
  }
  // Wheels (four cylinders, rotated to roll about Y).
  for (const [wx, wy, wz] of [
    [-0.95, 0.45, 1.3],
    [0.95, 0.45, 1.3],
    [-0.95, 0.45, -1.3],
    [0.95, 0.45, -1.3],
  ]) {
    const g = tint(cyl.clone(), '#ffffff');
    g.rotateZ(Math.PI / 2);   // cylinder height axis -> axle direction (left/right)
    g.scale(0.34, 0.5, 0.34); // radius, width(axle), radius
    g.translate(wx, wy, wz);
    parts.push(g);
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('car body geometry merge failed');
  merged.deleteAttribute('uv');
  return merged;
}

/** Create a car mesh group from a geometry and paint scheme. One draw call per paint. */
export function createCarMesh(paint: CarPaint): T.Mesh {
  const geometry = carBodyGeometry();
  const material = new T.MeshStandardMaterial({
    color: paint.body,
    roughness: 0.7,
    metalness: 0.15,
    vertexColors: true,
  });
  material.name = `Calle Taxi body · ${paint.body}`;
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'TaxiCar';
  // Store paint on userData so the renderer can re-tint or swap materials later.
  mesh.userData.paint = paint;
  return mesh;
}

/** Create a glowing roof "TAXI" sign mesh. */
export function createTaxiSign(): T.Mesh {
  const sign = new T.Mesh(
    new T.BoxGeometry(0.9, 0.18, 0.5),
    new T.MeshBasicMaterial({ color: '#ffd966', toneMapped: false }),
  );
  sign.position.set(0, 1.35, 0);
  sign.name = 'TaxiSign';
  return sign;
}
