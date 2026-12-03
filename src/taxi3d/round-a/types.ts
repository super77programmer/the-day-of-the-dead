/** Plain value types shared by every Calle Taxi 3D module. */

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Axis-aligned collider in the ground plane: {min:{x,z}, max:{x,z}}. */
export interface Box2 {
  min: Vec2;
  max: Vec2;
}

export type Surface = 'road' | 'verge';

/**
 * Car state (shared contract).
 * - yaw: radians, 0 faces -Z; forward = (-sin yaw, -cos yaw); right = (cos yaw, -sin yaw)
 * - vel: world-space ground velocity, m/s
 * - speed: |vel|, m/s
 * - steer: smoothed steering in [-1, 1]; +1 is a left turn
 * - drifting: the rear is sliding (large slip angle at speed)
 * - boost: the boost is actively pushing the car
 */
export interface CarState {
  pos: Vec3;
  yaw: number;
  vel: Vec2;
  speed: number;
  steer: number;
  drifting: boolean;
  boost: boolean;
}

/** One frame of player intent. steer: +1 left, -1 right. */
export interface DriveInput {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
  boost: boolean;
}

export type GameEvent =
  | {type: 'pickup'; stop: number; name: string}
  | {type: 'dropoff'; fare: number; meters: number}
  | {type: 'ride-failed'}
  | {type: 'flash'; camera: number; kmh: number; limitKmh: number; fine: number}
  | {type: 'bump'; speed: number}
  | {type: 'traffic-hit'; speed: number}
  | {type: 'drift-end'; points: number}
  | {type: 'radio'; station: string; on: boolean};
