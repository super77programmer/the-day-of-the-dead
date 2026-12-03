/**
 * The whole driving game as one pure step: state in, state out. The page owns the clock and the
 * renderer. Each frame calls stepGame(state, input, dt) and then draws whatever it finds.
 *
 * Order inside one sub-step: boost fuel, drive, building collisions, traffic collisions, traffic
 * AI, passengers, speed cameras, drift scoring, radio. Frames longer than SIM_DT_MAX are
 * sub-stepped so the physics does not tunnel through the traffic.
 */
import {CAR_RADIUS, SIM_DT_MAX} from './constants';
import {colliderBoxes, createWorld, DEFAULT_WORLD_SEED, surfaceAt, type World} from './city';
import {createCar, resolveCollisions, slipAngle, stepCar, TAXI_PARAMS} from './physics';
import {createPassengers, stepPassengers, type PassengerState} from './passengers';
import {createRadio, currentStation, nextStation, toggleRadio, type RadioState} from './radio';
import {createRng, type Rng} from './rng';
import {createSpeedCameras, stepSpeedCameras, type SpeedCamera} from './speed-cameras';
import {createTraffic, makeRing, stepTraffic, type TrafficCar, type TrafficRing} from './traffic';
import type {CarState, DriveInput, GameEvent} from './types';

/** Player intent for one frame, plus one-shot radio presses. */
export interface GameInput extends DriveInput {
  radioToggle?: boolean;
  radioNext?: boolean;
}

export interface DriftState {
  /** Points banked during the current slide. */
  current: number;
  score: number;
  best: number;
}

export interface GameState {
  time: number;
  world: World;
  rings: TrafficRing[];
  car: CarState;
  traffic: TrafficCar[];
  passengers: PassengerState;
  cameras: SpeedCamera[];
  radio: RadioState;
  rng: Rng;
  boostFuel: number;
  drift: DriftState;
  fines: number;
  bumps: number;
  trafficHits: number;
  events: GameEvent[];
}

export const BOOST_DRAIN = 0.35;
export const BOOST_REGEN_WHILE_DRIFTING = 0.2;
/** Points a slide must bank before it pays out. Points grow with speed times slip angle. */
export const DRIFT_MIN_BANK = 10;
const DRIFT_POINTS_PER_SLIP = 2;
export const BUMP_MIN_SPEED = 3;
export const TRAFFIC_RADIUS = 1.3;
/** Longest frame the game will simulate. Anything longer is clamped to this. */
export const MAX_FRAME = 0.25;

/** Start on the avenue at x = 0 heading north, clear of every building footprint. */
const START = {x: 0, z: 60, yaw: 0};

export function createGame(seed: number = DEFAULT_WORLD_SEED, trafficCount = 12): GameState {
  const world = createWorld(seed);
  const rng = createRng(seed + 1);
  const rings = world.rings.map(makeRing);
  return {
    time: 0,
    world,
    rings,
    car: createCar(START.x, START.z, START.yaw),
    traffic: createTraffic(world.rings, rng, trafficCount),
    passengers: createPassengers(),
    cameras: createSpeedCameras(world.cameraSpots),
    radio: createRadio(true),
    rng,
    boostFuel: 1,
    drift: {current: 0, score: 0, best: 0},
    fines: 0,
    bumps: 0,
    trafficHits: 0,
    events: [],
  };
}

/** Pushes the cab out of a traffic car it overlaps and returns the closing speed, if any. */
function collideWithTraffic(car: CarState, traffic: TrafficCar[], bounce: number): {car: CarState; hit: number} {
  for (const t of traffic) {
    const dx = car.pos.x - t.pos.x, dz = car.pos.z - t.pos.z;
    const d = Math.hypot(dx, dz);
    const reach = CAR_RADIUS + TRAFFIC_RADIUS;
    if (d >= reach || d < 1e-9) continue;
    const nx = dx / d, nz = dz / d;
    const tvx = -Math.sin(t.yaw) * t.speed, tvz = -Math.cos(t.yaw) * t.speed;
    const vn = (car.vel.x - tvx) * nx + (car.vel.z - tvz) * nz;
    const push = reach - d;
    const vel = vn < 0
      ? {x: car.vel.x - (1 + bounce) * vn * nx, z: car.vel.z - (1 + bounce) * vn * nz}
      : car.vel;
    const moved: CarState = {
      ...car,
      pos: {x: car.pos.x + nx * push, y: 0, z: car.pos.z + nz * push},
      vel,
      speed: Math.hypot(vel.x, vel.z),
    };
    return {car: moved, hit: vn < 0 ? -vn : 0};
  }
  return {car, hit: 0};
}

function advance(state: GameState, input: GameInput, h: number, events: GameEvent[]): GameState {
  const wantBoost = input.boost && state.boostFuel > 0;
  let boostFuel = state.boostFuel;
  if (wantBoost) boostFuel = Math.max(0, boostFuel - BOOST_DRAIN * h);

  const surface = surfaceAt(state.world, state.car.pos.x, state.car.pos.z);
  let car = stepCar(state.car, {...input, boost: wantBoost}, h, surface, TAXI_PARAMS);

  const walls = resolveCollisions(car, colliderBoxes(state.world), CAR_RADIUS, TAXI_PARAMS.bounce);
  car = walls.car;
  let bumps = state.bumps;
  const hardest = walls.impacts.reduce((m, v) => Math.max(m, v), 0);
  if (hardest >= BUMP_MIN_SPEED) {
    bumps += 1;
    events.push({type: 'bump', speed: hardest});
  }

  let trafficHits = state.trafficHits;
  const tc = collideWithTraffic(car, state.traffic, TAXI_PARAMS.bounce);
  car = tc.car;
  if (tc.hit >= BUMP_MIN_SPEED) {
    trafficHits += 1;
    events.push({type: 'traffic-hit', speed: tc.hit});
  }

  const traffic = stepTraffic(state.traffic, state.rings, h);

  const pas = stepPassengers(state.passengers, car.pos, car.speed, state.world.stops, state.rng, h);
  events.push(...pas.events);

  const cams = stepSpeedCameras(state.cameras, car.pos, car.speed);
  events.push(...cams.events);

  // Drift: a slide banks points while it lasts and pays out when it ends.
  let drift = state.drift;
  if (car.drifting && car.speed > 5) {
    boostFuel = Math.min(1, boostFuel + BOOST_REGEN_WHILE_DRIFTING * h);
    const slip = slipAngle(car.vel, car.yaw);
    drift = {...drift, current: drift.current + car.speed * slip * DRIFT_POINTS_PER_SLIP * h};
  } else if (drift.current > 0) {
    if (drift.current >= DRIFT_MIN_BANK) {
      const points = Math.round(drift.current);
      events.push({type: 'drift-end', points});
      drift = {current: 0, score: drift.score + points, best: Math.max(drift.best, points)};
    } else {
      drift = {...drift, current: 0};
    }
  }

  let radio = state.radio;
  if (input.radioToggle) {
    radio = toggleRadio(radio);
    events.push({type: 'radio', station: currentStation(radio).name, on: radio.on});
  }
  if (input.radioNext) {
    radio = nextStation(radio);
    events.push({type: 'radio', station: currentStation(radio).name, on: radio.on});
  }

  return {
    ...state,
    time: state.time + h,
    car,
    traffic,
    passengers: pas.state,
    cameras: cams.cameras,
    fines: state.fines + cams.fines,
    bumps,
    trafficHits,
    boostFuel,
    drift,
    radio,
    events,
  };
}

/**
 * Advances the game by dt seconds. Long frames are clamped to MAX_FRAME, then split into steps of
 * at most SIM_DT_MAX. Events from every sub-step are collected in the returned `events`.
 */
export function stepGame(state: GameState, input: GameInput, dt: number): GameState {
  if (!(dt > 0)) return {...state, events: []};
  const total = Math.min(dt, MAX_FRAME);
  const steps = Math.max(1, Math.ceil(total / SIM_DT_MAX));
  const h = total / steps;
  const events: GameEvent[] = [];
  let s: GameState = {...state, events: []};
  for (let i = 0; i < steps; i++) {
    // The radio presses are one-shot: apply them on the first sub-step only.
    const frameInput = i === 0 ? input : {...input, radioToggle: false, radioNext: false};
    s = advance(s, frameInput, h, events);
  }
  return {...s, events};
}
