/**
 * Calle Taxi · the actors
 * =======================
 *
 * Everything in the taxi scene that moves, and every pool is fixed at build time:
 *
 *   · the cab is a small group of primitives, so its wheels can turn and its body can
 *     lean — the same shape as the rally's car, painted as a town taxi;
 *   · the whole town fleet is ONE merged template in ONE `InstancedMesh` with dynamic
 *     draw usage, so twelve cars cost a single submission per frame;
 *   · the kerb stands share one instanced ring and one instanced post, and the waiting
 *     passengers share one instanced figure — the pools change counts, never objects;
 *   · one beacon group and two pooled lights carry all of the wayfinding glow.
 */
import * as T from 'three';
import {propGeometry, propPiece, propTemplate} from '../world/prop-instancing';
import {groundHeightAt} from './town-data.mjs';

const CAB_HEIGHT = 0.62;
const HIDDEN = -80;

function trafficTemplate() {
  return propTemplate('taxi-town-car', () => [
    propPiece(new T.BoxGeometry(1, 1, 1), '#ffffff', 0, 0.44, 0, 1.7, 0.62, 3.2),
    propPiece(new T.BoxGeometry(1, 1, 1), '#2b2332', 0, 0.86, 0.05, 1.42, 0.5, 1.6),
    propPiece(new T.BoxGeometry(1, 1, 1), '#cfe9e4', 0, 0.86, -0.78, 1.34, 0.36, 0.1),
    propPiece(new T.BoxGeometry(1, 1, 1), '#ffd9a0', -0.56, 0.46, -1.64, 0.28, 0.13, 0.07),
    propPiece(new T.BoxGeometry(1, 1, 1), '#ffd9a0', 0.56, 0.46, -1.64, 0.28, 0.13, 0.07),
    propPiece(new T.BoxGeometry(1, 1, 1), '#f7f0e0', 0, 1.14, 0.1, 0.66, 0.14, 0.34),
    ...[-0.86, 0.86].flatMap(sx => [-1.02, 1.02].map(sz => propPiece(new T.CylinderGeometry(0.3, 0.3, 0.18, 8), '#15131a', sx, 0.28, sz, 1, 1, 1).rotateZ(Math.PI / 2))),
  ]);
}

function riderTemplate() {
  return propTemplate('taxi-rider', () => [
    propPiece(new T.CylinderGeometry(0.2, 0.36, 0.9, 8), '#8f3f5d', 0, 0.45, 0),
    propPiece(new T.SphereGeometry(0.2, 8, 6), '#f0c39a', 0, 1.08, 0),
    propPiece(new T.TorusGeometry(0.28, 0.06, 6, 12), '#e8c05a', 0, 1.24, 0).rotateX(Math.PI / 2),
    propPiece(new T.BoxGeometry(0.5, 0.12, 0.34), '#4a2f36', 0.3, 0.72, 0),
    propPiece(new T.SphereGeometry(0.13, 6, 4), '#ff9d36', -0.3, 0.8, 0.12),
  ]);
}

function standTemplate() {
  return propTemplate('taxi-stand-post', () => [
    propPiece(new T.CylinderGeometry(0.1, 0.17, 1.5, 7), '#5d3a34', 0, 0.75, 0),
    propPiece(new T.BoxGeometry(0.62, 0.5, 0.16), '#ffca7a', 0, 1.62, 0),
    propPiece(new T.BoxGeometry(0.72, 0.1, 0.22), '#3a2430', 0, 1.9, 0),
  ]);
}

/** A stand, as far as the actors care: where the kerb is and whether someone waits. */
export type ActorStand = {x: number; z: number; rider?: unknown};
export type ActorCar = {x: number; y?: number; z: number; yaw: number};

export type TaxiActors = {
  root: T.Group;
  taxi: T.Group;
  beaconLight: T.PointLight;
  setTaxi(car: {x: number; y: number; z: number; yaw: number; lateral: number; speed: number}, dt: number): void;
  setTraffic(cars: ActorCar[]): void;
  setStands(stands: ActorStand[], activeIndex: number, time: number): void;
  setBeacon(target: {x: number; z: number} | null, mode: 'pickup' | 'dropoff', time: number): void;
  pulse(strength?: number): void;
  /** Decay of the completion pulse; the page calls it once per frame. */
  tick(dt: number): void;
  dispose(): void;
};

export function createTaxiActors(options: {traffic?: number; stands?: number; riders?: number} = {}): TaxiActors {
  const trafficCapacity = Math.max(1, options.traffic ?? 12);
  const standCapacity = Math.max(1, options.stands ?? 12);
  const riderCapacity = Math.max(1, options.riders ?? 16);
  const root = new T.Group();
  root.name = 'Calle Taxi actors';

  const ownedGeometries = new Set<T.BufferGeometry>();
  const ownedMaterials = new Set<T.Material>();
  const own = <M extends T.Material>(material: M) => { ownedMaterials.add(material); return material; };

  // ── the cab ────────────────────────────────────────────────────────────────
  const taxi = new T.Group();
  taxi.name = 'Calle Taxi cab';
  const cabMaterial = own(new T.MeshStandardMaterial({color: '#f2b833', roughness: 0.42, metalness: 0.24, emissive: '#5a3707', emissiveIntensity: 0.35}));
  const cabGlass = own(new T.MeshStandardMaterial({color: '#5fd0c6', roughness: 0.16, metalness: 0.3, emissive: '#0d5049', emissiveIntensity: 0.5}));
  const cabDark = own(new T.MeshStandardMaterial({color: '#211a26', roughness: 0.82}));
  const cabLamp = own(new T.MeshBasicMaterial({color: '#fff0cc', toneMapped: false}));
  const cabTail = own(new T.MeshBasicMaterial({color: '#ff5b52', toneMapped: false}));
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number, name: string) => {
    ownedGeometries.add(geometry);
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.name = name;
    taxi.add(mesh);
    return mesh;
  };
  add(new T.BoxGeometry(1.82, 0.62, 3.62), cabMaterial, 0, CAB_HEIGHT, 0, 'Cab body');
  add(new T.BoxGeometry(1.62, 0.26, 1.16), cabMaterial, 0, 0.94, -1.06, 'Cab bonnet');
  add(new T.BoxGeometry(1.42, 0.58, 1.76), cabGlass, 0, 1.16, 0.2, 'Cab cabin');
  add(new T.BoxGeometry(0.94, 0.24, 0.44), cabLamp, 0, 1.54, 0.08, 'Cab roof light');
  add(new T.BoxGeometry(1.9, 0.16, 3.3), cabDark, 0, 0.24, 0, 'Cab skirt');
  const wheelGeometry = new T.CylinderGeometry(0.34, 0.34, 0.22, 12);
  ownedGeometries.add(wheelGeometry);
  const wheels: T.Mesh[] = [];
  for (const sx of [-0.92, 0.92]) for (const sz of [-1.14, 1.14]) {
    const wheel = new T.Mesh(wheelGeometry, cabDark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(sx, 0.32, sz);
    wheel.name = 'Cab wheel';
    taxi.add(wheel); wheels.push(wheel);
  }
  const headGeometry = new T.BoxGeometry(0.36, 0.16, 0.08);
  const tailGeometry = new T.BoxGeometry(0.32, 0.14, 0.07);
  ownedGeometries.add(headGeometry); ownedGeometries.add(tailGeometry);
  for (const sx of [-0.64, 0.64]) {
    for (const [geometry, material, z, name] of [[headGeometry, cabLamp, -1.86, 'Cab headlight'], [tailGeometry, cabTail, 1.84, 'Cab tail-light']] as const) {
      const light = new T.Mesh(geometry, material);
      light.position.set(sx, 0.57, z);
      light.name = name;
      taxi.add(light);
    }
  }
  // Marigolds across the bumper: a town taxi on the last night of October is decorated
  // before it is anything else.
  const garlandGeometry = new T.SphereGeometry(0.14, 6, 5);
  ownedGeometries.add(garlandGeometry);
  const garlands = [own(new T.MeshBasicMaterial({color: '#ff9d36', toneMapped: false})), own(new T.MeshBasicMaterial({color: '#ffc044', toneMapped: false}))];
  for (let i = 0; i < 8; i++) {
    const bloom = new T.Mesh(garlandGeometry, garlands[i % 2]);
    bloom.position.set(-0.84 + i * 0.24, 0.4, -1.9);
    bloom.scale.set(1, 0.8, 1);
    bloom.name = 'Cab marigold';
    taxi.add(bloom);
  }
  const cabLight = new T.PointLight('#ffb060', 9, 16, 1.7);
  cabLight.position.set(0, 0.9, -1.2);
  cabLight.name = 'Cab practical';
  taxi.add(cabLight);
  root.add(taxi);

  // ── the town fleet: one merged template, one instanced draw ────────────────
  const fleetMaterial = own(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.66, metalness: 0.08}));
  fleetMaterial.name = 'Calle Taxi town fleet';
  const fleet = new T.InstancedMesh(trafficTemplate(), fleetMaterial, trafficCapacity);
  fleet.instanceMatrix.setUsage(T.DynamicDrawUsage);
  fleet.name = 'Calle Taxi traffic';
  const fleetPaint = ['#c8543c', '#3f7d78', '#7a4b8f', '#d97b45', '#4b6fa8'];
  for (let i = 0; i < trafficCapacity; i++) fleet.setColorAt(i, new T.Color(fleetPaint[i % fleetPaint.length]));
  if (fleet.instanceColor) fleet.instanceColor.needsUpdate = true;
  root.add(fleet);

  // ── kerb stands and the queue on the pavement ──────────────────────────────
  standTemplate(); riderTemplate();
  const standMaterial = own(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.7}));
  standMaterial.name = 'Calle Taxi kerb stands';
  const posts = new T.InstancedMesh(propGeometry('taxi-stand-post'), standMaterial, standCapacity);
  posts.instanceMatrix.setUsage(T.DynamicDrawUsage);
  posts.name = 'Calle Taxi stand posts';
  root.add(posts);

  const ringGeometry = new T.TorusGeometry(2.15, 0.14, 8, 26);
  ringGeometry.rotateX(-Math.PI / 2);
  ownedGeometries.add(ringGeometry);
  const ringMaterial = own(new T.MeshBasicMaterial({color: '#ffc857', toneMapped: false, transparent: true, opacity: 0.88}));
  ringMaterial.name = 'Calle Taxi stand rings';
  const rings = new T.InstancedMesh(ringGeometry, ringMaterial, standCapacity);
  rings.instanceMatrix.setUsage(T.DynamicDrawUsage);
  rings.name = 'Calle Taxi stand rings';
  root.add(rings);

  const riderMaterial = own(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.82}));
  riderMaterial.name = 'Calle Taxi waiting passengers';
  const riders = new T.InstancedMesh(propGeometry('taxi-rider'), riderMaterial, riderCapacity);
  riders.instanceMatrix.setUsage(T.DynamicDrawUsage);
  riders.name = 'Calle Taxi queue';
  root.add(riders);

  // ── the beacon: one place to drive to, coloured by the errand ──────────────
  const beacon = new T.Group();
  beacon.name = 'Calle Taxi beacon';
  const beaconLight = new T.PointLight('#ffc65d', 12, 28, 1.6);
  beacon.add(beaconLight);
  const columnGeometry = new T.CylinderGeometry(0.42, 1.2, 5.6, 10, 1, true);
  ownedGeometries.add(columnGeometry);
  const columnMaterial = own(new T.MeshBasicMaterial({color: '#ffc65d', transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, toneMapped: false}));
  columnMaterial.name = 'Calle Taxi beacon column';
  const column = new T.Mesh(columnGeometry, columnMaterial);
  column.position.y = 2.8;
  beacon.add(column);
  const beaconRingGeometry = new T.TorusGeometry(2.7, 0.2, 8, 28);
  beaconRingGeometry.rotateX(-Math.PI / 2);
  ownedGeometries.add(beaconRingGeometry);
  const beaconRingMaterial = own(new T.MeshBasicMaterial({color: '#ffd98a', toneMapped: false}));
  beaconRingMaterial.name = 'Calle Taxi beacon ring';
  const beaconRing = new T.Mesh(beaconRingGeometry, beaconRingMaterial);
  beaconRing.position.y = 0.18;
  beacon.add(beaconRing);
  beacon.visible = false;
  root.add(beacon);

  const matrix = new T.Matrix4();
  const quaternion = new T.Quaternion();
  const euler = new T.Euler();
  const vector = new T.Vector3();
  const scaler = new T.Vector3();
  const write = (mesh: T.InstancedMesh, index: number, x: number, y: number, z: number, yaw = 0, s = 1) => {
    euler.set(0, yaw, 0);
    quaternion.setFromEuler(euler);
    vector.set(x, y, z);
    scaler.setScalar(s);
    matrix.compose(vector, quaternion, scaler);
    mesh.setMatrixAt(index, matrix);
  };
  let pulseAmount = 0;
  let wheelSpin = 0;
  const heightOf = (spot: {x: number; z: number; y?: number}) => spot.y ?? groundHeightAt(spot.x, spot.z);

  return {
    root, taxi, beaconLight,
    setTaxi(car, dt) {
      taxi.position.set(car.x, car.y, car.z);
      taxi.rotation.y = car.yaw;
      // The body leans on its own slip; at rest both terms settle to zero.
      taxi.rotation.z = T.MathUtils.damp(taxi.rotation.z, -car.lateral * 0.12, 5.2, dt);
      taxi.rotation.x = T.MathUtils.damp(taxi.rotation.x, -car.lateral * 0.03, 4.4, dt);
      wheelSpin += car.speed * dt * 2.6;
      for (const wheel of wheels) wheel.rotation.x = wheelSpin;
      cabLight.intensity = 8 + Math.min(1, Math.abs(car.speed) / 8.4) * 4;
    },
    setTraffic(cars) {
      for (let i = 0; i < trafficCapacity; i++) {
        const car = cars[i];
        if (!car) { write(fleet, i, 0, HIDDEN, 0, 0, 0.001); continue; }
        write(fleet, i, car.x, heightOf(car), car.z, car.yaw, 1);
      }
      fleet.instanceMatrix.needsUpdate = true;
      fleet.computeBoundingSphere();
    },
    setStands(stands, activeIndex, time) {
      let queue = 0;
      const shown = Math.min(stands.length, standCapacity);
      for (let i = 0; i < shown; i++) {
        const stand = stands[i];
        const y = heightOf(stand as {x: number; z: number; y?: number});
        const active = i === activeIndex;
        const beat = active ? 1 + Math.sin(time * 3.4) * 0.12 + pulseAmount * 0.4 : 1 + pulseAmount * 0.18;
        write(rings, i, stand.x, y + 0.12, stand.z, time * (active ? 0.5 : 0.12), beat);
        write(posts, i, stand.x + 2.5, y, stand.z - 2.5, Math.atan2(-stand.x, stand.z), 1);
        if (stand.rider && queue < riderCapacity) {
          const bob = Math.sin(time * 1.5 + queue * 1.7) * 0.03;
          write(riders, queue, stand.x + 1.4 + (queue % 2) * 0.7, y + 0.06 + bob, stand.z + 1.5, Math.PI + queue * 0.4, 1);
          queue++;
        }
      }
      for (let i = queue; i < riderCapacity; i++) write(riders, i, 0, HIDDEN, 0, 0, 0.001);
      rings.count = shown;
      posts.count = shown;
      riders.count = riderCapacity;
      rings.instanceMatrix.needsUpdate = true;
      posts.instanceMatrix.needsUpdate = true;
      riders.instanceMatrix.needsUpdate = true;
    },
    setBeacon(target, mode, time) {
      if (!target) { beacon.visible = false; beaconLight.intensity = 0; return; }
      beacon.visible = true;
      const y = heightOf(target as {x: number; z: number; y?: number});
      const lift = Math.sin(time * 2.2) * 0.12;
      beacon.position.set(target.x, y, target.z);
      beaconRing.position.y = 0.2 + lift;
      beaconRing.rotation.z = time * 0.6;
      column.scale.setScalar(1 + lift * 0.12 + pulseAmount * 0.35);
      const colour = mode === 'dropoff' ? '#7ce0c0' : '#ffc65d';
      columnMaterial.color.set(colour);
      beaconRingMaterial.color.set(colour);
      beaconLight.color.set(colour);
      beaconLight.intensity = 10 + Math.sin(time * 3) * 1.6 + pulseAmount * 12;
    },
    pulse(strength = 1) { pulseAmount = Math.min(1.4, pulseAmount + strength); },
    tick(dt) { pulseAmount *= Math.exp(-3.4 * Math.min(0.05, Math.max(0, dt))); },
    dispose() {
      for (const mesh of [fleet, posts, rings, riders]) {
        // Template geometries live in a process-wide cache: give back the instance
        // buffers and this page's material, and leave the shared geometry alone.
        if (ownedGeometries.has(mesh.geometry)) mesh.geometry.dispose();
        if (ownedMaterials.has(mesh.material as T.Material)) (mesh.material as T.Material).dispose();
        mesh.dispose();
      }
      for (const geometry of ownedGeometries) geometry.dispose();
      for (const material of ownedMaterials) material.dispose();
      ownedGeometries.clear(); ownedMaterials.clear();
      root.clear();
    },
  };
}
