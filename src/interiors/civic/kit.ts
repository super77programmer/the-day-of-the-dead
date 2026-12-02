// Shared building kit for the civic interiors. Everything here is original geometry made
// from Three.js primitives. Static parts are merged into one mesh per material, repeated
// parts (pews, candles, flowers, pots) are instanced, and only a few warm point lights are
// allowed per room so the scene's light count stays bounded when a visitor enters.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export type Vec3 = [number, number, number];
/** x0, x1, z0, z1 in metres, in the interior's own coordinates (floor centre at 0,0). */
export type Rect = [number, number, number, number];
export interface Footprint {x0: number; x1: number; z0: number; z1: number;}
export interface InteriorStats {meshes: number; instances: number; lights: number; triangles: number;}
export interface RoomSize {width: number; depth: number; height: number;}

export interface CivicInterior {
  id: string;
  group: T.Group;
  /** Where a visitor stands just inside the door, in interior coordinates. */
  entry: {x: number; z: number};
  room: RoomSize;
  /** Inner walkable envelope of the room. */
  walkable: Rect;
  /** Clear circulation strips. Furniture never overlaps these. */
  aisles: Rect[];
  /** Furniture footprints that block movement. */
  solids: Footprint[];
  lights: T.PointLight[];
  /** Number of seated or standing figures placed in the room. */
  people: number;
  /** Named props that the interior is required to contain. */
  labels: string[];
  /** Floor positions of every figure, for the aisle check. */
  figures: Array<{x: number; z: number; pose: 'stand' | 'sit'}>;
  /** Advances flicker and sway animation. Cheap and safe to call every frame. */
  update(time: number): void;
  stats(): InteriorStats;
  dispose(): void;
}

export const PALETTE = {
  plaster: '#efdcb8', limewash: '#e8cf9f', ochre: '#c9893b', rust: '#a8492f', indigo: '#2f4a7a',
  marigold: '#f2a524', cempasuchil: '#ff8a1f', teal: '#2f8b89', rose: '#c8476d', cream: '#f6ead2',
  timber: '#6e4329', timberDark: '#3d2418', stone: '#b9a48c', floor: '#b98a62', clay: '#b7663c',
  water: '#4fa3a8', brass: '#c99a3e', iron: '#3b3836', paper: '#f7f0dc', cloth: '#7d2e3a',
  warm: '#ffbe73', candle: '#f4dfae', flame: '#ffd98a',
} as const;

const SKIN = ['#8d5a3b', '#b07a52', '#c99470', '#6f4530'];
const HAIR = ['#1d1614', '#3a2a22', '#5a3d2c'];

export interface FigureOptions {
  pose?: 'stand' | 'sit';
  /** Yaw in radians. 0 faces +z (toward the door), PI/2 faces +x. */
  facing?: number;
  shirt?: string;
  trousers?: string;
  skin?: number;
  hair?: number;
  /** Hold the arms forward at a bench or tool. Seated figures do this by default. */
  armsForward?: boolean;
  scale?: number;
  /** Floor height of the seat or feet, for figures standing on a dais or step. */
  base?: number;
}

interface Flicker {light: T.PointLight; base: number; amp: number; phase: number; speed: number;}

export function transform(x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy: number, sz: number): T.Matrix4 {
  const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'));
  return new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(sx, sy, sz));
}

/** Rotates a horizontal offset (lx, lz) by yaw ry and adds it to (x, z). */
export function offset(x: number, z: number, ry: number, lx: number, lz: number): [number, number] {
  const s = Math.sin(ry), c = Math.cos(ry);
  return [x + lx * c + lz * s, z - lx * s + lz * c];
}

function triangles(geo: T.BufferGeometry): number {
  return (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
}

export class Kit {
  readonly group = new T.Group();
  readonly solids: Footprint[] = [];
  readonly lights: T.PointLight[] = [];
  readonly labels = new Set<string>();
  people = 0;
  readonly figures: Array<{x: number; z: number; pose: 'stand' | 'sit'}> = [];
  private readonly buckets = new Map<T.Material, T.BufferGeometry[]>();
  private readonly owned: T.BufferGeometry[] = [];
  private readonly materials = new Map<string, T.Material>();
  private readonly flickers: Flicker[] = [];
  private readonly animators: Array<(time: number) => void> = [];

  constructor(private readonly maxLights = 4) {
    this.group.name = 'civic interior';
  }

  // ---- materials (cached per kit, no textures so no canvas is needed) ----

  color(hex: string, roughness = 0.9, side: T.Side = T.FrontSide): T.MeshStandardMaterial {
    return this.cached(`s|${hex}|${roughness}|${side}`, () => new T.MeshStandardMaterial({color: hex, roughness, side}));
  }

  glow(hex: string, intensity = 1.2): T.MeshStandardMaterial {
    return this.cached(`g|${hex}|${intensity}`, () => new T.MeshStandardMaterial({color: hex, emissive: hex, emissiveIntensity: intensity, roughness: 0.6}));
  }

  flame(hex: string = PALETTE.flame): T.MeshBasicMaterial {
    return this.cached(`f|${hex}`, () => new T.MeshBasicMaterial({color: hex, toneMapped: false}));
  }

  private cached<M extends T.Material>(key: string, make: () => M): M {
    let material = this.materials.get(key);
    if (!material) {
      material = make();
      this.materials.set(key, material);
    }
    return material as M;
  }

  // ---- geometry: static parts are collected and merged per material ----

  private put(geo: T.BufferGeometry, mat: T.Material, matrix: T.Matrix4) {
    geo.applyMatrix4(matrix);
    const list = this.buckets.get(mat) ?? [];
    list.push(geo);
    this.buckets.set(mat, list);
  }

  box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, rot: Vec3 = [0, 0, 0]) {
    this.put(new T.BoxGeometry(w, h, d), mat, transform(x, y, z, rot[0], rot[1], rot[2], 1, 1, 1));
  }

  cylinder(mat: T.Material, x: number, y: number, z: number, rTop: number, rBottom: number, h: number, rot: Vec3 = [0, 0, 0], seg = 12) {
    this.put(new T.CylinderGeometry(rTop, rBottom, h, seg), mat, transform(x, y, z, rot[0], rot[1], rot[2], 1, 1, 1));
  }

  sphere(mat: T.Material, x: number, y: number, z: number, r: number, sy = 1, seg = 8) {
    this.put(new T.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.7))), mat, transform(x, y, z, 0, 0, 0, 1, sy, 1));
  }

  torus(mat: T.Material, x: number, y: number, z: number, radius: number, tube: number, arc = Math.PI * 2, rot: Vec3 = [0, 0, 0], seg = 28) {
    this.put(new T.TorusGeometry(radius, tube, 8, seg, arc), mat, transform(x, y, z, rot[0], rot[1], rot[2], 1, 1, 1));
  }

  plane(mat: T.Material, x: number, y: number, z: number, w: number, h: number, rot: Vec3 = [0, 0, 0]) {
    this.put(new T.PlaneGeometry(w, h), mat, transform(x, y, z, rot[0], rot[1], rot[2], 1, 1, 1));
  }

  /** Instanced copies of one geometry. Used for repeated props. */
  instances(geo: T.BufferGeometry, mat: T.Material, matrices: T.Matrix4[]): T.InstancedMesh {
    const mesh = new T.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    this.owned.push(geo);
    this.group.add(mesh);
    return mesh;
  }

  /** A hanging cloth that sways from its top edge. It is not merged so that it can move. */
  sway(mat: T.Material, x: number, y: number, z: number, w: number, h: number, amp: number, phase: number): T.Mesh {
    const geo = new T.PlaneGeometry(w, h);
    geo.translate(0, -h / 2, 0);
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.owned.push(geo);
    this.group.add(mesh);
    this.animators.push(time => { mesh.rotation.x = amp * Math.sin(time * 1.4 + phase); });
    return mesh;
  }

  // ---- collision and bookkeeping ----

  /** Records a blocking footprint. The rotated bounds are an axis-aligned box around the piece. */
  solid(x: number, z: number, w: number, d: number, ry = 0) {
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
    const ex = (c * w + s * d) / 2, ez = (s * w + c * d) / 2;
    this.solids.push({x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez});
  }

  mark(label: string) {
    this.labels.add(label);
  }

  animate(fn: (time: number) => void) {
    this.animators.push(fn);
  }

  // ---- lights ----

  light(x: number, y: number, z: number, color: string, intensity: number, distance: number, flicker = 0) {
    if (this.lights.length >= this.maxLights) throw new Error(`civic interior allows at most ${this.maxLights} point lights`);
    const light = new T.PointLight(color, intensity, distance, 2);
    light.position.set(x, y, z);
    this.group.add(light);
    this.lights.push(light);
    if (flicker > 0) this.flickers.push({light, base: intensity, amp: flicker, phase: this.lights.length * 1.9, speed: 2.2 + this.lights.length * 0.37});
  }

  // ---- reusable props ----

  /** A small glowing bulb or lamp, for lanterns and sconces. */
  lamp(x: number, y: number, z: number, r = 0.09, hex: string = PALETTE.warm) {
    this.sphere(this.glow(hex, 1.5), x, y, z, r);
  }

  /** Instanced candles: a wax cylinder and a flame for each point. */
  candles(points: Vec3[], height = 0.16, radius = 0.025) {
    const wax = this.color(PALETTE.candle, 0.6);
    this.instances(new T.CylinderGeometry(radius, radius, height, 8), wax, points.map(([x, y, z]) => transform(x, y + height / 2, z, 0, 0, 0, 1, 1, 1)));
    this.instances(new T.SphereGeometry(radius * 1.6, 6, 5), this.flame(), points.map(([x, y, z]) => transform(x, y + height + radius * 1.8, z, 0, 0, 0, 1, 1.5, 1)));
  }

  /** Instanced flower heads, such as marigolds, on a bed or in a bowl. */
  flowers(points: Vec3[], radius = 0.07, hex: string = PALETTE.cempasuchil) {
    if (!points.length) return;
    this.instances(new T.SphereGeometry(radius, 7, 5), this.color(hex, 0.8), points.map(([x, y, z]) => transform(x, y, z, 0, 0, 0, 1, 0.7, 1)));
  }

  /** A hanging garland of flowers between two points, sagging in the middle. */
  garland(x0: number, x1: number, y: number, z: number, sag: number, count: number, hex: string = PALETTE.cempasuchil) {
    const points: Vec3[] = [];
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      points.push([x0 + (x1 - x0) * u, y - sag * (1 - (2 * u - 1) ** 2), z]);
    }
    this.flowers(points, 0.075, hex);
  }

  /** A figure of simple sculpted parts. Pose "sit" is for benches, stools and pews. */
  figure(x: number, z: number, o: FigureOptions = {}) {
    const sit = o.pose === 'sit';
    const facing = o.facing ?? 0, s = o.scale ?? 1, base = o.base ?? 0;
    const forward = o.armsForward ?? sit;
    const shirt = this.color(o.shirt ?? '#b8552f', 0.95);
    const trousers = this.color(o.trousers ?? '#2f3d5e', 0.95);
    const skin = this.color(SKIN[(o.skin ?? 1) % SKIN.length], 0.8);
    const hair = this.color(HAIR[(o.hair ?? 0) % HAIR.length], 0.75);
    const shoe = this.color('#2a1d17', 0.8);
    const cosF = Math.cos(facing), sinF = Math.sin(facing);
    const part = (geo: T.BufferGeometry, mat: T.Material, lx: number, ly: number, lz: number, rx = 0, ry = 0) => {
      const px = x + (lx * cosF + lz * sinF) * s, pz = z + (-lx * sinF + lz * cosF) * s;
      this.put(geo, mat, transform(px, base + ly * s, pz, rx, facing + ry, 0, s, s, s));
    };
    const hipY = sit ? 0.47 : 0.92;
    for (const side of [-0.1, 0.1]) {
      if (sit) {
        part(new T.CylinderGeometry(0.085, 0.085, 0.44, 8), trousers, side, 0.5, 0.2, Math.PI / 2);
        part(new T.CylinderGeometry(0.075, 0.075, 0.46, 8), trousers, side, 0.25, 0.43);
        part(new T.BoxGeometry(0.12, 0.07, 0.24), shoe, side, 0.035, 0.5);
      } else {
        part(new T.CylinderGeometry(0.085, 0.085, 0.42, 8), trousers, side, 0.71, 0);
        part(new T.CylinderGeometry(0.075, 0.075, 0.46, 8), trousers, side, 0.27, 0);
        part(new T.BoxGeometry(0.12, 0.07, 0.24), shoe, side, 0.035, 0.04);
      }
    }
    part(new T.CylinderGeometry(0.17, 0.2, 0.6, 12), shirt, 0, hipY + 0.3, 0);
    part(new T.SphereGeometry(0.12, 10, 8), skin, 0, hipY + 0.5 + 0.1, 0);
    part(new T.SphereGeometry(0.122, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, hipY + 0.62, -0.012);
    const shoulderY = hipY + 0.42;
    for (const side of [-0.22, 0.22]) {
      if (forward) {
        part(new T.CylinderGeometry(0.05, 0.045, 0.56, 8), shirt, side * 0.9, shoulderY - 0.08, 0.26, Math.PI / 2);
        part(new T.SphereGeometry(0.05, 6, 5), skin, side * 0.9, shoulderY - 0.08, 0.55);
      } else {
        part(new T.CylinderGeometry(0.05, 0.045, 0.6, 8), shirt, side, shoulderY - 0.2, 0);
        part(new T.SphereGeometry(0.05, 6, 5), skin, side, shoulderY - 0.5, 0);
      }
    }
    this.people++;
    this.figures.push({x, z, pose: sit ? 'sit' : 'stand'});
  }

  /** Four-legged table with a top at height h. */
  table(x: number, z: number, w: number, d: number, h: number, ry = 0, wood: T.Material = this.color(PALETTE.timber, 0.85)) {
    this.box(wood, ...offsetVec(x, h - 0.04, z, ry, 0, 0), w, 0.08, d, [0, ry, 0]);
    for (const [lx, lz] of [[-w / 2 + 0.08, -d / 2 + 0.08], [w / 2 - 0.08, -d / 2 + 0.08], [-w / 2 + 0.08, d / 2 - 0.08], [w / 2 - 0.08, d / 2 - 0.08]]) {
      const [px, pz] = offset(x, z, ry, lx, lz);
      this.box(wood, px, (h - 0.08) / 2, pz, 0.08, h - 0.08, 0.08, [0, ry, 0]);
    }
    this.solid(x, z, w, d, ry);
  }

  /** Bench seat along local x. The seat top sits at 0.45 m. */
  bench(x: number, z: number, length: number, ry = 0, wood: T.Material = this.color(PALETTE.timber, 0.85)) {
    const [sx, sz] = offset(x, z, ry, 0, 0);
    this.box(wood, sx, 0.41, sz, length, 0.07, 0.42, [0, ry, 0]);
    for (const lx of [-length / 2 + 0.2, length / 2 - 0.2]) {
      const [px, pz] = offset(x, z, ry, lx, 0);
      this.box(wood, px, 0.2, pz, 0.08, 0.4, 0.36, [0, ry, 0]);
    }
    this.solid(x, z, length, 0.46, ry);
  }

  /** Wooden chair facing `facing` with a back rest. */
  chair(x: number, z: number, facing: number, wood: T.Material = this.color(PALETTE.timber, 0.85), base = 0) {
    const ry = facing;
    this.box(wood, x, base + 0.44, z, 0.46, 0.06, 0.46, [0, ry, 0]);
    const [bx, bz] = offset(x, z, ry, 0, -0.22);
    this.box(wood, bx, base + 0.78, bz, 0.46, 0.62, 0.05, [0, ry, 0]);
    for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
      const [px, pz] = offset(x, z, ry, lx, lz);
      this.box(wood, px, base + 0.21, pz, 0.05, 0.42, 0.05, [0, ry, 0]);
    }
    this.solid(x, z, 0.5, 0.5, ry);
  }

  /** Wall shelf of width w, mounted on the wall at the given position. */
  shelf(x: number, y: number, z: number, w: number, depth: number, wood: T.Material = this.color(PALETTE.timber, 0.85)) {
    this.box(wood, x, y, z, w, 0.06, depth);
  }

  /** Decorative frame with a painted panel, facing +z unless rotated. */
  frame(x: number, y: number, z: number, w: number, h: number, panel: T.Material, ry = 0) {
    const wood = this.color(PALETTE.timber, 0.7);
    this.box(wood, x, y + h / 2, z, w + 0.1, 0.06, 0.04, [0, ry, 0]);
    this.box(wood, x, y - h / 2, z, w + 0.1, 0.06, 0.04, [0, ry, 0]);
    const [sx1, sz1] = offset(x, z, ry, -w / 2, 0), [sx2, sz2] = offset(x, z, ry, w / 2, 0);
    this.box(wood, sx1, y, sz1, 0.06, h, 0.04, [0, ry, 0]);
    this.box(wood, sx2, y, sz2, 0.06, h, 0.04, [0, ry, 0]);
    const [panelX, panelZ] = offset(x, z, ry, 0, 0.025);
    this.plane(panel, panelX, y, panelZ, w - 0.04, h - 0.04, [0, ry, 0]);
  }

  /** A row of arches or pillars along local x. Pillars are one instanced batch. */
  pillars(points: Vec3[], radius: number, height: number, hex: string = PALETTE.plaster) {
    this.instances(new T.CylinderGeometry(radius, radius * 1.1, height, 12), this.color(hex, 0.9), points.map(([x, y, z]) => transform(x, y + height / 2, z, 0, 0, 0, 1, 1, 1)));
    for (const [x, , z] of points) this.solid(x, z, radius * 2, radius * 2);
  }

  /** Walls, floor, ceiling and beams for a rectangular room whose floor centre is the origin.
   *  The walls sit outside the walkable envelope. The door gap is in the front (+z) wall. */
  shell(o: {width: number; depth: number; height: number; door: {x: number; width: number}; floor: string; wall: string; wainscot: string; beam: string; doorTop?: number}) {
    const w = o.width, d = o.depth, h = o.height, t = 0.3;
    const floor = this.color(o.floor, 0.92), wall = this.color(o.wall, 0.95), dado = this.color(o.wainscot, 0.8), beam = this.color(o.beam, 0.85);
    this.box(floor, 0, -0.05, 0, w + t * 2, 0.1, d + t * 2);
    this.box(wall, 0, h / 2, -d / 2 - t / 2, w + t * 2, h, t);
    this.box(wall, -w / 2 - t / 2, h / 2, 0, t, h, d);
    this.box(wall, w / 2 + t / 2, h / 2, 0, t, h, d);
    const zFront = d / 2 + t / 2;
    const dl = o.door.x - o.door.width / 2, dr = o.door.x + o.door.width / 2;
    const leftStart = -w / 2 - t, rightEnd = w / 2 + t;
    this.box(wall, (leftStart + dl) / 2, h / 2, zFront, dl - leftStart, h, t);
    this.box(wall, (dr + rightEnd) / 2, h / 2, zFront, rightEnd - dr, h, t);
    const top = o.doorTop ?? 2.7;
    this.box(wall, o.door.x, (top + h) / 2, zFront, o.door.width, h - top, t);
    this.box(dado, 0, 0.45, -d / 2 + 0.01, w, 0.9, 0.02);
    this.box(dado, -w / 2 + 0.01, 0.45, 0, 0.02, 0.9, d);
    this.box(dado, w / 2 - 0.01, 0.45, 0, 0.02, 0.9, d);
    this.box(wall, 0, h + 0.075, 0, w + t * 2, 0.15, d + t * 2);
    const beams = Math.max(2, Math.floor(d / 2.2));
    for (let i = 0; i < beams; i++) {
      const z = -d / 2 + (i + 0.5) * (d / beams);
      this.box(beam, 0, h - 0.2, z, w, 0.32, 0.24);
    }
  }

  // ---- finish ----

  /** Merges static geometry, then creates and returns the interior. */
  finish(meta: {id: string; entry: {x: number; z: number}; room: RoomSize; aisles: Rect[]}): CivicInterior {
    for (const [mat, list] of this.buckets) {
      if (!list.length) continue;
      let merged: T.BufferGeometry | null = list[0];
      if (list.length > 1) {
        merged = mergeGeometries(list, false);
        if (!merged) throw new Error(`civic interior ${meta.id}: geometry could not be merged`);
        list.forEach(g => g.dispose());
      }
      this.owned.push(merged);
      const mesh = new T.Mesh(merged, mat);
      mesh.name = `${meta.id} merged ${mat.name || mat.type}`;
      this.group.add(mesh);
    }
    this.buckets.clear();
    const room = meta.room;
    const walkable: Rect = [-room.width / 2 + 0.4, room.width / 2 - 0.4, -room.depth / 2 + 0.4, room.depth / 2 - 0.4];
    const self = this;
    let disposed = false;
    return {
      id: meta.id,
      group: this.group,
      entry: meta.entry,
      room,
      walkable,
      aisles: meta.aisles,
      solids: this.solids,
      lights: this.lights,
      people: this.people,
      labels: [...this.labels].sort(),
      figures: this.figures,
      update(time: number) {
        if (disposed) return;
        for (const f of self.flickers) {
          const wave = Math.sin(time * f.speed + f.phase) * 0.6 + Math.sin(time * f.speed * 2.31 + f.phase * 1.7) * 0.4;
          f.light.intensity = f.base * (1 + f.amp * wave);
        }
        for (const fn of self.animators) fn(time);
      },
      stats: () => self.stats(),
      dispose() {
        if (disposed) return;
        disposed = true;
        self.group.removeFromParent();
        self.group.clear();
        self.owned.forEach(g => g.dispose());
        self.owned.length = 0;
        for (const m of self.materials.values()) m.dispose();
        self.materials.clear();
      },
    };
  }

  stats(): InteriorStats {
    let meshes = 0, instances = 0, tris = 0;
    this.group.traverse(object => {
      if (object instanceof T.InstancedMesh) {
        meshes++;
        instances += object.count;
        tris += triangles(object.geometry) * object.count;
      } else if (object instanceof T.Mesh) {
        meshes++;
        tris += triangles(object.geometry);
      }
    });
    return {meshes, instances, lights: this.lights.length, triangles: Math.round(tris)};
  }
}

function offsetVec(x: number, y: number, z: number, ry: number, lx: number, lz: number): [number, number, number] {
  const [px, pz] = offset(x, z, ry, lx, lz);
  return [px, y, pz];
}
