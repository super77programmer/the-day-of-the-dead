/**
 * TAXI MODE — a Mexico taxi route with a Day of the Dead skin.
 *
 * The PC shows the road: a cempasuchil-lined night route through candlelit
 * gravestones, papel picado banners and pastel facades, chasing a pink CDMX
 * taxi. Passenger fares ask maths questions; answers are typed on the phone
 * keypad through pad-taxi.ts (or on the keyboard, which stays the default
 * input) while the road keeps rolling.
 *
 * Instanced, merged, perf-safe:
 * - The road, curbs and sidewalks are one merged BufferGeometry (1 draw call).
 * - Candles, flames, marigolds, gravestones, crosses, buildings, lane dashes
 *   and papel picado are InstancedMesh batches (one draw call each).
 * - The endless route recycles by translating whole batches with a modulo of
 *   their spacing, so the render loop rewrites two numbers per batch and
 *   never touches instance matrices.
 * - No shadows, one hemisphere + one directional light, fog bounds the draw
 *   distance, pixel ratio is capped, and the loop allocates nothing.
 */

import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { resumeSharedAudio, sharedBeep } from '../audio-manager';
import {
  controlForKey,
  createHeldInputs,
  isTextEntryTarget,
  shouldAutoPauseOnHide,
  shouldPreventGameKey,
  steerFromHeld,
} from '../input-lifecycle.mjs';
import {
  CHECKPOINT_METRES,
  ROUTE_FARES,
  createTaxiState,
  formatAnswerForHud,
  mergeTaxiControls,
  stepTaxi,
  submitTaxiAnswer,
  taxiKeyFromKeyboard,
  taxiSpeedKmh,
  applyAnswerKey,
} from './model.ts';
import type { TaxiAnswerKey, TaxiState } from './model.ts';
import './taxi.css';

/* ------------------------------------------------------------------ */
/* Layout constants                                                    */
/* ------------------------------------------------------------------ */

/** Road half width in metres (the model drives lateral in these units). */
const ROAD_HALF = 5.2;
/** Batch recycle period list: each batch is spaced at exactly its period. */
const BATCH = {
  dashes: 6,
  candles: 5,
  marigolds: 7,
  graves: 11,
  buildings: 15,
  papel: 13,
  arches: CHECKPOINT_METRES,
} as const;
/** Batches span from just behind the camera to the fog line. */
const SPAN_LO = -336;
const SPAN_HI = 12;

export interface TaxiGameOptions {
  /** First question id (deterministic questions). */
  seed?: number;
  /** Called with true/false whenever a submitted answer is judged. */
  onFeedback?: (ok: boolean) => void;
}

export interface TaxiGameStats {
  speed: number;
  distance: number;
  lateral: number;
  score: number;
  solved: number;
  missed: number;
  honks: number;
  typed: string;
  prompt: string;
  paused: boolean;
  routeDone: boolean;
}

/** What the taxi game exposes: pad controls plus small readouts. */
export interface TaxiGameHandle {
  readonly element: HTMLElement;
  setSteer(value: number): void;
  setGas(value: number): void;
  setBrake(value: number): void;
  setHorn(on: boolean): void;
  pressAnswerKey(key: TaxiAnswerKey): void;
  prompt(): string;
  getStats(): TaxiGameStats;
  setPaused(paused: boolean): void;
  dispose(): void;
}

/* ------------------------------------------------------------------ */
/* Scene building (instanced + merged)                                 */
/* ------------------------------------------------------------------ */

interface SceneBatches {
  group: T.Group;
  scroll: { batch: T.Object3D; period: number }[];
  taxi: T.Group;
  camera: T.PerspectiveCamera;
  dispose(): void;
}

function hash01(n: number): number {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function instanced(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
  count: number,
  name: string,
): T.InstancedMesh {
  const mesh = new T.InstancedMesh(geometry, material, Math.max(1, count));
  mesh.name = name;
  mesh.frustumCulled = true;
  parent.add(mesh);
  return mesh;
}

/** Positions for one repeating batch: z slots from SPAN_LO to SPAN_HI. */
function zSlots(period: number): number[] {
  const slots: number[] = [];
  for (let z = SPAN_HI; z > SPAN_LO; z -= period) slots.push(z);
  return slots;
}

function buildScene(): SceneBatches {
  const group = new T.Group();
  group.name = 'taxi-route';
  const scroll: { batch: T.Object3D; period: number }[] = [];
  const disposables: { dispose(): void }[] = [];
  const track = <T2 extends { dispose(): void }>(resource: T2): T2 => {
    disposables.push(resource);
    return resource;
  };

  // Ground: one big dark soil plane.
  const groundGeo = track(new T.PlaneGeometry(160, 420));
  const groundMat = track(new T.MeshBasicMaterial({ color: 0x2c1c40 }));
  const ground = new T.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, -160);
  group.add(ground);

  // Road: asphalt strip, lighter shoulders and curbs merged into one mesh.
  const asphalt = track(new T.BoxGeometry(ROAD_HALF * 2, 0.2, 420));
  asphalt.translate(0, 0.06, -160);
  const shoulderL = track(new T.BoxGeometry(1.4, 0.22, 420));
  shoulderL.translate(-(ROAD_HALF + 0.7), 0.07, -160);
  const shoulderR = track(new T.BoxGeometry(1.4, 0.22, 420));
  shoulderR.translate(ROAD_HALF + 0.7, 0.07, -160);
  const curbL = track(new T.BoxGeometry(0.35, 0.34, 420));
  curbL.translate(-(ROAD_HALF + 1.55), 0.13, -160);
  const curbR = track(new T.BoxGeometry(0.35, 0.34, 420));
  curbR.translate(ROAD_HALF + 1.55, 0.13, -160);
  const roadGeo = track(mergeGeometries([asphalt, shoulderL, shoulderR, curbL, curbR], false)!);
  const roadMat = track(new T.MeshBasicMaterial({ color: 0x3b2f4d }));
  const road = new T.Mesh(roadGeo, roadMat);
  road.name = 'merged-road';
  group.add(road);

  // Lane dashes (instanced, recycled every BATCH.dashes metres).
  {
    const period = BATCH.dashes;
    const slots = zSlots(period);
    const geo = track(new T.BoxGeometry(0.3, 0.04, 2.6));
    const mat = track(new T.MeshBasicMaterial({ color: 0xd9c9a3 }));
    const batch = new T.Group();
    const mesh = instanced(batch, geo, mat, slots.length, 'lane-dashes');
    const dummy = new T.Object3D();
    slots.forEach((z, i) => {
      dummy.position.set(0, 0.2, z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(batch);
    scroll.push({ batch, period });
  }

  // Candles with flames (two instanced batches, side by side).
  {
    const period = BATCH.candles;
    const slots = zSlots(period);
    const sides = [-1, 1];
    const total = slots.length * sides.length;
    const candleGeo = track(new T.CylinderGeometry(0.1, 0.12, 0.55, 7));
    candleGeo.translate(0, 0.28, 0);
    const candleMat = track(new T.MeshBasicMaterial({ color: 0xf3e2c2 }));
    const flameGeo = track(new T.ConeGeometry(0.11, 0.34, 6));
    flameGeo.translate(0, 0.72, 0);
    const flameMat = track(new T.MeshBasicMaterial({ color: 0xffa53d }));
    const batch = new T.Group();
    const candles = instanced(batch, candleGeo, candleMat, total, 'candles');
    const flames = instanced(batch, flameGeo, flameMat, total, 'candle-flames');
    const dummy = new T.Object3D();
    let i = 0;
    for (const side of sides) {
      for (const z of slots) {
        const jitter = (hash01(i) - 0.5) * 0.8;
        dummy.position.set(side * (ROAD_HALF + 2.6 + jitter), 0, z);
        dummy.rotation.y = hash01(i + 99) * Math.PI;
        dummy.scale.setScalar(0.85 + hash01(i + 7) * 0.5);
        dummy.updateMatrix();
        candles.setMatrixAt(i, dummy.matrix);
        flames.setMatrixAt(i, dummy.matrix);
        i++;
      }
    }
    candles.instanceMatrix.needsUpdate = true;
    flames.instanceMatrix.needsUpdate = true;
    candles.computeBoundingSphere();
    flames.computeBoundingSphere();
    group.add(batch);
    scroll.push({ batch, period });
  }

  // Marigold (cempasuchil) bushes.
  {
    const period = BATCH.marigolds;
    const slots = zSlots(period);
    const geo = track(new T.IcosahedronGeometry(0.55, 0));
    const mat = track(new T.MeshBasicMaterial({ color: 0xf28c22 }));
    const batch = new T.Group();
    const mesh = instanced(batch, geo, mat, slots.length * 2, 'marigolds');
    const dummy = new T.Object3D();
    let i = 0;
    for (const side of [-1, 1]) {
      for (const z of slots) {
        dummy.position.set(side * (ROAD_HALF + 1.9 + hash01(i) * 1.6), 0.3 + hash01(i + 3) * 0.25, z);
        dummy.rotation.set(hash01(i + 5), hash01(i + 11) * Math.PI, 0);
        dummy.scale.setScalar(0.7 + hash01(i + 13) * 0.9);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        i++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(batch);
    scroll.push({ batch, period });
  }

  // Gravestones with merged crosses (two instanced batches).
  {
    const period = BATCH.graves;
    const slots = zSlots(period);
    const stoneGeo = track(new T.BoxGeometry(0.78, 1.15, 0.2));
    stoneGeo.translate(0, 0.58, 0);
    const crossA = track(new T.BoxGeometry(0.5, 0.13, 0.14));
    crossA.translate(0, 1.42, 0);
    const crossB = track(new T.BoxGeometry(0.13, 0.52, 0.14));
    crossB.translate(0, 1.34, 0);
    const crossGeo = track(mergeGeometries([crossA, crossB], false)!);
    const stoneMat = track(new T.MeshBasicMaterial({ color: 0x8a7aa8 }));
    const crossMat = track(new T.MeshBasicMaterial({ color: 0xb9a8d6 }));
    const batch = new T.Group();
    const total = slots.length * 2;
    const stones = instanced(batch, stoneGeo, stoneMat, total, 'gravestones');
    const crosses = instanced(batch, crossGeo, crossMat, total, 'grave-crosses');
    const dummy = new T.Object3D();
    let i = 0;
    for (const side of [-1, 1]) {
      for (const z of slots) {
        dummy.position.set(side * (ROAD_HALF + 3.6 + hash01(i + 21) * 2.2), 0, z);
        dummy.rotation.set(0, (hash01(i + 31) - 0.5) * 0.5 + (side < 0 ? 0.2 : -0.2), (hash01(i + 41) - 0.5) * 0.12);
        dummy.scale.setScalar(0.85 + hash01(i + 51) * 0.5);
        dummy.updateMatrix();
        stones.setMatrixAt(i, dummy.matrix);
        crosses.setMatrixAt(i, dummy.matrix);
        i++;
      }
    }
    stones.instanceMatrix.needsUpdate = true;
    crosses.instanceMatrix.needsUpdate = true;
    stones.computeBoundingSphere();
    crosses.computeBoundingSphere();
    group.add(batch);
    scroll.push({ batch, period });
  }

  // Pastel colonial facades (instanced boxes with per-instance colour).
  {
    const period = BATCH.buildings;
    const slots = zSlots(period);
    const geo = track(new T.BoxGeometry(1, 1, 1));
    geo.translate(0, 0.5, 0);
    const mat = track(new T.MeshBasicMaterial({ color: 0xffffff }));
    const batch = new T.Group();
    const total = slots.length * 2;
    const mesh = instanced(batch, geo, mat, total, 'facades');
    const dummy = new T.Object3D();
    const palette = [0xd96f8f, 0xe2a45c, 0x6fa8a0, 0xc96f4a, 0x9b7bc4, 0xd9b166];
    let i = 0;
    for (const side of [-1, 1]) {
      for (const z of slots) {
        const width = 5 + hash01(i + 61) * 4;
        const height = 4.5 + hash01(i + 71) * 5.5;
        const depth = 6 + hash01(i + 81) * 3;
        dummy.position.set(side * (ROAD_HALF + 8 + width / 2 + hash01(i + 91) * 3), 0, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(width, height, depth);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, new T.Color(palette[i % palette.length]));
        i++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(batch);
    scroll.push({ batch, period });
  }

  // Papel picado strings overhead (instanced planes, festive colours).
  {
    const period = BATCH.papel;
    const slots = zSlots(period);
    const flagsPerString = 7;
    const geo = track(new T.PlaneGeometry(1.15, 0.85));
    const mat = track(new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }));
    const batch = new T.Group();
    const mesh = instanced(batch, geo, mat, slots.length * flagsPerString, 'papel-picado');
    const dummy = new T.Object3D();
    const palette = [0xe2547f, 0xffb84d, 0x57c7b8, 0xb07be0, 0xf28c22, 0x8fd16b, 0xe86a6a];
    let i = 0;
    for (const z of slots) {
      for (let f = 0; f < flagsPerString; f++) {
        const t = f / (flagsPerString - 1);
        dummy.position.set(-5.4 + t * 10.8, 7.6 + Math.sin(t * Math.PI) * 0.55, z);
        dummy.rotation.set(0, 0, (hash01(i + 101) - 0.5) * 0.35);
        dummy.scale.setScalar(0.9 + hash01(i + 111) * 0.35);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, new T.Color(palette[(i * 3 + f) % palette.length]));
        i++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(batch);
    scroll.push({ batch, period });
  }

  // Two overhead string lines (merged with the road-side geometry budget in mind:
  // one thin merged mesh spanning the route).
  {
    const lineL = track(new T.BoxGeometry(0.06, 0.06, 420));
    lineL.translate(-5.4, 7.75, -160);
    const lineR = track(new T.BoxGeometry(0.06, 0.06, 420));
    lineR.translate(5.4, 7.75, -160);
    const geo = track(mergeGeometries([lineL, lineR], false)!);
    const mat = track(new T.MeshBasicMaterial({ color: 0x4c2f6b }));
    group.add(new T.Mesh(geo, mat));
  }

  // Checkpoint arches: one merged arch, instanced, recycled every 250 m.
  {
    const period = BATCH.arches;
    const slots = zSlots(period);
    const postL = track(new T.BoxGeometry(0.5, 6.4, 0.5));
    postL.translate(-ROAD_HALF - 1.3, 3.2, 0);
    const postR = track(new T.BoxGeometry(0.5, 6.4, 0.5));
    postR.translate(ROAD_HALF + 1.3, 3.2, 0);
    const banner = track(new T.BoxGeometry(ROAD_HALF * 2 + 3.4, 1.5, 0.32));
    banner.translate(0, 5.9, 0);
    const skull = track(new T.SphereGeometry(0.85, 10, 8));
    skull.translate(0, 7.15, 0);
    const jaw = track(new T.BoxGeometry(0.85, 0.55, 0.7));
    jaw.translate(0, 6.45, 0);
    const archGeo = track(mergeGeometries([postL, postR, banner, skull, jaw], false)!);
    const archMat = track(new T.MeshBasicMaterial({ color: 0xe2547f }));
    const batch = new T.Group();
    const mesh = instanced(batch, archGeo, archMat, slots.length, 'fare-arches');
    const dummy = new T.Object3D();
    slots.forEach((z, i) => {
      dummy.position.set(0, 0, z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(batch);
    scroll.push({ batch, period });
  }

  // Moon (fixed) and a faint glow disc.
  {
    const moonGeo = track(new T.CircleGeometry(13, 24));
    const moonMat = track(new T.MeshBasicMaterial({ color: 0xf2e3c8 }));
    const moon = new T.Mesh(moonGeo, moonMat);
    moon.position.set(-62, 58, -250);
    group.add(moon);
  }

  // The taxi: pink CDMX cab with a white roof sign and marigold garland.
  const taxi = new T.Group();
  taxi.name = 'taxi-cab';
  {
    const pink = track(new T.MeshBasicMaterial({ color: 0xe2547f }));
    const white = track(new T.MeshBasicMaterial({ color: 0xf7ead2 }));
    const dark = track(new T.MeshBasicMaterial({ color: 0x241539 }));
    const glass = track(new T.MeshBasicMaterial({ color: 0x35246a }));
    const bodyParts: T.BufferGeometry[] = [];
    const hood = track(new T.BoxGeometry(1.9, 0.62, 2.1));
    hood.translate(0, 0.72, -1.25);
    const cabin = track(new T.BoxGeometry(1.82, 0.85, 2.35));
    cabin.translate(0, 1.32, 0.28);
    const trunk = track(new T.BoxGeometry(1.86, 0.58, 1.15));
    trunk.translate(0, 0.72, 1.72);
    const skirt = track(new T.BoxGeometry(1.96, 0.34, 4.6));
    skirt.translate(0, 0.42, 0.2);
    bodyParts.push(hood, cabin, trunk, skirt);
    const bodyGeo = track(mergeGeometries(bodyParts, false)!);
    taxi.add(new T.Mesh(bodyGeo, pink));
    const roofSign = track(new T.BoxGeometry(1.05, 0.42, 0.62));
    roofSign.translate(0, 2.0, 0.1);
    taxi.add(new T.Mesh(track(roofSign.clone()), white));
    const windshield = track(new T.BoxGeometry(1.6, 0.6, 0.1));
    windshield.translate(0, 1.45, -0.86);
    windshield.rotateX(-0.28);
    taxi.add(new T.Mesh(windshield, glass));
    const bumperF = track(new T.BoxGeometry(1.98, 0.3, 0.28));
    bumperF.translate(0, 0.5, -2.32);
    taxi.add(new T.Mesh(bumperF, dark));
    const bumperR = track(new T.BoxGeometry(1.98, 0.3, 0.28));
    bumperR.translate(0, 0.5, 2.32);
    taxi.add(new T.Mesh(bumperR, dark));
    // Wheels (merged into one dark mesh).
    const wheels: T.BufferGeometry[] = [];
    for (const [x, z] of [[-0.98, -1.35], [0.98, -1.35], [-0.98, 1.62], [0.98, 1.62]] as const) {
      const wheel = track(new T.CylinderGeometry(0.42, 0.42, 0.26, 12));
      wheel.rotateZ(Math.PI / 2);
      wheel.translate(x, 0.42, z);
      wheels.push(wheel);
    }
    taxi.add(new T.Mesh(track(mergeGeometries(wheels, false)!), dark));
    // Headlights, taillights and a marigold garland on the sign.
    const lampGeo = track(new T.BoxGeometry(0.34, 0.2, 0.08));
    const lampMat = track(new T.MeshBasicMaterial({ color: 0xffe9b0 }));
    const lampL = track(lampGeo.clone());
    lampL.translate(-0.62, 0.86, -2.36);
    const lampR = track(lampGeo.clone());
    lampR.translate(0.62, 0.86, -2.36);
    taxi.add(new T.Mesh(lampL, lampMat));
    taxi.add(new T.Mesh(lampR, lampMat));
    const tailGeo = track(new T.BoxGeometry(0.3, 0.16, 0.08));
    const tailMat = track(new T.MeshBasicMaterial({ color: 0xff5a4d }));
    const tailL = track(tailGeo.clone());
    tailL.translate(-0.66, 0.84, 2.38);
    const tailR = track(tailGeo.clone());
    tailR.translate(0.66, 0.84, 2.38);
    taxi.add(new T.Mesh(tailL, tailMat));
    taxi.add(new T.Mesh(tailR, tailMat));
    const garlandGeo = track(new T.SphereGeometry(0.09, 6, 5));
    const garlandMat = track(new T.MeshBasicMaterial({ color: 0xffb84d }));
    const garland = instanced(taxi, garlandGeo, garlandMat, 26, 'sign-garland');
    const dummy = new T.Object3D();
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      dummy.position.set(-0.62 + t * 1.24, 1.82 + Math.sin(t * Math.PI) * 0.1, 0.1 + Math.sin(t * Math.PI * 2) * 0.36);
      dummy.updateMatrix();
      garland.setMatrixAt(i, dummy.matrix);
    }
    garland.instanceMatrix.needsUpdate = true;
  }
  taxi.position.set(0, 0, 0);
  group.add(taxi);

  const camera = new T.PerspectiveCamera(62, 16 / 9, 0.1, 420);
  camera.position.set(0, 4.4, 9.4);

  return {
    group,
    scroll,
    taxi,
    camera,
    dispose(): void {
      for (const resource of disposables) resource.dispose();
    },
  };
}

/* ------------------------------------------------------------------ */
/* HUD (DOM)                                                           */
/* ------------------------------------------------------------------ */

interface Hud {
  root: HTMLElement;
  question: HTMLElement;
  typed: HTMLElement;
  feedback: HTMLElement;
  speed: HTMLElement;
  score: HTMLElement;
  fares: HTMLElement;
  honks: HTMLElement;
  progressFill: HTMLElement;
  overlay: HTMLElement;
  overlayTitle: HTMLElement;
  overlayText: HTMLElement;
  overlayButton: HTMLButtonElement;
  setQuestion(prompt: string): void;
  setTyped(typed: string): void;
  setFeedback(ok: boolean | null): void;
  setStats(stats: TaxiGameStats): void;
  setOverlay(kind: 'none' | 'paused' | 'done'): void;
}

function buildHud(container: HTMLElement): Hud {
  const root = document.createElement('div');
  root.className = 'taxi-stage';
  root.innerHTML =
    '<div class="taxi-canvas-wrap"></div>' +
    '<div class="taxi-hud">' +
    '<div class="taxi-hud-top">' +
    '<div class="taxi-question-banner">Fare asks: <strong class="taxi-question-prompt">…</strong></div>' +
    '<div class="taxi-stats">' +
    '<div class="taxi-stat"><span>Speed</span><b class="taxi-speed">0</b></div>' +
    '<div class="taxi-stat"><span>Score</span><b class="taxi-score">0</b></div>' +
    '<div class="taxi-stat"><span>Fares</span><b class="taxi-fares">0 / ' + ROUTE_FARES + '</b></div>' +
    '<div class="taxi-stat"><span>Honks</span><b class="taxi-honks">0</b></div>' +
    '</div></div>' +
    '<div class="taxi-hud-bottom">' +
    '<div class="taxi-progress"><div class="taxi-progress-label">Route to the ofrenda</div>' +
    '<div class="taxi-progress-track"><div class="taxi-progress-fill"></div></div></div>' +
    '<div class="taxi-feedback" data-show="false"></div>' +
    '<div class="taxi-typed" aria-live="polite" aria-label="Answer being typed">_</div>' +
    '<div class="taxi-hint">WASD / arrows drive · Space honks · type the answer · P pauses · phone pad also works</div>' +
    '</div></div>' +
    '<div class="taxi-overlay" data-show="false"><div class="taxi-overlay-card">' +
    '<h2 class="taxi-overlay-title"></h2><p class="taxi-overlay-text"></p>' +
    '<button type="button" class="taxi-overlay-button"></button></div></div>';
  container.append(root);

  const hud: Hud = {
    root,
    question: root.querySelector<HTMLElement>('.taxi-question-prompt')!,
    typed: root.querySelector<HTMLElement>('.taxi-typed')!,
    feedback: root.querySelector<HTMLElement>('.taxi-feedback')!,
    speed: root.querySelector<HTMLElement>('.taxi-speed')!,
    score: root.querySelector<HTMLElement>('.taxi-score')!,
    fares: root.querySelector<HTMLElement>('.taxi-fares')!,
    honks: root.querySelector<HTMLElement>('.taxi-honks')!,
    progressFill: root.querySelector<HTMLElement>('.taxi-progress-fill')!,
    overlay: root.querySelector<HTMLElement>('.taxi-overlay')!,
    overlayTitle: root.querySelector<HTMLElement>('.taxi-overlay-title')!,
    overlayText: root.querySelector<HTMLElement>('.taxi-overlay-text')!,
    overlayButton: root.querySelector<HTMLButtonElement>('.taxi-overlay-button')!,
    setQuestion(prompt: string): void {
      if (hud.question.textContent !== prompt) hud.question.textContent = prompt;
    },
    setTyped(typed: string): void {
      if (hud.typed.textContent !== typed) hud.typed.textContent = typed;
    },
    setFeedback(ok: boolean | null): void {
      hud.feedback.dataset.show = ok === null ? 'false' : 'true';
      if (ok !== null) {
        hud.feedback.dataset.ok = String(ok);
        hud.feedback.textContent = ok ? 'Fare solved! Marigold boost!' : 'Not yet — try again';
      }
    },
    setStats(stats: TaxiGameStats): void {
      const speed = `${stats.speed}`;
      if (hud.speed.textContent !== speed) hud.speed.textContent = speed;
      const score = `${stats.score}`;
      if (hud.score.textContent !== score) hud.score.textContent = score;
      const fares = `${stats.solved} / ${ROUTE_FARES}`;
      if (hud.fares.textContent !== fares) hud.fares.textContent = fares;
      const honks = `${stats.honks}`;
      if (hud.honks.textContent !== honks) hud.honks.textContent = honks;
      const width = `${Math.round((stats.solved / ROUTE_FARES) * 100)}%`;
      if (hud.progressFill.style.width !== width) hud.progressFill.style.width = width;
    },
    setOverlay(kind: 'none' | 'paused' | 'done'): void {
      hud.overlay.dataset.show = kind === 'none' ? 'false' : 'true';
      if (kind === 'paused') {
        hud.overlayTitle.textContent = 'Paused';
        hud.overlayText.textContent = 'The route waits for you. Press P or the button to keep driving.';
        hud.overlayButton.textContent = 'Keep driving';
      } else if (kind === 'done') {
        hud.overlayTitle.textContent = 'Route complete!';
        hud.overlayText.textContent = 'Every fare made it to the ofrenda. The marigolds are glowing for you.';
        hud.overlayButton.textContent = 'Drive again';
      }
    },
  };
  return hud;
}

/* ------------------------------------------------------------------ */
/* Mount                                                               */
/* ------------------------------------------------------------------ */

/**
 * Mount the taxi mode into a container. Keyboard is the default input
 * (WASD/arrows drive, Space honks, digits type answers, P pauses); the
 * phone pad from pad-taxi.ts adds on top through the same handle.
 */
export function mountTaxiGame(container: HTMLElement, options: TaxiGameOptions = {}): TaxiGameHandle {
  const hud = buildHud(container);
  const canvasWrap = hud.root.querySelector<HTMLElement>('.taxi-canvas-wrap')!;

  let state: TaxiState = createTaxiState(options.seed ?? 0);
  const pad = { steer: 0, gas: 0, brake: 0, horn: false };
  const held = createHeldInputs();
  let paused = false;
  let disposed = false;
  let raf = 0;

  // Renderer (guarded so the module still loads where WebGL is missing).
  let renderer: T.WebGLRenderer | null = null;
  let scene: SceneBatches | null = null;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, 1.5));
    canvasWrap.append(renderer.domElement);
    scene = buildScene();
  } catch {
    const note = document.createElement('p');
    note.className = 'taxi-hint';
    note.textContent = '3D graphics are unavailable on this computer.';
    canvasWrap.append(note);
  }

  const scene3d = scene ? new T.Scene() : null;
  if (scene3d && scene) {
    scene3d.background = new T.Color(0x1d1038);
    scene3d.fog = new T.Fog(0x2a1745, 70, 260);
    scene3d.add(new T.HemisphereLight(0x6a4a9e, 0x2c1c40, 1.15));
    const key = new T.DirectionalLight(0xffc98a, 1.05);
    key.position.set(-40, 60, -30);
    scene3d.add(key);
    scene3d.add(scene.group);
    // MeshBasicMaterial ignores lights; lights exist so any future standard
    // material still reads the palette without another pass.
    scene3d.add(new T.AmbientLight(0x241539, 0.4));
  }

  const resize = (): void => {
    if (!renderer || !scene) return;
    const width = Math.max(1, canvasWrap.clientWidth || container.clientWidth || 1366);
    const height = Math.max(1, canvasWrap.clientHeight || container.clientHeight || 768);
    renderer.setSize(width, height, false);
    scene.camera.aspect = width / height;
    scene.camera.updateProjectionMatrix();
  };
  resize();

  // Keyboard stays default: listeners here drive the game and are all
  // removed again on dispose. Text fields keep their native keys.
  const onKeyDown = (e: KeyboardEvent): void => {
    if (isTextEntryTarget(e.target)) return;
    if (shouldPreventGameKey(e.key, e.target, { dialogOpen: false })) e.preventDefault();
    if (e.key === 'p' || e.key === 'P') {
      setPaused(!paused);
      return;
    }
    const control = controlForKey(e.key);
    if (control) {
      held.set(`key:${e.key}`, control, true);
      return;
    }
    if (e.key === ' ') {
      held.set('key:space', 'horn', true);
      return;
    }
    if (e.key === 'h' || e.key === 'H') {
      held.set('key:h', 'horn', true);
      return;
    }
    const answerKey = taxiKeyFromKeyboard(e.key);
    if (answerKey) {
      e.preventDefault();
      pressAnswerKey(answerKey);
    }
  };
  const onKeyUp = (e: KeyboardEvent): void => {
    const control = controlForKey(e.key);
    if (control) held.set(`key:${e.key}`, control, false);
    if (e.key === ' ') held.set('key:space', 'horn', false);
    if (e.key === 'h' || e.key === 'H') held.set('key:h', 'horn', false);
  };
  const onBlur = (): void => {
    held.releaseAll();
  };
  const onVisibility = (): void => {
    if (shouldAutoPauseOnHide({ started: true, paused, dialogOpen: false })) {
      setPaused(true);
      held.releaseAll();
    }
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);

  let lastHorn = false;
  const pressAnswerKey = (key: TaxiAnswerKey): void => {
    const solvedBefore = state.solved;
    const missedBefore = state.missed;
    const result = applyAnswerKey(state.typed, key);
    state.typed = result.typed;
    if (result.submit) submitTaxiAnswer(state);
    if (state.solved > solvedBefore) {
      hud.setFeedback(true);
      options.onFeedback?.(true);
      beep(880);
    } else if (state.missed > missedBefore) {
      hud.setFeedback(false);
      options.onFeedback?.(false);
      beep(210);
    }
  };

  // Engine hum and horn use the shared audio bus (silent without Web Audio).
  const beep = (freq: number): void => {
    try {
      resumeSharedAudio();
      sharedBeep(freq, 0.16, 'sine', 0.05);
    } catch {
      /* audio is optional */
    }
  };

  const stats = (): TaxiGameStats => ({
    speed: taxiSpeedKmh(state),
    distance: state.distance,
    lateral: state.lateral,
    score: state.score,
    solved: state.solved,
    missed: state.missed,
    honks: state.honks,
    typed: state.typed,
    prompt: state.question.prompt,
    paused,
    routeDone: state.routeDone,
  });

  function setPaused(value: boolean): void {
    paused = value;
    hud.setOverlay(value ? 'paused' : state.routeDone ? 'done' : 'none');
    if (!value) lastFrame = performance.now();
  }

  hud.overlayButton.addEventListener('click', () => {
    if (state.routeDone && !paused) {
      state = createTaxiState((options.seed ?? 0) + state.solved + 1);
      hud.setFeedback(null);
      hud.setOverlay('none');
      return;
    }
    setPaused(false);
    hud.setOverlay(state.routeDone ? 'done' : 'none');
  });

  const dummyCam = new T.Vector3();
  const lookTarget = new T.Vector3();

  const updateScene = (dt: number): void => {
    if (!scene) return;
    // Endless route: each batch scrolls forward by the distance modulo its
    // spacing, so the pattern repeats seamlessly and matrices never change.
    for (const { batch, period } of scene.scroll) {
      batch.position.z = state.distance % period;
    }
    const taxiX = state.lateral * ROAD_HALF;
    scene.taxi.position.x = taxiX;
    scene.taxi.rotation.z = -state.steer * 0.06;
    scene.taxi.rotation.y = -state.steer * 0.1;
    dummyCam.set(taxiX * 0.55, 4.4, 9.4);
    const follow = 1 - Math.exp(-dt * 5);
    scene.camera.position.x += (dummyCam.x - scene.camera.position.x) * follow;
    lookTarget.set(taxiX * 0.8, 1.6, -14);
    scene.camera.lookAt(lookTarget);
  };

  let lastFrame = performance.now();
  const frame = (now: number): void => {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (!paused && !state.routeDone) {
      const controls = mergeTaxiControls(
        {
          steer: steerFromHeld(held),
          gas: held.active('gas') ? 1 : 0,
          brake: held.active('brake') ? 1 : 0,
          horn: held.active('horn'),
        },
        pad,
      );
      if (controls.horn && !lastHorn) beep(392);
      lastHorn = controls.horn;
      stepTaxi(state, dt, controls);
    }
    updateScene(dt);
    hud.setQuestion(state.question.prompt);
    hud.setTyped(formatAnswerForHud(state.typed));
    hud.setStats(stats());
    if (state.routeDone && hud.overlay.dataset.show !== 'true') hud.setOverlay('done');
    if (renderer && scene3d && scene) renderer.render(scene3d, scene.camera);
  };
  raf = requestAnimationFrame(frame);

  return {
    element: hud.root,
    setSteer(value: number): void {
      pad.steer = value;
    },
    setGas(value: number): void {
      pad.gas = value;
    },
    setBrake(value: number): void {
      pad.brake = value;
    },
    setHorn(on: boolean): void {
      pad.horn = on;
    },
    pressAnswerKey,
    prompt: (): string => state.question.prompt,
    getStats: stats,
    setPaused,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      scene?.dispose();
      renderer?.dispose();
      hud.root.remove();
    },
  };
}
