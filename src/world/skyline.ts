import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {random} from './materials';
import {terrainHeight} from './terrain.mjs';
import {createFacadeMaterial} from './architecture';

/**
 * Skyline layer for the living town: a cheap, instanced outer ring that sits
 * between the detailed streets and the far horizon.
 *
 * - Colonial rooftops with parapets: one instanced facade draw for the
 *   plaster bodies (the shared facade shader draws the windows), one for the
 *   terracotta roof slabs and one for the merged parapet rings.
 * - Bell tower silhouette with a swinging bell: one merged dark tower and one
 *   bronze bell on a pivot, swung in `update` with no per-frame allocation.
 * - Pennants swaying in wind on outer buildings: one instanced draw whose
 *   vertex shader bends each flag by its per-instance phase.
 * - Low-poly ring of distant hills with fog blending: one curtain mesh whose
 *   shader fades into the scene fog.
 *
 * Everything is static except two uniforms and one pivot rotation, so the
 * layer costs eight draws and about fifteen thousand triangles. It needs no
 * canvas textures and no lights of its own.
 */

/** Town centre shared with the terrain, the far vista and the night sky. */
export const SKYLINE_CENTER = {x: 12, z: -34} as const;
/** Outer buildings in the ring. Kept in one place so tests can pin the budget. */
export const SKYLINE_BUILDING_COUNT = 168;
/** Hills curtain segments around the full circle. */
export const SKYLINE_HILL_SEGMENTS = 128;
/** Hills curtain radius in metres from the town centre. */
export const SKYLINE_HILL_RADIUS = 360;
/** Bell tower distance in metres from the town centre. */
export const SKYLINE_BELL_TOWER_RADIUS = 230;
/** Bell tower bearing, just west of due north so it reads from the plaza. */
export const SKYLINE_BELL_TOWER_ANGLE = -1.65;
/** Maximum bell swing in radians. */
export const SKYLINE_BELL_SWING = 0.42;
/** Bell swing angular speed in radians per second. */
export const SKYLINE_BELL_SPEED = 1.9;

const PLASTER_TINTS = ['#e0c090', '#d18a41', '#bf4f68', '#268e91', '#485b91', '#a34e34'];
const PENNANT_COLORS = ['#f29821', '#e83c78', '#46b5a4', '#ffc852', '#813f8b'];
const ROOF_TINT = '#8c4a34';
const PARAPET_TINT = '#d8c8a8';

/**
 * Bell swing angle at `time` seconds. Pure and bounded so the motion can be
 * checked without a renderer; non-finite input rests the bell.
 */
export function bellSwingAngle(time: number): number {
  if (!Number.isFinite(time)) return 0;
  return SKYLINE_BELL_SWING * Math.sin(time * SKYLINE_BELL_SPEED);
}

/**
 * Wind gust factor at `time` seconds, in [0.1, 1]. Mirrors the gust term in
 * the pennant shader so tests can pin the sway without a GPU.
 */
export function skylineWind(time: number): number {
  if (!Number.isFinite(time)) return 0.55;
  return 0.55 + 0.45 * Math.sin(time * 0.9 + 0.7);
}

/**
 * How far the hills curtain rises above the terrain at `angle` radians.
 * Pure sum of sines: deterministic, finite, and always positive so the ring
 * forms a second ridge behind the landscape instead of being buried by it.
 */
export function hillLiftAt(angle: number): number {
  if (!Number.isFinite(angle)) return 34;
  return 34 + 16 * Math.sin(angle * 3 + 1.2) + 8 * Math.sin(angle * 7 + 0.5) + 4 * Math.sin(angle * 11 + 2.0);
}

/** Absolute top height of the hills curtain at `angle` and `radius`. */
export function hillHeightAt(angle: number, radius = SKYLINE_HILL_RADIUS): number {
  const x = SKYLINE_CENTER.x + Math.cos(angle) * radius;
  const z = SKYLINE_CENTER.z + Math.sin(angle) * radius;
  return terrainHeight(x, z) + hillLiftAt(angle);
}

export type SkylineBuilding = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
  tintIndex: number;
  hasPennant: boolean;
  pennantPhase: number;
};

/**
 * Deterministic outer-ring placements. Even angular spacing with jitter
 * avoids clumps, every building sits on the terrain, and every third roof
 * carries a pennant. Pure so the layout can be audited without WebGL.
 */
export function skylineBuildingPlacements(count = SKYLINE_BUILDING_COUNT): SkylineBuilding[] {
  const rng = random(20261202);
  const placements: SkylineBuilding[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.06;
    const radius = 138 + rng() * 67;
    const x = SKYLINE_CENTER.x + Math.cos(angle) * radius;
    const z = SKYLINE_CENTER.z + Math.sin(angle) * radius;
    const y = terrainHeight(x, z) - 0.6;
    const w = 6 + rng() * 5.5;
    const d = 6 + rng() * 5.5;
    const h = 7.5 + rng() * 9.5;
    const yaw = -angle + Math.PI / 2 + (rng() - 0.5) * 0.24;
    placements.push({
      x,
      y,
      z,
      w,
      h,
      d,
      yaw,
      tintIndex: Math.floor(rng() * PLASTER_TINTS.length),
      hasPennant: i % 3 === 0,
      pennantPhase: rng() * Math.PI * 2,
    });
  }
  return placements;
}

/** Bell tower world position and ground height. */
export function skylineBellTowerPlacement(): {x: number; y: number; z: number; yaw: number} {
  const x = SKYLINE_CENTER.x + Math.cos(SKYLINE_BELL_TOWER_ANGLE) * SKYLINE_BELL_TOWER_RADIUS;
  const z = SKYLINE_CENTER.z + Math.sin(SKYLINE_BELL_TOWER_ANGLE) * SKYLINE_BELL_TOWER_RADIUS;
  const y = terrainHeight(x, z) - 1;
  const yaw = Math.atan2(SKYLINE_CENTER.x - x, SKYLINE_CENTER.z - z);
  return {x, y, z, yaw};
}

const unitBox = () => new T.BoxGeometry(1, 1, 1);

/** One merged parapet ring in unit space: four low walls on the roof edge. */
function parapetRingGeometry(): T.BufferGeometry {
  const t = 0.045;
  const off = 0.5 - t / 2;
  const wall = (w: number, d: number, x: number, z: number) => {
    const g = new T.BoxGeometry(w, 1, d);
    g.translate(x, 0.5, z);
    return g;
  };
  const parts = [
    wall(1, t, 0, off),
    wall(1, t, 0, -off),
    wall(t, 1 - 2 * t, off, 0),
    wall(t, 1 - 2 * t, -off, 0),
  ];
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('skyline parapet ring did not merge');
  return merged;
}

/** Triangular pennant: pole at the origin, tip at +x, bent by the shader. */
function pennantGeometry(): T.BufferGeometry {
  const length = 1.9;
  const height = 0.55;
  const steps = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = u * length;
    const half = (height / 2) * (1 - u);
    positions.push(x, half, 0, x, -half, 0);
    uvs.push(u, 1, u, 0);
    normals.push(0, 0, 1, 0, 0, 1);
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

const pennantVertexShader = `
attribute float aPhase;
uniform float uTime;
varying vec2 vUv;
varying vec3 vColor;
varying float vSway;
#include <common>
#include <fog_pars_vertex>
void main(){
  vUv = uv;
  vColor = instanceColor;
  float bend = uv.x * uv.x;
  float gust = 0.55 + 0.45 * sin(uTime * 0.9 + aPhase * 0.7);
  float sway = sin(uTime * 3.4 + aPhase) * 0.22 * bend * gust;
  float flutter = sin(uTime * 7.0 + aPhase * 2.0 + uv.x * 6.0) * 0.08 * bend;
  vec3 p = position;
  p.y += sway + gust * 0.06 * bend;
  p.z += flutter + sway * 0.35;
  vSway = sway;
  vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const pennantFragmentShader = `
varying vec2 vUv;
varying vec3 vColor;
varying float vSway;
#include <common>
#include <fog_pars_fragment>
void main(){
  vec3 col = vColor * (0.92 + vSway * 0.35);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const hillsVertexShader = `
varying vec3 vColor;
#include <common>
#include <fog_pars_vertex>
void main(){
  vColor = color;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const hillsFragmentShader = `
varying vec3 vColor;
#include <common>
#include <fog_pars_fragment>
void main(){
  gl_FragColor = vec4(vColor, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Low-poly hills curtain: a faceted band that rises above the terrain. */
function hillsGeometry(): T.BufferGeometry {
  const segments = SKYLINE_HILL_SEGMENTS;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const bottom = new T.Color('#1e1a38');
  const top = new T.Color('#3a3560');
  const tmp = new T.Color();
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const x = SKYLINE_CENTER.x + Math.cos(angle) * SKYLINE_HILL_RADIUS;
    const z = SKYLINE_CENTER.z + Math.sin(angle) * SKYLINE_HILL_RADIUS;
    const ground = terrainHeight(x, z);
    const topY = ground + hillLiftAt(angle);
    const shade = 0.92 + 0.08 * Math.sin(angle * 5 + 1.3);
    positions.push(x, ground - 6, z, x, topY, z);
    tmp.copy(bottom).multiplyScalar(shade);
    colors.push(tmp.r, tmp.g, tmp.b);
    tmp.copy(top).multiplyScalar(shade);
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Merged bell tower silhouette in local space, origin at the base centre. */
function bellTowerGeometry(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const add = (geometry: T.BufferGeometry, x: number, y: number, z: number) => {
    geometry.translate(x, y, z);
    parts.push(geometry);
  };
  add(new T.BoxGeometry(10, 1.2, 10), 0, 0.6, 0);
  add(new T.BoxGeometry(7.5, 30, 7.5), 0, 16.2, 0);
  add(new T.BoxGeometry(8.6, 0.7, 8.6), 0, 31.55, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(new T.BoxGeometry(1.1, 6, 1.1), sx * 2.6, 34.9, sz * 2.6);
    }
  }
  add(new T.BoxGeometry(7.8, 0.8, 7.8), 0, 38.3, 0);
  const dome = new T.ConeGeometry(4.6, 5.5, 4);
  dome.rotateY(Math.PI / 4);
  add(dome, 0, 41.45, 0);
  add(new T.ConeGeometry(0.5, 2, 6), 0, 45.2, 0);
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error('skyline bell tower did not merge');
  return merged;
}

/** Bronze bell profile, hanging from the pivot at the origin. */
function bellGeometry(): T.BufferGeometry {
  const points = [
    new T.Vector2(0, 0),
    new T.Vector2(0.22, 0),
    new T.Vector2(0.3, -0.25),
    new T.Vector2(0.38, -0.8),
    new T.Vector2(0.48, -1.4),
    new T.Vector2(0.68, -1.85),
    new T.Vector2(0.78, -2.05),
    new T.Vector2(0.78, -2.2),
  ];
  return new T.LatheGeometry(points, 12);
}

export type SkylineLayer = {
  root: T.Group;
  bellPivot: T.Group;
  pennantMaterial: T.ShaderMaterial;
  update: (time: number) => void;
  dispose: () => void;
};

/**
 * Build the skyline layer under `parent`. The caller owns the frame loop:
 * call `update(elapsed)` while the living realm is visible and `dispose()`
 * when the world is torn down.
 */
export function createSkylineLayer(parent: T.Object3D): SkylineLayer {
  const root = new T.Group();
  root.name = 'Skyline layer';
  parent.add(root);
  const disposables: {dispose: () => void}[] = [];
  const own = <T extends {dispose: () => void}>(value: T): T => {
    disposables.push(value);
    return value;
  };

  // Distant hills ring with fog blending.
  const hillsGeo = own(hillsGeometry());
  const hillsMat = own(
    new T.ShaderMaterial({
      fog: true,
      vertexColors: true,
      side: T.DoubleSide,
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {}]),
      vertexShader: hillsVertexShader,
      fragmentShader: hillsFragmentShader,
    }),
  );
  const hills = new T.Mesh(hillsGeo, hillsMat);
  hills.name = 'Skyline layer distant hills ring';
  hills.userData.cityZone = 'skyline-layer';
  hills.frustumCulled = false;
  root.add(hills);

  // Colonial rooftops with parapets, all instanced from one facade shader.
  const placements = skylineBuildingPlacements();
  const facadeMat = own(createFacadeMaterial({glow: 1, haze: '#1c1b4a', hazeAmount: 0.22}));
  const bodyGeo = own(unitBox());
  const roofGeo = own(unitBox());
  const parapetGeo = own(parapetRingGeometry());
  const matrix = new T.Matrix4();
  const position = new T.Vector3();
  const quaternion = new T.Quaternion();
  const scale = new T.Vector3();
  const euler = new T.Euler();
  const tint = new T.Color();

  const bodies = new T.InstancedMesh(bodyGeo, facadeMat, placements.length);
  bodies.name = 'Skyline layer colonial buildings';
  bodies.userData.cityZone = 'skyline-layer';
  bodies.castShadow = false;
  bodies.receiveShadow = false;
  placements.forEach((p, i) => {
    position.set(p.x, p.y + p.h / 2, p.z);
    euler.set(0, p.yaw, 0);
    quaternion.setFromEuler(euler);
    scale.set(p.w, p.h, p.d);
    matrix.compose(position, quaternion, scale);
    bodies.setMatrixAt(i, matrix);
    bodies.setColorAt(i, tint.set(PLASTER_TINTS[p.tintIndex]));
  });
  bodies.instanceMatrix.needsUpdate = true;
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  bodies.computeBoundingSphere();
  root.add(bodies);

  const roofs = new T.InstancedMesh(roofGeo, facadeMat, placements.length);
  roofs.name = 'Skyline layer terracotta roofs';
  roofs.userData.cityZone = 'skyline-layer';
  roofs.castShadow = false;
  roofs.receiveShadow = false;
  placements.forEach((p, i) => {
    position.set(p.x, p.y + p.h + 0.14, p.z);
    euler.set(0, p.yaw, 0);
    quaternion.setFromEuler(euler);
    scale.set(p.w * 1.04, 0.28, p.d * 1.04);
    matrix.compose(position, quaternion, scale);
    roofs.setMatrixAt(i, matrix);
    roofs.setColorAt(i, tint.set(ROOF_TINT));
  });
  roofs.instanceMatrix.needsUpdate = true;
  if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;
  roofs.computeBoundingSphere();
  root.add(roofs);

  const parapets = new T.InstancedMesh(parapetGeo, facadeMat, placements.length);
  parapets.name = 'Skyline layer roof parapets';
  parapets.userData.cityZone = 'skyline-layer';
  parapets.castShadow = false;
  parapets.receiveShadow = false;
  placements.forEach((p, i) => {
    position.set(p.x, p.y + p.h + 0.28 + 0.275, p.z);
    euler.set(0, p.yaw, 0);
    quaternion.setFromEuler(euler);
    scale.set(p.w, 0.55, p.d);
    matrix.compose(position, quaternion, scale);
    parapets.setMatrixAt(i, matrix);
    parapets.setColorAt(i, tint.set(PARAPET_TINT));
  });
  parapets.instanceMatrix.needsUpdate = true;
  if (parapets.instanceColor) parapets.instanceColor.needsUpdate = true;
  parapets.computeBoundingSphere();
  root.add(parapets);

  // Pennants swaying in wind on outer buildings: poles plus one shader draw.
  const pennantPlacements = placements.filter((p) => p.hasPennant);
  const poleGeo = own(new T.CylinderGeometry(0.03, 0.03, 1, 5));
  const poleMat = own(new T.MeshBasicMaterial({color: '#2a2438', fog: true}));
  const poles = new T.InstancedMesh(poleGeo, poleMat, Math.max(1, pennantPlacements.length));
  poles.name = 'Skyline layer pennant poles';
  poles.userData.cityZone = 'skyline-layer';
  poles.castShadow = false;
  poles.receiveShadow = false;
  pennantPlacements.forEach((p, i) => {
    position.set(p.x, p.y + p.h + 0.28 + 1.1, p.z);
    quaternion.identity();
    scale.set(1, 2.2, 1);
    matrix.compose(position, quaternion, scale);
    poles.setMatrixAt(i, matrix);
  });
  poles.instanceMatrix.needsUpdate = true;
  poles.computeBoundingSphere();
  root.add(poles);

  const pennantGeo = own(pennantGeometry());
  const phases = new Float32Array(pennantPlacements.length);
  pennantPlacements.forEach((p, i) => {
    phases[i] = p.pennantPhase;
  });
  pennantGeo.setAttribute('aPhase', new T.InstancedBufferAttribute(phases, 1));
  const pennantMat = own(
    new T.ShaderMaterial({
      fog: true,
      side: T.DoubleSide,
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {uTime: {value: 0}}]),
      vertexShader: pennantVertexShader,
      fragmentShader: pennantFragmentShader,
    }),
  );
  const pennants = new T.InstancedMesh(pennantGeo, pennantMat, Math.max(1, pennantPlacements.length));
  pennants.name = 'Skyline layer wind pennants';
  pennants.userData.cityZone = 'skyline-layer';
  pennants.castShadow = false;
  pennants.receiveShadow = false;
  const windYaw = 0.35;
  pennantPlacements.forEach((p, i) => {
    position.set(p.x, p.y + p.h + 0.28 + 2.2 - 0.28, p.z);
    euler.set(0, p.yaw + windYaw, 0);
    quaternion.setFromEuler(euler);
    scale.set(1.25, 1.25, 1.25);
    matrix.compose(position, quaternion, scale);
    pennants.setMatrixAt(i, matrix);
    pennants.setColorAt(i, tint.set(PENNANT_COLORS[i % PENNANT_COLORS.length]));
  });
  pennants.instanceMatrix.needsUpdate = true;
  if (pennants.instanceColor) pennants.instanceColor.needsUpdate = true;
  pennants.computeBoundingSphere();
  root.add(pennants);

  // Bell tower silhouette with a swinging bell.
  const towerPlacement = skylineBellTowerPlacement();
  const towerGeo = own(bellTowerGeometry());
  const towerMat = own(new T.MeshBasicMaterial({color: '#221a3d', fog: true}));
  const tower = new T.Mesh(towerGeo, towerMat);
  tower.name = 'Skyline layer bell tower silhouette';
  tower.userData.cityZone = 'skyline-layer';
  tower.position.set(towerPlacement.x, towerPlacement.y, towerPlacement.z);
  tower.rotation.y = towerPlacement.yaw;
  tower.castShadow = false;
  tower.receiveShadow = false;
  root.add(tower);

  const bellPivot = new T.Group();
  bellPivot.name = 'Skyline layer bell pivot';
  bellPivot.position.set(towerPlacement.x, towerPlacement.y + 37.5, towerPlacement.z);
  bellPivot.rotation.y = towerPlacement.yaw;
  root.add(bellPivot);
  const bellGeo = own(bellGeometry());
  const bellMat = own(new T.MeshBasicMaterial({color: '#c9973f', fog: true}));
  const bell = new T.Mesh(bellGeo, bellMat);
  bell.name = 'Skyline layer swinging bell';
  bell.userData.cityZone = 'skyline-layer';
  bell.castShadow = false;
  bell.receiveShadow = false;
  bellPivot.add(bell);

  const update = (time: number) => {
    const t = Number.isFinite(time) ? time : 0;
    pennantMat.uniforms.uTime.value = t;
    bellPivot.rotation.z = bellSwingAngle(t);
  };
  update(0);

  const dispose = () => {
    root.removeFromParent();
    disposables.forEach((d) => d.dispose());
    disposables.length = 0;
  };

  return {root, bellPivot, pennantMaterial: pennantMat, update, dispose};
}
