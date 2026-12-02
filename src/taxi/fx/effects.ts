import * as T from 'three';
import {createSkidMarks, type SkidMarks} from '../../world/skid-marks.ts';
import {createBodyDamage, type BodyDamage} from './deformation.ts';
import {createCameraShake, type CameraShake, type ShakeOffset} from './camera-shake.ts';
import {createHitPause, type HitPause} from './hit-pause.ts';
import {createCrashSynth, CRASH_SOUND_MIN_SPEED, type CrashSynth} from './crash-audio.ts';
import {createParticleLayer, type ParticleLayer} from './particle-layer.ts';
import {ParticlePool} from './pool.ts';
import {approach, fovTarget, speedRatio, streakOpacity, streakRateFor} from './speed-feel.ts';
import {createRng, between, type Rng} from './rng.ts';
import {TAXI_FX_CAPACITY, taxiFxBudget, type TaxiFxBudget, type TaxiFxLevel} from './quality.ts';
import type {ContactEvent} from './collision.ts';

/**
 * Taxi FX facade: one object the drive loop talks to.
 *
 * Per frame, call `update` with the real frame time and the cab's state. On
 * each contact from `resolveCollisions`, call `impact`. On a boost, call
 * `boost`. Then, after setting the camera pose, call `applyCamera`.
 *
 * Every layer is an instanced draw call over a fixed pool, and every pool is
 * allocated once. Tyre marks are one merged ribbon. Nothing is created per
 * frame, so the cost is the same whether a hard crash or a quiet cruise is
 * playing.
 */
export interface TaxiFxWheel {
  x: number;
  y: number;
  z: number;
  /** Rear wheels leave smoke and tyre marks. */
  rear?: boolean;
  /** Track index for the mark ribbon (0 = left rear, 1 = right rear). */
  side?: 0 | 1;
  /** Lateral slip, 0 (gripping) to 1 (locked or sliding hard). */
  slip: number;
}

export interface TaxiFxCar {
  /** Cab position on the ground plane; y is the road height under the cab. */
  x: number;
  y: number;
  z: number;
  /** Unit heading on the ground plane (forward direction). */
  forwardX: number;
  forwardZ: number;
  /** Signed forward speed in m/s. */
  speed: number;
  /** Current boost strength, 0–1. */
  boost?: number;
  wheels?: ReadonlyArray<TaxiFxWheel>;
}

export interface TaxiFxFrame {
  /** Real (unscaled) frame time in seconds. */
  dt: number;
  car: TaxiFxCar;
}

export interface TaxiFxOptions {
  scene: T.Object3D;
  camera?: T.PerspectiveCamera;
  level?: TaxiFxLevel;
  reducedMotion?: boolean;
  /** Field of view at rest in degrees (default: the camera's own, or 60). */
  baseFov?: number;
  /** Top speed in m/s used to normalise speed (default 27, about 97 km/h). */
  maxSpeed?: number;
  /** Height of impact sparks above the road (default 0.5 m). */
  impactHeight?: number;
  /** Closing speed (m/s) that counts as a hard hit (default 8, about 29 km/h). */
  hardHitSpeed?: number;
  /** Seconds the ride stays frozen after a hard hit (default 0.8). */
  hardHitPauseSeconds?: number;
  /** Synthesized crash sound on or off (default on). */
  audio?: boolean;
  /** Crash sound synth, injectable for tests. */
  crashSynth?: CrashSynth;
  onHardHit?: (severity: number) => void;
  seed?: number;
}

export interface TaxiFxStats {
  readonly level: TaxiFxLevel;
  readonly streaks: number;
  readonly smoke: number;
  readonly petals: number;
  readonly sparks: number;
  readonly skidSegments: number;
  readonly drawCalls: number;
  readonly damageBodies: number;
  readonly hardHits: number;
}

export interface TaxiFx {
  readonly level: TaxiFxLevel;
  readonly budget: TaxiFxBudget;
  update(frame: TaxiFxFrame): void;
  /**
   * Feed one contact from `resolveCollisions`. `damage` holds the struck cabs'
   * panel deformers. Returns true when this impact is a hard hit (the pause starts).
   */
  impact(event: ContactEvent, damage?: {a?: BodyDamage; b?: BodyDamage}): boolean;
  /** Marigold burst from `origin` trailing away from `direction`. Returns petals spawned. */
  boost(origin: {x: number; y: number; z: number}, direction: {x: number; z: number}, strength?: number): number;
  /** Adds the current shake (and roll) to a camera whose pose was just set this frame. */
  applyCamera(camera: T.Camera): void;
  readonly shakeOffset: ShakeOffset;
  /** Simulation time scale for this frame: 0 while the hard-hit pause holds. */
  readonly simulationScale: number;
  readonly paused: boolean;
  readonly hitStop: boolean;
  setLevel(level: TaxiFxLevel, options?: {reducedMotion?: boolean}): void;
  setAudioEnabled(on: boolean): void;
  /** Track a cab's panel deformer so its recovery and redraws run each frame. */
  track(damage: BodyDamage): void;
  untrack(damage: BodyDamage): void;
  stats(): TaxiFxStats;
  dispose(): void;
}

const MARIGOLD = [
  [1.0, 0.62, 0.11],
  [1.0, 0.72, 0.01],
  [0.97, 0.5, 0.0],
  [0.99, 0.75, 0.29],
  [0.91, 0.36, 0.01],
] as const;
const SMOKE_TINT = [0.84, 0.81, 0.76] as const;
const SPARK_TINT = [1.0, 0.86, 0.5] as const;
const STREAK_TINT = [1.0, 0.96, 0.87] as const;
const GRAVITY = -9.8;

export function createTaxiFx(options: TaxiFxOptions): TaxiFx {
  const rng: Rng = createRng(options.seed ?? 20261202);
  let reducedMotion = options.reducedMotion === true;
  let level: TaxiFxLevel = options.level ?? 'full';
  let budget = taxiFxBudget(level, {reducedMotion});
  const maxSpeed = Math.max(1, options.maxSpeed ?? 27);
  const impactHeight = options.impactHeight ?? 0.5;
  const scene = options.scene;
  const camera = options.camera;
  const baseFov = options.baseFov ?? camera?.fov ?? 60;

  const streakPool = new ParticlePool(TAXI_FX_CAPACITY.streaks, budget.streakLimit);
  const smokePool = new ParticlePool(TAXI_FX_CAPACITY.smoke, budget.smokeLimit);
  const petalPool = new ParticlePool(TAXI_FX_CAPACITY.petals, budget.petalLimit);
  const sparkPool = new ParticlePool(TAXI_FX_CAPACITY.sparks, budget.sparkLimit);

  const streakLayer: ParticleLayer = createParticleLayer(scene, streakPool, {
    name: 'Taxi wind streaks', shape: 'streak', blending: 'additive', opacity: 1,
    fadeIn: 0, fadeOutPower: 0.9, followVelocity: false, stretch: 0.035, renderOrder: 5,
  });
  const smokeLayer = createParticleLayer(scene, smokePool, {
    name: 'Taxi tyre smoke', shape: 'soft', blending: 'normal', opacity: 0.8,
    fadeIn: 0.25, fadeOutPower: 1.3, followVelocity: true, renderOrder: 4,
  });
  const petalLayer = createParticleLayer(scene, petalPool, {
    name: 'Taxi marigold petals', shape: 'petal', blending: 'normal', opacity: 1,
    fadeIn: 0.08, fadeOutPower: 0.5, followVelocity: true, renderOrder: 4,
  });
  const sparkLayer = createParticleLayer(scene, sparkPool, {
    name: 'Taxi impact sparks', shape: 'streak', blending: 'additive', opacity: 1,
    fadeIn: 0, fadeOutPower: 1.2, followVelocity: true, stretch: 0.03, renderOrder: 6,
  });

  let skid: SkidMarks = createSkidMarks(scene, {capacity: budget.skidSegments, name: 'Taxi tyre marks'});
  const shake: CameraShake = createCameraShake({scale: budget.shakeScale});
  const shakeValue: ShakeOffset = {x: 0, y: 0, z: 0, roll: 0};
  const hitPause: HitPause = createHitPause({
    threshold: options.hardHitSpeed ?? 8,
    pauseSeconds: options.hardHitPauseSeconds ?? 0.8,
  });
  const crash: CrashSynth = options.crashSynth ?? createCrashSynth({voices: budget.audioVoices});
  let audioOn = options.audio !== false;
  crash.setEnabled(audioOn);
  let hardHits = 0;
  const damages = new Set<BodyDamage>();

  let fov = baseFov;
  let boostPulse = 0;
  let streakAccumulator = 0;
  const smokeAccumulator = [0, 0, 0, 0];
  let frameCount = 0;
  const tmpForward = new T.Vector3();
  const tmpRight = new T.Vector3();
  const tmpUp = new T.Vector3(0, 1, 0);
  const tmpQuat = new T.Quaternion();

  /** `signedSpeed` follows the cab (negative when reversing), so streaks always flow past the view. */
  const spawnWindStreak = (cx: number, cy: number, cz: number, fwd: T.Vector3, right: T.Vector3, up: T.Vector3, signedSpeed: number) => {
    const d = between(rng, 3, 16);
    const lat = between(rng, -1, 1) * (0.25 + 0.9 * rng()) * d * 0.8;
    const vert = between(rng, -0.5, 0.5) * d * 0.5;
    const px = cx + fwd.x * d + right.x * lat + up.x * vert;
    const py = cy + fwd.y * d + right.y * lat + up.y * vert;
    const pz = cz + fwd.z * d + right.z * lat + up.z * vert;
    const sign = signedSpeed < 0 ? -1 : 1;
    const speed = Math.max(Math.abs(signedSpeed), 4) * between(rng, 1, 1.2);
    const life = Math.min(0.9, Math.max(0.12, (d + 1.5) / speed));
    // Apparent motion relative to the camera is backward along the look direction.
    streakPool.spawn({
      x: px, y: py, z: pz,
      sx: -fwd.x * speed * sign, sy: -fwd.y * speed * sign, sz: -fwd.z * speed * sign,
      life, size0: between(rng, 0.02, 0.045), r: STREAK_TINT[0], g: STREAK_TINT[1], b: STREAK_TINT[2],
      alpha: streakOpacity(Math.abs(signedSpeed) / maxSpeed),
    });
  };

  const spawnSmoke = (x: number, y: number, z: number, car: TaxiFxCar, strength: number) => {
    smokePool.spawn({
      x: x + between(rng, -0.15, 0.15), y: y + 0.12, z: z + between(rng, -0.15, 0.15),
      vx: -car.forwardX * car.speed * 0.08 + between(rng, -0.4, 0.4),
      vy: 0.6 + 0.6 * rng(),
      vz: -car.forwardZ * car.speed * 0.08 + between(rng, -0.4, 0.4),
      drag: 0.7, gravity: 0.15, life: 1.1 + 0.8 * rng(),
      size0: 0.35, size1: 1.5 + 0.7 * rng(),
      r: SMOKE_TINT[0], g: SMOKE_TINT[1], b: SMOKE_TINT[2], alpha: 0.42 * strength,
      angle: rng() * Math.PI * 2, spin: between(rng, -0.6, 0.6),
    });
  };

  const spawnSparks = (event: ContactEvent, severity: number) => {
    const count = Math.min(budget.sparksPerImpact, Math.round(3 + severity * 1.6));
    for (let i = 0; i < count; i++) {
      const tangent = between(rng, -1, 1);
      const out = 0.5 + 0.7 * rng();
      const sideX = -event.nz * tangent, sideZ = event.nx * tangent;
      const speed = (2.5 + severity * 0.45) * between(rng, 0.6, 1.2);
      const vx = (-event.nx * out + sideX) * speed;
      const vz = (-event.nz * out + sideZ) * speed;
      const vy = (0.8 + rng() * 1.4) * speed * 0.6;
      sparkPool.spawn({
        x: event.x, y: impactHeight, z: event.z,
        vx, vy, vz, gravity: GRAVITY, drag: 0.4,
        life: between(rng, 0.22, 0.5), size0: between(rng, 0.03, 0.06),
        r: SPARK_TINT[0], g: SPARK_TINT[1], b: SPARK_TINT[2], alpha: 1,
      });
    }
  };

  const applyLevel = (next: TaxiFxLevel, rm: boolean) => {
    level = next;
    reducedMotion = rm;
    budget = taxiFxBudget(next, {reducedMotion: rm});
    streakPool.setLimit(budget.streakLimit);
    smokePool.setLimit(budget.smokeLimit);
    petalPool.setLimit(budget.petalLimit);
    sparkPool.setLimit(budget.sparkLimit);
    shake.setScale(budget.shakeScale);
    crash.setVoices(budget.audioVoices);
    if (skid.capacity !== budget.skidSegments) {
      skid.dispose();
      skid = createSkidMarks(scene, {capacity: budget.skidSegments, name: 'Taxi tyre marks'});
    }
  };

  return {
    get level() {
      return level;
    },
    get budget() {
      return budget;
    },
    update(frame) {
      const dt = Math.max(0, Math.min(0.1, frame.dt));
      frameCount++;
      const car = frame.car;
      hitPause.update(frame.dt);
      shake.update(dt);
      shake.sample(shakeValue);

      const ratio = speedRatio(car.speed, maxSpeed);
      boostPulse = Math.max(0, boostPulse - 2.2 * dt);
      const boostNow = Math.max(0, Math.min(1, Math.max(car.boost ?? 0, boostPulse)));

      if (camera) {
        fov = approach(fov, fovTarget(baseFov, ratio, boostNow, budget), dt, 4);
        if (Math.abs(camera.fov - fov) > 0.01) {
          camera.fov = fov;
          camera.updateProjectionMatrix();
        }
      }

      // Wind streaks: spawned around the view, stretched along the apparent motion.
      // Look direction: the camera's when there is one, otherwise the cab's heading.
      if (camera) {
        tmpQuat.copy(camera.quaternion);
        tmpForward.set(0, 0, -1).applyQuaternion(tmpQuat);
      } else {
        tmpForward.set(car.forwardX, 0, car.forwardZ);
      }
      const fwd = tmpForward.normalize();
      tmpRight.crossVectors(fwd, tmpUp).normalize();
      const cam = camera ? camera.position : null;
      const cx = cam ? cam.x : car.x;
      const cy = cam ? cam.y : car.y + 1.4;
      const cz = cam ? cam.z : car.z;
      streakAccumulator += streakRateFor(ratio, budget) * dt;
      let spawned = 0;
      while (streakAccumulator >= 1 && spawned < 12) {
        streakAccumulator -= 1;
        spawnWindStreak(cx, cy, cz, fwd, tmpRight, tmpUp, car.speed);
        spawned++;
      }
      if (spawned >= 12) streakAccumulator = 0;

      // Rear tyres: smoke while slipping, merged marks while sliding hard.
      const wheels = car.wheels ?? [];
      for (let w = 0; w < wheels.length; w++) {
        const wheel = wheels[w];
        if (!wheel.rear) continue;
        const strength = Math.max(0, Math.min(1, (wheel.slip - 0.22) / 0.55));
        if (strength <= 0) continue;
        const slot = Math.min(smokeAccumulator.length - 1, w);
        smokeAccumulator[slot] += budget.smokeRate * dt * strength;
        let puffs = 0;
        while (smokeAccumulator[slot] >= 1 && puffs < 3) {
          smokeAccumulator[slot] -= 1;
          spawnSmoke(wheel.x, wheel.y, wheel.z, car, strength);
          puffs++;
        }
        if (smokeAccumulator[slot] > 1) smokeAccumulator[slot] = 1;
        if (wheel.slip > 0.5) {
          skid.mark(wheel.side ?? (w % 2 === 0 ? 0 : 1), {x: wheel.x, y: wheel.y, z: wheel.z});
        }
      }
      skid.update(dt);

      // Deformation: recovery every frame, redraws throttled on low-end.
      for (const damage of damages) {
        damage.update(dt);
        if (frameCount % budget.deformEvery === 0) damage.apply();
      }

      streakPool.step(dt);
      smokePool.step(dt);
      petalPool.step(dt);
      sparkPool.step(dt);
      streakLayer.sync();
      smokeLayer.sync();
      petalLayer.sync();
      sparkLayer.sync();
    },
    impact(event, damage) {
      const severity = event.closingSpeed;
      if (damage?.a) {
        damages.add(damage.a);
        damage.a.addImpact(event.localA.x, event.localA.z, event.localA.nx, event.localA.nz, severity);
      }
      if (damage?.b) {
        damages.add(damage.b);
        damage.b.addImpact(event.localB.x, event.localB.z, event.localB.nx, event.localB.nz, severity);
      }
      if (severity < CRASH_SOUND_MIN_SPEED) return false;
      spawnSparks(event, severity);
      shake.add(Math.min(1, severity / 16) * 0.9);
      const hard = hitPause.hit(severity);
      if (hard) {
        hardHits++;
        options.onHardHit?.(severity);
      }
      if (audioOn) crash.onImpact(severity);
      return hard;
    },
    boost(origin, direction, strength = 1) {
      const s = Math.max(0, Math.min(1, strength));
      const count = Math.round(budget.petalsPerBoost * s);
      if (count <= 0) return 0;
      boostPulse = Math.max(boostPulse, s);
      let dx = direction.x, dz = direction.z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const sideX = -dz, sideZ = dx;
      let spawned = 0;
      for (let i = 0; i < count; i++) {
        const back = between(rng, 0.6, 2.4);
        const lat = between(rng, -1, 1) * 0.9;
        const palette = MARIGOLD[Math.floor(rng() * MARIGOLD.length)];
        const ok = petalPool.spawn({
          x: origin.x - dx * back + sideX * lat,
          y: origin.y + between(rng, 0.2, 0.9),
          z: origin.z - dz * back + sideZ * lat,
          vx: -dx * between(rng, 2, 5) + sideX * between(rng, -1, 1),
          vy: between(rng, 1.5, 3.5),
          vz: -dz * between(rng, 2, 5) + sideZ * between(rng, -1, 1),
          drag: 1.4, gravity: GRAVITY * 0.12,
          sway: between(rng, 0.6, 1.2), swayFreq: between(rng, 2.5, 4), phase: rng() * Math.PI * 2,
          angle: rng() * Math.PI * 2, spin: between(rng, -4, 4),
          life: between(rng, 2.2, 3.4), size0: between(rng, 0.09, 0.13), size1: between(rng, 0.09, 0.12),
          r: palette[0], g: palette[1], b: palette[2], alpha: 0.95,
        });
        if (ok) spawned++;
      }
      return spawned;
    },
    applyCamera(camera) {
      const s = shakeValue;
      if (s.x === 0 && s.y === 0 && s.roll === 0) return;
      tmpQuat.copy(camera.quaternion);
      tmpRight.set(1, 0, 0).applyQuaternion(tmpQuat);
      tmpUp.set(0, 1, 0).applyQuaternion(tmpQuat);
      camera.position.addScaledVector(tmpRight, s.x).addScaledVector(tmpUp, s.y);
      if (s.roll !== 0) camera.rotateZ(s.roll);
    },
    get shakeOffset() {
      return shakeValue;
    },
    get simulationScale() {
      return hitPause.simulationScale;
    },
    get paused() {
      return hitPause.paused;
    },
    get hitStop() {
      return hitPause.hitStop;
    },
    setLevel(next, opts) {
      applyLevel(next, opts?.reducedMotion ?? reducedMotion);
    },
    setAudioEnabled(on) {
      audioOn = !!on;
      crash.setEnabled(audioOn);
    },
    track(damage) {
      damages.add(damage);
    },
    untrack(damage) {
      damages.delete(damage);
    },
    stats() {
      return {
        level,
        streaks: streakLayer.drawn,
        smoke: smokeLayer.drawn,
        petals: petalLayer.drawn,
        sparks: sparkLayer.drawn,
        skidSegments: skid.segments,
        drawCalls: 5,
        damageBodies: damages.size,
        hardHits,
      };
    },
    dispose() {
      streakLayer.dispose();
      smokeLayer.dispose();
      petalLayer.dispose();
      sparkLayer.dispose();
      skid.dispose();
      crash.dispose();
      damages.clear();
    },
  };
}
