/**
 * Calle Taxi · the model
 * ======================
 *
 * Pure game logic for the taxi mode: the cab's handling, the town's traffic, the
 * lights that stop it, the fare meter and the burning ofrenda candle that times the
 * shift. No DOM and no three.js in here, exactly like `src/mathsrally/model.mjs`, so
 * `tests/taxi-core.test.mjs` can drive a whole shift without a browser.
 *
 * What is deliberately *not* re-invented:
 *   · `stepRallyCar` (the maths rally's longitudinal model) drives every town car, so a
 *     taxi and a traffic car accelerate, brake and coast with the same numbers.
 *   · `applyRallyCollision` is the bump response, and `COLLISION_TIME_PENALTY` is what
 *     a bump costs — the same 1.5 seconds the rally charges for clipping a cone.
 *   · `fmt` from `src/maths3d/path.mjs` writes the fare arithmetic on the meter, and
 *     the viaduct bonus comes from the same six functions the deck is built from.
 */
import {applyRallyCollision, COLLISION_TIME_PENALTY, stepRallyCar, pieceAt} from '../mathsrally/model.mjs';
import {fmt} from '../maths3d/path.mjs';
import {
  BLOCK, KERB_INSET, TOWN_BOUNDS, TAXI_SOLIDS, TAXI_STOPS, TAXI_LANES,
  blocksBetween, groundHeightAt, isOnStreet, isOnViaduct, mathXAt, nextLaneAfter,
  signalCycleAt, spanAt,
} from './town-data.mjs';

// ── tuning ────────────────────────────────────────────────────────────────────

/** The cab: brisk enough to cross a block in a couple of seconds, never out of control. */
export const TAXI_LIMITS = Object.freeze({
  topSpeed: 8.4, accel: 4.2, brakePower: 9.6, reverseSpeed: 2.4, drag: 0.62,
  steerRate: 2.0, cornering: 3.4, grip: 4.6, offRoadDrag: 2.6, offRoadTop: 0.55, slideDamp: 1.15,
});
/** The town cars: the rally's own lane model, scaled to one 18 m block. */
export const TRAFFIC_LIMITS = Object.freeze({count: 12, unit: BLOCK / 24, wobble: 0.06});
export const SIGNAL_CYCLE = 11;
export const SIGNAL_NS_GREEN = 0;

// The economy of a shift. Everything the meter pays is one of these five numbers.
export const FARE_BASE = 6;
export const FARE_PER_BLOCK = 2;
export const VIADUCT_BONUS = 4;
export const SPEED_BONUS_MAX = 6;
export const CANDLE_START = 62;
export const CANDLE_MAX = 96;
export const CANDLE_PER_FARE = 15;
export const PATIENCE_SECONDS = 58;
export const RESTOCK_SECONDS = 9;
export const MAX_WAITING = 3;
export const PICKUP_RADIUS = 3.6;
export const DROP_RADIUS = 3.9;
export const PARK_SPEED = 1.5;
export const CAR_RADIUS = 1.35;
export const TRUCK_RADIUS = 1.6;
export const SECONDS_PER_BLOCK = 10.5;
export const PAR_OFFSET_SECONDS = 9;
export const STAR_THRESHOLDS = Object.freeze([2, 4, 6]);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Same 32-bit LCG the town builders use, so seeded layouts look like the town's own. */
export function taxiRng(seed = 20261102) {
  let state = (Math.imul(seed, 1664525) + 1013904223) | 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) | 0; return (state >>> 0) / 4294967296; };
}

/** Passengers are townspeople with places to be, not a queue of anonymous fares. */
export const TAXI_RIDERS = Object.freeze([
  {name: 'Doña Ximena', line: 'Lleva el pan a la ofrenda de su madre.'},
  {name: 'Don Aurelio', line: 'Toca el violín en la banda de la plaza.'},
  {name: 'Rosalba', line: 'Vende cempasúchil y no puede cerrar el puesto.'},
  {name: 'Nicanor', line: 'Pinta alebrijes; el camión sale antes del anochecer.'},
  {name: 'Candelaria', line: 'Sube al Mirador a encender la última vela.'},
  {name: 'Toñito', line: 'Quiere ver las cascadas antes de la procesión.'},
  {name: 'Sra. Ondina', line: 'Guarda las llaves del salón del teatro.'},
  {name: 'Felipe', line: 'Lleva dos docenas de calaveritas de azúcar.'},
  {name: 'Lucinda', line: 'Termina el tapete y necesita más aserrín.'},
  {name: 'Don Braulio', line: 'Es el campanero y llega tarde al oficio.'},
]);

// ── the cab ───────────────────────────────────────────────────────────────────

/**
 * A free-driving version of the rally's lane car. `speed` is forward metres per second
 * and `lateralSpeed` is the slip the body carries sideways, so `applyRallyCollision`
 * can kick the cab with the same response the rally uses for a clipped cone.
 */
/**
 * The shapes the page and the tests share. Written once, here, in the JSDoc the town's
 * own model files use, so `src/taxi/main.ts` reads this module as typed code.
 *
 * @typedef {Object} TaxiRider
 * @property {string} name
 * @property {string} line
 * @property {number} to
 * @property {number} since
 *
 * @typedef {Object} TaxiStand
 * @property {number} index
 * @property {string} id
 * @property {string} name
 * @property {string} short
 * @property {number} ix
 * @property {number} iz
 * @property {number} x
 * @property {number} z
 * @property {boolean} onViaduct
 * @property {TaxiRider|null} rider
 * @property {number} served
 *
 * @typedef {Object} TaxiFare
 * @property {number} from
 * @property {number} to
 * @property {string} fromName
 * @property {string} toName
 * @property {string} name
 * @property {number} seconds
 * @property {string} statement
 * @property {number} blocks
 * @property {number} base
 * @property {number} distance
 * @property {number} bridge
 * @property {number} speed
 * @property {number} par
 * @property {number} spent
 * @property {number} total
 *
 * @typedef {Object} TaxiTrip
 * @property {string} name
 * @property {string} line
 * @property {number} from
 * @property {number} to
 * @property {number} startedAt
 * @property {number} blocks
 * @property {boolean} usedViaduct
 *
 * @typedef {Object} TrafficCar
 * @property {number} lane
 * @property {number} u
 * @property {number} speed
 * @property {number} lateral
 * @property {number} lateralSpeed
 * @property {number} hue
 * @property {number} stops
 * @property {number} x
 * @property {number} z
 * @property {number} yaw
 * @property {boolean} brake
 *
 * @typedef {Object} TaxiState
 * @property {number} seed
 * @property {number} time
 * @property {number} candle
 * @property {number} petals
 * @property {number} hits
 * @property {number} lost
 * @property {number} spawned
 * @property {number} restock
 * @property {number} bumpLock
 * @property {number} spansCrossed
 * @property {number} hail
 * @property {boolean} over
 * @property {number} stars
 * @property {{x:number,z:number,y:number,yaw:number,speed:number,lateral:number,lateralSpeed:number,offRoad:boolean}} car
 * @property {TaxiFare[]} fares
 * @property {TaxiTrip|null} riding
 * @property {TaxiStand[]} stops
 * @property {TrafficCar[]} traffic
 */

/**
 * The cab starts at the main square, in the nearside lane and facing up the avenue —
 * kerbside beside its first stand, but never inside the margin a building reserves.
 */
export function createTaxiCar() {
  const stand = TAXI_STOPS.find(stop => stop.id === 'spirit-street') ?? TAXI_STOPS[0];
  const x = stand.cornerX + KERB_INSET;
  return {
    x, z: stand.cornerZ - 7, yaw: Math.PI, speed: 0,
    lateral: 0, lateralSpeed: 0, y: groundHeightAt(x, stand.cornerZ - 7), offRoad: false,
  };
}

/**
 * One step of the cab. Heading, not a lane, decides where the car goes: the steering
 * authority fades in with speed (so a parked cab cannot spin on the spot) and the slip
 * integrator keeps the rally's damping constant of 3.8 per second.
 */
export function stepTaxiCar(car, {throttle = 0, brake = false, steer = 0, handbrake = false} = {}, dt = 0.016) {
  const step = Math.max(0, Math.min(0.05, dt));
  const limits = TAXI_LIMITS;
  const grip = car.offRoad ? limits.offRoadTop : 1;
  if (throttle) car.speed = Math.min(limits.topSpeed * grip, car.speed + limits.accel * step * (1 - Math.abs(car.speed) / (limits.topSpeed * 1.6)));
  else car.speed *= Math.exp(-limits.drag * (car.offRoad ? limits.offRoadDrag / limits.drag : 1) * step);
  if (brake) car.speed = car.speed > 0 ? Math.max(0, car.speed - limits.brakePower * step) : Math.max(-limits.reverseSpeed, car.speed - limits.accel * 0.75 * step);
  if (handbrake) car.speed *= Math.exp(-6.5 * step);
  if (!throttle && !brake && Math.abs(car.speed) < 0.02) car.speed = 0;

  const authority = clamp(Math.abs(car.speed) / 2.4, 0, 1) * Math.sign(car.speed || 1);
  car.yaw -= steer * limits.steerRate * authority * step;
  if (car.yaw > Math.PI) car.yaw -= Math.PI * 2;
  if (car.yaw < -Math.PI) car.yaw += Math.PI * 2;

  car.lateralSpeed += steer * limits.cornering * Math.abs(car.speed) * 0.28 * step;
  // The handbrake's whole job is to stop the tyres gripping again, so the slide keeps
  // running instead of being damped away in 0.26 s like a corner on dry tarmac.
  car.lateralSpeed *= Math.exp(-(handbrake ? limits.slideDamp : 3.8) * step);
  car.lateral = clamp(car.lateral + car.lateralSpeed * step, -0.85, 0.85);
  if (!steer) car.lateral *= Math.exp(-limits.grip * step);

  const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
  const rx = -fz, rz = fx;
  car.x += (fx * car.speed + rx * car.lateralSpeed) * step;
  car.z += (fz * car.speed + rz * car.lateralSpeed) * step;
  const limitX = TOWN_BOUNDS.x1 + 6, limitZ = TOWN_BOUNDS.z1 + 6;
  car.x = clamp(car.x, -limitX, limitX);
  car.z = clamp(car.z, -limitZ, limitZ);
  car.y = groundHeightAt(car.x, car.z);
  car.offRoad = !isOnStreet(car.x, car.z);
  return car;
}

/**
 * Push a cab back out of a built lot. Returns the impact speed it lost, for the HUD.
 *
 * The distinction that matters is between hitting a wall and scraping along one: only
 * the speed driving *into* the face is thrown away, so a cab that clips a corner keeps
 * sliding down the street instead of standing still with the throttle on.
 */
export function resolveBlockCollision(car, radius = CAR_RADIUS) {
  let impact = 0;
  for (const solid of TAXI_SOLIDS) {
    const x0 = solid.x0 - radius, x1 = solid.x1 + radius, z0 = solid.z0 - radius, z1 = solid.z1 + radius;
    if (car.x <= x0 || car.x >= x1 || car.z <= z0 || car.z >= z1) continue;
    // Escape through the closest face: a shallow hit nudges a little, a head-on hit stops.
    const left = car.x - x0, right = x1 - car.x, near = car.z - z0, far = z1 - car.z;
    const smallest = Math.min(left, right, near, far);
    let nx = 0, nz = 0;
    if (smallest === left) { car.x = x0; nx = -1; }
    else if (smallest === right) { car.x = x1; nx = 1; }
    else if (smallest === near) { car.z = z0; nz = -1; }
    else { car.z = z1; nz = 1; }
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
    const vx = fx * car.speed + -fz * car.lateralSpeed;
    const vz = fz * car.speed + fx * car.lateralSpeed;
    const into = -(vx * nx + vz * nz);
    if (into > 0.6) {
      impact = Math.max(impact, into);
      car.speed *= 0.24;
      car.lateralSpeed *= -0.4;
    } else {
      // A scrape: the wall takes the sideways push, not the drive.
      car.speed *= 0.985;
      car.lateralSpeed *= 0.5;
    }
  }
  return impact;
}

/** A bump with a town car: the rally's clipped-cone response, plus the rally's 1.5 s. */
export function applyTaxiBump(car, other = {x: 0, z: 0}) {
  const before = Math.abs(car.speed);
  // Which side of the cab the other car is on, in the cab's own right-hand axis.
  const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
  const side = Math.sign((other.x - car.x) * -fz + (other.z - car.z) * fx) || 1;
  applyRallyCollision(car, side * 10);
  // The rally nudges a lane value; the cab answers with a heading kick instead, so a
  // bump steers you around the other car rather than teleporting you sideways.
  car.yaw -= side * 0.12;
  car.x -= (other.x - car.x) * 0.03;
  car.z -= (other.z - car.z) * 0.03;
  return {lost: Math.max(0, before - Math.abs(car.speed)), penalty: COLLISION_TIME_PENALTY};
}

// ── signals and traffic ───────────────────────────────────────────────────────

/**
 * Which axis has green at an intersection. The phase marches along the grid with
 * `signalCycleAt`, and a 1.6 s all-red gap separates the two axes, so cross traffic is
 * never simultaneously clear and a cab that catches a green street keeps rolling.
 */
export function signalState(axis, ix, iz, time, cycle = SIGNAL_CYCLE) {
  const phase = (signalCycleAt(ix, iz) + Math.floor(time / cycle)) % 2;
  const within = time % cycle;
  if (within > cycle - 1.6) return 'clear';
  const green = phase === SIGNAL_NS_GREEN ? 'ns' : 'ew';
  return axis === green ? 'green' : 'red';
}

export function laneAxis(lane) {
  return lane.dx === 0 ? 'ns' : 'ew';
}

/** Where a traffic car sits: `u` is the rally's 0..24 lane coordinate. */
export function trafficPose(lane, u, lateral = 0) {
  const t = clamp(u, 0, 24) / 24;
  return {
    x: lane.ax + (lane.bx - lane.ax) * t + lane.ox + (lane.oz ? lateral * Math.sign(-lane.dz || 1) : 0),
    z: lane.az + (lane.bz - lane.az) * t + lane.oz + (lane.ox ? lateral * Math.sign(lane.dx || 1) : 0),
    yaw: lane.yaw,
  };
}

function chooseLane(rng) {
  return Math.floor(rng() * TAXI_LANES.length) % TAXI_LANES.length;
}

/** A small fleet of town cars, each a rally car on one block-long lane. */
export function createTraffic(rng = taxiRng(), count = TRAFFIC_LIMITS.count) {
  const cars = [];
  for (let i = 0; i < count; i++) {
    const lane = chooseLane(rng);
    cars.push({
      lane, u: rng() * 24, speed: 1.6 + rng() * 2.2, lateral: 0, lateralSpeed: 0,
      hue: i % 5, stops: 0, x: 0, z: 0, yaw: TAXI_LANES[lane].yaw, brake: false,
    });
  }
  for (const car of cars) placeTraffic(car);
  return cars;
}

function placeTraffic(car) {
  const pose = trafficPose(TAXI_LANES[car.lane], car.u, car.lateral);
  car.x = pose.x; car.z = pose.z; car.yaw = pose.yaw;
}

/** How far a car still has to its stop line, in metres. */
export function laneRemaining(lane, u = 0) {
  return (lane.bar - clamp(u, 0, 24)) * (lane.len / 24);
}

/**
 * Advance the fleet. Every car runs the rally's `stepRallyCar`, so the town's traffic
 * coasts, brakes and drifts with the same numbers as the racing line: throttle when the
 * light ahead is green, brake when it is red or when a car is standing in the lane.
 */
export function stepTraffic(cars, dt, time, {signal = signalState, obstacle = null} = {}) {
  const step = Math.max(0, Math.min(0.05, dt));
  for (const car of cars) {
    const lane = TAXI_LANES[car.lane];
    const axis = laneAxis(lane);
    // The light a car obeys is the one it is driving up to: the far intersection.
    const light = signal(axis, lane.jx, lane.jz, time);
    const ahead = cars.find(other => other !== car && other.lane === car.lane && other.u > car.u && other.u - car.u < 7.2);
    const redish = light === 'red';
    // A town car also stops for a taxi that has pulled up in front of it: the cab is
    // allowed to stop anywhere in town, so the town has to be able to wait for it.
    const yielding = !!obstacle && Math.hypot(obstacle.x - car.x, obstacle.z - car.z) < 4.6
      && (obstacle.x - car.x) * lane.dx + (obstacle.z - car.z) * lane.dz > 0;
    const hold = (redish && laneRemaining(lane, car.u) < 5.4) || (!!ahead && laneRemaining(lane, car.u) > 1.6) || yielding;
    const wasBraking = car.brake;
    car.brake = hold && car.speed > 0.05;
    // A breath of steering keeps the fleet from looking like a conveyor belt; the rally
    // model's own damping settles it again within a second.
    const wobble = Math.sin(time * 0.7 + car.hue * 2.1) * TRAFFIC_LIMITS.wobble;
    const drive = stepRallyCar(
      {x: car.u, speed: car.speed, lateral: car.lateral, lateralSpeed: car.lateralSpeed},
      {throttle: hold ? 0 : 1, brake: car.brake, steer: wobble},
      step,
    );
    car.u = drive.x; car.speed = drive.speed; car.lateral = drive.lateral; car.lateralSpeed = drive.lateralSpeed;
    // Nobody leans into the crossing: a red light holds the front bumper at the kerb.
    if (redish && car.u > lane.bar) { car.u = lane.bar; car.speed = 0; }
    if (car.brake && !wasBraking) car.stops++;
    if (car.u >= 23.999) {
      const next = nextLaneAfter(lane);
      if (next) {
        // Carry the exit speed onto the next block and keep the lane offset mirrored,
        // so a car that turns is still driving on the right.
        car.lane = TAXI_LANES.indexOf(next);
        car.u = 0.2; car.lateral = 0; car.lateralSpeed = 0;
      } else {
        // The lane runs out at the edge of town: re-enter on a different approach so the
        // fleet never parks itself on one corner.
        car.u = 0; car.speed = 0.8; car.lateral = 0; car.lateralSpeed = 0;
        car.lane = (car.lane + 7) % TAXI_LANES.length;
      }
    }
    placeTraffic(car);
  }
  return cars;
}

/** True when a traffic car is close enough to trade paint with the cab. */
export function bumpsWithTraffic(car, traffic, radius = CAR_RADIUS + TRUCK_RADIUS) {
  const hit = [];
  for (let i = 0; i < traffic.length; i++) {
    const other = traffic[i];
    if (Math.abs(other.x - car.x) > radius || Math.abs(other.z - car.z) > radius) continue;
    if (Math.hypot(other.x - car.x, other.z - car.z) <= radius) hit.push(i);
  }
  return hit;
}

// ── the fare meter ────────────────────────────────────────────────────────────

/** The arithmetic the meter shows. Kept as data so the HUD and the tests agree. */
export function fareFor(trip, time = {}) {
  const blocks = Math.max(1, trip.blocks);
  const distance = FARE_PER_BLOCK * blocks;
  const bridge = trip.usedViaduct ? VIADUCT_BONUS : 0;
  const spent = Math.max(0, (time.elapsed ?? 0) - (trip.startedAt ?? 0));
  const par = blocks * SECONDS_PER_BLOCK + PAR_OFFSET_SECONDS;
  const speed = clamp(Math.round(par - spent), 0, SPEED_BONUS_MAX);
  const total = FARE_BASE + distance + bridge + speed;
  return {blocks, base: FARE_BASE, distance, bridge, speed, par, spent, total};
}

/** The line the passenger pays with: written out, not hidden behind a number. */
export function fareStatement(fare) {
  const bridge = fare.bridge ? ` + ${fmt(fare.bridge)} puente` : '';
  const speed = fare.speed ? ` + ${fmt(fare.speed)} pronto` : '';
  return `${fmt(fare.base)} + ${fmt(FARE_PER_BLOCK)} × ${fmt(fare.blocks)} bloques${bridge}${speed} = ${fmt(fare.total)} pétalos`;
}

/** Deck bonus: did this trip use the six-span avenue? Read from the same graph. */
export function viaductBonusAt(x, z) {
  if (!isOnViaduct(x, z)) return 0;
  const mathX = mathXAt(x);
  const piece = pieceAt(mathX);
  return piece.at(mathX);
}

export function createStandQueue(state, rng) {
  const open = state.stops.filter(stand => !stand.rider);
  if (!open.length) return;
  const stand = open[Math.floor(rng() * open.length) % open.length];
  seatRider(stand, state, rng);
}

function seatRider(stand, state, rng) {
  const destinations = state.stops.filter(other => other.index !== stand.index);
  const far = destinations.filter(other => blocksBetween(stand, other) >= 2);
  const pool = far.length ? far : destinations;
  const to = pool[Math.floor(rng() * pool.length) % pool.length];
  const rider = TAXI_RIDERS[(stand.index + state.spawned + Math.floor(rng() * TAXI_RIDERS.length)) % TAXI_RIDERS.length];
  stand.rider = {name: rider.name, line: rider.line, to: to.index, since: state.time};
  state.spawned++;
}

/**
 * A shift: candle, cab, crowd of waiting passengers and the fare ledger. Deterministic
 * for a given seed, so a test can drive the same shift twice and compare the ledger.
 */
/** @returns {TaxiState} */
export function createTaxiState({seed = 20261102, car = createTaxiCar()} = {}) {
  const rng = taxiRng(seed);
  const state = {
    seed, car, time: 0, candle: CANDLE_START, petals: 0, hits: 0, lost: 0, spawned: 0,
    fares: [], riding: null, hail: -1, restock: 0, over: false, stars: 0, spansCrossed: 0,
    stops: TAXI_STOPS.map((stop, index) => ({...stop, index, rider: null, served: 0})),
    traffic: createTraffic(rng),
  };
  // Three stands open the shift, spread over the town so the cab has to cross it.
  const spread = [0, Math.floor(state.stops.length / 3), Math.floor((state.stops.length * 2) / 3)];
  for (const index of spread) if (!state.stops[index].rider) seatRider(state.stops[index], state, rng);
  state.hail = nearestWaiting(state);
  return state;
}

export function resetTaxiState(state, {seed = state.seed} = {}) {
  return Object.assign(state, createTaxiState({seed}));
}

export function nearestWaiting(state) {
  let best = -1, bestCost = Number.POSITIVE_INFINITY;
  for (const stand of state.stops) {
    if (!stand.rider) continue;
    const cost = Math.hypot(stand.x - state.car.x, stand.z - state.car.z);
    if (cost < bestCost) { bestCost = cost; best = stand.index; }
  }
  return best;
}

export function atStand(state, stand, radius) {
  if (stand < 0 || stand >= state.stops.length) return false;
  const target = state.stops[stand];
  const still = Math.abs(state.car.speed) <= PARK_SPEED;
  return Math.hypot(target.x - state.car.x, target.z - state.car.z) <= radius && still;
}

export function pickUpRider(state) {
  const stand = state.stops[state.hail];
  if (!stand?.rider) return null;
  const rider = stand.rider;
  stand.rider = null;
  state.riding = {
    name: rider.name, line: rider.line, from: stand.index, to: rider.to,
    startedAt: state.time, blocks: blocksBetween(stand, state.stops[rider.to]), usedViaduct: false,
  };
  state.hail = rider.to;
  return rider;
}

export function completeFare(state) {
  const trip = state.riding;
  if (!trip) return null;
  const fare = fareFor(trip, {elapsed: state.time});
  const stand = state.stops[trip.from];
  stand.served++;
  state.petals += fare.total;
  state.candle = Math.min(CANDLE_MAX, state.candle + CANDLE_PER_FARE);
  state.fares.push({
    from: trip.from, to: trip.to, fromName: stand.short, toName: state.stops[trip.to].short,
    name: trip.name, seconds: state.time - trip.startedAt, statement: fareStatement(fare), ...fare,
  });
  state.riding = null;
  state.hail = nearestWaiting(state);
  return fare;
}

/**
 * Advance the whole shift by one frame. Returns the events the page reacts to —
 * `pickup`, `fare`, `bump`, `lost`, `over` — so the presentation layer stays a shell.
 */
export function advanceTaxi(state, {throttle = 0, brake = false, steer = 0, handbrake = false} = {}, dt = 0.016) {
  const events = [];
  if (state.over) return events;
  const step = Math.max(0, Math.min(0.05, dt));
  state.time += step;
  state.candle = Math.max(0, state.candle - step);

  stepTaxiCar(state.car, {throttle, brake, steer, handbrake}, step);
  const wallImpact = resolveBlockCollision(state.car);
  if (wallImpact > 0.6) events.push({type: 'scrape', speed: wallImpact});

  const atTheKerb = Math.abs(state.car.speed) < 1.2;
  stepTraffic(state.traffic, step, state.time, {obstacle: atTheKerb ? state.car : null});
  const hits = state.time > (state.bumpLock ?? 0) ? bumpsWithTraffic(state.car, state.traffic) : [];
  if (hits.length) {
    const other = state.traffic[hits[0]];
    // A taxi that has stopped in the road is the town's business, not the player's: the
    // fleet is braked around it (see `stepTraffic`) and only a cab that was actually
    // moving pays the rally's collision penalty. A stopped cab is never shoved.
    if (atTheKerb) {
      other.speed = Math.min(3.2, other.speed + 0.8);
      other.u = clamp(other.u + 1.4, 0, 23.9);
      placeTraffic(other);
      state.bumpLock = state.time + 1;
    } else {
      const bump = applyTaxiBump(state.car, other);
      state.candle = Math.max(0, state.candle - bump.penalty);
      state.hits++;
      state.bumpLock = state.time + 0.7;
      // Push the town car on its way too, so a bump never leaves two cars welded together.
      other.speed = Math.min(5.4, other.speed + 1.4);
      other.u = clamp(other.u + 1.6, 0, 23.9);
      placeTraffic(other);
      events.push({type: 'bump', penalty: bump.penalty, lost: bump.lost});
    }
  }

  if (state.riding && isOnViaduct(state.car.x, state.car.z) && !state.riding.usedViaduct) {
    state.riding.usedViaduct = true;
    state.spansCrossed = Math.max(state.spansCrossed, spanAt(state.car.x).index + 1);
  }

  if (!state.riding) {
    if (state.hail >= 0 && atStand(state, state.hail, PICKUP_RADIUS)) {
      const rider = pickUpRider(state);
      if (rider) events.push({type: 'pickup', name: rider.name, to: state.stops[rider.to].short, toIndex: rider.to});
    } else if (state.hail < 0 || !state.stops[state.hail]?.rider) {
      state.hail = nearestWaiting(state);
    }
  } else if (atStand(state, state.hail, DROP_RADIUS)) {
    const destination = state.hail;
    const fare = completeFare(state);
    if (fare) events.push({type: 'fare', total: fare.total, statement: fareStatement(fare), stand: destination, blocks: fare.blocks, bridge: fare.bridge});
  }

  // Waiting passengers do not wait for ever.
  for (const stand of state.stops) {
    if (!stand.rider) continue;
    if (state.time - stand.rider.since < PATIENCE_SECONDS) continue;
    if (state.hail === stand.index && state.riding) continue;
    const name = stand.rider.name;
    stand.rider = null;
    state.lost++;
    if (state.hail === stand.index) state.hail = nearestWaiting(state);
    events.push({type: 'lost', name, stand: stand.short});
  }
  const waiting = state.stops.filter(stand => stand.rider).length;
  if (waiting < MAX_WAITING) {
    state.restock += step;
    if (state.restock >= RESTOCK_SECONDS) { state.restock = 0; createStandQueue(state, taxiRng(state.seed + state.spawned * 37)); }
  } else state.restock = 0;

  if (state.candle <= 0) {
    state.over = true;
    state.stars = shiftStars(state);
    events.push({type: 'over', stars: state.stars, petals: state.petals});
  }
  return events;
}

export function shiftStars(state) {
  const done = state.fares.length;
  let stars = 0;
  for (const threshold of STAR_THRESHOLDS) if (done >= threshold) stars++;
  return stars;
}

export function shiftSummary(state) {
  const seconds = state.fares.map(fare => fare.seconds);
  return {
    petals: state.petals, fares: state.fares.length, lost: state.lost, hits: state.hits,
    stars: shiftStars(state), seconds: state.time,
    bestFare: state.fares.reduce((best, fare) => (fare.total > (best?.total ?? 0) ? fare : best), null),
    averageSeconds: seconds.length ? seconds.reduce((a, b) => a + b, 0) / seconds.length : 0,
    viaduct: state.fares.filter(fare => fare.bridge > 0).length,
  };
}

/** How far the cab has to go, and in which direction, for the arrow on the HUD. */
export function bearingToStand(state) {
  const index = state.hail;
  if (index < 0 || index >= state.stops.length) return null;
  const stand = state.stops[index];
  const dx = stand.x - state.car.x, dz = stand.z - state.car.z;
  const distance = Math.hypot(dx, dz);
  const heading = state.car.yaw;
  const fx = -Math.sin(heading), fz = -Math.cos(heading);
  const right = {x: -fz, z: fx};
  return {
    distance,
    ahead: (dx * fx + dz * fz) / (distance || 1),
    side: (dx * right.x + dz * right.z) / (distance || 1),
    name: stand.short,
    riding: !!state.riding,
  };
}
