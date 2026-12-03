/**
 * Shared contract for the Calle Taxi 3D lanes.
 * Units are metres, Y is up, time is seconds. The world is a 600 x 600 m square centred on the origin.
 * Road lanes are 4 m wide. Forward on the ground plane is -Z when yaw is 0.
 */

export const WORLD_SIZE = 600;
export const WORLD_HALF = WORLD_SIZE / 2;

export const LANE_WIDTH = 4;
/** A two-way street: one lane each way, so its half width is one lane. */
export const STREET_HALF = LANE_WIDTH;
/** The two avenues (x = 0 and z = 0): two lanes each way. */
export const AVENUE_HALF = LANE_WIDTH * 2;
/** Clear pavement between a road edge and any building footprint. */
export const SIDEWALK = 3;
/** Traffic keeps to the right: its lane centre sits this far from the road centre line. */
export const TRAFFIC_LANE_OFFSET = LANE_WIDTH / 2;

/** Road centre lines, both axes. */
export const ROAD_CENTRES = [-240, -120, 0, 120, 240] as const;

export const CAR_RADIUS = 1.1;
export const CAR_LENGTH = 4.4;
export const CAR_WIDTH = 1.9;

export const MAX_SPEED = 30;
export const BOOST_SPEED = 38;
/** 50 km/h in metres per second. */
export const SPEED_LIMIT_STREET = 30 / 3.6;
export const SPEED_LIMIT_AVENUE = 50 / 3.6;
export const KMH_PER_MS = 3.6;

/** Longest simulation step. Longer frames are split or clamped so physics stays stable. */
export const SIM_DT_MAX = 1 / 20;
