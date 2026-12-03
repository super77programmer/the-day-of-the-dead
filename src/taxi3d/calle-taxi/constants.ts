/**
 * CALLE TAXI — Day of the Dead 3D taxi mode.
 * Pure constants and tuning. Units are metres, Y is up, one unit of game
 * time is one second. The world is 600 x 600 m centred on the origin.
 * No DOM, no Three.js.
 */

/** World half-extent in metres; the playable area is [-300, 300] on X and Z. */
export const WORLD_SIZE = 600;
export const WORLD_HALF = WORLD_SIZE / 2;
export const WORLD_MIN = -WORLD_HALF;
export const WORLD_MAX = WORLD_HALF;

/** Every road lane is 4 metres wide. */
export const LANE_WIDTH = 4;
export const LANE_HALF = LANE_WIDTH / 2;

/** Distance between adjacent road centre-lines in the city grid. */
export const ROAD_SPACING = 60;

/** Default physics tuning (metres, seconds). */
export const PHYSICS = Object.freeze({
  /** Cruise speed cap in m/s. */
  maxSpeed: 22,
  /** Speed cap while a fare boost is active in m/s. */
  boostMax: 30,
  /** Forward acceleration under full gas in m/s^2. */
  accel: 9,
  /** Braking deceleration in m/s^2. */
  brakeDecel: 18,
  /** Handbrake (drift) deceleration in m/s^2. */
  handbrakeDecel: 26,
  /** Rolling drag: fraction of speed lost each second. */
  rollDrag: 0.35,
  /** Yaw rate in rad/s at full speed and full steering. */
  turnRate: 2.6,
  /** Drift angle build rate in rad/s. */
  driftBuild: 1.6,
  /** Drift angle decay rate in rad/s. */
  driftDecay: 1.1,
  /** Extra deceleration in m/s^2 once the taxi leaves the drivable area. */
  offRoadDrag: 10,
});

/** Score bonus for each delivered passenger. */
export const FARE_BONUS = 120;

/** Radius within which the taxi picks up or drops off a passenger (metres). */
export const PASSENGER_PICKUP_RADIUS = 7;
export const PASSENGER_DROPOFF_RADIUS = 7;

/** Day of the Dead pastel palette (Calle Taxi, Mexico). */
export const CITY_PALETTE: readonly number[] = Object.freeze([
  0xffcdd2, 0xf8bbd0, 0xe1bee7, 0xd1c4e9, 0xbbdefb, 0xffccbc, 0xffecb3, 0xe8f5e9,
]);
export const TAXI_BODY_COLOR = 0xff7043;
export const TAXI_ROOF_COLOR = 0xffab91;
export const MARIGOLD_COLOR = 0xffc107;
export const PAPEL_PICADO_COLOR = 0xff4081;

/** How long a fare boost lasts after a correct answer (seconds). */
export const BOOST_SECONDS = 4;

/** How long a speed-camera flash banner shows (seconds). */
export const CAMERA_FLASH_SECONDS = 1.2;
