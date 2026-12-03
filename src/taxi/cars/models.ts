import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {wheelGeometry} from './wheels.ts';

export interface CarPart {
  name: string;
  /** Start index (inclusive) into the merged geometry's index buffer. */
  start: number;
  /** Number of indices belonging to this part. */
  count: number;
}

export interface CarModel {
  id: string;
  name: string;
  /** Merged, vertex-coloured low-poly body geometry. One draw call per car type. */
  geometry: T.BufferGeometry;
  /** Damage-ready parts: named index ranges into `geometry` (hood, trunk, doors, …). */
  parts: Record<string, CarPart>;
  /** Default procedural paint colour (hex string). */
  paint: string;
  /** Shared procedural wheel geometry (one per car instance, rotated into place). */
  wheels: T.BufferGeometry;
  /** Wheel mount positions [x, y, z] in car-local space (car faces +Z, Y up). */
  wheelOffsets: [number, number, number][];
  /** Approximate triangle count of the merged body geometry. */
  triangles: number;
}

const boxGeo = new T.BoxGeometry(1, 1, 1);
const cylGeo = new T.CylinderGeometry(1, 1, 1, 8);

function indexed(geo: T.BufferGeometry): T.BufferGeometry {
  if (geo.index) return geo;
  const count = geo.attributes.position.count;
  const arr = count > 65535 ? new Uint32Array(count) : new Uint16Array(count);
  for (let i = 0; i < count; i++) arr[i] = i;
  geo.setIndex(new T.BufferAttribute(arr, 1));
  return geo;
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

type PartSpec = {
  color: string;
  x?: number; y?: number; z?: number;
  sx?: number; sy?: number; sz?: number;
  rx?: number; ry?: number; rz?: number;
  name?: string;
  geo?: T.BufferGeometry;
};

/** Merge a list of transformed, tinted unit primitives into one body geometry. */
function buildBody(paint: string, specs: PartSpec[]): {geometry: T.BufferGeometry; parts: Record<string, CarPart>} {
  const parts: T.BufferGeometry[] = [];
  const ranges: Record<string, {start: number; count: number}> = {};
  let cursor = 0;
  for (const s of specs) {
    const g = indexed((s.geo ?? boxGeo).clone());
    if (s.rx) g.rotateX(s.rx);
    if (s.ry) g.rotateY(s.ry);
    if (s.rz) g.rotateZ(s.rz);
    g.scale(s.sx ?? 1, s.sy ?? 1, s.sz ?? 1);
    g.translate(s.x ?? 0, s.y ?? 0, s.z ?? 0);
    tint(g, s.color);
    g.deleteAttribute('uv');
    const idx = g.index as T.BufferAttribute;
    const count = idx.count;
    if (s.name) ranges[s.name] = {start: cursor, count};
    cursor += count;
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error('car body geometry did not merge');
  parts.forEach((p) => p.dispose());
  const out: Record<string, CarPart> = {};
  for (const [name, r] of Object.entries(ranges)) out[name] = {name, start: r.start, count: r.count};
  return {geometry: merged, parts: out};
}

function trianglesOf(geometry: T.BufferGeometry): number {
  const idx = geometry.index;
  return idx ? Math.round(idx.count / 3) : Math.round(geometry.attributes.position.count / 3);
}

/** Marigold taxi: a bright cempasúchil-orange sedan, nimble and balanced. */
export function marigoldTaxi(): CarModel {
  const p = '#f29821'; // marigold
  const {geometry, parts} = buildBody(p, [
    {color: p, name: 'body', y: 0.34, sx: 1.5, sy: 0.5, sz: 1.0},            // cabin
    {color: p, name: 'hood', y: 0.26, z: 0.8, sx: 1.05, sy: 0.4, sz: 0.6},   // bonnet
    {color: p, name: 'trunk', y: 0.26, z: -0.8, sx: 1.0, sy: 0.38, sz: 0.55},// boot
    {color: p, name: 'roof', y: 0.72, z: 0.1, sx: 0.85, sy: 0.32, sz: 0.7},  // roof
    {color: '#1e2024', name: 'bumperF', y: 0.18, z: 1.1, sx: 1.08, sy: 0.3, sz: 0.22},
    {color: '#1e2024', name: 'bumperR', y: 0.18, z: -1.1, sx: 1.02, sy: 0.28, sz: 0.22},
    {color: p, name: 'doorL', x: -0.6, y: 0.4, sx: 0.05, sy: 0.5, sz: 0.72},
    {color: p, name: 'doorR', x: 0.6, y: 0.4, sx: 0.05, sy: 0.5, sz: 0.72},
    {color: '#16181c', name: 'glassL', x: -0.585, y: 0.6, z: 0.15, sx: 0.03, sy: 0.42, sz: 0.5},
    {color: '#16181c', name: 'glassR', x: 0.585, y: 0.6, z: 0.15, sx: 0.03, sy: 0.42, sz: 0.5},
    // Fenders over the four wheels (low, merged into body colour).
    {color: p, name: 'fenderFL', x: -0.66, y: 0.3, z: 0.6, sx: 0.12, sy: 0.28, sz: 0.4},
    {color: p, name: 'fenderFR', x: 0.66, y: 0.3, z: 0.6, sx: 0.12, sy: 0.28, sz: 0.4},
    {color: p, name: 'fenderRL', x: -0.66, y: 0.3, z: -0.6, sx: 0.12, sy: 0.28, sz: 0.4},
    {color: p, name: 'fenderRR', x: 0.66, y: 0.3, z: -0.6, sx: 0.12, sy: 0.28, sz: 0.4},
  ]);
  return {
    id: 'marigold-taxi',
    name: 'Marigold Taxi',
    geometry, parts, paint: p,
    wheels: wheelGeometry({radius: 0.3, width: 0.17}),
    wheelOffsets: [[-0.62, 0.32, 0.62], [0.62, 0.32, 0.62], [-0.62, 0.32, -0.62], [0.62, 0.32, -0.62]],
    triangles: trianglesOf(geometry),
  };
}

/** Calavera van: a tall, boxy cream van with sugar-skull decoration, heavy and grippy. */
export function calaveraVan(): CarModel {
  const p = '#fbf2e2'; // cream
  const {geometry, parts} = buildBody(p, [
    {color: p, name: 'body', y: 0.55, sx: 1.5, sy: 0.85, sz: 1.1},          // tall van body
    {color: p, name: 'hood', y: 0.42, z: 0.95, sx: 1.1, sy: 0.42, sz: 0.5},
    {color: p, name: 'roof', y: 1.05, z: 0.1, sx: 1.0, sy: 0.35, sz: 0.9},
    {color: '#1e2024', name: 'bumperF', y: 0.2, z: 1.3, sx: 1.12, sy: 0.35, sz: 0.25},
    {color: '#1e2024', name: 'bumperR', y: 0.2, z: -1.3, sx: 1.08, sy: 0.32, sz: 0.25},
    {color: p, name: 'doorL', x: -0.62, y: 0.55, sx: 0.05, sy: 0.75, sz: 0.9},
    {color: p, name: 'doorR', x: 0.62, y: 0.55, sx: 0.05, sy: 0.75, sz: 0.9},
    {color: '#16181c', name: 'glassL', x: -0.605, y: 0.75, z: 0.15, sx: 0.03, sy: 0.6, sz: 0.65},
    {color: '#16181c', name: 'glassR', x: 0.605, y: 0.75, z: 0.15, sx: 0.03, sy: 0.6, sz: 0.65},
    {color: p, name: 'fenderFL', x: -0.7, y: 0.42, z: 0.65, sx: 0.12, sy: 0.4, sz: 0.45},
    {color: p, name: 'fenderFR', x: 0.7, y: 0.42, z: 0.65, sx: 0.12, sy: 0.4, sz: 0.45},
    {color: p, name: 'fenderRL', x: -0.7, y: 0.42, z: -0.65, sx: 0.12, sy: 0.4, sz: 0.45},
    {color: p, name: 'fenderRR', x: 0.7, y: 0.42, z: -0.65, sx: 0.12, sy: 0.4, sz: 0.45},
  ]);
  return {
    id: 'calavera-van',
    name: 'Calavera Van',
    geometry, parts, paint: p,
    wheels: wheelGeometry({radius: 0.34, width: 0.2}),
    wheelOffsets: [[-0.68, 0.36, 0.68], [0.68, 0.36, 0.68], [-0.68, 0.36, -0.68], [0.68, 0.36, -0.68]],
    triangles: trianglesOf(geometry),
  };
}

/** Papel-picado bug: a small, bright, rounded runabout car, light and drift-happy. */
export function papelPicadoBug(): CarModel {
  const p = '#e83c78'; // papel picado pink
  const {geometry, parts} = buildBody(p, [
    {color: p, name: 'body', y: 0.3, sx: 1.1, sy: 0.45, sz: 0.85},          // rounded body
    {color: p, name: 'hood', y: 0.22, z: 0.65, sx: 0.8, sy: 0.34, sz: 0.5},
    {color: p, name: 'trunk', y: 0.22, z: -0.65, sx: 0.78, sy: 0.32, sz: 0.48},
    {color: p, name: 'roof', y: 0.62, z: 0.05, sx: 0.7, sy: 0.3, sz: 0.55},
    {color: '#1e2024', name: 'bumperF', y: 0.16, z: 0.95, sx: 0.85, sy: 0.26, sz: 0.2},
    {color: '#1e2024', name: 'bumperR', y: 0.16, z: -0.95, sx: 0.82, sy: 0.24, sz: 0.2},
    {color: p, name: 'doorL', x: -0.46, y: 0.35, sx: 0.05, sy: 0.4, sz: 0.55},
    {color: p, name: 'doorR', x: 0.46, y: 0.35, sx: 0.05, sy: 0.4, sz: 0.55},
    {color: '#16181c', name: 'glassL', x: -0.445, y: 0.5, z: 0.1, sx: 0.03, sy: 0.32, sz: 0.4},
    {color: '#16181c', name: 'glassR', x: 0.445, y: 0.5, z: 0.1, sx: 0.03, sy: 0.32, sz: 0.4},
    {color: p, name: 'fenderFL', x: -0.52, y: 0.26, z: 0.5, sx: 0.11, sy: 0.24, sz: 0.35},
    {color: p, name: 'fenderFR', x: 0.52, y: 0.26, z: 0.5, sx: 0.11, sy: 0.24, sz: 0.35},
    {color: p, name: 'fenderRL', x: -0.52, y: 0.26, z: -0.5, sx: 0.11, sy: 0.24, sz: 0.35},
    {color: p, name: 'fenderRR', x: 0.52, y: 0.26, z: -0.5, sx: 0.11, sy: 0.24, sz: 0.35},
  ]);
  return {
    id: 'papel-picado-bug',
    name: 'Papel-Picado Bug',
    geometry, parts, paint: p,
    wheels: wheelGeometry({radius: 0.26, width: 0.15}),
    wheelOffsets: [[-0.56, 0.28, 0.52], [0.56, 0.28, 0.52], [-0.56, 0.28, -0.52], [0.56, 0.28, -0.52]],
    triangles: trianglesOf(geometry),
  };
}

/** Ofrenda pickup: a rugged pickup with an open bed, heavy and steady. */
export function ofrendaPickup(): CarModel {
  const p = '#a34e34'; // terra
  const {geometry, parts} = buildBody(p, [
    {color: p, name: 'body', y: 0.42, sx: 1.45, sy: 0.6, sz: 0.95},        // cab
    {color: p, name: 'hood', y: 0.3, z: 0.85, sx: 1.0, sy: 0.42, sz: 0.6},
    {color: p, name: 'bed', y: 0.4, z: -0.95, sx: 1.1, sy: 0.45, sz: 0.75}, // open bed
    {color: p, name: 'roof', y: 0.78, z: 0.2, sx: 0.9, sy: 0.34, sz: 0.68},
    {color: '#1e2024', name: 'bumperF', y: 0.18, z: 1.25, sx: 1.1, sy: 0.32, sz: 0.25},
    {color: '#1e2024', name: 'bumperR', y: 0.18, z: -1.55, sx: 1.08, sy: 0.3, sz: 0.25},
    {color: p, name: 'doorL', x: -0.58, y: 0.45, sx: 0.05, sy: 0.55, sz: 0.65},
    {color: p, name: 'doorR', x: 0.58, y: 0.45, sx: 0.05, sy: 0.55, sz: 0.65},
    {color: '#16181c', name: 'glassL', x: -0.565, y: 0.62, z: 0.2, sx: 0.03, sy: 0.4, sz: 0.45},
    {color: '#16181c', name: 'glassR', x: 0.565, y: 0.62, z: 0.2, sx: 0.03, sy: 0.4, sz: 0.45},
    {color: p, name: 'fenderFL', x: -0.64, y: 0.34, z: 0.6, sx: 0.12, sy: 0.32, sz: 0.42},
    {color: p, name: 'fenderFR', x: 0.64, y: 0.34, z: 0.6, sx: 0.12, sy: 0.32, sz: 0.42},
    {color: p, name: 'fenderRL', x: -0.64, y: 0.34, z: -1.1, sx: 0.12, sy: 0.32, sz: 0.42},
    {color: p, name: 'fenderRR', x: 0.64, y: 0.34, z: -1.1, sx: 0.12, sy: 0.32, sz: 0.42},
  ]);
  return {
    id: 'ofrenda-pickup',
    name: 'Ofrenda Pickup',
    geometry, parts, paint: p,
    wheels: wheelGeometry({radius: 0.36, width: 0.22}),
    wheelOffsets: [[-0.7, 0.4, 0.7], [0.7, 0.4, 0.7], [-0.7, 0.4, -1.1], [0.7, 0.4, -1.1]],
    triangles: trianglesOf(geometry),
  };
}

/** Skeleton sports car: a low, sleek, exposed-frame racer, fast and drift-prone. */
export function skeletonSportsCar(): CarModel {
  const p = '#291d29'; // dark skeleton
  const {geometry, parts} = buildBody(p, [
    {color: p, name: 'body', y: 0.22, sx: 1.35, sy: 0.34, sz: 0.8},        // low chassis
    {color: p, name: 'hood', y: 0.18, z: 0.7, sx: 0.9, sy: 0.26, sz: 0.45},
    {color: p, name: 'trunk', y: 0.18, z: -0.7, sx: 0.85, sy: 0.24, sz: 0.4},
    {color: p, name: 'roof', y: 0.44, z: 0.1, sx: 0.65, sy: 0.22, sz: 0.45},
    {color: '#1e2024', name: 'bumperF', y: 0.12, z: 1.05, sx: 0.95, sy: 0.2, sz: 0.18},
    {color: '#1e2024', name: 'bumperR', y: 0.12, z: -1.05, sx: 0.92, sy: 0.18, sz: 0.18},
    {color: p, name: 'doorL', x: -0.54, y: 0.26, sx: 0.04, sy: 0.3, sz: 0.5},
    {color: p, name: 'doorR', x: 0.54, y: 0.26, sx: 0.04, sy: 0.3, sz: 0.5},
    {color: '#16181c', name: 'glassL', x: -0.525, y: 0.42, z: 0.1, sx: 0.025, sy: 0.22, sz: 0.34},
    {color: '#16181c', name: 'glassR', x: 0.525, y: 0.42, z: 0.1, sx: 0.025, sy: 0.22, sz: 0.34},
    {color: p, name: 'fenderFL', x: -0.6, y: 0.2, z: 0.55, sx: 0.1, sy: 0.2, sz: 0.32},
    {color: p, name: 'fenderFR', x: 0.6, y: 0.2, z: 0.55, sx: 0.1, sy: 0.2, sz: 0.32},
    {color: p, name: 'fenderRL', x: -0.6, y: 0.2, z: -0.55, sx: 0.1, sy: 0.2, sz: 0.32},
    {color: p, name: 'fenderRR', x: 0.6, y: 0.2, z: -0.55, sx: 0.1, sy: 0.2, sz: 0.32},
  ]);
  return {
    id: 'skeleton-sports-car',
    name: 'Skeleton Sports Car',
    geometry, parts, paint: p,
    wheels: wheelGeometry({radius: 0.3, width: 0.16}),
    wheelOffsets: [[-0.58, 0.24, 0.58], [0.58, 0.24, 0.58], [-0.58, 0.24, -0.58], [0.58, 0.24, -0.58]],
    triangles: trianglesOf(geometry),
  };
}

/** All five original low-poly taxi models. */
export const CAR_MODELS: Record<string, CarModel> = {
  'marigold-taxi': marigoldTaxi(),
  'calavera-van': calaveraVan(),
  'papel-picado-bug': papelPicadoBug(),
  'ofrenda-pickup': ofrendaPickup(),
  'skeleton-sports-car': skeletonSportsCar(),
};

export type CarModelId = keyof typeof CAR_MODELS;

export function carModel(id: string): CarModel {
  const model = CAR_MODELS[id];
  if (!model) throw new Error(`unknown taxi car model: ${id}`);
  return model;
}

export const CAR_MODEL_IDS: CarModelId[] = Object.keys(CAR_MODELS) as CarModelId[];
