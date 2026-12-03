/**
 * Three.js scene for the Calle Taxi 3D city. The builder makes the static town once and returns a
 * `sync` that copies the game state onto the moving parts each frame. It does not create a renderer
 * or touch the DOM, so the page owns the canvas and the animation loop.
 *
 * Meshes are batched: buildings, traffic, kerb posts and speed cameras are each one InstancedMesh.
 * The only per-car objects are the cab itself and its roof flowers.
 */
import * as THREE from 'three';
import {CAR_LENGTH, CAR_WIDTH, WORLD_SIZE} from './constants';
import type {Road, World} from './city';
import type {GameState} from './game';
import type {TrafficCar} from './traffic';

const COLOURS = {
  ground: 0x3d4a2e,
  asphalt: 0x2b2a33,
  lane: 0xf4efe0,
  marigold: 0xf2a900,
  cempasuchil: 0xff7a00,
  magenta: 0xc2185b,
  jade: 0x00897b,
  glass: 0x1d1f2e,
  wheel: 0x141414,
  plaza: 0x4f7a3f,
  kerb: 0x9b9489,
  pole: 0x555566,
  sun: 0xffe3b0,
  sky: 0xfff1d6,
  shadowGround: 0x2a2540,
};

const BUILDING_TINTS = [0xd9b26f, 0xc96b4b, 0x7aa39a, 0xe0c9a6, 0x8f6b9e];
const TRAFFIC_TINT_COLOURS = [0x6e8fb3, 0xb36e6e, 0x9ab36e, 0xf2f2f2, 0x4a4a5c, 0x7e5fb3];
const STOP_HEIGHT = 3.5;
const CAMERA_HEIGHT = 3.2;
const ROOF_FLOWERS = 18;
const LANE_DASH = 3;
const LANE_PERIOD = 6;
/** Body centre height of every car: the box is 0.8 m tall and sits on the wheels. */
const BODY_CENTRE = 0.75;
const CABIN_CENTRE = 1.45;

export interface CityScene {
  root: THREE.Group;
  /** Copies the game state onto the moving objects. Safe to call every frame. */
  sync(state: GameState): void;
  /** Number of objects under the root, for budget tests. */
  objectCount(): number;
  dispose(): void;
}

const tmpMatrix = new THREE.Matrix4();
const tmpPos = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();
const tmpScale = new THREE.Vector3();
const yAxis = new THREE.Vector3(0, 1, 0);

function setBox(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0): void {
  tmpPos.set(x, y, z);
  tmpQuat.setFromAxisAngle(yAxis, yaw);
  tmpScale.set(sx, sy, sz);
  tmpMatrix.compose(tmpPos, tmpQuat, tmpScale);
  mesh.setMatrixAt(i, tmpMatrix);
}

function addLights(root: THREE.Group): void {
  const hemi = new THREE.HemisphereLight(COLOURS.sky, COLOURS.shadowGround, 1.0);
  const sun = new THREE.DirectionalLight(COLOURS.sun, 0.9);
  sun.position.set(80, 120, 60);
  root.add(hemi, sun);
}

/** True when (x, z) lies inside a road's carriageway band. */
function inBand(r: Road, x: number, z: number): boolean {
  return r.axis === 'ns' ? Math.abs(x - r.at) <= r.half : Math.abs(z - r.at) <= r.half;
}

function addGround(root: THREE.Group, world: World): void {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
    new THREE.MeshLambertMaterial({color: COLOURS.ground}),
  );
  ground.rotation.x = -Math.PI / 2;
  root.add(ground);

  for (const r of world.roads) {
    const len = WORLD_SIZE;
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(r.axis === 'ns' ? r.half * 2 : len, r.axis === 'ns' ? len : r.half * 2),
      new THREE.MeshLambertMaterial({color: COLOURS.asphalt}),
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(r.axis === 'ns' ? r.at : 0, 0.02, r.axis === 'ns' ? 0 : r.at);
    root.add(strip);
  }

  // Dashed centre lines, skipping the crossings where another road takes over.
  const dashes: Array<[number, number, number]> = [];
  for (const r of world.roads) {
    for (let t = -WORLD_SIZE / 2 + LANE_PERIOD / 2; t < WORLD_SIZE / 2; t += LANE_PERIOD) {
      const x = r.axis === 'ns' ? r.at : t;
      const z = r.axis === 'ns' ? t : r.at;
      const crossing = world.roads.some((o) => o !== r && inBand(o, x, z));
      if (!crossing) dashes.push([x, z, r.axis === 'ns' ? 0 : Math.PI / 2]);
    }
  }
  if (dashes.length > 0) {
    const lanes = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.2, 0.02, LANE_DASH),
      new THREE.MeshBasicMaterial({color: COLOURS.lane}),
      dashes.length,
    );
    dashes.forEach(([x, z, yaw], i) => setBox(lanes, i, x, 0.04, z, 1, 1, 1, yaw));
    lanes.instanceMatrix.needsUpdate = true;
    root.add(lanes);
  }
}

function addBuildings(root: THREE.Group, world: World): void {
  const n = world.buildings.length;
  if (n === 0) return;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), n);
  const col = new THREE.Color();
  world.buildings.forEach((b, i) => {
    const w = b.box.max.x - b.box.min.x;
    const d = b.box.max.z - b.box.min.z;
    setBox(mesh, i, (b.box.min.x + b.box.max.x) / 2, b.height / 2, (b.box.min.z + b.box.max.z) / 2, w, b.height, d);
    mesh.setColorAt(i, col.setHex(BUILDING_TINTS[b.tint % BUILDING_TINTS.length]!));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  root.add(mesh);
}

function addPlazas(root: THREE.Group, world: World): void {
  const n = world.plazas.length;
  if (n === 0) return;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.08, 1), new THREE.MeshLambertMaterial({color: COLOURS.plaza}), n);
  world.plazas.forEach((b, i) => {
    const w = b.max.x - b.min.x, d = b.max.z - b.min.z;
    setBox(mesh, i, (b.min.x + b.max.x) / 2, 0.04, (b.min.z + b.max.z) / 2, w, 1, d);
  });
  mesh.instanceMatrix.needsUpdate = true;
  root.add(mesh);
}

function buildCab(root: THREE.Group): THREE.Group {
  const cab = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(CAR_WIDTH, 0.8, CAR_LENGTH),
    new THREE.MeshLambertMaterial({color: COLOURS.marigold}),
  );
  body.position.y = 0.75;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(CAR_WIDTH * 0.82, 0.7, CAR_LENGTH * 0.5),
    new THREE.MeshLambertMaterial({color: COLOURS.glass}),
  );
  cabin.position.set(0, 1.45, 0.2);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.28, 0.3),
    new THREE.MeshBasicMaterial({color: COLOURS.lane}),
  );
  sign.position.set(0, 1.9, 0.2);
  cab.add(body, cabin, sign);

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.3, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshLambertMaterial({color: COLOURS.wheel});
  for (const [x, z] of [[-0.95, -1.4], [0.95, -1.4], [-0.95, 1.4], [0.95, 1.4]] as const) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.36, z);
    cab.add(w);
  }

  // Roof garland: cempasúchil and magenta blooms on the roof rails.
  const flowers = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.2, 6, 4),
    new THREE.MeshBasicMaterial(),
    ROOF_FLOWERS,
  );
  const col = new THREE.Color();
  for (let i = 0; i < ROOF_FLOWERS; i++) {
    const row = Math.floor(i / 6), k = i % 6;
    setBox(flowers, i, -0.7 + k * 0.28, 2.15, -1.6 + row * 1.6, 1, 1, 1);
    flowers.setColorAt(i, col.setHex(i % 3 === 0 ? COLOURS.magenta : i % 2 ? COLOURS.cempasuchil : COLOURS.jade));
  }
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  cab.add(flowers);

  root.add(cab);
  return cab;
}

function addTraffic(root: THREE.Group, cars: TrafficCar[]): {body: THREE.InstancedMesh; cabin: THREE.InstancedMesh} {
  const count = Math.max(1, cars.length);
  const body = new THREE.InstancedMesh(
    new THREE.BoxGeometry(CAR_WIDTH, 0.8, CAR_LENGTH),
    new THREE.MeshLambertMaterial(),
    count,
  );
  const cabin = new THREE.InstancedMesh(
    new THREE.BoxGeometry(CAR_WIDTH * 0.82, 0.7, CAR_LENGTH * 0.5),
    new THREE.MeshLambertMaterial({color: COLOURS.glass}),
    count,
  );
  const col = new THREE.Color();
  for (let i = 0; i < cars.length; i++) {
    body.setColorAt(i, col.setHex(TRAFFIC_TINT_COLOURS[cars[i]!.tint % TRAFFIC_TINT_COLOURS.length]!));
  }
  if (body.instanceColor) body.instanceColor.needsUpdate = true;
  root.add(body, cabin);
  return {body, cabin};
}

function addStops(root: THREE.Group, world: World): THREE.InstancedMesh {
  const n = world.stops.length;
  const mesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.35, 0.45, STOP_HEIGHT, 8),
    new THREE.MeshLambertMaterial(),
    Math.max(1, n),
  );
  world.stops.forEach((p, i) => setBox(mesh, i, p.x, STOP_HEIGHT / 2, p.z, 1, 1, 1));
  mesh.instanceMatrix.needsUpdate = true;
  root.add(mesh);
  return mesh;
}

function addCameras(root: THREE.Group, world: World): THREE.InstancedMesh {
  const n = world.cameraSpots.length;
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.5, CAMERA_HEIGHT, 0.5),
    new THREE.MeshLambertMaterial({color: COLOURS.pole}),
    Math.max(1, n),
  );
  world.cameraSpots.forEach((c, i) => setBox(mesh, i, c.pos.x, CAMERA_HEIGHT / 2, c.pos.z, 1, 1, 1));
  mesh.instanceMatrix.needsUpdate = true;
  root.add(mesh);
  return mesh;
}

/** Builds the static town and the moving parts from the initial game state. */
export function buildCityScene(state: GameState): CityScene {
  const root = new THREE.Group();
  root.name = 'calle-taxi-3d';
  addLights(root);
  addGround(root, state.world);
  addPlazas(root, state.world);
  addBuildings(root, state.world);
  const stops = addStops(root, state.world);
  const cameras = addCameras(root, state.world);
  const traffic = addTraffic(root, state.traffic);
  const cab = buildCab(root);

  const stopColour = new THREE.Color();
  const kerbBase = new THREE.Color(COLOURS.kerb);
  const stopPick = new THREE.Color(COLOURS.magenta);
  const stopDrop = new THREE.Color(COLOURS.jade);
  const camArmed = new THREE.Color(COLOURS.pole);
  const camFlash = new THREE.Color(COLOURS.marigold);
  for (let i = 0; i < state.world.stops.length; i++) stops.setColorAt(i, kerbBase);
  for (let i = 0; i < state.world.cameraSpots.length; i++) cameras.setColorAt(i, camArmed);
  if (stops.instanceColor) stops.instanceColor.needsUpdate = true;
  if (cameras.instanceColor) cameras.instanceColor.needsUpdate = true;

  let lastPickup = -2;
  let lastDrop = -2;
  let lastPhase = '';
  let lastArmed = '';

  function sync(s: GameState): void {
    cab.position.set(s.car.pos.x, 0, s.car.pos.z);
    cab.rotation.y = s.car.yaw;

    s.traffic.forEach((t, i) => {
      setBox(traffic.body, i, t.pos.x, BODY_CENTRE, t.pos.z, 1, 1, 1, t.yaw);
      setBox(traffic.cabin, i, t.pos.x, CABIN_CENTRE, t.pos.z, 1, 1, 1, t.yaw);
    });
    traffic.body.instanceMatrix.needsUpdate = true;
    traffic.cabin.instanceMatrix.needsUpdate = true;

    // Kerb posts: the pickup is magenta while a rider waits, the drop-off is jade while riding.
    const p = s.passengers;
    if (p.pickup !== lastPickup || p.dropoff !== lastDrop || p.phase !== lastPhase) {
      for (let i = 0; i < s.world.stops.length; i++) {
        let c = kerbBase;
        if (p.phase === 'waiting' && i === p.pickup) c = stopPick;
        if (p.phase === 'riding' && i === p.dropoff) c = stopDrop;
        stops.setColorAt(i, stopColour.copy(c));
      }
      if (stops.instanceColor) stops.instanceColor.needsUpdate = true;
      lastPickup = p.pickup;
      lastDrop = p.dropoff;
      lastPhase = p.phase;
    }

    const armed = s.cameras.map((c) => (c.armed ? '1' : '0')).join('');
    if (armed !== lastArmed) {
      s.cameras.forEach((c, i) => cameras.setColorAt(i, c.armed ? camArmed : camFlash));
      if (cameras.instanceColor) cameras.instanceColor.needsUpdate = true;
      lastArmed = armed;
    }
  }

  return {
    root,
    sync,
    objectCount() {
      let n = 0;
      root.traverse(() => { n += 1; });
      return n - 1;
    },
    dispose() {
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      root.clear();
    },
  };
}
