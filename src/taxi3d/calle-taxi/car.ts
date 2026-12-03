/**
 * Pure car physics for Calle Taxi, following the same `stepRallyCar` pattern
 * used by `src/mathsrally/model.mjs`: all state lives in a plain object, the
 * step is deterministic, nothing touches the DOM or the scene graph, and the
 * input is never mutated — a new state is returned each frame.
 *
 * Units: metres, seconds. Y is up; the car always sits at y = 0 on the ground
 * plane. Yaw 0 faces +Z; positive yaw turns toward +X.
 */

import { CAR_TUNING, WORLD_HALF } from './types.ts';
import type { CarState, CarControls, Collider } from './types.ts';

/** Create a new car idling at the origin, facing +Z. */
export function createCar(): CarState {
  return {
    pos: { x: 0, y: 0, z: 0 },
    yaw: 0,
    vel: { x: 0, z: 0 },
    speed: 0,
    steer: 0,
    drifting: false,
    boost: 0,
  };
}

/** Build an AABB collider for the car at its current state (4 m wide, 5 m long). */
export function carCollider(car: CarState, id?: string): Collider {
  const halfW = 2.0;
  const halfL = 2.5;
  const dx = Math.sin(car.yaw) * halfL;
  const dz = Math.cos(car.yaw) * halfL;
  // Expand the box to include the yaw extent so the collider fully contains the
  // rotated car footprint.
  const minX = Math.min(car.pos.x - dx, car.pos.x + dx) - halfW;
  const maxX = Math.max(car.pos.x - dx, car.pos.x + dx) + halfW;
  const minZ = Math.min(car.pos.z - dz, car.pos.z + dz) - halfW;
  const maxZ = Math.max(car.pos.z - dz, car.pos.z + dz) + halfW;
  return {
    min: { x: minX, z: minZ },
    max: { x: maxX, z: maxZ },
    kind: 'car',
    id,
  };
}

/**
 * Pure simulation step. Returns a new CarState; the input is not mutated.
 *
 * Physics per step (dt in seconds, clamped to 0..0.05):
 * 1. throttle adds forward acceleration scaled by maxAccel and boost.
 * 2. brake applies brakeForce.
 * 3. drag (speed-proportional) always applies.
 * 4. speed is clamped to maxSpeed (or boostSpeed while boosting).
 * 5. steer rotates yaw at a rate scaled by speed and grip.
 * 6. drifting reduces lateral grip and adds a slide in the steer direction.
 * 7. position integrates from velocity; clamped to the world bounds.
 */
export function stepCar(car: CarState, controls: CarControls, dt: number): CarState {
  const step = Math.max(0, Math.min(0.05, dt));
  const tuning = CAR_TUNING;
  const next: CarState = {
    pos: { ...car.pos },
    yaw: car.yaw,
    vel: { ...car.vel },
    speed: car.speed,
    steer: controls.steer,
    drifting: controls.drift,
    boost: Math.max(0, car.boost - step),
  };

  // Consume boost activation.
  if (controls.boost && next.boost <= 0) {
    next.boost = tuning.boostSeconds;
  }
  const boosting = next.boost > 0;
  const topSpeed = boosting ? tuning.boostSpeed : tuning.maxSpeed;
  const accelMult = boosting ? tuning.boostMult : 1.0;

  // Forward direction in the XZ plane.
  const fx = Math.sin(next.yaw);
  const fz = Math.cos(next.yaw);

  // Longitudinal acceleration: throttle, brake, drag.
  const throttleForce = controls.throttle * tuning.maxAccel * accelMult;
  const brakeForce = controls.brake ? tuning.brakeForce : 0;
  const drag = tuning.drag * next.speed;
  const force = throttleForce - brakeForce - drag;

  next.vel.x += fx * force * step;
  next.vel.z += fz * force * step;

  // Lateral friction (grip): bleed off sideways velocity. Lower grip = more slide.
  const grip = next.drifting ? tuning.driftGrip : tuning.grip;
  const lx = -Math.cos(next.yaw);
  const lz = Math.sin(next.yaw);
  const lateralVel = next.vel.x * lx + next.vel.z * lz;
  const bleed = lateralVel * (1 - grip) * step * 6.0;
  next.vel.x -= lx * bleed;
  next.vel.z -= lz * bleed;

  // Steering: yaw rate scales with speed; drifting turns more slowly and slides.
  const speedFactor = Math.min(1, next.speed / 12.0);
  const baseSteerRate = controls.steer * tuning.steerRate * speedFactor;
  const driftFactor = next.drifting ? 0.55 : 1.0;
  next.yaw += baseSteerRate * driftFactor * step;

  // Drift slide: while drifting, steering adds lateral velocity in the steer dir.
  if (next.drifting && Math.abs(controls.steer) > 0.05 && next.speed > 1.0) {
    next.vel.x += lx * controls.steer * tuning.driftSlide * step;
    next.vel.z += lz * controls.steer * tuning.driftSlide * step;
  }

  // Recompute speed and clamp velocity magnitude to top speed.
  next.speed = Math.hypot(next.vel.x, next.vel.z);
  if (next.speed > topSpeed) {
    const scale = topSpeed / next.speed;
    next.vel.x *= scale;
    next.vel.z *= scale;
    next.speed = topSpeed;
  }

  // Integrate position.
  next.pos.x += next.vel.x * step;
  next.pos.z += next.vel.z * step;
  next.pos.y = 0;

  // Clamp to world bounds.
  next.pos.x = Math.max(-WORLD_HALF, Math.min(WORLD_HALF, next.pos.x));
  next.pos.z = Math.max(-WORLD_HALF, Math.min(WORLD_HALF, next.pos.z));

  return next;
}
