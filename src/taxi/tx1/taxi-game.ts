/**
 * src/taxi/tx1/taxi-game.ts
 *
 * Day of the Dead taxi lane `tx1` — Three.js integration.
 *
 * Exports `createTaxiGame(scene, camera, hooks)`, a self-contained night-shift
 * taxi game running inside the caller's scene and camera. All 3D assets are
 * procedural (boxes, spheres, planes, cylinders): no external models or
 * textures.
 *
 * Rendering is perf-oriented for a desktop RTX 5050 class machine targeting
 * 80 fps at 1366x768 / 1920x1080:
 *   * town buildings, papel picado and marigolds are InstancedMesh (1 draw each)
 *   * the road, lane markings, taxi body and passenger are merged geometries
 *   * frustum culling + bounding spheres on every instanced mesh
 *   * a single directional light + hemisphere light, no per-object lights
 *
 * The pure game model (physics, fare machine, scoring, radio schedule) lives
 * in ./taxi-model.ts and has no Three.js or DOM dependency.
 */

import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {
  Car,
  DEFAULT_SPEC,
  CarInputs,
  FareMeter,
  DEFAULT_FARE_OPTIONS,
  FareState,
  TaxiHud,
  buildHud,
  Radio,
  Obstacle,
} from './taxi-model';

export interface TaxiHooks {
  /** DOM element the renderer canvas is appended to (defaults to document.body). */
  container?: HTMLElement;
  /** Fired whenever the HUD should be redrawn. */
  onHudUpdate?: (hud: TaxiHud) => void;
  /** Fired on each fare state transition. */
  onFareEvent?: (kind: FareEvent['kind'], fare: import('./taxi-model').Fare | null) => void;
  /** Fired when the taxi collides with an obstacle. */
  onCollision?: (kind: string) => void;
  /** Enable the procedural radio loop (requires a user gesture first). */
  audioEnabled?: boolean;
}

export type FareEvent = import('./taxi-model').FareEvent;

export interface TaxiGame {
  setInputs(inputs: CarInputs): void;
  setAudio(enabled: boolean): void;
  /** Advance one frame (called by the internal render loop, or manually in tests). */
  step(now: number): void;
  dispose(): void;
}

/** Play area half-extent (metres). The town is a bounded square district. */
const WORLD = 95;

/** Instance budgets — kept low so the whole town draws in a handful of calls. */
const BUILDING_COUNT = 120;
const PAPEL_COUNT = 64;
const MARIGOLD_COUNT = 80;

const TOWN_COLORS = ['#e8dcc0', '#c0392b', '#7a4a8c', '#2e7d4f', '#f5a623', '#b03a2e'];
const ROAD_COLOR = '#2d2b33';
const MARKING_COLOR = '#e9c46a';

/** Build one merged, vertex-coloured ground plane + curb geometry. */
function buildGround(size: number): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  // Asphalt slab.
  parts.push(new T.BoxGeometry(size, 0.1, size));
  // A raised curb loop at the edge of the district.
  const curb = 0.35;
  parts.push(new T.BoxGeometry(size, curb, 1.0)); // back
  parts.push(new T.BoxGeometry(size, curb, 1.0)); // front
  parts.push(new T.BoxGeometry(1.0, curb, size)); // left
  parts.push(new T.BoxGeometry(1.0, curb, size)); // right
  return mergeGeometries(parts, false) as T.BufferGeometry;
}

/** Build merged lane markings: centre dashed line and two edge lines. */
function buildMarkings(length: number): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const dash = new T.BoxGeometry(0.5, 0.02, 6.0);
  const gap = 8.0;
  for (let z = -length / 2 + 4; z < length / 2; z += gap) {
    const g = dash.clone();
    g.translate(0, 0.06, z);
    parts.push(g);
  }
  // Edge lines (solid).
  for (const sx of [-6.2, 6.2]) {
    const g = new T.BoxGeometry(0.45, 0.02, length);
    g.translate(sx, 0.06, 0);
    parts.push(g);
  }
  return mergeGeometries(parts, false) as T.BufferGeometry;
}

/** Build the taxi body (opaque, vertex-coloured) as one merged geometry. */
function buildTaxiBody(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const paint = new T.Color('#f0b429'); // marigold cab
  const dark = new T.Color('#23211f');
  const chrome = new T.Color('#c9cdd2');
  const add = (geo: T.BufferGeometry, color: T.Color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const g = geo.clone();
    g.translate(x, y, z);
    g.scale(sx, sy, sz);
    paintGeometry(g, color);
    parts.push(g);
  };
  add(new T.BoxGeometry(1, 1, 1), paint, 0, 1.0, 0, 1.7, 1.0, 4.4);   // body
  add(new T.BoxGeometry(1, 1, 1), paint, 0, 1.6, 0.5, 1.35, 0.85, 2.2); // cabin
  add(new T.BoxGeometry(1, 1, 1), dark, 0, 0.55, 2.9, 1.55, 0.6, 1.4);  // hood
  add(new T.BoxGeometry(1, 1, 1), dark, 0, 0.55, -3.1, 1.45, 0.6, 1.2); // trunk
  add(new T.BoxGeometry(1, 1, 1), new T.Color('#f0b429'), 0, 2.05, 0, 1.0, 0.28, 0.55); // roof sign
  add(new T.BoxGeometry(1, 1, 1), chrome, -0.88, 1.15, 0.6, 0.04, 0.26, 2.6); // trim L
  add(new T.BoxGeometry(1, 1, 1), chrome, 0.88, 1.15, 0.6, 0.04, 0.26, 2.6);  // trim R
  add(new T.BoxGeometry(1, 1, 1), chrome, 0, 0.55, 3.55, 1.6, 0.12, 0.12);   // bumper F
  add(new T.BoxGeometry(1, 1, 1), chrome, 0, 0.55, -3.55, 1.5, 0.12, 0.12);  // bumper R
  const merged = mergeGeometries(parts, false) as T.BufferGeometry;
  parts.forEach((p) => p.dispose());
  return merged;
}

function paintGeometry(geo: T.BufferGeometry, color: T.ColorRepresentation): void {
  const c = new T.Color(color);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(arr, 3));
}

/** Build a low-poly passenger (an alebrije riding in the back seat). */
function buildPassenger(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const add = (
    geo: T.BufferGeometry,
    color: T.ColorRepresentation,
    x = 0,
    y = 0,
    z = 0,
    sx = 1,
    sy = sx,
    sz = sx
  ) => {
    const g = geo.clone();
    g.translate(x, y, z);
    g.scale(sx, sy, sz);
    paintGeometry(g, new T.Color(color));
    parts.push(g);
  };
  add(new T.SphereGeometry(1, 10, 8), '#e8dcc0', 0, 1.35, 0, 0.5);      // body
  add(new T.SphereGeometry(1, 10, 8), '#c0392b', 0, 1.95, 0, 0.42);     // head
  add(new T.SphereGeometry(1, 8, 5), '#f5a623', -0.5, 2.05, 0, 0.3);    // ear L
  add(new T.SphereGeometry(1, 8, 5), '#f5a623', 0.5, 2.05, 0, 0.3);     // ear R
  add(new T.SphereGeometry(1, 8, 5), '#7a4a8c', 0, 2.25, 0.25, 0.25);   // crest
  add(new T.BoxGeometry(1, 1, 1), '#2e7d4f', 0, 1.1, -0.55, 0.5, 0.45, 0.5); // saddle
  const merged = mergeGeometries(parts, false) as T.BufferGeometry;
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Build a simple ground arrow (cone head + shaft) pointing at the waypoint. */
function buildArrow(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const paint = (geo: T.BufferGeometry, color: T.ColorRepresentation) => paintGeometry(geo, new T.Color(color));
  parts.push((() => {const g = new T.ConeGeometry(0.5, 1.2, 8); g.rotateX(Math.PI / 2); g.translate(0, 0.06, 0.6); paint(g, '#e83c78'); return g;})());
  parts.push((() => {const g = new T.CylinderGeometry(0.1, 0.1, 2.2, 8); g.rotateX(Math.PI / 2); g.translate(0, 0.06, -0.5); paint(g, '#e83c78'); return g;})());
  const merged = mergeGeometries(parts, false) as T.BufferGeometry;
  parts.forEach((p) => p.dispose());
  return merged;
}

// ---------------------------------------------------------------------------
// Procedural radio (Web Audio API)
// ---------------------------------------------------------------------------

/** A tiny procedural radio loop: a bass drone plus a repeating melody line. */
class RadioSynth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bass: OscillatorNode | null = null;
  private bassGain: GainNode | null = null;
  private active = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private melodyIndex = 0;
  private readonly melody = [261.63, 329.63, 392.00, 329.63, 293.66, 261.63, 329.63, 349.23]; // C major-ish

  enable(active: boolean): void {
    if (active === this.active) return;
    this.active = active;
    if (active) this.start();
    else this.stop();
  }

  private start(): void {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      const AC =
        window?.AudioContext ||
        (window as unknown as {webkitAudioContext?: new () => AudioContext})?.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.06;
      this.master.connect(this.ctx.destination);

      // Bass drone on the station root note.
      this.bass = this.ctx.createOscillator();
      this.bass.type = 'sawtooth';
      this.bass.frequency.value = 130.81; // C3
      this.bassGain = this.ctx.createGain();
      this.bassGain.gain.value = 0.35;
      this.bass.connect(this.bassGain);
      this.bassGain.connect(this.master);
      this.bass.start();

      this.melodyIndex = 0;
      this.playNote();
    } catch {
      this.stop();
    }
  }

  private playNote(): void {
    if (!this.ctx || !this.active) return;
    try {
      const now = this.ctx.currentTime;
      const freq = this.melody[this.melodyIndex];
      this.melodyIndex = (this.melodyIndex + 1) % this.melody.length;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.master!);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch {}
    // Next note ~0.35s later; loop the pattern.
    this.timer = setTimeout(() => this.playNote(), 350);
  }

  setTrack(trackId: string): void {
    // The procedural loop is station-agnostic; the model picks the station.
    // The track id is kept so a future per-station synth can switch voice.
  }

  stop(): void {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    for (const osc of [this.bass]) {
      if (osc) { try { osc.stop(); osc.disconnect(); } catch {} }
    }
    this.bass = null;
    if (this.master) { try { this.master.disconnect(); } catch {} }
    this.master = null;
    if (this.ctx && this.ctx.state !== 'closed') {
      try { this.ctx.close(); } catch {}
    }
    this.ctx = null;
  }

  dispose(): void { this.stop(); }
}

// ---------------------------------------------------------------------------
// Main game
// ---------------------------------------------------------------------------

export function createTaxiGame(scene: T.Scene, camera: T.Camera, hooks: TaxiHooks = {}): TaxiGame {
  const container = hooks.container || document.body;

  const renderer = new T.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(Math.max(360, container.clientWidth || 1366), Math.max(220, container.clientHeight || 768));
  renderer.outputColorSpace = T.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // Lights: one directional "moon" light and a hemisphere fill. No per-object lights.
  const hemi = new T.HemisphereLight('#2a1b24', '#4a3a20', 0.9);
  scene.add(hemi);
  const sun = new T.DirectionalLight('#ffe8b0', 0.9);
  sun.position.set(20, 30, -40);
  sun.castShadow = true;
  scene.add(sun);

  // Night sky / fog so distant instances are culled by fog + frustum.
  scene.fog = new T.FogExp2('#140a1a', 0.014);

  // ---- ground & markings (merged, 2 draws) --------------------------------
  const groundMat = new T.MeshStandardMaterial({color: ROAD_COLOR, roughness: 0.9});
  const ground = new T.Mesh(buildGround(WORLD * 2), groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  const markingMat = new T.MeshBasicMaterial({color: MARKING_COLOR});
  const markings = new T.Mesh(buildMarkings(WORLD * 2), markingMat);
  markings.position.y = 0.11;
  scene.add(markings);

  // ---- buildings: InstancedMesh, 1 draw -----------------------------------
  const buildingGeo = new T.BoxGeometry(1, 1, 1);
  const buildingMat = new T.MeshStandardMaterial({
    color: '#d8c7a8',
    roughness: 0.8,
    vertexColors: true,
  });
  const buildings = new T.InstancedMesh(buildingGeo, buildingMat, BUILDING_COUNT);
  buildings.castShadow = true;
  buildings.receiveShadow = true;
  buildings.frustumCulled = true;
  buildings.instanceMatrix.needsUpdate = true;
  buildings.computeBoundingSphere();
  scene.add(buildings);

  const obstacles: Obstacle[] = [];
  const m = new T.Matrix4();
  const q = new T.Quaternion();
  const s = new T.Vector3();
  const rng = () => Math.random() * 2 - 1;
  for (let i = 0; i < BUILDING_COUNT; i++) {
    const hx = 1.6 + Math.random() * 2.6; // half-width
    const hz = 1.6 + Math.random() * 2.6;
    // Keep buildings off the central road (|x| < 7, |z| < 7).
    let x = rng() * (WORLD - 6);
    let z = rng() * (WORLD - 6);
    if (Math.abs(x) < 7 && Math.abs(z) < 7) z += (z < 0 ? -14 : 14);
    const hy = 4 + Math.random() * 14;
    q.setFromEuler(new T.Euler(0, rng() * 0.8, 0));
    s.set(hx * 2, hy * 2, hz * 2);
    m.compose(new T.Vector3(x, hy / 2 - 0.05, z), q, s);
    buildings.setMatrixAt(i, m);
    buildings.setColorAt(i, new T.Color(TOWN_COLORS[Math.floor(Math.random() * TOWN_COLORS.length)]));
    obstacles.push({x, z, halfX: hx, halfZ: hz, kind: 'building'});
  }
  // Edge curbs keep the taxi inside the district without touching Car internals.
  const edge = 2.2;
  for (const e of [
    {x: 0, z: WORLD, halfX: WORLD, halfZ: edge},
    {x: 0, z: -WORLD, halfX: WORLD, halfZ: edge},
    {x: WORLD, z: 0, halfX: edge, halfZ: WORLD},
    {x: -WORLD, z: 0, halfX: edge, halfZ: WORLD},
  ]) obstacles.push({...e, kind: 'curb'});
  buildings.count = BUILDING_COUNT;

  // ---- papel picado flags: InstancedMesh, 1 draw ---------------------------
  const flagGeo = new T.PlaneGeometry(0.9, 0.72);
  const flagMat = new T.MeshBasicMaterial({color: '#ffffff', side: T.DoubleSide, vertexColors: true});
  const papel = new T.InstancedMesh(flagGeo, flagMat, PAPEL_COUNT);
  papel.frustumCulled = true;
  papel.instanceMatrix.needsUpdate = true;
  papel.computeBoundingSphere();
  scene.add(papel);
  const flagColors = ['#e83c78', '#46b5a4', '#f29821', '#813f8b'];
  for (let i = 0; i < PAPEL_COUNT; i++) {
    const y = 5.2 + Math.random() * 1.2;
    const z = rng() * (WORLD - 10);
    const side = i % 2 === 0 ? -1 : 1;
    q.setFromEuler(new T.Euler(0, 0, 0));
    s.setScalar(1);
    m.compose(new T.Vector3(side * 8.2, y, z), q, s);
    papel.setMatrixAt(i, m);
    papel.setColorAt(i, new T.Color(flagColors[i % flagColors.length]));
  }
  papel.count = PAPEL_COUNT;

  // ---- marigolds: InstancedMesh, 1 draw ------------------------------------
  const bloomGeo = new T.SphereGeometry(1, 8, 5);
  const bloomMat = new T.MeshStandardMaterial({color: '#f5a623', roughness: 0.7});
  const marigolds = new T.InstancedMesh(bloomGeo, bloomMat, MARIGOLD_COUNT);
  marigolds.frustumCulled = true;
  marigolds.instanceMatrix.needsUpdate = true;
  marigolds.computeBoundingSphere();
  scene.add(marigolds);
  for (let i = 0; i < MARIGOLD_COUNT; i++) {
    q.set(0, 0, 0, 1);
    s.setScalar(0.55 + Math.random() * 0.45);
    m.compose(new T.Vector3(rng() * (WORLD - 8), 0.7, rng() * (WORLD - 8)), q, s);
    marigolds.setMatrixAt(i, m);
  }
  marigolds.count = MARIGOLD_COUNT;

  // ---- taxi (merged body + instanced wheels + glass) -----------------------
  const taxiGroup = new T.Group();
  scene.add(taxiGroup);

  const bodyMat = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.55, metalness: 0.2});
  const taxiBody = new T.Mesh(buildTaxiBody(), bodyMat);
  taxiBody.castShadow = true;
  taxiGroup.add(taxiBody);

  const glassMat = new T.MeshStandardMaterial({color: '#b9c6d4', transparent: true, opacity: 0.55, roughness: 0.1});
  const glass = new T.Mesh(new T.BoxGeometry(1, 1, 1), glassMat);
  glass.scale.set(1.4, 0.5, 1.9);
  glass.position.set(0, 1.55, 0.3);
  glass.castShadow = false;
  taxiGroup.add(glass);

  const wheelGeo = new T.CylinderGeometry(0.34, 0.34, 0.22, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new T.MeshStandardMaterial({color: '#1c1a16', roughness: 0.9});
  const wheels = new T.InstancedMesh(wheelGeo, wheelMat, 4);
  const wheelPts = [[-0.82, 0.42, -1.3], [0.82, 0.42, -1.3], [-0.82, 0.42, 2.6], [0.82, 0.42, 2.6]];
  for (let i = 0; i < 4; i++) {
    q.set(0, 0, 0, 1);
    s.setScalar(1);
    m.compose(new T.Vector3(...wheelPts[i]), q, s);
    wheels.setMatrixAt(i, m);
  }
  wheels.castShadow = true;
  taxiGroup.add(wheels);

  // ---- passenger (shown while a fare is aboard) ---------------------------
  const passengerMat = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.6});
  const passenger = new T.Mesh(buildPassenger(), passengerMat);
  passenger.position.set(0, 1.05, -1.6);
  passenger.visible = false;
  passenger.castShadow = true;
  taxiGroup.add(passenger);

  // ---- waypoint arrow on the ground ---------------------------------------
  const arrowMat = new T.MeshBasicMaterial({color: '#e83c78'});
  const arrow = new T.Mesh(buildArrow(), arrowMat);
  arrow.position.y = 0.13;
  arrow.visible = false;
  scene.add(arrow);

  // ---- game state ----------------------------------------------------------
  const car = new Car(DEFAULT_SPEC, 0, 0, 0);
  const meter = new FareMeter(DEFAULT_FARE_OPTIONS);
  const radio = new Radio();
  const synth = hooks.audioEnabled ? new RadioSynth() : null;

  let disposed = false;
  let rafId = 0;
  let lastNow = performance.now();
  const inputs: CarInputs = {throttle: 0, brake: 0, steer: 0, handbrake: false};
  let fareAboard = false;

  const setInputs = (next: CarInputs): void => {
    inputs.throttle = next.throttle;
    inputs.brake = next.brake;
    inputs.steer = next.steer;
    inputs.handbrake = next.handbrake;
  };

  const setAudio = (enabled: boolean): void => {
    synth?.enable(enabled);
  };

  const handleEvent = (kind: FareEvent['kind'], fare: import('./taxi-model').Fare | null): void => {
    if (kind === 'pickup') {
      fareAboard = true;
      passenger.visible = true;
    } else if (kind === 'dropoff') {
      fareAboard = false;
      passenger.visible = false;
    }
  };

  const updateCamera = (dt: number): void => {
    const cam = camera as T.PerspectiveCamera;
    const dist = 7.5;
    const height = 3.4;
    const idealX = car.state.x - Math.sin(car.state.heading) * dist;
    const idealZ = car.state.z - Math.cos(car.state.heading) * dist;
    cam.position.x = T.MathUtils.lerp(cam.position.x, idealX, 0.18);
    cam.position.z = T.MathUtils.lerp(cam.position.z, idealZ, 0.18);
    cam.position.y = T.MathUtils.lerp(cam.position.y, height, 0.18);
    // Look ahead of the car, not directly at it, for a chase-camera feel.
    const lead = 6.0;
    cam.lookAt(
      car.state.x + Math.sin(car.state.heading) * lead,
      1.2,
      car.state.z + Math.cos(car.state.heading) * lead
    );
  };

  const updateInstances = (dt: number): void => {
    // Gentle float on the papel picado flags (cheap per-instance re-pose).
    const t = performance.now() * 0.001;
    const pos = new T.Vector3();
    for (let i = 0; i < PAPEL_COUNT; i++) {
      papel.getMatrixAt(i, m);
      m.decompose(pos, q, s);
      pos.y = 5.2 + Math.sin(t * 2 + i) * 0.15;
      m.compose(pos, q, s);
      papel.setMatrixAt(i, m);
    }
    papel.instanceMatrix.needsUpdate = true;
  };

  const step = (now: number): void => {
    if (disposed) return;
    rafId = requestAnimationFrame(step);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    const collided = car.update(inputs, dt, obstacles);
    if (collided && hooks.onCollision) hooks.onCollision('building');

    const events = meter.update(car.state.x, car.state.z, dt);
    for (const e of events) {
      handleEvent(e.kind, e.fare);
      hooks.onFareEvent?.(e.kind, e.fare);
    }
    const started = radio.update(dt);
    if (started && synth) synth.setTrack(started);

    // Edge curbs are registered as obstacles, so car.update already keeps the
    // taxi inside the district without touching Car internals.
    updateCamera(dt);
    updateInstances(dt);

    const waypoint = meter.waypoint(car.state.x, car.state.z, car.state.heading);
    if (waypoint) {
      arrow.visible = true;
      // Place the arrow a short distance ahead of the car, rotated toward target.
      arrow.position.set(car.state.x + Math.sin(car.state.heading) * 5, 0.13, car.state.z + Math.cos(car.state.heading) * 5);
      arrow.rotation.y = car.state.heading + waypoint.angle;
    } else {
      arrow.visible = false;
    }

    const hud = buildHud(meter.state, meter, car, radio, waypoint);
    hooks.onHudUpdate?.(hud);

    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(step);

  return {
    setInputs,
    setAudio,
    step,
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      synth?.dispose();
      try { container.removeChild(renderer.domElement); } catch {}
      renderer.dispose();
      [ground, markings, buildings, papel, marigolds, taxiGroup, arrow, hemi, sun].forEach((o) =>
        scene.remove(o)
      );
      [groundMat, markingMat, buildingMat, flagMat, bloomMat, bodyMat, glassMat, wheelMat, passengerMat, arrowMat].forEach((mat) => {
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      });
      buildingGeo.dispose();
      flagGeo.dispose();
      bloomGeo.dispose();
      wheels.geometry.dispose();
      taxiBody.geometry.dispose();
      passenger.geometry.dispose();
      arrow.geometry.dispose();
    },
  };
}
