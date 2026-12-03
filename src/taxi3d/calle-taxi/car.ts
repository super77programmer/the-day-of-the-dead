/**
 * CALLE TAXI — car model. Pure deterministic physics (metres, seconds).
 * No DOM, no Three.js.
 *
 * Car state: { pos:{x,y,z}, yaw, vel:{x,z} } with Y up. The taxi drives on
 * the horizontal X-Z plane. Steering yaws the car in proportion to speed so
 * a stopped taxi cannot drift; the handbrake builds a drift angle.
 */

import { PHYSICS, WORLD_HALF, WORLD_MIN, WORLD_MAX } from './constants';
import {
  clamp,
  wrapAngle,
  yawDirection,
  length2d,
  type Vec2,
} from './vec';

export interface CarControls {
  /** Steering wheel: -1 (left) .. 1 (right). */
  steer: number;
  /** Gas pedal: 0 (released) .. 1 (floored). */
  gas: number;
  /** Brake pedal: 0 (released) .. 1 (pressed). */
  brake: number;
  /** Handbrake held (initiates/holds a drift). */
  handbrake: boolean;
  /** Horn button held. */
  horn: boolean;
}

export interface CarState {
  /** Position in metres, Y up. */
  pos: { x: number; y: number; z: number };
  /** Yaw in radians about +Y; yaw 0 faces +Z. */
  yaw: number;
  /** Velocity in m/s on the horizontal plane. */
  vel: { x: number; z: number };
  /** Current forward speed in m/s. */
  speed: number;
  /** Last applied steering -1 .. 1. */
  steer: number;
  /** Last applied gas 0 .. 1. */
  gas: number;
  /** Last applied brake 0 .. 1. */
  brake: number;
  /** Current drift angle offset in radians. */
  drift: number;
  /** Handbrake held. */
  handbrake: boolean;
  /** Horn held. */
  horn: boolean;
  /** Horn rising-edge count. */
  honks: number;
  /** True once the taxi leaves the drivable area. */
  offRoad: boolean;
  /** Metres travelled. */
  distance: number;
}

export const EMPTY_CONTROLS: CarControls = {
  steer: 0,
  gas: 0,
  brake: 0,
  handbrake: false,
  horn: false,
};

export function createCarState(
  x = 0,
  y = 0.6,
  z = 0,
  yaw = 0
): CarState {
  return {
    pos: { x, y, z },
    yaw,
    vel: { x: 0, z: 0 },
    speed: 0,
    steer: 0,
    gas: 0,
    brake: 0,
    drift: 0,
    handbrake: false,
    horn: false,
    honks: 0,
    offRoad: false,
    distance: 0,
  };
}

/** Advance the car by `dt` seconds under `controls`. Deterministic. */
export function stepCar(
  state: CarState,
  controls: Partial<CarControls>,
  dt: number
): void {
  const step = clamp(dt, 0, 0.1);
  const steer = clamp(controls.steer ?? state.steer, -1, 1);
  const gas = clamp(controls.gas ?? state.gas, 0, 1);
  const brake = clamp(controls.brake ?? state.brake, 0, 1);
  const handbrake = !! (controls.handbrake ?? state.handbrake);
  const horn = !! (controls.horn ?? state.horn);

  state.steer = steer;
  state.gas = gas;
  state.brake = brake;
  state.handbrake = handbrake;
  if (horn && !state.horn) state.honks += 1;
  state.horn = horn;

  // Longitudinal physics.
  state.speed += gas * PHYSICS.accel * step;
  state.speed -= brake * PHYSICS.brakeDecel * step;
  if (handbrake) state.speed -= PHYSICS.handbrakeDecel * step;
  state.speed -= state.speed * PHYSICS.rollDrag * step;

  // Leaving the drivable area costs speed.
  const offRoad =
    Math.abs(state.pos.x) > WORLD_HALF - 6 ||
    Math.abs(state.pos.z) > WORLD_HALF - 6;
  state.offRoad = offRoad;
  if (offRoad) state.speed -= PHYSICS.offRoadDrag * step;

  state.speed = clamp(state.speed, 0, PHYSICS.maxSpeed);

  // Steering yaws the car, scaled by speed: a stopped taxi does not turn.
  const speedFactor = state.speed / PHYSICS.maxSpeed;
  state.yaw = wrapAngle(
    state.yaw + steer * PHYSICS.turnRate * speedFactor * step
  );

  // Drift angle: handbrake or aggressive steering at speed builds drift.
  let driftTarget = 0;
  if (handbrake && state.speed > 3) {
    driftTarget = steer * 0.9;
  } else if (Math.abs(steer) > 0.25 && state.speed > 5) {
    driftTarget = steer * 0.35 * speedFactor;
  }
  const driftRate =
    driftTarget > state.drift ? PHYSICS.driftBuild : PHYSICS.driftDecay;
  state.drift += (driftTarget - state.drift) * Math.min(1, driftRate * step);
  state.drift = clamp(state.drift, -1, 1);

  // Movement heading includes drift; drifting scrubs forward speed.
  const headingYaw = state.yaw + state.drift * 0.5;
  const dir: Vec2 = yawDirection(headingYaw);
  const effectiveSpeed = state.speed * (1 - Math.abs(state.drift) * 0.3);
  state.vel = { x: dir.x * effectiveSpeed, z: dir.z * effectiveSpeed };

  state.pos.x += dir.x * effectiveSpeed * step;
  state.pos.z += dir.z * effectiveSpeed * step;
  state.pos.x = clamp(state.pos.x, WORLD_MIN, WORLD_MAX);
  state.pos.z = clamp(state.pos.z, WORLD_MIN, WORLD_MAX);
  state.distance += effectiveSpeed * step;
}

export function carSpeedKmh(state: CarState): number {
  return Math.round(state.speed * 3.6);
}
