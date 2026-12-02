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

/** Twinkling village lights on the distant hills (Free Roam polish). One draw. */
export const SKYLINE_VILLAGE_LIGHT_COUNT = 96;
/** Drifting lantern balloons rising slowly (Free Roam polish). One draw. */
export const SKYLINE_LANTERN_BALLOON_COUNT = 24;
/** Soft cloud layers drifting behind the cemetery (Free Roam polish). */
export const SKYLINE_CLOUD_LAYER_COUNT = 4;
/** Height above the terrain at which the village lights sit. */
export const SKYLINE_VILLAGE_LIGHT_HEIGHT = 10;
/** Height band for the drifting lantern balloons. */
export const SKYLINE_LANTERN_BALLOON_HEIGHT = 34;
/** Slow rise speed of the lantern balloons in metres per second. */
export const SKYLINE_LANTERN_BALLOON_RISE = 0.34;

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

/** Soft radial fall-off texture painted to a canvas: no external image assets. */
function createRadialTexture(inner: string, mid: string, outer: string, size = 64): T.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }
  if (typeof ctx.createRadialGradient === 'function') {
    const h = size / 2, g = ctx.createRadialGradient(h, h, 0, h, h, h);
    if (g && typeof g.addColorStop === 'function') {
      g.addColorStop(0, inner);
      g.addColorStop(0.4, mid);
      g.addColorStop(1, outer);
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = inner;
    }
  } else {
    ctx.fillStyle = inner;
  }
  ctx.fillRect(0, 0, size, size);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/** Lights placed on / above the distant hills, one per instance position. */
function villageLightsGeometry(count: number): T.BufferGeometry {
  const rng = random(20261203);
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const hues = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.1;
    const radius = SKYLINE_HILL_RADIUS * (0.78 + rng() * 0.3);
    const x = SKYLINE_CENTER.x + Math.cos(angle) * radius;
    const z = SKYLINE_CENTER.z + Math.sin(angle) * radius;
    const y = terrainHeight(x, z) + SKYLINE_VILLAGE_LIGHT_HEIGHT + rng() * 12;
    positions.set([x, y, z], i * 3);
    phases[i] = rng() * Math.PI * 2;
    hues[i] = 0.06 + rng() * 0.05;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new T.InstancedBufferAttribute(phases, 1));
  geometry.setAttribute('aHue', new T.InstancedBufferAttribute(hues, 1));
  return geometry;
}

const villageLightsVertexShader = `
attribute float aPhase;
attribute float aHue;
uniform float uTime;
varying vec3 vColor;
varying float vAlpha;
#include <common>
#include <fog_pars_vertex>
void main(){
  float twinkle = 0.3 + 0.7 * sin(uTime * 2.3 + aPhase * 1.4);
  float pulse = 0.5 + 0.5 * sin(uTime * 1.6 + aPhase);
  vColor = vec3(1.0, 0.9 + aHue, 0.68 + aHue * 0.45);
  vAlpha = twinkle * pulse;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = 1.5 + 1.3 * twinkle;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const villageLightsFragmentShader = `
varying vec3 vColor;
varying float vAlpha;
#include <common>
#include <fog_pars_fragment>
void main(){
  float r = dot(gl_PointCoord - 0.5, gl_PointCoord - 0.5) * 4.0;
  float a = exp(-r * 3.6) * vAlpha;
  if(a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Lantern balloons: each point is one balloon whose position is driven on the CPU. */
function lanternBalloonsGeometry(count: number): {geometry: T.BufferGeometry; baseX: Float32Array; baseZ: Float32Array; baseY: Float32Array} {
  const rng = random(20261204);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const baseX = new Float32Array(count);
  const baseZ = new Float32Array(count);
  const baseY = new Float32Array(count);
  const balloonColors = ['#ff6b6b', '#feca57', '#ff9ff3', '#54a0ff', '#5f27cd', '#48dbfb'];
  const tmp = new T.Color();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.15;
    const radius = 150 + rng() * 130;
    const x = SKYLINE_CENTER.x + Math.cos(angle) * radius;
    const z = SKYLINE_CENTER.z + Math.sin(angle) * radius;
    const y = terrainHeight(x, z) + SKYLINE_LANTERN_BALLOON_HEIGHT + rng() * 42;
    positions.set([x, y, z], i * 3);
    baseX[i] = x;
    baseZ[i] = z;
    baseY[i] = y;
    tmp.set(balloonColors[i % balloonColors.length]);
    colors.set([tmp.r, tmp.g, tmp.b], i * 3);
    phases[i] = rng() * Math.PI * 2;
    speeds[i] = SKYLINE_LANTERN_BALLOON_RISE + rng() * 0.22;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('aColor', new T.BufferAttribute(colors, 3));
  geometry.setAttribute('aPhase', new T.BufferAttribute(phases, 1));
  geometry.setAttribute('aSpeed', new T.BufferAttribute(speeds, 1));
  return {geometry, baseX, baseZ, baseY};
}

const lanternBalloonVertexShader = `
attribute vec3 aColor;
attribute float aPhase;
attribute float aSpeed;
uniform float uTime;
varying vec3 vColor;
varying float vGlow;
void main(){
  vColor = aColor;
  float bob = sin(uTime * 1.7 + aPhase) * 0.28;
  vec4 mvPosition = modelViewMatrix * vec4(position.x, position.y + bob, position.z, 1.0);
  gl_PointSize = 10.0 + 2.0 * vGlow;
  gl_Position = projectionMatrix * mvPosition;
  vGlow = 0.5 + 0.5 * sin(uTime * 2.4 + aPhase);
}`;

const lanternBalloonFragmentShader = `
uniform sampler2D uMap;
varying vec3 vColor;
varying float vGlow;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float r = dot(p, p) * 4.0;
  float a = exp(-r * 3.0) * vGlow;
  if(a < 0.01) discard;
  gl_FragColor = vec4(vColor * a, a);
}`;

export type SkylineLayer = {
  root: T.Group;
  bellPivot: T.Group;
  pennantMaterial: T.ShaderMaterial;
  update: (time: number) => void;
  setFreeRoam: (active: boolean) => void;
  dispose: () => void;
};

/**
 * Build the skyline layer under `parent`. The caller owns the frame loop:
 * call `update(elapsed)` while the living realm is visible and `dispose()`
 * when the world is torn down.
 */
export function createSkylineLayer(parent: T.Object3D, {freeRoam = false} = {}): SkylineLayer {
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

  // ------------------------------------------------------------------
  // Free Roam polish: village lights, lantern balloons, moon halo, clouds.
  // All instanced or sprite based, a handful of draws, gated behind setFreeRoam.
  // ------------------------------------------------------------------
  const freeRoamGroup = new T.Group();
  freeRoamGroup.name = 'Skyline layer free roam polish';
  freeRoamGroup.userData.cityZone = 'skyline-layer';
  freeRoamGroup.visible = freeRoam;
  root.add(freeRoamGroup);

  const villageLightsGeo = own(villageLightsGeometry(SKYLINE_VILLAGE_LIGHT_COUNT));
  const villageLightsTex = own(createRadialTexture('#fff7e0', '#ffd88a', '#f4a460', 48));
  const villageLightsMat = own(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: true,
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {uTime: {value: 0}}]),
      vertexShader: villageLightsVertexShader,
      fragmentShader: villageLightsFragmentShader,
    }),
  );
  const villageLights = new T.Points(villageLightsGeo, villageLightsMat);
  villageLights.name = 'Skyline layer village lights';
  villageLights.userData.cityZone = 'skyline-layer';
  villageLights.frustumCulled = false;
  freeRoamGroup.add(villageLights);

  const balloonResult = lanternBalloonsGeometry(SKYLINE_LANTERN_BALLOON_COUNT);
  const balloonGeo = own(balloonResult.geometry);
  const balloonBaseX = balloonResult.baseX;
  const balloonBaseZ = balloonResult.baseZ;
  const balloonBaseY = balloonResult.baseY;
  const balloonTex = own(createRadialTexture('#ffffff', '#ffd27a', '#ffb86b', 64));
  const balloonMat = own(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: true,
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {uMap: {value: balloonTex}, uTime: {value: 0}}]),
      vertexShader: lanternBalloonVertexShader,
      fragmentShader: lanternBalloonFragmentShader,
    }),
  );
  const balloonPositions = balloonGeo.getAttribute('position') as T.BufferAttribute;
  const balloonPhases = balloonGeo.getAttribute('aPhase') as T.BufferAttribute;
  const balloonSpeeds = balloonGeo.getAttribute('aSpeed') as T.BufferAttribute;
  const balloonCount = SKYLINE_LANTERN_BALLOON_COUNT;
  const balloonDummy = new T.Object3D();
  const lanternBalloons = new T.Points(balloonGeo, balloonMat);
  lanternBalloons.name = 'Skyline layer lantern balloons';
  lanternBalloons.userData.cityZone = 'skyline-layer';
  lanternBalloons.frustumCulled = false;
  freeRoamGroup.add(lanternBalloons);

  const moonHaloTex = own(createRadialTexture('#fff4dc', '#e8c49a', '#b08ee800', 128));
  const moonHalo = new T.Sprite(
    new T.SpriteMaterial({
      map: moonHaloTex,
      color: '#ffe8b6',
      transparent: true,
      opacity: 0.5,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  moonHalo.name = 'Skyline layer moon halo';
  moonHalo.userData.cityZone = 'skyline-layer';
  moonHalo.position.set(-28, 116, -312);
  moonHalo.scale.set(52, 52, 1);
  moonHalo.renderOrder = -8;
  freeRoamGroup.add(moonHalo);

  const cloudTex = own(createRadialTexture('#dcd6f0', '#b8b0e033', '#7060a800', 256));
  const cloudColors = ['#d8d4f0', '#e4e2f8', '#c8c4e8'];
  const clouds: T.Sprite[] = [];
  for (let i = 0; i < SKYLINE_CLOUD_LAYER_COUNT; i++) {
    const angle = (i / SKYLINE_CLOUD_LAYER_COUNT) * Math.PI * 2;
    const radius = 430 + i * 26;
    const x = SKYLINE_CENTER.x + Math.cos(angle) * radius;
    const z = SKYLINE_CENTER.z + Math.sin(angle) * radius;
    const y = 96 + i * 13;
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: cloudTex,
        color: cloudColors[i % cloudColors.length],
        transparent: true,
        opacity: 0.14 + i * 0.035,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    sprite.name = `Skyline layer cloud layer ${i}`;
    sprite.userData.cityZone = 'skyline-layer';
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(64 + i * 10);
    sprite.userData.cloudDrift = 0.035 + i * 0.012;
    sprite.userData.cloudPhase = i * 1.7;
    sprite.userData.cloudBaseX = x;
    freeRoamGroup.add(sprite);
    clouds.push(sprite);
  }

  let freeRoamActive = freeRoam;
  let lastTime = 0;

  const setFreeRoam = (active: boolean) => {
    freeRoamActive = !!active;
    freeRoamGroup.visible = freeRoamActive;
  };

  const update = (time: number) => {
    const t = Number.isFinite(time) ? time : 0;
    pennantMat.uniforms.uTime.value = t;
    bellPivot.rotation.z = bellSwingAngle(t);
    if (!freeRoamActive) {
      lastTime = t;
      return;
    }
    villageLightsMat.uniforms.uTime.value = t;
    balloonMat.uniforms.uTime.value = t;
    const dt = t - lastTime;
    lastTime = t;
    // Lantern balloons rise slowly and drift, wrapping back down when too high.
    for (let i = 0; i < balloonCount; i++) {
      let y = balloonPositions.getY(i) + balloonSpeeds.getX(i) * dt;
      if (y > balloonBaseY[i] + 96) y = balloonBaseY[i] - 10;
      const driftX = Math.sin(t * 0.13 + balloonPhases.getX(i)) * 1.6;
      const driftZ = Math.cos(t * 0.1 + balloonPhases.getX(i) * 1.4) * 1.6;
      balloonPositions.setXYZ(i, balloonBaseX[i] + driftX, y, balloonBaseZ[i] + driftZ);
    }
    balloonPositions.needsUpdate = true;
    // Cloud layers drift slowly behind the cemetery and wrap around the ring.
    for (const cloud of clouds) {
      cloud.position.x += cloud.userData.cloudDrift * dt;
      const span = 620;
      if (cloud.position.x > SKYLINE_CENTER.x + span) cloud.position.x = SKYLINE_CENTER.x - span;
      cloud.position.y += Math.sin(t * 0.06 + cloud.userData.cloudPhase) * 0.018 * dt;
    }
  };
  update(0);

  const dispose = () => {
    root.removeFromParent();
    disposables.forEach((d) => d.dispose());
    disposables.length = 0;
  };

  return {root, bellPivot, pennantMaterial: pennantMat, update, setFreeRoam, dispose};
}
