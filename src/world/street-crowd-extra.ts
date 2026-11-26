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

function addColoredPart(parts: T.BufferGeometry[], rawGeo: T.BufferGeometry, r: number, g: number, b: number) {
  const nonIdx = rawGeo.toNonIndexed();
  rawGeo.dispose();
  const count = nonIdx.attributes.position.count;
  const cols = new Float32Array(count * 3);
  const nrm = nonIdx.attributes.normal;
  for (let i = 0; i < count; i++) {
    // Subtle vertical/normal shading so cylindrical garments & faces read with soft 3D form
    const ny = nrm ? nrm.getY(i) : 0;
    const shade = 0.92 + ny * 0.08;
    cols[i * 3] = Math.min(1, r * shade);
    cols[i * 3 + 1] = Math.min(1, g * shade);
    cols[i * 3 + 2] = Math.min(1, b * shade);
  }
  nonIdx.setAttribute('color', new T.BufferAttribute(cols, 3));
  parts.push(nonIdx);
}

function buildGarmentGeometry(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  // Flared folklorico skirt / tunic base (slightly deeper tone of instanceColor)
  addColoredPart(parts, new T.CylinderGeometry(0.14, 0.24, 0.56, 10).translate(0, 0.54, 0), 0.72, 0.70, 0.74);
  // Sculpted upper bodice
  addColoredPart(parts, new T.CylinderGeometry(0.155, 0.135, 0.36, 10).scale(1, 1, 0.78).translate(0, 0.99, 0), 0.94, 0.94, 0.94);
  // Draped Fiesta Rebozo / Serape shawl over shoulders (full vibrant instanceColor)
  addColoredPart(parts, new T.CylinderGeometry(0.125, 0.225, 0.30, 10).scale(1.04, 1, 0.84).translate(0, 1.13, 0), 1.0, 1.0, 1.0);
  // Softly angled sleeves
  addColoredPart(parts, new T.CylinderGeometry(0.052, 0.044, 0.24, 7).rotateZ(0.22).translate(-0.19, 1.08, 0), 0.92, 0.92, 0.92);
  addColoredPart(parts, new T.CylinderGeometry(0.052, 0.044, 0.24, 7).rotateZ(-0.22).translate(0.19, 1.08, 0), 0.92, 0.92, 0.92);

  const merged = mergeGeometries(parts, false);
  parts.forEach(p => p.dispose());
  return merged!;
}

function buildFeaturesGeometry(isSpiritRealm: boolean): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const [sr, sg, sb] = isSpiritRealm ? [0.95, 0.92, 0.86] : [0.73, 0.49, 0.35];
  // Boots & lower legs (never tinted by shawl color!)
  addColoredPart(parts, new T.CylinderGeometry(0.052, 0.046, 0.34, 7).translate(-0.078, 0.19, 0), 0.20, 0.17, 0.22);
  addColoredPart(parts, new T.CylinderGeometry(0.052, 0.046, 0.34, 7).translate(0.078, 0.19, 0), 0.20, 0.17, 0.22);
  addColoredPart(parts, new T.SphereGeometry(0.062, 7, 5).scale(0.95, 0.58, 1.45).translate(-0.078, 0.035, 0.03), 0.16, 0.13, 0.15);
  addColoredPart(parts, new T.SphereGeometry(0.062, 7, 5).scale(0.95, 0.58, 1.45).translate(0.078, 0.035, 0.03), 0.16, 0.13, 0.15);
  // Forearms & hands
  addColoredPart(parts, new T.CylinderGeometry(0.040, 0.034, 0.22, 6).rotateZ(0.14).translate(-0.23, 0.88, 0.03), sr, sg, sb);
  addColoredPart(parts, new T.CylinderGeometry(0.040, 0.034, 0.22, 6).rotateZ(-0.14).translate(0.23, 0.88, 0.03), sr, sg, sb);
  // Golden embroidered waist sash
  addColoredPart(parts, new T.CylinderGeometry(0.148, 0.154, 0.055, 10).scale(1, 1, 0.82).translate(0, 0.82, 0), 0.94, 0.72, 0.25);
  // Neck & sculpted organic oval head
  addColoredPart(parts, new T.CylinderGeometry(0.048, 0.054, 0.10, 7).translate(0, 1.30, 0), sr, sg, sb);
  addColoredPart(parts, new T.SphereGeometry(0.112, 10, 8).scale(0.94, 1.06, 0.96).translate(0, 1.43, 0.01), sr, sg, sb);
  // Expressive eyes (+Z forward along Math.atan2(dx, dz))
  addColoredPart(parts, new T.SphereGeometry(0.018, 5, 4).translate(-0.038, 1.445, 0.108), 0.12, 0.10, 0.14);
  addColoredPart(parts, new T.SphereGeometry(0.018, 5, 4).translate(0.038, 1.445, 0.108), 0.12, 0.10, 0.14);
  // Dark sculpted hair cap + braided chignon bun + warm cempasúchil marigold hair crown!
  addColoredPart(parts, new T.SphereGeometry(0.118, 9, 7).scale(0.97, 0.88, 1.02).translate(0, 1.465, -0.015), 0.15, 0.12, 0.16);
  addColoredPart(parts, new T.SphereGeometry(0.062, 7, 6).translate(0, 1.44, -0.115), 0.14, 0.11, 0.15);
  addColoredPart(parts, new T.SphereGeometry(0.036, 6, 5).translate(-0.075, 1.535, 0.02), 0.96, 0.58, 0.12);
  addColoredPart(parts, new T.SphereGeometry(0.032, 6, 5).translate(0.075, 1.535, 0.02), 0.98, 0.76, 0.18);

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
  const isSpirit = (specs[0]?.y ?? 0) > 40;
  const bodyGeo = buildGarmentGeometry();
  const bodyMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.80,
    metalness: 0.04,
  });
  const featGeo = buildFeaturesGeometry(isSpirit);
  const featMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.03,
  });
  const lanternGeo = new T.CylinderGeometry(0.048, 0.058, 0.15, 7);
  const lanternMat = new T.MeshBasicMaterial({ color: '#ffcb6b', toneMapped: false });

  const bodies = new T.InstancedMesh(bodyGeo, bodyMat, specs.length);
  bodies.name = `${name} bodies (${specs.length})`;
  bodies.castShadow = false;
  bodies.receiveShadow = false;
  bodies.frustumCulled = true;
  bodies.boundingSphere = new T.Sphere(new T.Vector3(...sphereCenter), sphereRadius);
  bodies.instanceMatrix.setUsage(T.DynamicDrawUsage);

  // Child InstancedMesh shares the exact instanceMatrix buffer (zero extra matrix work, natural skin/hair/gold colors!)
  const features = new T.InstancedMesh(featGeo, featMat, specs.length);
  features.name = `${name} features`;
  features.castShadow = false;
  features.receiveShadow = false;
  features.frustumCulled = true;
  features.boundingSphere = bodies.boundingSphere.clone();
  features.instanceMatrix = bodies.instanceMatrix;
  bodies.add(features);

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

export type CrowdCollider = { minX: number; maxX: number; minZ: number; maxZ: number; minY?: number; maxY?: number };

function pathClearOfColliders(x0: number, z0: number, dx: number, dz: number, colliders: readonly CrowdCollider[], pad = 0.42): boolean {
  for (let s = 0; s <= 8; s++) {
    const ping = s / 8;
    const x = x0 + dx * (ping - 0.5);
    const z = z0 + dz * (ping - 0.5);
    // Keep outside the indoor family home & mausoleum interiors
    if (x > -29.0 && x < -13.0 && z > -23.0 && z < -6.0) return false;
    if (x > 62.0 && x < 70.0 && z > -26.0 && z < -16.0) return false;
    for (const c of colliders) {
      if ((c.maxY ?? 10) <= 0.15 || (c.minY ?? 0) >= 1.85) continue;
      if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) return false;
    }
  }
  return true;
}

export function generateLivingCrowdSpecs(count = 320, colliders: readonly CrowdCollider[] = []): CrowdWalkerSpec[] {
  const rng = seeded(202611);
  const zones: { xMin: number; xMax: number; zMin: number; zMax: number; alongZ: boolean }[] = [
    // Calle de las Flores west & east sidewalks
    { xMin: -2.9, xMax: -1.85, zMin: -39, zMax: -5, alongZ: true },
    { xMin: 1.85, xMax: 2.9, zMin: -39, zMax: -5, alongZ: true },
    // Plaza de Santa Cecilia perimeter
    { xMin: -8.0, xMax: 8.0, zMin: -46.0, zMax: -34.5, alongZ: false },
    // Family Avenue & East Quarter
    { xMin: 16.5, xMax: 40.0, zMin: -32.0, zMax: -9.0, alongZ: true },
    // Memorial Market promenade
    { xMin: 21.0, xMax: 46.5, zMin: -58.0, zMax: -40.5, alongZ: false },
    // Plazuela cobblestone ring
    { xMin: -43.0, xMax: -25.0, zMin: -43.0, zMax: -25.0, alongZ: false },
    // Cemetery approach avenue
    { xMin: 44.5, xMax: 52.5, zMin: -31.0, zMax: -8.0, alongZ: true },
  ];
  const specs: CrowdWalkerSpec[] = [];
  const maxAttempts = count * 40;
  for (let attempt = 0; specs.length < count && attempt < maxAttempts; attempt++) {
    const z = zones[attempt % zones.length];
    const x0 = z.xMin + rng() * (z.xMax - z.xMin);
    const z0 = z.zMin + rng() * (z.zMax - z.zMin);
    const span = 2.6 + rng() * 4.8;
    const dx = z.alongZ ? (rng() - 0.5) * 0.35 : span * (rng() > 0.5 ? 1 : -1);
    const dz = z.alongZ ? span * (rng() > 0.5 ? 1 : -1) : (rng() - 0.5) * 0.35;
    if (colliders.length && !pathClearOfColliders(x0, z0, dx, dz, colliders, 0.42)) continue;
    const i = specs.length;
    specs.push({
      x0,
      z0,
      y: 0,
      dx,
      dz,
      speed: 0.08 + rng() * 0.09,
      phase: rng() * 2,
      scale: 0.90 + rng() * 0.16,
      color: LIVING_PALETTE[i % LIVING_PALETTE.length],
    });
  }
  return specs;
}

function afterlifePathValid(x0: number, z0: number, dx: number, dz: number, isBlocked?: (x: number, z: number) => boolean): boolean {
  for (let s = 0; s <= 8; s++) {
    const ping = s / 8;
    const x = x0 + dx * (ping - 0.5);
    const z = z0 + dz * (ping - 0.5);
    if (isBlocked?.(x, z)) return false;
    const inAvenue = x >= 78.4 && x <= 93.6 && z >= -151 && z <= -93.5;
    const inTerrace = Math.hypot(x - 58, z + 104) <= 8.8 && z >= -112.8;
    const inCourt = x >= 20.5 && x <= 43.0 && z >= -132.8 && z <= -119.2;
    if (!inAvenue && !inTerrace && !inCourt) return false;
    // Leave Arrival Terrace welcome center clear
    if (Math.hypot(x - 58, z + 104) < 3.6) return false;
  }
  return true;
}

export function generateAfterlifeCrowdSpecs(count = 160, floorY = 82, isBlocked?: (x: number, z: number) => boolean): CrowdWalkerSpec[] {
  const rng = seeded(884217);
  const zones: { xMin: number; xMax: number; zMin: number; zMax: number; alongZ: boolean }[] = [
    // Spirit Street open promenade lanes (between shop porticos & central benches/fountain)
    { xMin: 78.8, xMax: 84.0, zMin: -151, zMax: -94, alongZ: true },
    { xMin: 88.0, xMax: 93.2, zMin: -151, zMax: -94, alongZ: true },
    // Arrival Terrace outer promenade ring
    { xMin: 50.5, xMax: 54.0, zMin: -109, zMax: -99, alongZ: true },
    { xMin: 62.0, xMax: 65.5, zMin: -109, zMax: -99, alongZ: true },
    // Grand Plaza wings flanking the opera entrance carpet
    { xMin: 49.0, xMax: 54.4, zMin: -131, zMax: -119, alongZ: true },
    { xMin: 61.6, xMax: 67.0, zMin: -131, zMax: -119, alongZ: true },
    // Opera Outdoor Procession Court (west of the opera house)
    { xMin: 20.5, xMax: 42.5, zMin: -132.5, zMax: -119.5, alongZ: false },
  ];
  const specs: CrowdWalkerSpec[] = [];
  const maxAttempts = count * 40;
  for (let attempt = 0; specs.length < count && attempt < maxAttempts; attempt++) {
    const z = zones[attempt % zones.length];
    const x0 = z.xMin + rng() * (z.xMax - z.xMin);
    const z0 = z.zMin + rng() * (z.zMax - z.zMin);
    const span = 3.2 + rng() * 6.0;
    const dx = z.alongZ ? (rng() - 0.5) * 0.4 : span * (rng() > 0.5 ? 1 : -1);
    const dz = z.alongZ ? span * (rng() > 0.5 ? 1 : -1) : (rng() - 0.5) * 0.4;
    if (!afterlifePathValid(x0, z0, dx, dz, isBlocked)) continue;
    const i = specs.length;
    specs.push({
      x0,
      z0,
      y: floorY,
      dx,
      dz,
      speed: 0.08 + rng() * 0.09,
      phase: rng() * 2,
      scale: 0.92 + rng() * 0.16,
      color: SPIRIT_PALETTE[i % SPIRIT_PALETTE.length],
    });
  }
  return specs;
}
