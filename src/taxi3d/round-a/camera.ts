/**
 * Third-person chase camera. The camera sits behind the cab, lags it with exponential smoothing,
 * looks ahead of the nose and widens its field of view with speed and boost. Pure math.
 */
import {forwardOf} from './physics';
import {MAX_SPEED} from './constants';
import type {CarState, Vec3} from './types';

export interface ChaseCamera {
  position: Vec3;
  look: Vec3;
  fov: number;
}

export const CHASE = {
  distance: 9,
  height: 3.8,
  lookAhead: 7,
  lookHeight: 1.2,
  stiffness: 6,
  fovBase: 62,
  fovSpeed: 4,
  fovBoost: 12,
} as const;

function idealPosition(car: CarState): Vec3 {
  const f = forwardOf(car.yaw);
  return {
    x: car.pos.x - f.x * CHASE.distance,
    y: CHASE.height,
    z: car.pos.z - f.z * CHASE.distance,
  };
}

export function createChaseCamera(car: CarState): ChaseCamera {
  return {
    position: idealPosition(car),
    look: {x: car.pos.x, y: CHASE.lookHeight, z: car.pos.z},
    fov: CHASE.fovBase,
  };
}

/** Frame-rate independent smoothing. The result depends on dt only through alpha. */
export function updateChaseCamera(cam: ChaseCamera, car: CarState, dt: number): ChaseCamera {
  const alpha = dt > 0 ? 1 - Math.exp(-CHASE.stiffness * dt) : 0;
  const ideal = idealPosition(car);
  const f = forwardOf(car.yaw);
  const target: Vec3 = {
    x: car.pos.x + f.x * CHASE.lookAhead,
    y: CHASE.lookHeight,
    z: car.pos.z + f.z * CHASE.lookAhead,
  };
  const fovTarget =
    CHASE.fovBase +
    CHASE.fovSpeed * Math.min(1, car.speed / MAX_SPEED) +
    (car.boost ? CHASE.fovBoost : 0);
  const lerp = (a: number, b: number) => a + (b - a) * alpha;
  return {
    position: {x: lerp(cam.position.x, ideal.x), y: lerp(cam.position.y, ideal.y), z: lerp(cam.position.z, ideal.z)},
    look: {x: lerp(cam.look.x, target.x), y: lerp(cam.look.y, target.y), z: lerp(cam.look.z, target.z)},
    fov: lerp(cam.fov, fovTarget),
  };
}
