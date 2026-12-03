/**
 * Car physics as a pure function: car in, car out. No Three.js, no DOM, no clock.
 *
 * The model keeps world-space velocity and rotates the car under it. Turning therefore
 * builds up a sideways speed that grip removes over time. Low grip (handbrake, verge) lets that
 * sideways speed persist, which is the drift. Collisions push the car out of axis-aligned boxes
 * and bleed off the normal component of its velocity.
 */
import {BOOST_SPEED, CAR_RADIUS, MAX_SPEED, SIM_DT_MAX, WORLD_HALF} from './constants';
import type {Box2, CarState, DriveInput, Surface, Vec2} from './types';

export interface CarParams {
  accel: number;
  boostAccel: number;
  reverseAccel: number;
  brakeDecel: number;
  handbrakeDecel: number;
  /** Speed (m/s per m/s above the cap) bled off once the car is over its limit, e.g. after boost. */
  overspeedBleed: number;
  coast: number;
  maxSpeed: number;
  boostSpeed: number;
  maxReverse: number;
  steerRate: number;
  steerSpeed: number;
  handbrakeSteer: number;
  grip: number;
  handbrakeGrip: number;
  bounce: number;
}

export const TAXI_PARAMS: CarParams = {
  accel: 7.5,
  boostAccel: 11,
  reverseAccel: 3.5,
  brakeDecel: 16,
  handbrakeDecel: 4,
  overspeedBleed: 1.2,
  coast: 0.6,
  maxSpeed: MAX_SPEED,
  boostSpeed: BOOST_SPEED,
  maxReverse: 8,
  steerRate: 2.2,
  steerSpeed: 6,
  handbrakeSteer: 1.2,
  grip: 14,
  handbrakeGrip: 3,
  bounce: 0.35,
};

const SURFACE: Record<Surface, {vmax: number; grip: number}> = {
  road: {vmax: 1, grip: 1},
  verge: {vmax: 0.55, grip: 0.7},
};

/** Speed below which the car cannot steer, and above which the slip counts as a drift. */
const STEER_FULL_SPEED = 6;
const DRIFT_MIN_SPEED = 8;
const DRIFT_MIN_SLIP = 0.3;

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

export function wrapAngle(a: number): number {
  let r = (a + Math.PI) % (2 * Math.PI);
  if (r < 0) r += 2 * Math.PI;
  return r - Math.PI;
}

/** Ground forward for a yaw. yaw 0 faces -Z. */
export function forwardOf(yaw: number): Vec2 {
  return {x: -Math.sin(yaw), z: -Math.cos(yaw)};
}

/** Ground right for a yaw. Matches Three.js rotation.y. */
export function rightOf(yaw: number): Vec2 {
  return {x: Math.cos(yaw), z: -Math.sin(yaw)};
}

export function createCar(x = 0, z = 0, yaw = 0): CarState {
  return {
    pos: {x, y: 0, z},
    yaw: wrapAngle(yaw),
    vel: {x: 0, z: 0},
    speed: 0,
    steer: 0,
    drifting: false,
    boost: false,
  };
}

/** Slip angle in radians: 0 when the car travels where it points. */
export function slipAngle(vel: Vec2, yaw: number): number {
  const f = forwardOf(yaw), r = rightOf(yaw);
  const v = vel.x * f.x + vel.z * f.z;
  const l = vel.x * r.x + vel.z * r.z;
  return Math.atan2(Math.abs(l), Math.abs(v));
}

export function stepCar(
  car: CarState,
  input: DriveInput,
  dt: number,
  surface: Surface = 'road',
  p: CarParams = TAXI_PARAMS,
): CarState {
  if (!(dt > 0)) return car;
  const h = Math.min(dt, SIM_DT_MAX);
  const k = SURFACE[surface];

  const fwd0 = forwardOf(car.yaw), right0 = rightOf(car.yaw);
  let v = car.vel.x * fwd0.x + car.vel.z * fwd0.z;
  const l = car.vel.x * right0.x + car.vel.z * right0.z;

  const throttle = clamp01(input.throttle);
  const brake = clamp01(input.brake);
  const steerIn = clamp(input.steer, -1, 1);
  const vmax = (input.boost ? p.boostSpeed : p.maxSpeed) * k.vmax;

  // Longitudinal acceleration.
  let a = 0;
  if (throttle > 0) {
    if (v < -0.5) {
      a += p.brakeDecel * throttle; // reversing: throttle brakes
    } else {
      const push = input.boost ? p.boostAccel : p.accel;
      a += push * throttle * Math.max(0, 1 - Math.max(v, 0) / vmax);
    }
  }
  if (brake > 0) {
    if (v > 0.5) {
      a -= p.brakeDecel * brake;
    } else {
      a -= p.reverseAccel * brake * Math.max(0, 1 + v / p.maxReverse);
    }
  }
  if (input.handbrake && v > 0) a -= p.handbrakeDecel;
  if (v > vmax) a -= (v - vmax) * p.overspeedBleed;
  if (throttle === 0 && brake === 0 && Math.abs(v) > 1e-3) {
    // Rolling resistance, capped so it can stop the car without overshooting zero.
    a -= Math.sign(v) * Math.min(p.coast, Math.abs(v) / h);
  }
  const vNext = clamp(v + a * h, -p.maxReverse, 46);

  // Steering. Authority grows with speed, and reverses when the car is going backwards.
  const authority = clamp01(Math.abs(vNext) / STEER_FULL_SPEED) * (vNext < 0 ? -1 : 1);
  const steer = car.steer + clamp(steerIn - car.steer, -p.steerSpeed * h, p.steerSpeed * h);
  const rate = p.steerRate * (input.handbrake ? p.handbrakeSteer : 1);
  const yaw = wrapAngle(car.yaw + steer * rate * authority * h);

  // Re-express the velocity in the new frame: the old forward/right components become world velocity,
  // then grip removes the sideways part.
  const f1 = forwardOf(yaw), r1 = rightOf(yaw);
  const wx = fwd0.x * vNext + right0.x * l;
  const wz = fwd0.z * vNext + right0.z * l;
  const v1 = wx * f1.x + wz * f1.z;
  let l1 = wx * r1.x + wz * r1.z;
  const grip = (input.handbrake ? p.handbrakeGrip : p.grip) * k.grip;
  l1 *= Math.exp(-grip * h);

  let vel: Vec2 = {x: f1.x * v1 + r1.x * l1, z: f1.z * v1 + r1.z * l1};
  // A handbrake slide keeps its speed: the nose turning away from the travel direction should not
  // cost the cab its momentum. The handbrake's own deceleration is the only speed it gives up.
  const oldSpeed = Math.hypot(car.vel.x, car.vel.z);
  const newSpeed = Math.hypot(vel.x, vel.z);
  if (input.handbrake && newSpeed > 1e-6) {
    const keep = Math.max(0, oldSpeed - p.handbrakeDecel * h);
    if (newSpeed < keep) {
      const k = keep / newSpeed;
      vel = {x: vel.x * k, z: vel.z * k};
    }
  }
  const speed = Math.hypot(vel.x, vel.z);
  const v2 = vel.x * f1.x + vel.z * f1.z;
  const l2 = vel.x * r1.x + vel.z * r1.z;
  const slip = Math.atan2(Math.abs(l2), Math.abs(v2));

  return {
    pos: {
      x: car.pos.x + vel.x * h,
      y: 0,
      z: car.pos.z + vel.z * h,
    },
    yaw,
    vel,
    speed,
    steer,
    drifting: Math.abs(v2) > DRIFT_MIN_SPEED && slip > DRIFT_MIN_SLIP,
    boost: input.boost && v2 > 1,
  };
}

export interface CollisionResult {
  car: CarState;
  /** Closing speeds (m/s) of each contact this step. */
  impacts: number[];
}

/**
 * Pushes the car out of solid boxes and back inside the world. Each contact removes the velocity
 * component pointing into the surface and keeps a `bounce` fraction of it.
 */
export function resolveCollisions(
  car: CarState,
  boxes: Box2[],
  radius: number = CAR_RADIUS,
  bounce: number = TAXI_PARAMS.bounce,
  worldHalf: number = WORLD_HALF,
): CollisionResult {
  let px = car.pos.x, pz = car.pos.z, vx = car.vel.x, vz = car.vel.z;
  const impacts: number[] = [];

  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxes) {
      const cx = clamp(px, b.min.x, b.max.x);
      const cz = clamp(pz, b.min.z, b.max.z);
      const dx = px - cx, dz = pz - cz;
      const d = Math.hypot(dx, dz);
      if (d >= radius) continue;

      let nx: number, nz: number, push: number;
      if (d > 1e-9) {
        nx = dx / d;
        nz = dz / d;
        push = radius - d;
      } else {
        // Centre inside the box: leave through the nearest face.
        const left = px - b.min.x, right = b.max.x - px, down = pz - b.min.z, up = b.max.z - pz;
        const m = Math.min(left, right, down, up);
        if (m === left) [nx, nz] = [-1, 0];
        else if (m === right) [nx, nz] = [1, 0];
        else if (m === down) [nx, nz] = [0, -1];
        else [nx, nz] = [0, 1];
        push = m + radius;
      }
      px += nx * push;
      pz += nz * push;
      const vn = vx * nx + vz * nz;
      if (vn < 0) {
        impacts.push(-vn);
        vx -= (1 + bounce) * vn * nx;
        vz -= (1 + bounce) * vn * nz;
      }
    }
  }

  const lim = worldHalf - radius;
  if (px > lim) {
    px = lim;
    if (vx > 0) { impacts.push(vx); vx = -vx * bounce; }
  } else if (px < -lim) {
    px = -lim;
    if (vx < 0) { impacts.push(-vx); vx = -vx * bounce; }
  }
  if (pz > lim) {
    pz = lim;
    if (vz > 0) { impacts.push(vz); vz = -vz * bounce; }
  } else if (pz < -lim) {
    pz = -lim;
    if (vz < 0) { impacts.push(-vz); vz = -vz * bounce; }
  }

  return {
    car: {
      ...car,
      pos: {x: px, y: 0, z: pz},
      vel: {x: vx, z: vz},
      speed: Math.hypot(vx, vz),
    },
    impacts,
  };
}
