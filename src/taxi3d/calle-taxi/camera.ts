/**
 * Third-person chase camera for Calle Taxi.
 *
 * The camera sits behind and above the car, looking at it, and smoothly follows
 * its position and yaw. Pure math — the caller applies the result to a
 * Three.js PerspectiveCamera each frame.
 */

import type { Vec3, CarState } from './types.ts';

/** Chase-camera configuration. */
export interface ChaseCameraConfig {
  distance: number;     // metres behind the car
  height: number;       // metres above the car
  lookAhead: number;    // metres forward of the car to aim at
  lag: number;          // 0..1 follow smoothness (higher = more lag)
  yawLag: number;       // 0..1 yaw follow smoothness
}

/** Default chase camera config. */
export const DEFAULT_CAMERA: ChaseCameraConfig = Object.freeze({
  distance: 7.0,
  height: 4.0,
  lookAhead: 4.0,
  lag: 0.15,
  yawLag: 0.2,
});

/** Camera state carried between frames (for smoothing). */
export interface ChaseCameraState {
  position: Vec3;
  target: Vec3;
  yaw: number;
}

/** Result of a chase-camera update. */
export interface ChaseCameraUpdate {
  camera: ChaseCameraState;
  position: Vec3;
  target: Vec3;
}

/** Create initial chase camera state behind a car. */
export function createChaseCamera(car: CarState, config: ChaseCameraConfig = DEFAULT_CAMERA): ChaseCameraState {
  const backX = -Math.sin(car.yaw) * config.distance;
  const backZ = -Math.cos(car.yaw) * config.distance;
  const position: Vec3 = { x: car.pos.x + backX, y: car.pos.y + config.height, z: car.pos.z + backZ };
  const target: Vec3 = {
    x: car.pos.x + Math.sin(car.yaw) * config.lookAhead,
    y: car.pos.y + 1.0,
    z: car.pos.z + Math.cos(car.yaw) * config.lookAhead,
  };
  return { position, target, yaw: car.yaw };
}

/**
 * Update chase camera state for one frame (pure). Returns a new state plus the
 * ideal position/target for the Three.js camera this frame.
 */
export function updateChaseCamera(
  camera: ChaseCameraState,
  car: CarState,
  config: ChaseCameraConfig = DEFAULT_CAMERA,
  dt: number = 0.016,
): ChaseCameraUpdate {
  // Ideal camera position behind the car.
  const backX = -Math.sin(car.yaw) * config.distance;
  const backZ = -Math.cos(car.yaw) * config.distance;
  const idealPos: Vec3 = {
    x: car.pos.x + backX,
    y: car.pos.y + config.height,
    z: car.pos.z + backZ,
  };

  // Ideal look-at target ahead of the car.
  const idealTarget: Vec3 = {
    x: car.pos.x + Math.sin(car.yaw) * config.lookAhead,
    y: car.pos.y + 1.0,
    z: car.pos.z + Math.cos(car.yaw) * config.lookAhead,
  };

  // Smooth follow (exponential approach).
  const s = 1 - Math.exp(-config.lag * Math.max(0, dt) * 60);
  const next: ChaseCameraState = {
    position: {
      x: camera.position.x + (idealPos.x - camera.position.x) * s,
      y: camera.position.y + (idealPos.y - camera.position.y) * s,
      z: camera.position.z + (idealPos.z - camera.position.z) * s,
    },
    target: {
      x: camera.target.x + (idealTarget.x - camera.target.x) * s,
      y: camera.target.y + (idealTarget.y - camera.target.y) * s,
      z: camera.target.z + (idealTarget.z - camera.target.z) * s,
    },
    yaw: car.yaw,
  };

  return { camera: next, position: next.position, target: next.target };
}
