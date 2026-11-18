import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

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
}

function buildPersonSilhouetteGeometry(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, shade: number) => {
    const g = new T.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    const nonIdx = g.toNonIndexed();
    g.dispose();
    const count = nonIdx.attributes.position.count;
    const cols = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      cols[i * 3] = shade;
      cols[i * 3 + 1] = shade * 0.96;
      cols[i * 3 + 2] = shade * 0.92;
    }
    nonIdx.setAttribute('color', new T.BufferAttribute(cols, 3));
    parts.push(nonIdx);
  };
  // Legs + trousers/skirt base (darker shade so instanceColor tints jacket/shirt naturally)
  addBox(0.14, 0.72, 0.16, -0.09, 0.36, 0, 0.36);
  addBox(0.14, 0.72, 0.16, 0.09, 0.36, 0, 0.36);
  // Torso / serape coat (full instanceColor tint)
  addBox(0.38, 0.58, 0.22, 0, 1.01, 0, 1.0);
  // Arms
  addBox(0.11, 0.50, 0.12, -0.25, 0.99, 0, 0.88);
  addBox(0.11, 0.50, 0.12, 0.25, 0.99, 0, 0.88);
  // Head (warm skin / skull neutral)
  addBox(0.22, 0.24, 0.22, 0, 1.44, 0, 0.95);
  // Hat brim + crown silhouette
  addBox(0.42, 0.04, 0.42, 0, 1.56, 0, 0.55);
  addBox(0.24, 0.12, 0.24, 0, 1.62, 0, 0.55);

  const merged = mergeGeometries(parts, false);
  parts.forEach(p => p.dispose());
  return merged!;
}

export function buildInstancedStreetCrowd(
  parent: T.Object3D,
  specs: CrowdWalkerSpec[],
  name: string,
  sphereCenter: [number, number, number],
  sphereRadius: number,
) {
  const bodyGeo = buildPersonSilhouetteGeometry();
  const bodyMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.05,
  });
  const lanternGeo = new T.BoxGeometry(0.11, 0.16, 0.11);
  const lanternMat = new T.MeshBasicMaterial({ color: '#ffcb6b', toneMapped: false });

  const bodies = new T.InstancedMesh(bodyGeo, bodyMat, specs.length);
  bodies.name = `${name} bodies (${specs.length})`;
  bodies.castShadow = false;
  bodies.receiveShadow = false;
  bodies.frustumCulled = true;
  bodies.boundingSphere = new T.Sphere(new T.Vector3(...sphereCenter), sphereRadius);
  bodies.instanceMatrix.setUsage(T.DynamicDrawUsage);

  const lanterns = new T.InstancedMesh(lanternGeo, lanternMat, specs.length);
  lanterns.name = `${name} lanterns`;
  lanterns.castShadow = false;
  lanterns.receiveShadow = false;
  lanterns.frustumCulled = true;
  lanterns.boundingSphere = bodies.boundingSphere.clone();
  lanterns.instanceMatrix.setUsage(T.DynamicDrawUsage);

  const col = new T.Color();
  specs.forEach((s, i) => {
    col.set(s.color);
    bodies.setColorAt(i, col);
  });
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;

  const crowdGroup = new T.Group();
  crowdGroup.name = name;
  crowdGroup.add(bodies, lanterns);
  parent.add(crowdGroup);

  const m4 = new T.Matrix4();
  const pos = new T.Vector3();
  const quat = new T.Quaternion();
  const scl = new T.Vector3();
  const euler = new T.Euler();

  const update = (time: number, motion: boolean) => {
    const t = motion ? time : 0;
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      // Smooth back-and-forth sidewalk patrol using triangle/sine easing
      const raw = (t * s.speed + s.phase) % 2;
      const ping = raw <= 1 ? raw : 2 - raw;
      const forward = raw <= 1 ? 1 : -1;
      const x = s.x0 + s.dx * (ping - 0.5);
      const z = s.z0 + s.dz * (ping - 0.5);
      const step = Math.sin(t * 5.2 + s.phase * 6.28);
      const bob = Math.abs(step) * 0.045;
      const yaw = Math.atan2(s.dx * forward, s.dz * forward);

      pos.set(x, s.y + bob, z);
      euler.set(0, yaw, step * 0.035);
      quat.setFromEuler(euler);
      scl.setScalar(s.scale);
      m4.compose(pos, quat, scl);
      bodies.setMatrixAt(i, m4);

      const lx = x + Math.cos(yaw) * 0.26 * s.scale;
      const lz = z - Math.sin(yaw) * 0.26 * s.scale;
      pos.set(lx, s.y + 0.92 * s.scale + bob * 0.6, lz);
      scl.setScalar(s.scale);
      m4.compose(pos, quat, scl);
      lanterns.setMatrixAt(i, m4);
    }
    bodies.instanceMatrix.needsUpdate = true;
    lanterns.instanceMatrix.needsUpdate = true;
  };

  update(0, false);
  return { count: specs.length, bodies, lanterns, update };
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const LIVING_PALETTE = ['#d94e6f', '#26948a', '#e39632', '#7e4ea8', '#3c6fc2', '#c85a3b', '#e0b34c', '#3c8a5e'];
const SPIRIT_PALETTE = ['#ff74c6', '#3ee8df', '#ffb84d', '#b87cff', '#5caeff', '#ff8754', '#ffe16b', '#6df5b2'];

export function generateLivingCrowdSpecs(count = 320): CrowdWalkerSpec[] {
  const rng = seeded(202611);
  const zones: { xMin: number; xMax: number; zMin: number; zMax: number; alongZ: boolean }[] = [
    // Calle de las Flores west & east sidewalks
    { xMin: -2.95, xMax: -1.85, zMin: -39, zMax: -4, alongZ: true },
    { xMin: 1.85, xMax: 2.95, zMin: -39, zMax: -4, alongZ: true },
    // Plaza de Santa Cecilia perimeter
    { xMin: -8.2, xMax: 8.2, zMin: -46.2, zMax: -34.2, alongZ: false },
    // Family Avenue & East Quarter
    { xMin: 16.5, xMax: 40.0, zMin: -32.0, zMax: -9.0, alongZ: true },
    // Memorial Market promenade
    { xMin: 21.0, xMax: 46.5, zMin: -58.0, zMax: -40.5, alongZ: false },
    // Plazuela cobblestone ring
    { xMin: -43.5, xMax: -24.5, zMin: -43.5, zMax: -24.5, alongZ: false },
    // Cemetery approach avenue
    { xMin: 43.5, xMax: 52.5, zMin: -31.0, zMax: -8.0, alongZ: true },
  ];
  const specs: CrowdWalkerSpec[] = [];
  for (let i = 0; i < count; i++) {
    const z = zones[i % zones.length];
    const x0 = z.xMin + rng() * (z.xMax - z.xMin);
    const z0 = z.zMin + rng() * (z.zMax - z.zMin);
    const span = 3.2 + rng() * 5.8;
    specs.push({
      x0,
      z0,
      y: 0,
      dx: z.alongZ ? (rng() - 0.5) * 0.45 : span * (rng() > 0.5 ? 1 : -1),
      dz: z.alongZ ? span * (rng() > 0.5 ? 1 : -1) : (rng() - 0.5) * 0.45,
      speed: 0.08 + rng() * 0.09,
      phase: rng() * 2,
      scale: 0.90 + rng() * 0.16,
      color: LIVING_PALETTE[i % LIVING_PALETTE.length],
    });
  }
  return specs;
}

export function generateAfterlifeCrowdSpecs(count = 160, floorY = 82): CrowdWalkerSpec[] {
  const rng = seeded(884217);
  const zones: { xMin: number; xMax: number; zMin: number; zMax: number; alongZ: boolean }[] = [
    // Spirit Street open central promenade lanes (clear of benches and shop counters)
    { xMin: 81.2, xMax: 84.4, zMin: -149, zMax: -96, alongZ: true },
    { xMin: 87.6, xMax: 90.8, zMin: -149, zMax: -96, alongZ: true },
    // Spirit Street wide plaza terraces west of the central fountain & south plaza
    { xMin: 46.5, xMax: 52.5, zMin: -124, zMax: -108, alongZ: true },
    { xMin: 63.5, xMax: 68.5, zMin: -124, zMax: -108, alongZ: true },
    // Outer Grand Plaza vista terraces (outside opera house walls)
    { xMin: 30.0, xMax: 42.0, zMin: -144, zMax: -116, alongZ: true },
    { xMin: 36.0, xMax: 46.0, zMin: -102, zMax: -90, alongZ: false },
  ];
  const specs: CrowdWalkerSpec[] = [];
  for (let i = 0; i < count; i++) {
    const z = zones[i % zones.length];
    const x0 = z.xMin + rng() * (z.xMax - z.xMin);
    const z0 = z.zMin + rng() * (z.zMax - z.zMin);
    const span = 4.0 + rng() * 7.0;
    specs.push({
      x0,
      z0,
      y: floorY,
      dx: z.alongZ ? (rng() - 0.5) * 0.5 : span * (rng() > 0.5 ? 1 : -1),
      dz: z.alongZ ? span * (rng() > 0.5 ? 1 : -1) : (rng() - 0.5) * 0.5,
      speed: 0.08 + rng() * 0.09,
      phase: rng() * 2,
      scale: 0.92 + rng() * 0.16,
      color: SPIRIT_PALETTE[i % SPIRIT_PALETTE.length],
    });
  }
  return specs;
}
