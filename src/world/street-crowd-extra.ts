import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {groundRooms} from './walkable-area.mjs';
import {journeyPose} from './journey.mjs';
import {livingParadePose} from './living-plaza.mjs';

export type CrowdStyle = 'skirt' | 'jacket';
export type CrowdProp = 'lantern' | 'banner' | 'none';

/** A short, straight patrol on existing paving. The extra figures are scenery, not colliders. */
export interface CrowdWalkerSpec {
  x0: number;
  z0: number;
  y: number;
  dx: number;
  dz: number;
  speed: number;
  phase: number;
  scale: number;
  color: string;
  style?: CrowdStyle;
  prop?: CrowdProp;
  gaitPhase?: number;
  formation?: 'parade' | 'stroll';
}

export type CrowdPose = {x: number; z: number; yaw: number; bob: number; sway: number; stride: number};

const TAU = Math.PI * 2;
const smooth = (t: number) => {
  const u = T.MathUtils.clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};

/** Ease to a stop and turn at either end, without leaving the authored segment. */
export function streetCrowdPose(spec: CrowdWalkerSpec, time: number, out: CrowdPose = {x: 0, z: 0, yaw: 0, bob: 0, sway: 0, stride: 0}): CrowdPose {
  const t = Number.isFinite(time) ? time : 0;
  const cycle = ((t * spec.speed + spec.phase) % 2 + 2) % 2;
  const along = .5 - .5 * Math.cos(cycle * Math.PI);
  const baseYaw = Math.atan2(spec.dx, spec.dz);
  // Turn while almost stationary, including across the cycle boundary.
  const turn = cycle < .12 ? 1 - smooth((cycle + .12) / .24)
    : cycle < .88 ? 0
    : cycle < 1.12 ? smooth((cycle - .88) / .24)
    : cycle < 1.88 ? 1
    : 1 - smooth((cycle - 1.88) / .24);
  const pace = Math.min(1, Math.abs(Math.sin(cycle * Math.PI)) * 1.35);
  const step = Math.sin(t * 3.6 + (spec.gaitPhase ?? spec.phase * Math.PI)) * pace;
  out.x = spec.x0 + spec.dx * (along - .5);
  out.z = spec.z0 + spec.dz * (along - .5);
  out.yaw = baseYaw + Math.PI * turn;
  out.stride = step;
  out.bob = Math.abs(step) * .025 * spec.scale;
  out.sway = step * .025;
  return out;
}

function addColoredPart(parts: T.BufferGeometry[], raw: T.BufferGeometry, r: number, g: number, b: number) {
  const geo = raw.index ? raw.toNonIndexed() : raw.clone();
  raw.dispose();
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const normal = geo.attributes.normal;
  for (let i = 0; i < count; i++) {
    const shade = .92 + (normal ? normal.getY(i) : 0) * .08;
    colors[i * 3] = Math.min(1, r * shade);
    colors[i * 3 + 1] = Math.min(1, g * shade);
    colors[i * 3 + 2] = Math.min(1, b * shade);
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  parts.push(geo);
}

function merged(parts: T.BufferGeometry[]): T.BufferGeometry {
  const result = mergeGeometries(parts, false);
  parts.forEach(part => part.dispose());
  if (!result) throw new Error('Could not build the street crowd geometry');
  return result;
}

function buildGarmentGeometry(style: CrowdStyle): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  if (style === 'skirt') {
    addColoredPart(parts, new T.CylinderGeometry(.14, .24, .56, 9).translate(0, .54, 0), .72, .70, .74);
    addColoredPart(parts, new T.CylinderGeometry(.155, .135, .36, 9).scale(1, 1, .78).translate(0, .99, 0), .94, .94, .94);
    // A draped rebozo makes the flared silhouette distinct from the long jacket.
    addColoredPart(parts, new T.CylinderGeometry(.125, .225, .30, 9).scale(1.04, 1, .84).translate(0, 1.13, 0), 1, 1, 1);
  } else {
    addColoredPart(parts, new T.CylinderGeometry(.16, .18, .67, 9).scale(1, 1, .82).translate(0, .78, 0), .74, .76, .80);
    addColoredPart(parts, new T.CylinderGeometry(.19, .16, .34, 9).scale(1, 1, .8).translate(0, 1.14, 0), .95, .95, .95);
    addColoredPart(parts, new T.BoxGeometry(.08, .56, .025).translate(0, .95, .145), 1, .90, .65);
  }
  addColoredPart(parts, new T.CylinderGeometry(.052, .044, .24, 7).rotateZ(.22).translate(-.19, 1.08, 0), .92, .92, .92);
  addColoredPart(parts, new T.CylinderGeometry(.052, .044, .24, 7).rotateZ(-.22).translate(.19, 1.08, 0), .92, .92, .92);
  return merged(parts);
}

function buildFeaturesGeometry(spirit: boolean, style: CrowdStyle): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const [r, g, b] = spirit ? [.95, .91, .81] : style === 'skirt' ? [.78, .53, .38] : [.59, .39, .28];
  // Hands and faces retain their own colours instead of being tinted by the clothing.
  addColoredPart(parts, new T.CylinderGeometry(.04, .034, .22, 6).rotateZ(.14).translate(-.23, .88, .03), r, g, b);
  addColoredPart(parts, new T.CylinderGeometry(.04, .034, .22, 6).rotateZ(-.14).translate(.23, .88, .03), r, g, b);
  for (const side of [-1, 1]) addColoredPart(parts, new T.SphereGeometry(.036, 6, 4).translate(side * .23, .76, .03), r, g, b);
  addColoredPart(parts, new T.CylinderGeometry(.15, .155, .05, 9).scale(1, 1, .82).translate(0, .82, 0), .94, .72, .25);
  addColoredPart(parts, new T.CylinderGeometry(.048, .054, .10, 7).translate(0, 1.30, 0), r, g, b);
  addColoredPart(parts, new T.SphereGeometry(.112, 9, 7).scale(.94, 1.06, .96).translate(0, 1.43, .01), r, g, b);
  // Calavera eye sockets read as a skull in the afterlife; living neighbours have smaller eyes.
  for (const side of [-1, 1]) {
    addColoredPart(parts, new T.SphereGeometry(spirit ? .024 : .014, 5, 4).translate(side * .038, 1.445, .108), .10, .07, .12);
    if (spirit) addColoredPart(parts, new T.SphereGeometry(.006, 5, 4).translate(side * .038, 1.448, .127), .95, .54, .20);
  }
  if (spirit) {
    addColoredPart(parts, new T.ConeGeometry(.014, .025, 3).rotateZ(Math.PI).translate(0, 1.408, .12), .10, .07, .12);
    addColoredPart(parts, new T.BoxGeometry(.055, .007, .007).translate(0, 1.385, .112), .16, .10, .16);
  }
  if (style === 'skirt') {
    // A small hair cap and marigold crown, kept above the face.
    addColoredPart(parts, new T.SphereGeometry(.119, 9, 6, 0, TAU, 0, Math.PI * .43).translate(0, 1.43, 0), .14, .11, .15);
    addColoredPart(parts, new T.SphereGeometry(.058, 7, 5).translate(0, 1.46, -.105), .14, .11, .15);
    for (let i = -2; i <= 2; i++) {
      addColoredPart(parts, new T.SphereGeometry(.026, 6, 4).translate(i * .037, 1.535 - Math.abs(i) * .008, .035), 1, i % 2 ? .68 : .48, .10);
    }
  } else {
    // The second shared silhouette has a brimmed hat and a gold hatband.
    addColoredPart(parts, new T.CylinderGeometry(.17, .17, .025, 10).translate(0, 1.535, 0), .22, .16, .19);
    addColoredPart(parts, new T.CylinderGeometry(.095, .11, .12, 9).translate(0, 1.60, 0), .26, .19, .22);
    addColoredPart(parts, new T.CylinderGeometry(.112, .112, .022, 9).translate(0, 1.55, 0), .96, .64, .18);
  }
  return merged(parts);
}

function buildLegGeometry(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  // Origin at the hip so a single instanced batch can swing both legs.
  addColoredPart(parts, new T.CylinderGeometry(.054, .046, .34, 7).translate(0, -.17, 0), .24, .21, .25);
  addColoredPart(parts, new T.SphereGeometry(.062, 7, 5).scale(.95, .58, 1.45).translate(0, -.345, .035), .15, .12, .14);
  return merged(parts);
}

function buildLanternGeometry(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  addColoredPart(parts, new T.CylinderGeometry(.048, .06, .15, 7).translate(0, -.08, 0), 1, .72, .30);
  addColoredPart(parts, new T.CylinderGeometry(.064, .064, .018, 7).translate(0, -.16, 0), .56, .31, .12);
  addColoredPart(parts, new T.CylinderGeometry(.054, .054, .018, 7).translate(0, 0, 0), .65, .39, .16);
  addColoredPart(parts, new T.TorusGeometry(.047, .007, 4, 8, Math.PI).translate(0, .01, 0), .70, .43, .20);
  return merged(parts);
}

function buildBannerGeometry(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  addColoredPart(parts, new T.CylinderGeometry(.012, .012, 1.18, 5).translate(0, .48, 0), .65, .41, .19);
  addColoredPart(parts, new T.BoxGeometry(.36, .25, .014).translate(.18, .83, 0), 1, .77, .73);
  // Tiny cut-paper-like bands and a flower mark break up the coloured flag.
  for (const face of [-1, 1]) {
    addColoredPart(parts, new T.BoxGeometry(.30, .016, .004).translate(.18, .75, face * .009), 1, .87, .43);
    addColoredPart(parts, new T.BoxGeometry(.30, .016, .004).translate(.18, .91, face * .009), 1, .87, .43);
    addColoredPart(parts, new T.SphereGeometry(.03, 6, 4).scale(1, 1, .2).translate(.18, .83, face * .011), 1, .55, .12);
  }
  addColoredPart(parts, new T.SphereGeometry(.05, 6, 4).translate(0, 1.10, 0), 1, .57, .10);
  return merged(parts);
}

/**
 * A handful of instanced draws, shared materials/geometries, no shadows and no
 * lights. Optional props are actually held; not every neighbour carries one.
 * Coordinates are local to parent. The conservative bound includes every patrol.
 */
export function buildInstancedStreetCrowd(
  parent: T.Object3D,
  specs: CrowdWalkerSpec[],
  name: string,
  sphereCenter: [number, number, number],
  sphereRadius: number,
) {
  const group = new T.Group();
  group.name = name;
  group.userData.nonInteractive = true;
  group.userData.crowdSpecs = specs;
  parent.add(group);

  const spirit = (specs[0]?.y ?? 0) > 40;
  const geometries: T.BufferGeometry[] = [];
  const materials: T.Material[] = [];
  const draws: T.InstancedMesh[] = [];
  const ownGeo = (geo: T.BufferGeometry) => { geometries.push(geo); return geo; };
  const ownMat = <M extends T.Material>(material: M) => { materials.push(material); return material; };
  const bodyMat = ownMat(new T.MeshStandardMaterial({vertexColors: true, roughness: .8, metalness: .02}));
  const featureMat = ownMat(new T.MeshStandardMaterial({vertexColors: true, roughness: .82}));
  const legMat = ownMat(new T.MeshStandardMaterial({vertexColors: true, roughness: .9}));
  const propMat = ownMat(new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}));

  const routeBounds = new T.Box3();
  for (const s of specs) {
    const pad = .45 * s.scale;
    routeBounds.expandByPoint(new T.Vector3(s.x0 - Math.abs(s.dx) / 2 - pad, s.y - .05, s.z0 - Math.abs(s.dz) / 2 - pad));
    routeBounds.expandByPoint(new T.Vector3(s.x0 + Math.abs(s.dx) / 2 + pad, s.y + 2.25 * s.scale, s.z0 + Math.abs(s.dz) / 2 + pad));
  }
  const bounds = specs.length ? routeBounds.getBoundingSphere(new T.Sphere()) : new T.Sphere(new T.Vector3(...sphereCenter), 0);
  // Keep the old caller-provided bound as a conservative hint, not an unsafe replacement.
  if (sphereRadius > 0 && Number.isFinite(sphereRadius) && sphereCenter.every(Number.isFinite)) {
    bounds.union(new T.Sphere(new T.Vector3(...sphereCenter), sphereRadius));
  }

  function batch(label: string, geometry: T.BufferGeometry, material: T.Material, count: number) {
    const draw = new T.InstancedMesh(geometry, material, count);
    draw.name = `${name} · ${label}`;
    draw.castShadow = false;
    draw.receiveShadow = false;
    draw.boundingSphere = bounds.clone();
    draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(draw);
    draws.push(draw);
    return draw;
  }

  const styles: CrowdStyle[] = ['skirt', 'jacket'];
  const styleGroups = styles.map(style => {
    const indices = specs.flatMap((s, i) => (s.style ?? (i % 2 ? 'jacket' : 'skirt')) === style ? [i] : []);
    if (!indices.length) return undefined;
    const bodies = batch(`${style} clothing`, ownGeo(buildGarmentGeometry(style)), bodyMat, indices.length);
    const features = batch(`${style} faces and accessories`, ownGeo(buildFeaturesGeometry(spirit, style)), featureMat, indices.length);
    // The parts have identical transforms; upload the shared matrix buffer only once.
    features.instanceMatrix = bodies.instanceMatrix;
    return {indices, bodies, features};
  }).filter((entry): entry is NonNullable<typeof entry> => !!entry);
  const legs = specs.length ? batch('walking legs', ownGeo(buildLegGeometry()), legMat, specs.length * 2) : undefined;
  const propOf = (s: CrowdWalkerSpec, i: number): CrowdProp => s.prop ?? (i % 3 === 0 ? 'lantern' : i % 3 === 1 ? 'banner' : 'none');
  const lanternIndices = specs.flatMap((s, i) => propOf(s, i) === 'lantern' ? [i] : []);
  const bannerIndices = specs.flatMap((s, i) => propOf(s, i) === 'banner' ? [i] : []);
  const lanterns = lanternIndices.length ? batch('carried lanterns', ownGeo(buildLanternGeometry()), propMat, lanternIndices.length) : undefined;
  const banners = bannerIndices.length ? batch('marigold banners', ownGeo(buildBannerGeometry()), propMat, bannerIndices.length) : undefined;
  const color = new T.Color();
  for (const style of styleGroups) {
    style.indices.forEach((index, i) => style.bodies.setColorAt(i, color.set(specs[index].color)));
    if (style.bodies.instanceColor) style.bodies.instanceColor.needsUpdate = true;
  }
  const bannerColors = ['#f46d9f', '#5bd3c4', '#ffc75b', '#bd89e5'];
  bannerIndices.forEach((index, i) => banners!.setColorAt(i, color.set(bannerColors[index % bannerColors.length])));
  if (banners?.instanceColor) banners.instanceColor.needsUpdate = true;
  const lanternColors = ['#fff2d1', '#ffe3af', '#ffd18c', '#fff0bb'];
  lanternIndices.forEach((index, i) => lanterns!.setColorAt(i, color.set(lanternColors[index % lanternColors.length])));
  if (lanterns?.instanceColor) lanterns.instanceColor.needsUpdate = true;

  const matrix = new T.Matrix4(), position = new T.Vector3(), scale = new T.Vector3();
  const rotation = new T.Quaternion(), yawRotation = new T.Quaternion(), legRotation = new T.Quaternion();
  const euler = new T.Euler(), axisY = new T.Vector3(0, 1, 0), axisX = new T.Vector3(1, 0, 0);
  const pose: CrowdPose = {x: 0, z: 0, yaw: 0, bob: 0, sway: 0, stride: 0};
  const poses = specs.map(() => ({...pose}));

  function poseAt(time: number) {
    specs.forEach((s, i) => streetCrowdPose(s, time, poses[i]));
    for (const style of styleGroups) {
      style.indices.forEach((index, i) => {
        const s = specs[index], p = poses[index];
        position.set(p.x, s.y + p.bob, p.z);
        euler.set(0, p.yaw, p.sway);
        rotation.setFromEuler(euler);
        scale.setScalar(s.scale);
        style.bodies.setMatrixAt(i, matrix.compose(position, rotation, scale));
      });
      style.bodies.instanceMatrix.needsUpdate = true;
    }
    specs.forEach((s, i) => {
      const p = poses[i], c = Math.cos(p.yaw), sn = Math.sin(p.yaw);
      yawRotation.setFromAxisAngle(axisY, p.yaw);
      for (let side = 0; side < 2; side++) {
        const hip = (side === 0 ? -.078 : .078) * s.scale;
        position.set(p.x + c * hip, s.y + .38 * s.scale + p.bob, p.z - sn * hip);
        legRotation.setFromAxisAngle(axisX, p.stride * (side === 0 ? .24 : -.24));
        rotation.copy(yawRotation).multiply(legRotation);
        scale.setScalar(s.scale);
        legs!.setMatrixAt(i * 2 + side, matrix.compose(position, rotation, scale));
      }
    });
    if (legs) legs.instanceMatrix.needsUpdate = true;
    const poseProps = (indices: number[], draw: T.InstancedMesh | undefined) => {
      if (!draw) return;
      indices.forEach((index, i) => {
        const s = specs[index], p = poses[index], c = Math.cos(p.yaw), sn = Math.sin(p.yaw);
        const hand = .23 * s.scale, forward = .03 * s.scale;
        position.set(p.x + c * hand + sn * forward, s.y + .76 * s.scale + p.bob, p.z - sn * hand + c * forward);
        rotation.setFromAxisAngle(axisY, p.yaw);
        scale.setScalar(s.scale);
        draw.setMatrixAt(i, matrix.compose(position, rotation, scale));
      });
      draw.instanceMatrix.needsUpdate = true;
    };
    poseProps(lanternIndices, lanterns);
    poseProps(bannerIndices, banners);
  }

  poseAt(0);
  let elapsed = 0, lastTime = 0, disposed = false;
  const worldBounds = new T.Sphere();
  return {
    count: specs.length, group, bounds, bodies: styleGroups[0]?.bodies, lanterns, banners,
    update(time: number, motion: boolean, camera?: T.Vector3, frustum?: T.Frustum) {
      if (disposed) return;
      const delta = Number.isFinite(time) ? T.MathUtils.clamp(time - lastTime, 0, .1) : 0;
      if (Number.isFinite(time)) lastTime = time;
      if (motion) elapsed += delta;
      // Visibility follows the view even when motion is off; animation then stays frozen.
      group.updateWorldMatrix(true, false);
      worldBounds.copy(bounds).applyMatrix4(group.matrixWorld);
      group.visible = (!frustum || frustum.intersectsSphere(worldBounds)) && (!camera || worldBounds.distanceToPoint(camera) < 90);
      if (motion && group.visible) poseAt(elapsed);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.removeFromParent();
      draws.forEach(draw => draw.dispose());
      geometries.forEach(geo => geo.dispose());
      materials.forEach(material => material.dispose());
    },
  };
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const LIVING_PALETTE = ['#d94e6f', '#26948a', '#e39632', '#7e4ea8', '#3c6fc2', '#c85a3b', '#e0b34c', '#3c8a5e'];
const SPIRIT_PALETTE = ['#ff74c6', '#3ee8df', '#ffb84d', '#b87cff', '#5caeff', '#ff8754', '#ffe16b', '#6df5b2'];

export type CrowdCollider = {minX: number; maxX: number; minZ: number; maxZ: number; minY?: number; maxY?: number};

type Segment = {x0: number; z0: number; dx: number; dz: number};
const endpoints = (s: Segment) => [s.x0 - s.dx / 2, s.z0 - s.dz / 2, s.x0 + s.dx / 2, s.z0 + s.dz / 2] as const;

/** Exact line-vs-expanded-AABB test; narrow posts cannot slip between samples. */
function segmentHitsRect(s: Segment, minX: number, maxX: number, minZ: number, maxZ: number): boolean {
  const [ax, az, bx, bz] = endpoints(s);
  let lo = 0, hi = 1;
  for (const [start, delta, min, max] of [[ax, bx - ax, minX, maxX], [az, bz - az, minZ, maxZ]]) {
    if (Math.abs(delta) < 1e-9) { if (start < min || start > max) return false; continue; }
    let a = (min - start) / delta, b = (max - start) / delta;
    if (a > b) [a, b] = [b, a];
    lo = Math.max(lo, a); hi = Math.min(hi, b);
    if (lo > hi) return false;
  }
  return true;
}

function distanceToSegment(x: number, z: number, s: Segment): number {
  const [ax, az, bx, bz] = endpoints(s), dx = bx - ax, dz = bz - az;
  const t = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

// Reserve the existing ground-level guided route and the full plaza parade lane
// for a future living-town hook. Spatial buckets keep dense samples cheap to query.
const tourCellSize = 4;
let livingTourCells: Map<string, [number, number][]> | undefined;
function livingTourClear(s: Segment): boolean {
  if (!livingTourCells) {
    livingTourCells = new Map();
    const reserve = (x: number, z: number) => {
      const key = `${Math.floor(x / tourCellSize)},${Math.floor(z / tourCellSize)}`;
      const cell = livingTourCells!.get(key) ?? [];
      cell.push([x, z]); livingTourCells!.set(key, cell);
    };
    for (let i = 0; i <= 10000; i++) {
      const [x, y, z] = journeyPose(i / 10000).position;
      if (y <= 3.5) reserve(x, z);
    }
    for (let i = 0; i < 512; i++) {
      const pose = livingParadePose(i / 512 * TAU);
      reserve(pose.x, pose.z);
    }
  }
  const [ax, az, bx, bz] = endpoints(s), clearance = 1.7;
  for (let x = Math.floor((Math.min(ax, bx) - clearance) / tourCellSize); x <= Math.floor((Math.max(ax, bx) + clearance) / tourCellSize); x++) {
    for (let z = Math.floor((Math.min(az, bz) - clearance) / tourCellSize); z <= Math.floor((Math.max(az, bz) + clearance) / tourCellSize); z++) {
      if (livingTourCells.get(`${x},${z}`)?.some(([px, pz]) => distanceToSegment(px, pz, s) < clearance)) return false;
    }
  }
  return true;
}

function routesSeparated(s: Segment, others: readonly Segment[], minDistance = .85): boolean {
  const [ax, az, bx, bz] = endpoints(s);
  for (const other of others) {
    const [cx, cz, dx, dz] = endpoints(other);
    const cross = (x1: number, z1: number, x2: number, z2: number) => x1 * z2 - z1 * x2;
    const denominator = cross(bx - ax, bz - az, dx - cx, dz - cz);
    if (Math.abs(denominator) > 1e-9) {
      const t = cross(cx - ax, cz - az, dx - cx, dz - cz) / denominator;
      const u = cross(cx - ax, cz - az, bx - ax, bz - az) / denominator;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return false;
    }
    if (Math.min(distanceToSegment(ax, az, other), distanceToSegment(bx, bz, other),
      distanceToSegment(cx, cz, s), distanceToSegment(dx, dz, s)) < minDistance) return false;
  }
  return true;
}

function samplesClear(s: Segment, clear: (x: number, z: number) => boolean): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(s.dx, s.dz) / .2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps - .5;
    if (!clear(s.x0 + s.dx * t, s.z0 + s.dz * t)) return false;
  }
  return true;
}

function livingPathValid(s: Segment, colliders: readonly CrowdCollider[]): boolean {
  // Never send a decorative walker through the family home or mausoleum.
  if (segmentHitsRect(s, -29, -13, -23, -6) || segmentHitsRect(s, 62, 70, -26, -16)) return false;
  for (const c of colliders) {
    if ((c.maxY ?? Infinity) <= .15 || (c.minY ?? -Infinity) >= 1.85) continue;
    if (segmentHitsRect(s, c.minX - .42, c.maxX + .42, c.minZ - .42, c.maxZ + .42)) return false;
  }
  return samplesClear(s, (x, z) => groundRooms.some((r: number[]) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]));
}

function variation(i: number, rng: () => number, palette: string[]) {
  return {
    scale: i % 9 === 0 ? .79 + rng() * .06 : .9 + rng() * .19,
    color: palette[i % palette.length],
    style: (i % 2 ? 'jacket' : 'skirt') as CrowdStyle,
    prop: (i % 4 === 0 ? 'lantern' : i % 4 === 1 ? 'banner' : 'none') as CrowdProp,
    gaitPhase: i * 1.17,
  };
}

/** Ready for a living-town scene hook: existing paving only, with collision-safe patrols. */
export function generateLivingCrowdSpecs(count = 64, colliders: readonly CrowdCollider[] = []): CrowdWalkerSpec[] {
  const wanted = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const rng = seeded(202611);
  const zones = [
    {xMin: -2.9, xMax: -1.85, zMin: -39, zMax: -5, alongZ: true},
    {xMin: 1.85, xMax: 2.9, zMin: -39, zMax: -5, alongZ: true},
    {xMin: -8, xMax: 8, zMin: -46, zMax: -34.5, alongZ: false},
    {xMin: 30.9, xMax: 39, zMin: -32, zMax: -9, alongZ: true},
    {xMin: 29, xMax: 46.5, zMin: -58, zMax: -40.5, alongZ: false},
    {xMin: -43, xMax: -25, zMin: -43, zMax: -25, alongZ: false},
    {xMin: 44.5, xMax: 52.5, zMin: -31, zMax: -8, alongZ: true},
  ];
  const specs: CrowdWalkerSpec[] = [];
  for (let attempt = 0; specs.length < wanted && attempt < wanted * 80; attempt++) {
    const zone = zones[attempt % zones.length];
    const span = 1.8 + rng() * 3.4;
    const segment = {
      x0: zone.xMin + rng() * (zone.xMax - zone.xMin),
      z0: zone.zMin + rng() * (zone.zMax - zone.zMin),
      dx: zone.alongZ ? 0 : span,
      dz: zone.alongZ ? span : 0,
    };
    if (!livingPathValid(segment, colliders) || !routesSeparated(segment, specs) || !livingTourClear(segment)) continue;
    const i = specs.length;
    specs.push({...segment, y: 0, speed: .08 + rng() * .07, phase: rng() * 2, ...variation(i, rng, LIVING_PALETTE), formation: 'stroll'});
  }
  return specs;
}

function afterlifePathValid(s: Segment, blocked?: (x: number, z: number) => boolean): boolean {
  return samplesClear(s, (x, z) => {
    // Calle de los Espíritus' actual public paving, away from the terrace welcome and opera parade.
    if (x < 72.3 || x > 91.1 || z < -151.5 || z > -108.5) return false;
    return !blocked?.(x, z);
  });
}

/** A small, synchronised lantern procession and individually paced sidewalk strollers. */
export function generateAfterlifeCrowdSpecs(count = 24, floorY = 82.055, isBlocked?: (x: number, z: number) => boolean): CrowdWalkerSpec[] {
  const wanted = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const rng = seeded(884217);
  const specs: CrowdWalkerSpec[] = [];
  const processionSize = Math.min(4, wanted);
  // The lane is selected only if every member's entire path is clear. Members
  // share timing and travel vector, so their spacing stays constant on turns.
  // Fallback lanes let the procession adapt if another district adds a fixture.
  const formationLanes: [number, number][] = [[90, -141], [73.5, -147], [90, -116]];
  for (const x of [73.5, 76, 83.5, 86.5, 89.5]) for (const z of [-146, -138, -130, -122, -115]) formationLanes.push([x, z]);
  for (const [x, z] of formationLanes) {
    if (!processionSize) break;
    const line = Array.from({length: processionSize}, (_, i) => ({x0: x, z0: z + i * 1.4, dx: 0, dz: 2.2}));
    if (!line.every(segment => afterlifePathValid(segment, isBlocked))) continue;
    line.forEach((segment, i) => specs.push({...segment, y: floorY, speed: .095, phase: .38,
      ...variation(i, rng, SPIRIT_PALETTE), prop: i % 2 ? 'banner' : 'lantern', formation: 'parade'}));
    break;
  }
  const zones = [
    {xMin: 73.0, xMax: 77.2, zMin: -150, zMax: -110},
    {xMin: 83.3, xMax: 90.4, zMin: -150, zMax: -110},
  ];
  for (let attempt = 0; specs.length < wanted && attempt < wanted * 100; attempt++) {
    const zone = zones[attempt % zones.length];
    const segment = {x0: zone.xMin + rng() * (zone.xMax - zone.xMin), z0: zone.zMin + rng() * (zone.zMax - zone.zMin), dx: 0, dz: 1.8 + rng() * 3.2};
    if (!afterlifePathValid(segment, isBlocked) || !routesSeparated(segment, specs)) continue;
    const i = specs.length;
    specs.push({...segment, y: floorY, speed: .075 + rng() * .065, phase: rng() * 2, ...variation(i, rng, SPIRIT_PALETTE), formation: 'stroll'});
  }
  return specs;
}
