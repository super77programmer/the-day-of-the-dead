/**
 * Passenger jobs. A rider waits at a kerb. The cab stops there to collect them, then drives them to
 * a second kerb. The fare is metered by the distance actually driven and by how quickly the ride
 * is finished. Pure model.
 */
import type {Rng} from './rng';
import type {GameEvent, Vec2} from './types';

/** Human-readable kerb label for pickup messages: A..Z, then A1..Z1, and so on. */
export function kerbName(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  const lap = Math.floor(index / 26);
  return lap > 0 ? `${letter}${lap}` : letter;
}

export const PICKUP_RADIUS = 7;
export const DROP_RADIUS = 7;
/** A cab counts as stopped below this speed (m/s) when it reaches a kerb. */
export const STOP_SPEED = 6;
const MIN_TRIP = 150;
const FARE_BASE = 30;
const FARE_PER_METRE = 0.02;
const TIP_PER_SECOND = 0.5;
const RIDE_BASE_TIME = 30;
const RIDE_SECONDS_PER_METRE = 1 / 7;
const RESPAWN_AFTER_DROP = 2.5;
const RESPAWN_AFTER_FAIL = 3;

export type PassengerPhase = 'idle' | 'waiting' | 'riding';

export interface PassengerState {
  phase: PassengerPhase;
  pickup: number;
  dropoff: number;
  /** Metres driven since pickup. */
  meters: number;
  /** Seconds left to finish the ride. */
  timeLeft: number;
  /** Seconds until the next rider is called (idle phase only). */
  waitTimer: number;
  fares: number;
  earnings: number;
  failed: number;
}

export function createPassengers(): PassengerState {
  return {
    phase: 'idle',
    pickup: -1,
    dropoff: -1,
    meters: 0,
    timeLeft: 0,
    waitTimer: 1.5,
    fares: 0,
    earnings: 0,
    failed: 0,
  };
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/** Picks a new pickup and a dropoff at least MIN_TRIP metres apart. */
function callRider(stops: Vec2[], rng: Rng, prev: PassengerState): PassengerState {
  let pickup = rng.int(stops.length);
  let dropoff = pickup;
  for (let tries = 0; tries < 40 && (dropoff === pickup || dist(stops[pickup]!, stops[dropoff]!) < MIN_TRIP); tries++) {
    dropoff = rng.int(stops.length);
  }
  return {...prev, phase: 'waiting', pickup, dropoff, meters: 0, timeLeft: 0, waitTimer: 0};
}

/**
 * Advances the passenger job. `speed` is the cab's current speed; `pos` its ground position.
 * Returns the new state plus the events this step produced.
 */
export function stepPassengers(
  state: PassengerState,
  pos: Vec2,
  speed: number,
  stops: Vec2[],
  rng: Rng,
  dt: number,
): {state: PassengerState; events: GameEvent[]} {
  const events: GameEvent[] = [];
  let s = {...state};
  const stopped = speed < STOP_SPEED;

  if (s.phase === 'idle') {
    s.waitTimer -= dt;
    if (s.waitTimer <= 0 && stops.length >= 2) s = callRider(stops, rng, s);
    return {state: s, events};
  }

  if (s.phase === 'waiting') {
    if (stopped && dist(pos, stops[s.pickup]!) < PICKUP_RADIUS) {
      const drop = stops[s.dropoff]!;
      s = {
        ...s,
        phase: 'riding',
        meters: 0,
        timeLeft: RIDE_BASE_TIME + dist(stops[s.pickup]!, drop) * RIDE_SECONDS_PER_METRE,
      };
      events.push({type: 'pickup', stop: s.pickup, name: kerbName(s.pickup)});
    }
    return {state: s, events};
  }

  // riding
  s.meters += speed * dt;
  s.timeLeft -= dt;
  if (s.timeLeft <= 0) {
    events.push({type: 'ride-failed'});
    return {
      state: {...s, phase: 'idle', failed: s.failed + 1, waitTimer: RESPAWN_AFTER_FAIL},
      events,
    };
  }
  if (stopped && dist(pos, stops[s.dropoff]!) < DROP_RADIUS) {
    const fare = Math.round(FARE_BASE + s.meters * FARE_PER_METRE + Math.max(0, s.timeLeft) * TIP_PER_SECOND);
    events.push({type: 'dropoff', fare, meters: Math.round(s.meters)});
    return {
      state: {
        ...s,
        phase: 'idle',
        fares: s.fares + 1,
        earnings: s.earnings + fare,
        waitTimer: RESPAWN_AFTER_DROP,
      },
      events,
    };
  }
  return {state: s, events};
}
