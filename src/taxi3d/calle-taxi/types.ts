/**
 * Shared types for Calle Taxi — a Day of the Dead themed 3D taxi driving game.
 *
 * Units: metres, Y up. World: 600 x 600 m centered at the origin (x,z in [-300, 300]).
 * Game time: seconds. Road lanes: 4 m wide.
 *
 * All pure-data types are UI and renderer agnostic so they can be tested in node
 * without Three.js or a DOM.
 */

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Current state of the player car. Pure data — no scene graph references. */
export interface CarState {
  pos: Vec3;        // world position (y is always 0 on the ground plane)
  yaw: number;      // radians; 0 = facing +Z, positive turns toward +X
  vel: Vec2;        // horizontal velocity (m/s)
  speed: number;    // current speed = hypot(vel.x, vel.z) (m/s)
  steer: number;    // -1 (left) .. 1 (right), set by controls each frame
  drifting: boolean; // whether the drift handbrake is engaged
  boost: number;    // seconds of nitro boost remaining (0 = none)
}

/** Player inputs each frame. */
export interface CarControls {
  throttle: number; // 0 .. 1
  brake: boolean;
  steer: number;    // -1 .. 1
  drift: boolean;
  boost: boolean;
}

/** Kinds of axis-aligned colliders used for collision and overlap queries. */
export type ColliderKind =
  | 'car'
  | 'building'
  | 'passenger'
  | 'speedCamera'
  | 'checkpoint'
  | 'road';

export interface Collider {
  min: { x: number; z: number };
  max: { x: number; z: number };
  kind: ColliderKind;
  id?: string;
}

/** A road segment: axis-aligned, `width` metres across (multiple of LANE_WIDTH). */
export interface RoadSegment {
  axis: 'x' | 'z';    // axis the road runs along
  fixed: number;      // fixed coordinate on the other axis
  start: number;      // start along `axis`
  end: number;        // end along `axis`
  width: number;      // total road width in metres
  lanes: number;      // number of 4 m lanes
}

/** A passenger to pick up and deliver. */
export interface Passenger {
  id: string;
  pos: Vec3;              // pickup location
  destination: Vec3;      // dropoff location
  pickedUp: boolean;
  droppedOff: boolean;
  fare: number;           // pesos awarded on dropoff
}

/** A fixed speed-enforcement camera. */
export interface SpeedCamera {
  id: string;
  pos: Vec3;
  limit: number;          // speed limit in m/s
  radius: number;         // detection radius in metres
}

/** Top-level game state. */
export interface GameState {
  car: CarState;
  passengers: Passenger[];
  speedCameras: SpeedCamera[];
  score: number;          // pesos earned
  time: number;           // elapsed game seconds
}

/** World constants. */
export const WORLD_SIZE = 600;
export const WORLD_HALF = 300;
export const LANE_WIDTH = 4;

/** Default car physics tuning. */
export const CAR_TUNING = Object.freeze({
  maxAccel: 14.0,        // m/s^2 at full throttle
  brakeForce: 12.0,      // m/s^2 braking
  drag: 0.45,            // speed-proportional drag
  maxSpeed: 22.0,        // m/s (~79 km/h) top speed
  boostSpeed: 34.0,      // m/s top speed while boosting
  steerRate: 2.6,        // rad/s max yaw rate at top speed
  grip: 0.82,            // lateral grip (1 = no sideways slide)
  driftGrip: 0.30,       // lateral grip while drifting
  driftSlide: 2.4,       // lateral m/s added per second of drift steering
  boostSeconds: 3.0,     // duration of one boost activation
  boostMult: 1.55,       // acceleration multiplier while boosting
} as const);
