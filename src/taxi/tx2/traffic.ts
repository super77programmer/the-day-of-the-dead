import * as T from 'three';
import {vehicleGeometry, wheelGeometry, type VehicleKind} from '../../vehicles/vehicle-geometry';
import {ringPose, type RingLoop} from './layout';

/**
 * tx2 traffic: ambient cars circulating the nine block rings and parked cars at
 * the kerbs. Reuses the shared procedural vehicle builders (one InstancedMesh
 * per part per kind, one shared wheel mesh for the whole fleet) so the taxi
 * city's traffic matches the rest of the project's street fleet.
 *
 * Motion is one dynamic-matrix write per part instance per frame (a few
 * hundred scalar updates); everything else in the city is static.
 */

const SIGNAL_OFF = new T.Color('#4a2f0a');
/** Cars beyond this range shrink to zero instead of being posed. */
const ACTIVE_RADIUS = 110;

export type TrafficCar = {
  kind: VehicleKind;
  paint: T.Color;
  loop: number;
  dist: number;
  cruise: number;
  parked: boolean;
  x: number;
  z: number;
  yaw: number;
  spin: number;
  index: number;
  wheelIndex: number;
};

export type TrafficFleet = {
  root: T.Group;
  cars: TrafficCar[];
  update(time: number, motion: boolean, camera?: T.Vector3): void;
  geometries: T.BufferGeometry[];
  materials: T.Material[];
};

const MOVING_KINDS: VehicleKind[] = ['beetle', 'pickup', 'beetle', 'delivery', 'taxi', 'bus'];

export function createTrafficFleet(
  parent: T.Object3D,
  loops: RingLoop[],
  parkedSpots: {x: number; z: number; yaw: number}[],
): TrafficFleet {
  const root = new T.Group();
  root.name = 'tx2 traffic fleet';
  parent.add(root);

  const bodyMat = new T.MeshStandardMaterial({name: 'tx2 traffic paint', color: '#ffffff', roughness: 0.34, metalness: 0.16});
  const glassMat = new T.MeshStandardMaterial({name: 'tx2 traffic glass', color: '#22383c', roughness: 0.16, metalness: 0.34});
  const detailMat = new T.MeshStandardMaterial({name: 'tx2 traffic trim', vertexColors: true, roughness: 0.55, metalness: 0.28});
  const lightMat = new T.MeshBasicMaterial({name: 'tx2 traffic lamps', vertexColors: true, toneMapped: false});
  const signalMat = new T.MeshBasicMaterial({name: 'tx2 traffic signals', color: '#ffffff', toneMapped: false});
  const wheelMat = new T.MeshStandardMaterial({name: 'tx2 traffic wheels', vertexColors: true, roughness: 0.72, metalness: 0.26});
  const materials = [bodyMat, glassMat, detailMat, lightMat, signalMat, wheelMat];
  const geometries: T.BufferGeometry[] = [];

  // Build the fleet: two cars per ring loop plus the parked kerb cars.
  const cars: TrafficCar[] = [];
  loops.forEach((loop, i) => {
    for (let k = 0; k < 2; k++) {
      const kind = MOVING_KINDS[(i * 2 + k) % MOVING_KINDS.length];
      const geo = vehicleGeometry(kind);
      const car: TrafficCar = {
        kind,
        paint: new T.Color(geo.paints[(i * 2 + k) % geo.paints.length]),
        loop: i,
        dist: ((i * 2 + k) / (loops.length * 2)) * loop.length,
        cruise: 4.2 + ((i + k) % 3) * 0.7,
        parked: false,
        x: 0, z: 0, yaw: 0, spin: 0,
        index: 0, wheelIndex: 0,
      };
      const pose = ringPose(loop, car.dist);
      car.x = pose.x; car.z = pose.z; car.yaw = pose.yaw;
      cars.push(car);
    }
  });
  parkedSpots.forEach((spot, i) => {
    const kind: VehicleKind = (['beetle', 'pickup', 'delivery', 'taxi', 'beetle', 'pickup'] as VehicleKind[])[i % 6];
    const geo = vehicleGeometry(kind);
    cars.push({
      kind,
      paint: new T.Color(geo.paints[(i + 2) % geo.paints.length]),
      loop: -1,
      dist: 0,
      cruise: 0,
      parked: true,
      x: spot.x, z: spot.z, yaw: spot.yaw, spin: 0,
      index: 0, wheelIndex: 0,
    });
  });

  // One InstancedMesh per part per kind; instance index is per kind.
  const byKind = new Map<VehicleKind, TrafficCar[]>();
  for (const car of cars) {
    const list = byKind.get(car.kind) ?? [];
    list.push(car);
    byKind.set(car.kind, list);
  }
  const allMeshes: T.InstancedMesh[] = [];
  const makeMesh = (geometry: T.BufferGeometry, material: T.Material, count: number, name: string) => {
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    root.add(mesh);
    allMeshes.push(mesh);
    return mesh;
  };
  const partMeshes = new Map<VehicleKind, Record<'body' | 'glass' | 'detail' | 'light' | 'signal', T.InstancedMesh>>();
  for (const [kind, list] of byKind) {
    const geo = vehicleGeometry(kind);
    geometries.push(geo.body, geo.glass, geo.detail, geo.light, geo.signal);
    const label = kind[0].toUpperCase() + kind.slice(1);
    const set = {
      body: makeMesh(geo.body, bodyMat, list.length, `tx2 traffic ${label} bodies`),
      glass: makeMesh(geo.glass, glassMat, list.length, `tx2 traffic ${label} glass`),
      detail: makeMesh(geo.detail, detailMat, list.length, `tx2 traffic ${label} trim`),
      light: makeMesh(geo.light, lightMat, list.length, `tx2 traffic ${label} lamps`),
      signal: makeMesh(geo.signal, signalMat, list.length, `tx2 traffic ${label} signals`),
    };
    partMeshes.set(kind, set);
    list.forEach((car, i) => {
      car.index = i;
      car.wheelIndex = cars.indexOf(car) * 4;
      set.body.setColorAt(i, car.paint);
      set.signal.setColorAt(i, SIGNAL_OFF);
    });
    for (const mesh of Object.values(set)) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  const wheelGeo = wheelGeometry();
  geometries.push(wheelGeo);
  const wheelMesh = makeMesh(wheelGeo, wheelMat, cars.length * 4, 'tx2 traffic wheels');

  /* ---------------------------------------------------------- per-frame pose */

  const vec = new T.Vector3();
  const quat = new T.Quaternion();
  const spinQ = new T.Quaternion();
  const scale = new T.Vector3();
  const matrix = new T.Matrix4();
  const zero = new T.Matrix4().makeScale(0, 0, 0);
  const spinAxis = new T.Vector3(1, 0, 0);
  let lastTime = 0;

  function poseCar(car: TrafficCar, camera?: T.Vector3) {
    const set = partMeshes.get(car.kind);
    if (!set) return;
    let visible = true;
    if (camera) {
      const dx = camera.x - car.x, dz = camera.z - car.z;
      visible = dx * dx + dz * dz < ACTIVE_RADIUS * ACTIVE_RADIUS;
    }
    if (!visible) {
      for (const mesh of Object.values(set)) mesh.setMatrixAt(car.index, zero);
      for (let w = 0; w < 4; w++) wheelMesh.setMatrixAt(car.wheelIndex + w, zero);
      return;
    }
    vec.set(car.x, 0, car.z);
    quat.setFromAxisAngle(new T.Vector3(0, 1, 0), car.yaw);
    scale.set(1, 1, 1);
    matrix.compose(vec, quat, scale);
    for (const mesh of Object.values(set)) mesh.setMatrixAt(car.index, matrix);
    const geo = vehicleGeometry(car.kind);
    spinQ.setFromAxisAngle(spinAxis, car.spin);
    let w = 0;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const local = new T.Matrix4().compose(
          new T.Vector3((sx * geo.track) / 2, geo.wheelRadius, (sz * geo.wheelBase) / 2),
          spinQ,
          new T.Vector3(1, 1, 1),
        );
        wheelMesh.setMatrixAt(car.wheelIndex + w, matrix.clone().multiply(local));
        w++;
      }
    }
  }

  function update(time: number, motion: boolean, camera?: T.Vector3) {
    const dt = Math.min(0.1, Math.max(0, time - lastTime));
    lastTime = time;
    if (motion) {
      for (const car of cars) {
        if (car.parked) continue;
        const loop = loops[car.loop];
        car.dist += car.cruise * dt;
        const pose = ringPose(loop, car.dist);
        car.x = pose.x; car.z = pose.z; car.yaw = pose.yaw;
        car.spin += (car.cruise * dt) / vehicleGeometry(car.kind).wheelRadius;
      }
    }
    for (const car of cars) poseCar(car, camera);
    for (const mesh of allMeshes) mesh.instanceMatrix.needsUpdate = true;
  }

  // Initial pose so the fleet is placed even before the first update.
  for (const car of cars) poseCar(car);
  for (const mesh of allMeshes) mesh.instanceMatrix.needsUpdate = true;

  return {root, cars, update, geometries, materials};
}
