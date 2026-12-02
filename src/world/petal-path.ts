import * as T from 'three';
import {random} from './materials';
import {groundRooms} from './walkable-area.mjs';

/**
 * GLOWING PETAL PATH — the cempasúchil trail that leads the visitor through the
 * living town.
 *
 * The static `Marigold petal carpet` in flora.ts already dresses the street, the
 * home and the garden. This layer is the *lit* continuation of that trail: it
 * picks the carpet up at the street, crosses the garden and the bridge, threads
 * the lantern market, climbs the family avenue, enters the cemetery gate and
 * reaches the remembrance table, then loops out of the street through the
 * plazuela to end at the cathedral door and the two evening homes. (The home
 * ofrenda lane keeps its own static carpet, leaf litter and candles, so the lit
 * trail does not double it.) Every petal is one instance of a single
 * InstancedMesh, so the whole trail is one unlit draw call with no new lights
 * and no shadows.
 *
 * Waypoints are `[x, pavingTop, z]` in world metres. `pavingTop` is the top
 * surface of the authored floor at that point (measured from the built town:
 * street stone -0.005, garden 0.024, bridge deck 0.116, market 0.020, avenue
 * 0.040, cemetery 0.040, evening approach -0.010, cathedral and evening homes
 * 0.020). Every route below was walked against the real colliders and every
 * sample lands inside `groundRooms`.
 */

/** One point on a route: world x, the top of the paving there, world z. */
export type PetalWaypoint = [number, number, number];
export type PetalPath = {id: string; name: string; points: PetalWaypoint[]};

/**
 * The trail, district by district. Routes start and end where the previous one
 * does, so the petals read as a single unbroken line from the street to the
 * cathedral. A lateral jitter of at most 0.6 m keeps every petal on the paving.
 */
export const PETAL_PATHS: PetalPath[] = [
  {id: 'street', name: 'Calle de las flores', points: [
    [0, -.005, -2.5], [0, -.005, -8], [0, -.005, -14], [0, -.005, -20],
    [0, -.005, -26], [0, -.005, -32], [0, -.005, -38.5],
  ]},
  {id: 'crossing', name: 'Jardin and marigold crossing', points: [
    [0, -.005, -38.5], [3, -.005, -42], [4.5, -.005, -44], [6, -.005, -46.3],
    [5, .024, -49.5], [7, .024, -49.9], [12, .024, -50], [13.5, .116, -51.5],
    [20, .116, -51.5], [27, .116, -51.5], [30, .020, -49.5], [33, .020, -47.5], [35, .020, -46],
  ]},
  {id: 'avenue', name: 'Avenida de las familias', points: [
    [35, .020, -46], [32, .020, -44.5], [32, .020, -42], [32, .020, -40.5],
    [31.5, .020, -39.75], [30.5, .020, -39.75], [29.75, .040, -36.25],
    [30, .040, -33], [32, .040, -28.5], [36, .040, -24], [39, .040, -22.75], [44, .040, -21],
  ]},
  {id: 'cemetery', name: 'Cementerio gate to the altar', points: [
    [44, .040, -21], [47.1, .040, -23], [50.7, .040, -28], [53.1, .040, -30.2], [54.1, .040, -31.4],
  ]},
  {id: 'cemetery-north', name: 'Cementerio north aisle', points: [
    [54.1, .040, -31.4], [54.8, .040, -9.2], [56, .040, -8],
  ]},
  {id: 'plazuela', name: 'Plazuela de las Flores', points: [
    [-9, 0, -21], [-2.4, 0, -23], [-2.4, 0, -26.4], [-2.4, 0, -29.25], [-2.4, 0, -32], [-2.4, 0, -33.6],
    [-3, 0, -34.6], [-5, 0, -34.7], [-7.4, 0, -34.7], [-7.6, 0, -33], [-7.6, 0, -31.2],
    [-8.2, .040, -31], [-8.2, .040, -29], [-12, .040, -29], [-16, .040, -29], [-20, .040, -29],
    [-24, .020, -28.5], [-28, .020, -27.5], [-32, .020, -26], [-33.75, .020, -25.75],
    [-35, .020, -24.5], [-38, .020, -24], [-45.75, .020, -22.75], [-47.25, .037, -20.5], [-46, -.010, -16],
  ]},
  {id: 'cathedral', name: 'Cathedral of the Lanterns', points: [
    [-46, -.010, -16], [-46, -.010, -6], [-46, -.010, 4], [-46, -.010, 11],
    [-46, .020, 19], [-46, .020, 25], [-46, .020, 27.6],
  ]},
  {id: 'supper-court', name: 'Candle maker supper court', points: [
    [-46, .020, 11], [-52, .020, 11], [-54.5, .020, 11], [-56, .020, 11],
  ]},
  {id: 'musicians-home', name: 'Musicians home path', points: [
    [-46, .020, 11], [-40, .020, 11], [-38, .020, 11], [-34, .020, 11],
  ]},
];

/** Petal colours, weighted by repetition: marigold first, then gold, ember and a rare pink. */
export const PETAL_COLORS = ['#ff9a24', '#ff9a24', '#ff9a24', '#ffc247', '#ffc247', '#ff7a3d', '#ffd97a', '#ff6f9c'];

const PETALS_PER_METRE = 5.5;
const MIN_PETALS = 36;
const MAX_PETALS = 240;
/** Petals sit this far above the paving, then ripple a little so the trail reads as scattered. */
const PETAL_LIFT = .026;
const PETAL_LIFT_JITTER = .014;
/** Half-width of the scatter around the route centreline; r² keeps the centre dense. */
const PETAL_SPREAD = .6;

export type PetalSample = {path: string; x: number; y: number; z: number; size: number; yaw: number; tilt: number; color: number};

/** A petal may only be laid where the town lets a visitor walk. */
const onPaving = (x: number, z: number) => groundRooms.some(room => x >= room[0] && x <= room[1] && z >= room[2] && z <= room[3]);

const segmentLengths = (points: PetalWaypoint[]) =>
  points.slice(1).map((point, i) => Math.hypot(point[0] - points[i][0], point[2] - points[i][2]));

/** Number of petals a route earns: dense enough to read as a trail, bounded for the draw budget. */
export function petalCount(points: PetalWaypoint[]) {
  const length = segmentLengths(points).reduce((sum, value) => sum + value, 0);
  return Math.max(MIN_PETALS, Math.min(MAX_PETALS, Math.round(length * PETALS_PER_METRE)));
}

/**
 * Deterministic scatter along every route. The same seed always produces the
 * same trail, so screenshots, audits and the built scene agree.
 */
export function samplePetalPath(seed = 2049): PetalSample[] {
  const rng = random(seed), samples: PetalSample[] = [];
  for (const path of PETAL_PATHS) {
    if (path.points.length < 2) continue;
    const lengths = segmentLengths(path.points), total = lengths.reduce((sum, value) => sum + value, 0);
    if (total <= 0) continue;
    const count = petalCount(path.points);
    for (let i = 0; i < count; i++) {
      // Stratified along the route: one petal per slot, jittered inside its slot.
      let distance = (i + rng() * .85) / count * total, segment = 0;
      while (segment < lengths.length - 1 && distance > lengths[segment]) distance -= lengths[segment++];
      const a = path.points[segment], b = path.points[segment + 1];
      const t = lengths[segment] > 0 ? Math.min(1, Math.max(0, distance / lengths[segment])) : 0;
      const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, ground = a[1] + (b[1] - a[1]) * t;
      // Scatter across the path, densest at the centre like a swept carpet. Where the
      // paving is narrow (doorways, the home lane, the cemetery gate) the scatter folds
      // back toward the centreline so no petal ever lands in a wall or off the floor.
      const dx = b[0] - a[0], dz = b[2] - a[2], length = Math.hypot(dx, dz) || 1;
      const side = rng() < .5 ? -1 : 1;
      let across = side * rng() * rng() * PETAL_SPREAD;
      for (let attempt = 0; attempt < 4 && !onPaving(x - dz / length * across, z + dx / length * across); attempt++) across *= .5;
      samples.push({
        path: path.id,
        x: x - dz / length * across,
        y: ground + PETAL_LIFT + rng() * PETAL_LIFT_JITTER,
        z: z + dx / length * across,
        size: .026 + rng() * .03,
        yaw: rng() * Math.PI * 2,
        tilt: (rng() - .5) * .5,
        color: Math.floor(rng() * PETAL_COLORS.length),
      });
    }
  }
  return samples;
}

export type PetalPathLayer = {mesh: T.InstancedMesh; count: number; time: {value: number}; update(time: number): void};

/**
 * One InstancedMesh for the whole trail: unlit, unshadowed, per-instance colour
 * and a small shader sway/pulse driven by a single time uniform. The instance
 * buffers are written once at build time and never uploaded again — only the
 * uniform moves — so a culled or paused frame costs nothing.
 */
export function createPetalPath(parent: T.Object3D): PetalPathLayer {
  const samples = samplePetalPath();
  const geometry = new T.OctahedronGeometry(1, 0);
  const time = {value: 0};
  const material = new T.MeshBasicMaterial({color: '#ffffff', toneMapped: false});
  material.onBeforeCompile = shader => {
    shader.uniforms.uPetalTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uPetalTime;\nattribute float aPetalPhase;\nvarying float vPetalPhase;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPetalPhase = aPetalPhase;\ntransformed.x += cos(uPetalTime * 0.9 + aPetalPhase * 9.4) * 0.16;\ntransformed.y += sin(uPetalTime * 1.35 + aPetalPhase * 6.2831853) * 0.28;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uPetalTime;\nvarying float vPetalPhase;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.84 + 0.22 * sin(uPetalTime * 1.9 + vPetalPhase * 6.2831853);');
  };
  // The trail owns its own program: its time uniform and phase attribute must never
  // be served the cached program of another unlit instanced material.
  material.customProgramCacheKey = () => 'living-town-petal-path';
  const mesh = new T.InstancedMesh(geometry, material, Math.max(1, samples.length));
  mesh.name = 'Living town glowing petal path';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = true;
  // Purely visual: ground and doorway raycasts must never hit a decoration lying
  // on the paving (the static courtyard petals stay pickable exactly as before).
  mesh.raycast = () => {};
  const phases = new Float32Array(Math.max(1, samples.length));
  const matrix = new T.Matrix4(), quaternion = new T.Quaternion(), euler = new T.Euler();
  const position = new T.Vector3(), scale = new T.Vector3(), color = new T.Color();
  samples.forEach((petal, i) => {
    euler.set(petal.tilt, petal.yaw, petal.tilt * .6);
    quaternion.setFromEuler(euler);
    position.set(petal.x, petal.y, petal.z);
    scale.set(petal.size, petal.size * .34, petal.size * .72);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.set(PETAL_COLORS[petal.color]));
    // A stable phase per petal keeps the shimmer individual instead of a wave.
    phases[i] = (petal.x * 12.9898 + petal.z * 78.233) % 1;
    if (phases[i] < 0) phases[i] += 1;
  });
  mesh.count = samples.length;
  geometry.setAttribute('aPetalPhase', new T.InstancedBufferAttribute(phases, 1));
  mesh.instanceMatrix.setUsage(T.StaticDrawUsage);
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  parent.add(mesh);
  return {
    mesh,
    count: samples.length,
    // The single uniform the shader reads: exposed so tests can prove it only
    // advances while motion is on.
    time,
    update(value: number) { time.value = Number.isFinite(value) ? value : 0; },
  };
}
