/**
 * Calle Taxi · core tests
 * =======================
 *
 * The geometry the cab drives on, the driving, the traffic and the fare meter are the
 * parts that can be wrong quietly, so they are tested as pure numbers: no WebGL, no
 * canvas, no timers, no jsdom. The last tests read the page's source to hold the
 * integration contracts — the entry hook, the instancing policy, the HUD ids, and the
 * rule that this mode borrows from the rally and the town instead of copying either.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

import {
  AVENUES_X, BLOCK, DECK_RISE, KERB_INSET, LANE_OFFSET, MATH_UNIT, ROAD_HALF, STREETS_Z, TAXI_BLOCKS,
  TAXI_LANES, TAXI_SOLIDS, TAXI_STOPS, TAXI_STOP_COUNT, TAXI_TOWN, TOWN_BOUNDS, TOWN_ORIGIN,
  TOWN_Y, VIADUCT_PIERS, VIADUCT_X0, VIADUCT_X1, VIADUCT_Z, blocksBetween, groundHeightAt,
  isOnStreet, isOnViaduct, mathXAt, nearestIntersection, nextLaneAfter, offStreetDistance,
  signalCycleAt, spanAt, viaductRise,
} from '../src/taxi/town-data.mjs';
import {
  CANDLE_MAX, CANDLE_PER_FARE, CANDLE_START, DROP_RADIUS, FARE_BASE, FARE_PER_BLOCK, MAX_WAITING,
  PAR_OFFSET_SECONDS, PARK_SPEED, PATIENCE_SECONDS, PICKUP_RADIUS, RESTOCK_SECONDS, SECONDS_PER_BLOCK,
  SIGNAL_CYCLE, SPEED_BONUS_MAX, STAR_THRESHOLDS, TAXI_LIMITS, TAXI_RIDERS, TRAFFIC_LIMITS, VIADUCT_BONUS,
  advanceTaxi, applyTaxiBump, atStand, bearingToStand, completeFare, createStandQueue, createTaxiCar,
  createTaxiState, createTraffic, fareFor, fareStatement, laneAxis, laneRemaining, nearestWaiting,
  pickUpRider, resolveBlockCollision, resetTaxiState, shiftStars, shiftSummary, signalState,
  stepTaxiCar, stepTraffic, taxiRng, viaductBonusAt,
} from '../src/taxi/model.mjs';
import {COLLISION_TIME_PENALTY} from '../src/mathsrally/model.mjs';
import {SPAN_TARGETS, TOTAL_SPAN} from '../src/maths3d/path.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';

const root = resolve(import.meta.dirname, '..');
const source = file => readFileSync(resolve(root, file), 'utf8');
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const COAST = {throttle: 0, brake: false, steer: 0, handbrake: false};

function run(state, input, seconds, dt = 0.02) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / dt); i++) events.push(...advanceTaxi(state, input, dt));
  return events;
}

/**
 * Steer the cab at a stand using the model's own numbers — the heading maths the HUD
 * arrow uses and the same braking distance the cab has. The full-loop test drives rather
 * than teleports, so it fails if the driving itself is broken.
 */
/** The next corner to aim at: streets are straight, so a cab steers block by block. */
function legAim(car, stand) {
  if (Math.abs(car.x - stand.cornerX) < ROAD_HALF * 0.7) return {x: stand.cornerX, z: stand.cornerZ};
  const row = STREETS_Z.reduce((best, z) => (Math.abs(z - car.z) < Math.abs(best - car.z) ? z : best), STREETS_Z[0]);
  return {x: stand.cornerX, z: row};
}

function driveUntil(state, targetIndex, done, {timeout = 140, dt = 0.02} = {}) {
  const events = [];
  const steps = Math.ceil(timeout / dt);
  for (let i = 0; i < steps; i++) {
    const target = state.stops[targetIndex];
    if (target?.rider) target.rider.since = state.time; // this test is about driving, not patience
    state.candle = CANDLE_MAX;                            // and not about the clock running out
    const car = state.car;
    const aim = legAim(car, target);
    const dx = aim.x - car.x, dz = aim.z - car.z;
    const distance = Math.hypot(dx, dz);
    const kerb = Math.hypot(target.x - car.x, target.z - car.z);
    let error = Math.atan2(-dx, -dz) - car.yaw;
    error = Math.atan2(Math.sin(error), Math.cos(error));
    // The cab's own convention: forward is (-sin yaw, -cos yaw) and steering turns it
    // the other way round, so a positive error needs a negative steer.
    const steer = clamp(-error * 1.8, -1, 1);
    const braking = (car.speed * car.speed) / (2 * TAXI_LIMITS.brakePower) + 0.9;
    const stopping = kerb < (state.riding ? DROP_RADIUS - 0.4 : PICKUP_RADIUS - 0.4) || distance < braking;
    const input = stopping
      ? {throttle: 0, brake: kerb > 1.6, steer: steer * 0.35, handbrake: false}
      : {throttle: 1, brake: false, steer, handbrake: false};
    events.push(...advanceTaxi(state, input, dt));
    if (done(events, state)) return events;
  }
  return events;
}

// ── the town the cab drives on ────────────────────────────────────────────────

test('the taxi town is derived from the town’s own places, not a second invented map', () => {
  assert.equal(TOWN_ORIGIN.x, 72);
  assert.equal(TOWN_ORIGIN.z, -128);
  assert.equal(TOWN_Y, 82);
  assert.equal(BLOCK, 18);
  // Stand ids are shared landmarks, so the page labels them with the town's own names and
  // nobody has to keep two lists in step.
  const ids = new Set(afterlifePlaces.map(place => place.id));
  for (const stand of TAXI_STOPS) {
    assert.ok(ids.has(stand.id), `${stand.id} must exist in afterlife-places`);
    assert.ok(stand.name.length > 3, 'a stand is named for its place');
  }
  assert.equal(TAXI_STOP_COUNT, TAXI_STOPS.length);
  assert.ok(TAXI_STOP_COUNT >= 8 && TAXI_STOP_COUNT <= 14, 'a shift needs stands, not a hundred');
  // Two-way pairs on the centre lines the town survey gives us.
  assert.deepEqual([...AVENUES_X], [-54, -36, -18, 0, 18, 36, 54]);
  assert.deepEqual([...STREETS_Z], [-36, -18, 0, 18, 36]);
  assert.deepEqual(TOWN_BOUNDS, {x0: -54, x1: 54, z0: -36, z1: 36});
  // No two stands queue at the same corner, and each one is on the grid.
  const corners = new Set(TAXI_STOPS.map(stand => `${stand.ix}:${stand.iz}`));
  assert.equal(corners.size, TAXI_STOPS.length);
  for (const stand of TAXI_STOPS) {
    assert.ok(Math.abs(Math.abs(stand.x - stand.cornerX) - KERB_INSET) < 1e-9);
    assert.ok(KERB_INSET + 1.35 < ROAD_HALF, 'a cab stopped in the ring is never inside a wall');
    assert.equal(stand.x, AVENUES_X[stand.ix] + (stand.ix === 0 ? KERB_INSET : -KERB_INSET));
    assert.equal(stand.z, STREETS_Z[stand.iz]);
  }
  assert.equal(TAXI_TOWN.stops, TAXI_STOP_COUNT);
  assert.equal(TAXI_TOWN.spans, SPAN_TARGETS.length);
  assert.equal(TAXI_TOWN.lanes, TAXI_LANES.length);
});

test('a stand sits on the kerb beside its lane, not in the junction', () => {
  for (const stand of TAXI_STOPS) {
    const inset = Math.abs(stand.x - stand.cornerX);
    assert.ok(inset > 0.5, `${stand.id}: the cab pulls in from the nearside lane`);
    assert.ok(inset < ROAD_HALF, `${stand.id}: a stand belongs to its own street`);
    assert.equal(stand.z, stand.cornerZ, 'the stand stays on its street');
    assert.equal(isOnStreet(stand.x, stand.z), true, 'a stand is on a street by definition');
  }
  assert.ok(TAXI_STOPS.some(stand => stand.onViaduct), 'at least one stand is on the avenue');
});

test('the avenue is the maths bridge: same six spans, same metres, rise from the equations', () => {
  assert.equal(VIADUCT_Z, STREETS_Z[STREETS_Z.length - 1]);
  assert.equal(MATH_UNIT, (VIADUCT_X1 - VIADUCT_X0) / TOTAL_SPAN);
  assert.equal(MATH_UNIT, 4.5, 'one block is exactly one task-sheet unit');
  assert.equal(mathXAt(VIADUCT_X0), 0);
  assert.equal(mathXAt(VIADUCT_X1), TOTAL_SPAN);
  // Both abutments land flush with the plaza, and the deck is never below it.
  assert.equal(viaductRise(VIADUCT_X0), 0);
  assert.equal(viaductRise(VIADUCT_X1), 0);
  let highest = 0;
  for (let x = VIADUCT_X0; x <= VIADUCT_X1; x += 0.25) {
    const rise = viaductRise(x);
    assert.ok(rise >= 0, 'the deck never dips under the old riverbed');
    highest = Math.max(highest, rise);
  }
  assert.ok(highest > 1 && highest < DECK_RISE * 4.2, `the avenue lifts ${highest.toFixed(2)} m at most`);
  // The plaque under the cab reads the span it is standing on, equation and all.
  for (const [x, expected] of [[-40, 0], [-22, 1], [-4, 2], [20, 4], [50, 5]]) {
    const span = spanAt(x);
    assert.equal(span.index, expected, `town x ${x} sits on the span the sheet numbers ${expected + 1}`);
    assert.equal(span.id, SPAN_TARGETS[expected].id);
    assert.equal(span.shape, SPAN_TARGETS[expected].shape);
    assert.equal(span.equation, SPAN_TARGETS[expected].equation);
    assert.equal(span.rise, viaductRise(x));
  }
  assert.equal(isOnViaduct(30, 18), false, 'a crossing street is not the deck');
  assert.equal(isOnViaduct(60, VIADUCT_Z), false, 'beyond the last abutment there is no deck');
  assert.equal(isOnViaduct(-22, VIADUCT_Z), true);
  assert.ok(groundHeightAt(-22, VIADUCT_Z) > 0, 'the cab rides the deck, not the river');
  for (const [x, z] of [[0, 0], [18, -18], [-54, 30], [40, -36]]) {
    assert.equal(groundHeightAt(x, z), 0, 'everywhere else the town is one flat plaza');
  }
  // The piers stand where the sheet says, and carry the deck off the riverbed.
  assert.equal(VIADUCT_PIERS.length, SPAN_TARGETS.length + 1);
  for (const pier of VIADUCT_PIERS) {
    assert.ok(pier.x >= VIADUCT_X0 - 1e-9 && pier.x <= VIADUCT_X1 + 1e-9, 'a pier cannot lean out over the plaza');
    assert.equal(pier.height, viaductRise(pier.x));
  }
});

test('the deck is only drivable on the avenue it belongs to', () => {
  // Blocks in the river row are water, not a shortcut: no lane and no altitude.
  const river = TAXI_BLOCKS.filter(block => block.kind === 'river');
  assert.ok(river.length > 0);
  for (const block of river) {
    assert.equal(isOnViaduct(block.cx, block.cz), false);
    assert.equal(groundHeightAt(block.cx, block.cz), 0);
    assert.equal(TAXI_LANES.some(lane => lane.az === block.cz && lane.ax === lane.bx), false,
      'town traffic is never sent along the deck row');
  }
  // The plaza is open ground in the middle of town, and never a building lot.
  const plaza = TAXI_BLOCKS.find(block => block.kind === 'plaza');
  assert.ok(plaza);
  assert.equal(TAXI_SOLIDS.some(solid => solid.x0 === plaza.x0 && solid.z0 === plaza.z0), false);
  assert.equal(isOnStreet(plaza.cx, plaza.cz), true, 'the square is driveable');
  assert.ok(TAXI_SOLIDS.length === TAXI_BLOCKS.filter(block => block.kind === 'block').length);
});

test('blocks, streets and lanes agree about where a car may be', () => {
  assert.equal(blocksBetween({ix: 1, iz: 1}, {ix: 5, iz: 1}), 4);
  assert.equal(blocksBetween({ix: 5, iz: 4}, {ix: 1, iz: 1}), 7);
  assert.equal(blocksBetween({ix: 3, iz: 2}, {ix: 3, iz: 2}), 0);
  for (const avenue of AVENUES_X) for (const street of STREETS_Z) {
    assert.equal(isOnStreet(avenue, street), true, 'every intersection is street');
    assert.equal(offStreetDistance(avenue, street), 0);
    assert.deepEqual(nearestIntersection(avenue, street), {ix: AVENUES_X.indexOf(avenue), iz: STREETS_Z.indexOf(street)});
  }
  const lot = TAXI_SOLIDS[0];
  assert.equal(isOnStreet(lot.cx, lot.cz), false, 'the middle of a lot is a building');
  assert.ok(offStreetDistance(lot.cx, lot.cz) > 2);
  // Lanes: a directed pair per block of street, one block long, right-hand offset.
  const deckRow = STREETS_Z.indexOf(VIADUCT_Z);
  const eastWest = (STREETS_Z.length - 1) * (AVENUES_X.length - 1) * 2;
  const northSouth = AVENUES_X.length * (deckRow - 1) * 2;
  assert.equal(TAXI_LANES.length, eastWest + northSouth, 'every street gets a two-way pair, the deck gets none');
  const byRoad = new Map();
  for (const lane of TAXI_LANES) {
    assert.equal(lane.len, BLOCK, 'a lane is exactly one block');
    assert.equal(Math.hypot(lane.dx, lane.dz), 1, 'the direction is a unit vector');
    assert.equal(Math.hypot(lane.ox, lane.oz), LANE_OFFSET, 'the lane keeps its kerb offset');
    // Right of the heading, in (x, z): forward (fx, fz) has right (-fz, fx).
    assert.equal(lane.ox, -lane.dz * LANE_OFFSET);
    assert.equal(lane.oz, lane.dx * LANE_OFFSET);
    assert.ok(Math.abs(lane.yaw - Math.atan2(-lane.dx, -lane.dz)) < 1e-9);
    assert.equal(laneAxis(lane), lane.dx === 0 ? 'ns' : 'ew');
    assert.ok(lane.bar > 0 && lane.bar < 24, 'the stop line is inside the lane');
    assert.equal(isOnStreet(lane.ax + lane.ox, lane.az + lane.oz), true, 'a lane is on a street');
    assert.equal(isOnViaduct(lane.ax, lane.az) || isOnViaduct(lane.bx, lane.bz), false, 'the deck carries no traffic lanes');
    const key = `${lane.ax}:${lane.az}:${lane.bx}:${lane.bz}`;
    byRoad.set(key, lane);
  }
  for (const lane of TAXI_LANES) {
    const back = byRoad.get(`${lane.bx}:${lane.bz}:${lane.ax}:${lane.az}`);
    assert.ok(back, 'every block of street is a two-way pair');
  }
  // Adjacent intersections share a phase, so a green wave exists at block-pair scale.
  assert.equal(signalCycleAt(0, 2), signalCycleAt(1, 2));
  assert.notEqual(signalCycleAt(0, 2), signalCycleAt(2, 2));
  assert.notEqual(signalCycleAt(0, 2), signalCycleAt(0, 4));
  // And a lane hands over to a real continuation.
  for (const lane of TAXI_LANES.slice(0, 24)) {
    const next = nextLaneAfter(lane);
    if (!next) continue;
    assert.equal(next.ax, lane.bx);
    assert.equal(next.az, lane.bz);
  }
});

// ── the cab ───────────────────────────────────────────────────────────────────

test('the cab accelerates, corners, stops and reverses inside its own limits', () => {
  const car = createTaxiCar();
  assert.equal(car.speed, 0);
  assert.equal(car.y, groundHeightAt(car.x, car.z), 'the cab starts on the ground');
  assert.equal(car.offRoad, false, 'and on a street');
  const dt = 1 / 60;
  for (let i = 0; i < 240; i++) stepTaxiCar(car, {throttle: 1, brake: false, steer: 0, handbrake: false}, dt);
  assert.ok(car.speed > 7, `after 4 s of gas the cab should be quick, was ${car.speed.toFixed(2)}`);
  assert.ok(car.speed <= TAXI_LIMITS.topSpeed + 1e-6, 'the limiter holds');
  let stopped = -1;
  for (let i = 0; i < 120 && stopped < 0; i++) {
    stepTaxiCar(car, {throttle: 0, brake: true, steer: 0, handbrake: false}, dt);
    if (Math.abs(car.speed) < 0.05) stopped = i;
  }
  assert.ok(stopped >= 0 && stopped < 70, `the brakes stop it in well under a second (${(stopped * dt).toFixed(2)} s)`);
  for (let i = 0; i < 120; i++) stepTaxiCar(car, {throttle: 0, brake: true, steer: 0, handbrake: false}, dt);
  assert.ok(car.speed < 0, 'holding the brake past a standstill reverses, like the rally car');
  assert.ok(car.speed >= -TAXI_LIMITS.reverseSpeed - 1e-6, 'and the reverse limit holds too');
  // Steering authority fades with speed, so a fast corner cannot spin the cab around.
  const slow = createTaxiCar(); slow.speed = 1;
  const fast = createTaxiCar(); fast.speed = TAXI_LIMITS.topSpeed;
  for (const probe of [slow, fast]) stepTaxiCar(probe, {throttle: 0, brake: false, steer: 1, handbrake: false}, dt);
  assert.ok(Math.abs(slow.yaw) > Math.abs(fast.yaw), 'a parked cab must not pirouette');
  // The handbrake breaks grip — the slide is what the tight corners are there for.
  const gripped = createTaxiCar(); gripped.speed = 6;
  const slid = createTaxiCar(); slid.speed = 6;
  assert.ok(TAXI_LIMITS.slideDamp < 3.8, 'the handbrake must loosen the rear end');
  for (let i = 0; i < 30; i++) {
    stepTaxiCar(gripped, {throttle: 0, brake: false, steer: 0.8, handbrake: false}, dt);
    stepTaxiCar(slid, {throttle: 0, brake: false, steer: 0.8, handbrake: true}, dt);
  }
  // What matters is the slip *angle*: the tail steps out, so the cab points somewhere
  // other than where it is going. Same steering, same time — the handbrake changes it.
  const slipOf = car => Math.abs(car.lateralSpeed) / Math.max(0.2, Math.abs(car.speed));
  assert.ok(slipOf(slid) > slipOf(gripped), 'a handbrake corner must slide more than a gripped one');
  assert.ok(Math.abs(slid.speed) < Math.abs(gripped.speed), 'and it scrubs speed');
  // Off the street it is slower and draggier, so a shortcut across the square has a price.
  const dirt = createTaxiCar();
  dirt.offRoad = true;
  dirt.speed = 6;
  stepTaxiCar(dirt, COAST, 0.5);
  assert.ok(dirt.speed < 6, 'grass slows the cab down');
  // The town keeps the cab inside itself.
  const runaway = createTaxiCar();
  runaway.yaw = -Math.PI / 2;
  for (let i = 0; i < 6000; i++) stepTaxiCar(runaway, {throttle: 1, brake: false, steer: 0, handbrake: false}, dt);
  assert.ok(Math.abs(runaway.x) <= TOWN_BOUNDS.x1 + 6 + 1e-6, 'the cab cannot leave town');
  assert.ok(Math.abs(runaway.z) <= TOWN_BOUNDS.z1 + 6 + 1e-6);
  assert.ok(Number.isFinite(runaway.y) && Math.abs(runaway.y) < 10, 'and it stays on the ground');
});

test('the cab is pushed out of the town it hits, and the bump is survivable', () => {
  const car = createTaxiCar();
  const solid = TAXI_SOLIDS[0];
  car.x = solid.x0 - 1.35 + 0.4; car.z = solid.cz; car.yaw = -Math.PI / 2; car.speed = 6;
  const impact = resolveBlockCollision(car);
  assert.ok(impact > 0, 'a head-on hit reports an impact for the HUD');
  assert.ok(Math.abs(car.speed) < 6 * 0.5, 'a bump eats most of the speed');
  const inset = 1.35;
  const onFace = Math.abs(car.x - (solid.x0 - inset)) < 1e-9 || Math.abs(car.x - (solid.x1 + inset)) < 1e-9
    || Math.abs(car.z - (solid.z0 - inset)) < 1e-9 || Math.abs(car.z - (solid.z1 + inset)) < 1e-9;
  assert.ok(onFace, 'the cab is set back against a face, not left inside the lot');
  for (let i = 0; i < 600; i++) stepTaxiCar(car, {throttle: 1, brake: false, steer: 0, handbrake: false}, 1 / 60);
  assert.ok(Number.isFinite(car.x) && Number.isFinite(car.z), 'and it never ends up inside a building');
  // applyTaxiBump trades paint with a town car: speed lost, time penalised, a steering kick.
  const other = {x: car.x + 1.2, z: car.z};
  car.speed = 7;
  const before = Math.abs(car.speed);
  const bump = applyTaxiBump(car, other);
  assert.equal(bump.penalty, COLLISION_TIME_PENALTY, 'the same penalty the rally charges');
  assert.ok(bump.lost > 0 && bump.lost <= before, 'the meter reports what a bump cost');
});

const dt = 1 / 60;

// ── signals and traffic ───────────────────────────────────────────────────────

test('the lights change on a cycle and hold town cars at the kerb line', () => {
  const states = new Set();
  for (let i = 0; i < 60; i++) {
    states.add(signalState('ns', 0, 0, i * 0.5));
    states.add(signalState('ew', 0, 0, i * 0.5));
  }
  assert.deepEqual([...states].sort(), ['clear', 'green', 'red'], 'an intersection sees all three');
  for (let time = 0; time < SIGNAL_CYCLE * 4; time += 0.05) {
    const ns = signalState('ns', 2, 2, time), ew = signalState('ew', 2, 2, time);
    assert.ok(!(ns === 'green' && ew === 'green'), 'both axes are never green at once');
    if (ns === 'clear') assert.equal(ew, 'clear', 'the all-red gap belongs to both axes');
  }
  // The stop line is at the far kerb, so a waiting car sits outside the junction.
  const lane = TAXI_LANES[0];
  assert.ok(laneRemaining(lane, 0) > laneRemaining(lane, lane.bar));
  assert.ok(Math.abs(laneRemaining(lane, lane.bar)) < 1e-9);
  assert.ok(laneRemaining(lane, lane.bar - 1) > 0.5, 'and a car waiting is a car length back');
});

test('the fleet drives the rally model, waits for its light and stays in its lane', () => {
  const cars = createTraffic(taxiRng(1234), TRAFFIC_LIMITS.count);
  assert.equal(cars.length, 12);
  let stopped = 0, moving = 0, held = 0;
  for (let i = 0; i < 2400; i++) {
    stepTraffic(cars, 0.02, i * 0.02);
    for (const car of cars) {
      const lane = TAXI_LANES[car.lane];
      assert.ok(car.u >= -0.5 && car.u <= 24, 'a town car never leaves its lane');
      assert.ok(Math.abs(car.lateral) < 1, 'nobody mounts the kerb');
      assert.ok(Number.isFinite(car.x) && Number.isFinite(car.z), 'and the pose stays a number');
      const light = signalState(laneAxis(lane), lane.jx, lane.jz, i * 0.02);
      if (light === 'red') assert.ok(car.u <= lane.bar + 1e-6, 'a red holds the fleet behind the kerb line');
      if (car.speed < 0.05) stopped++; else moving++;
      if (light === 'red' && laneRemaining(lane, car.u) < 5.4) held++;
    }
  }
  assert.ok(stopped > 200 && moving > 200, `the fleet must both wait and go (${stopped}/${moving})`);
  assert.ok(held > 0, 'some cars must be caught by a red');
  assert.ok(cars.some(car => car.stops > 1), 'and a car must stop more than once in a shift');
});

// ── the fare meter ────────────────────────────────────────────────────────────

test('the fare is written-out arithmetic, and the bridge bonus is part of it', () => {
  const fast = fareFor({blocks: 4, usedViaduct: true, startedAt: 0}, {elapsed: 6});
  assert.equal(fast.base, FARE_BASE);
  assert.equal(fast.distance, FARE_PER_BLOCK * 4);
  assert.equal(fast.bridge, VIADUCT_BONUS);
  assert.equal(fast.par, 4 * SECONDS_PER_BLOCK + PAR_OFFSET_SECONDS);
  assert.ok(fast.speed > 0 && fast.speed <= SPEED_BONUS_MAX, 'a quick trip earns the speed bonus, capped');
  assert.equal(fast.total, fast.base + fast.distance + fast.bridge + fast.speed);
  assert.equal(fareStatement(fast), `${FARE_BASE} + ${FARE_PER_BLOCK} × 4 bloques + ${VIADUCT_BONUS} puente + ${fast.speed} pronto = ${fast.total} pétalos`);
  // A slow trip with no bridge: base and distance only, and no dangling plus signs.
  const slow = fareFor({blocks: 2, usedViaduct: false, startedAt: 0}, {elapsed: 900});
  assert.equal(slow.speed, 0);
  assert.equal(slow.bridge, 0);
  assert.equal(slow.total, FARE_BASE + FARE_PER_BLOCK * 2);
  assert.equal(fareStatement(slow), `${FARE_BASE} + ${FARE_PER_BLOCK} × 2 bloques = ${slow.total} pétalos`);
  // A one-block errand still pays, so nothing is a free ride.
  assert.equal(fareFor({blocks: 0, usedViaduct: false, startedAt: 0}, {}).distance, FARE_PER_BLOCK);
  // The bridge bonus reads the deck, and only the deck.
  assert.ok(viaductBonusAt(-22, VIADUCT_Z) > 0, 'the avenue pays the bridge bonus');
  assert.equal(viaductBonusAt(-22, VIADUCT_Z - 12), 0);
  assert.equal(viaductBonusAt(60, VIADUCT_Z), 0, 'outside the town there is no bridge');
});

test('a shift is seeded, so the same seed drives the same town', () => {
  const shift = seed => {
    const state = createTaxiState({seed});
    for (let i = 0; i < 900; i++) advanceTaxi(state, {throttle: 1, brake: false, steer: 0.06, handbrake: false}, 0.02);
    return state;
  };
  const a = shift(31337), b = shift(31337);
  assert.equal(a.petals, b.petals);
  assert.equal(a.candle.toFixed(6), b.candle.toFixed(6));
  assert.equal(a.car.x.toFixed(6), b.car.x.toFixed(6));
  assert.equal(a.lost, b.lost);
  assert.deepEqual(a.traffic.map(car => [car.x.toFixed(6), car.z.toFixed(6)]), b.traffic.map(car => [car.x.toFixed(6), car.z.toFixed(6)]));
  const other = shift(31338);
  assert.notDeepEqual(other.traffic.map(car => car.u), a.traffic.map(car => car.u), 'a different seed must be a different town');
});

test('a fresh shift has waiting passengers, town traffic and a burning candle', () => {
  const state = createTaxiState({seed: 4242});
  assert.equal(state.petals, 0);
  assert.equal(state.fares.length, 0);
  assert.equal(state.over, false);
  assert.equal(state.candle, CANDLE_START);
  assert.equal(state.time, 0);
  assert.equal(state.stops.length, TAXI_STOP_COUNT);
  assert.equal(state.stops.filter(stand => stand.rider).length, MAX_WAITING);
  assert.ok(state.hail >= 0, 'the first hail is the nearest stand with someone waiting');
  assert.ok(state.stops[state.hail].rider, 'and that stand really has a passenger');
  assert.equal(state.traffic.length, TRAFFIC_LIMITS.count);
  for (const stand of state.stops) {
    if (!stand.rider) continue;
    assert.notEqual(stand.rider.to, stand.index, 'nobody is taken to where they already are');
    assert.ok(blocksBetween(stand, state.stops[stand.rider.to]) >= 2, 'a fare is worth crossing town for');
    assert.ok(TAXI_RIDERS.some(rider => rider.name === stand.rider.name), 'passengers are townspeople');
  }
});

test('the whole loop: hail, ride, deliver — by driving, with the meter doing the sum', () => {
  const state = createTaxiState({seed: 2026});
  const pickupEvents = driveUntil(state, state.hail, (_events, current) => current.riding !== null);
  assert.ok(pickupEvents.some(event => event.type === 'pickup'), 'a cab driven to the ring takes the passenger');
  const trip = state.riding;
  assert.ok(trip, 'the trip is live');
  assert.equal(state.hail, trip.to, 'the arrow now points at the drop-off');
  const delivered = driveUntil(state, trip.to, events => events.some(event => event.type === 'fare'));
  const fare = delivered.find(event => event.type === 'fare');
  assert.ok(fare, 'a cab driven to the destination ring completes the fare');
  assert.equal(state.riding, null, 'and the passenger gets out');
  assert.equal(state.fares.length, 1);
  const ledger = state.fares[0];
  assert.equal(ledger.total, FARE_BASE + ledger.distance + ledger.bridge + ledger.speed);
  assert.equal(state.petals, ledger.total);
  assert.equal(ledger.fromName, state.stops[trip.from].short);
  assert.equal(ledger.toName, state.stops[trip.to].short);
  assert.match(ledger.statement, new RegExp(`^${FARE_BASE} \\+ ${FARE_PER_BLOCK} × \\d+ bloques`));
  assert.ok(ledger.seconds > 0, 'the meter timed the ride');
  assert.ok(ledger.seconds < ledger.par + ledger.speed + 1, 'and it was quick enough to earn something');
  const bearing = bearingToStand(state);
  assert.ok(bearing === null || (Number.isFinite(bearing.distance) && bearing.distance > 0), 'the arrow has somewhere to point next');
});

test('pickup and drop-off need a stopped cab inside the ring, and nothing else', () => {
  const state = createTaxiState({seed: 40});
  state.stops.forEach(stand => { stand.rider = null; });
  const open1 = state.stops.find(stand => !stand.onViaduct && !stand.rider);
  const open2 = state.stops.find(stand => !stand.onViaduct && stand !== open1 && blocksBetween(open1, stand) >= 3);
  const from = open1, to = open2;
  assert.ok(from && to, 'the town has two kerbs away from the deck');
  from.rider = {name: 'Test Rider', line: 'test', to: to.index, since: state.time};
  state.hail = from.index;
  state.car.x = from.cornerX; state.car.z = from.cornerZ - 7;
  state.candle = CANDLE_MAX;
  // Right place, too quick: nobody boards.
  Object.assign(state.car, {x: from.x, z: from.z, speed: PARK_SPEED + 0.6, lateral: 0, lateralSpeed: 0, yaw: Math.PI});
  assert.equal(atStand(state, state.hail, PICKUP_RADIUS), false, 'the ring is gated on the cab being stopped');
  run(state, COAST, 0.04);
  assert.equal(state.riding, null, 'a cab flying past does not board anyone');
  assert.ok(from.rider, 'and the passenger is still waiting');
  // Right place, stopped: pickup, and the destination becomes the hail.
  state.car.speed = 0.4;
  assert.equal(atStand(state, state.hail, PICKUP_RADIUS), true);
  const boarding = run(state, COAST, 0.06);
  assert.ok(boarding.some(event => event.type === 'pickup'), 'stopping in the ring boards the passenger');
  assert.equal(state.riding.name, 'Test Rider');
  assert.equal(from.rider, null, 'the stand empties when the cab arrives');
  assert.equal(state.hail, to.index);
  assert.equal(state.riding.blocks, blocksBetween(from, to));
  assert.equal(state.riding.usedViaduct, false, 'the trip starts with no bridge bonus');
  // Crossing the deck on the way is what buys the bridge bonus.
  Object.assign(state.car, {x: -22, z: VIADUCT_Z, speed: 0.4});
  run(state, COAST, 0.06);
  assert.equal(state.riding.usedViaduct, true, 'driving the avenue flags the trip');
  assert.ok(state.spansCrossed >= 1, 'and the shift counts the spans it crossed');
  // Deliver: the fare pays, the candle gets longer, the ledger records the rider.
  Object.assign(state.car, {x: to.x, z: to.z, speed: 0.4});
  state.candle = 30;
  const paid = run(state, COAST, 0.06);
  assert.ok(paid.some(event => event.type === 'fare'), 'stopped inside the destination ring, the fare completes');
  const fare = state.fares[0];
  assert.ok(fare.bridge > 0, 'and the bridge bonus is in it');
  assert.equal(state.petals, fare.total);
  assert.ok(state.candle > 30, 'the fare gave the candle back more than the seconds it took');
  assert.equal(from.served, 1, 'the stand that called the cab remembers serving it');
  assert.equal(state.hail, -1, 'nobody else is waiting, so the arrow goes quiet');
  assert.equal(nearestWaiting(state), -1);
  assert.equal(completeFare(state), null, 'a second drop-off with nobody aboard pays nothing');
  assert.equal(pickUpRider(state), null, 'and a second hail with an empty kerb boards nobody');
});

test('the clock, the patience and the bumps all take candle', () => {
  const state = createTaxiState({seed: 61});
  state.stops.forEach(stand => { stand.rider = null; });
  const before = state.candle;
  run(state, COAST, 3);
  assert.ok(Math.abs(before - state.candle - 3) < 0.1, 'idling burns the candle at one second per second');
  assert.equal(state.over, false);
  // Stars are three thresholds, and the summary reports them.
  assert.deepEqual(STAR_THRESHOLDS, [2, 4, 6]);
  assert.equal(shiftStars({...state, fares: Array(6).fill({})}), 3);
  assert.equal(shiftStars({...state, fares: Array(4).fill({})}), 2);
  assert.equal(shiftStars(state), 0);
  // Bumps: the rally's own penalty, once per contact.
  const bumped = createTaxiState({seed: 93});
  const other = bumped.traffic[0];
  Object.assign(bumped.car, {x: other.x, z: other.z, speed: 6});
  const events = run(bumped, {throttle: 1, brake: false, steer: 0, handbrake: false}, 0.4);
  const hits = events.filter(event => event.type === 'bump');
  assert.ok(hits.length >= 1, 'a cab sitting on a town car must notice');
  assert.equal(bumped.hits, hits.length);
  assert.ok(bumped.candle < CANDLE_START - 0.4 - COLLISION_TIME_PENALTY + 0.05, 'the bump took its second and a half');
  assert.ok(Math.abs(bumped.car.speed) < 6, 'and the cab came off it');
  assert.ok(hits.every(event => Math.abs(event.penalty - COLLISION_TIME_PENALTY) < 1e-9));
  // Nobody waits for ever: the rider leaves, once, and the ledger says so.
  const waited = createTaxiState({seed: 92});
  const lostEvents = run(waited, COAST, PATIENCE_SECONDS + 2);
  assert.ok(waited.lost >= 1, 'a passenger gives up');
  assert.equal(lostEvents.filter(event => event.type === 'lost').length, waited.lost);
  for (const event of lostEvents) {
    assert.ok(TAXI_RIDERS.some(rider => rider.name === event.name), 'a lost fare is a named person');
    assert.ok(TAXI_STOPS.some(stand => stand.short === event.stand), 'and it gave up at a real stand');
  }
  // The shift ends when the candle is out, and says so once.
  const overEvents = run(waited, COAST, CANDLE_MAX + 10);
  assert.equal(waited.over, true);
  assert.equal(overEvents.filter(event => event.type === 'over').length, 1);
  assert.equal(run(waited, COAST, 1).length, 0, 'a finished shift does not keep ticking');
  const summary = shiftSummary(waited);
  assert.equal(summary.lost, waited.lost);
  assert.equal(summary.petals, waited.petals);
  assert.equal(summary.hits, waited.hits);
  assert.equal(summary.stars, shiftStars(waited));
  assert.equal(summary.fares, waited.fares.length);
  assert.equal(summary.bestFare, null, 'no fares, so no best fare');
  assert.equal(summary.averageSeconds, 0);
  assert.equal(summary.viaduct, 0);
});

test('new passengers arrive at free kerbs, and the queue stays bounded', () => {
  const state = createTaxiState({seed: 12});
  state.stops.forEach(stand => { stand.rider = null; });
  const rng = taxiRng(state.seed);
  for (let i = 0; i < 40; i++) createStandQueue(state, rng);
  assert.ok(state.stops.filter(stand => stand.rider).length > 0, 'stands must fill up again');
  for (const stand of state.stops) {
    if (!stand.rider) continue;
    assert.notEqual(stand.rider.to, stand.index);
    assert.ok(state.stops[stand.rider.to], 'every rider is going somewhere the town actually has');
  }
  // The restock path in advanceTaxi is what keeps the plaza busy through a shift.
  const live = createTaxiState({seed: 13});
  live.stops.forEach(stand => { stand.rider = null; });
  live.candle = CANDLE_MAX;
  run(live, COAST, RESTOCK_SECONDS * 3 + 1);
  assert.ok(live.stops.some(stand => stand.rider), 'an empty town gets a passenger within a restock');
  assert.ok(live.stops.filter(stand => stand.rider).length <= TAXI_STOP_COUNT);
});

test('a reset puts the same shift back on the road without a new state object', () => {
  const state = createTaxiState({seed: 505});
  run(state, {throttle: 1, brake: false, steer: 0.2, handbrake: false}, 20);
  const reference = state;
  resetTaxiState(state);
  assert.equal(state, reference, 'the page holds one state object across a restart');
  assert.equal(state.petals, 0);
  assert.equal(state.candle, CANDLE_START);
  assert.equal(state.time, 0);
  assert.equal(state.over, false);
  assert.equal(state.fares.length, 0);
  assert.equal(state.hits, 0);
  assert.equal(state.lost, 0);
  assert.equal(state.riding, null);
  assert.ok(state.hail >= 0, 'and a new shift starts with someone waiting');
  assert.equal(state.stops.filter(stand => stand.rider).length, MAX_WAITING);
  assert.equal(state.car.x, createTaxiCar().x, 'and the cab is back at the plaza');
  assert.equal(state.traffic.length, TRAFFIC_LIMITS.count);
});

// ── the page and its integration ──────────────────────────────────────────────

test('the entry hook adds a fourth card without touching the entry flow', () => {
  const hook = source('src/taxi/entry-hook.mjs');
  assert.match(hook, /export const TAXI_ENTRY/);
  assert.match(hook, /path: '\/taxi\.html'/);
  assert.match(hook, /deepLink: 'mode=calle-taxi'/);
  assert.match(hook, /export function taxiCardHtml/);
  assert.match(hook, /class="mode-btn"/);
  assert.match(hook, /data-mode=/);
  assert.match(hook, /export function mountTaxiCard/);
  assert.match(hook, /export function openCalleTaxi/);
  assert.match(hook, /export function onTaxiShift/);
  assert.match(hook, /embed=1/);
  assert.doesNotMatch(hook, /addEventListener\(['"]DOMContentLoaded['"]/, 'importing the hook must not touch a page');
  // The integrator's file stays the integrator's: no taxi code in the entry flow.
  const main = source('src/main.ts');
  assert.doesNotMatch(main, /taxi\/entry-hook/);
  assert.doesNotMatch(main, /calle-taxi/);
  // The controller keeps its own shell contract.
  const controller = source('src/taxi/main.ts');
  assert.match(controller, /from '\.\/model\.mjs'/);
  assert.match(controller, /from '\.\/city'/);
  assert.match(controller, /from '\.\/actors'/);
  assert.match(controller, /advanceTaxi\(/);
  assert.match(controller, /resetTaxiState\(/);
  assert.match(controller, /renderProfile\(/);
  assert.match(controller, /createFrameBudget\(/);
  assert.match(controller, /attachContextRecovery\(/);
  assert.match(controller, /disposeTaxi/);
  assert.match(controller, /calle-taxi-shift/);
});

test('the renderer merges and instances, and the pools are fixed at build time', () => {
  const city = source('src/taxi/city.ts');
  const actors = source('src/taxi/actors.ts');
  assert.match(city, /new T\.InstancedMesh/);
  assert.match(city, /InstancedProps/);
  assert.match(city, /mergeGeometries/);
  assert.match(city, /StaticDrawUsage/);
  assert.match(city, /castShadow = false/, 'the taxi town is lit, not shadow-mapped');
  assert.match(actors, /new T\.InstancedMesh/);
  assert.match(actors, /DynamicDrawUsage/);
  assert.match(actors, /instanceMatrix\.needsUpdate = true/);
  assert.match(actors, /propTemplate\(/, 'templates come from the town’s shared prop cache');
  // No per-frame allocation in the animated path: writing matrices is all it does.
  const trafficBody = actors.slice(actors.indexOf('setTraffic(cars)'), actors.indexOf('setStands(stands'));
  assert.doesNotMatch(trafficBody, /new T\./, 'a frame must not construct objects');
  assert.match(city, /dispose\(\)/);
  assert.match(actors, /dispose\(\)/);
});

test('the HUD keeps every instrument above the fold on the class desktops', () => {
  const page = source('public/taxi.html');
  for (const id of ['ct-scene', 'ct-objective', 'ct-distance', 'ct-petals', 'ct-shift', 'ct-candle-fill', 'ct-speed', 'ct-arrow', 'ct-ledger', 'ct-map', 'ct-map-canvas', 'ct-overlay', 'ct-toast', 'ct-live']) {
    assert.ok(page.includes(`id="${id}"`), `the page needs #${id}`);
  }
  assert.match(page, /<canvas id="ct-map-canvas"[^>]*width="520" height="230"/);
  assert.match(page, /role="dialog"/);
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /<noscript>/);
  assert.match(page, /lang="en"/);
  assert.match(page, /type="module" src="\/src\/taxi\/main\.ts"/);
  const css = source('src/taxi/style.css');
  assert.match(css, /height: min\(calc\(100vh - 176px\), 720px\)/, '1366 × 768 keeps the instrument on screen');
  assert.match(css, /body\.ct-embed \.ct-world \{ height: min\(calc\(100vh - 118px\), 640px\)/, 'the tour modal gets a shorter instrument');
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\) 318px/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\.ct-map-canvas \{ width: 100%; height: auto/);
});

test('the taxi reuses the rally and the town instead of copying or re-inventing them', () => {
  const model = source('src/taxi/model.mjs');
  assert.match(model, /from '..\/mathsrally\/model\.mjs'/);
  assert.match(model, /stepRallyCar/);
  assert.match(model, /COLLISION_TIME_PENALTY/);
  const controller = source('src/taxi/main.ts');
  assert.match(controller, /from '\.\.\/input-lifecycle\.mjs'/, 'the cab reads the town’s own key map');
  const townData = source('src/taxi/town-data.mjs');
  assert.match(townData, /from '..\/world\/afterlife-places\.mjs'/);
  assert.match(townData, /from '..\/maths3d\/path\.mjs'/);
  assert.match(townData, /from '..\/mathsrally\/model\.mjs'/, 'the deck uses the rally’s own span maths');
  const city = source('src/taxi/city.ts');
  assert.match(city, /from '..\/world\/prop-instancing'/);
  assert.match(city, /from '..\/world\/materials'/);
  assert.match(city, /from '..\/world\/objects'/);
  for (const lane of ['dust-plumes', 'skid-marks', 'gate-banners', 'cheer-wave']) {
    assert.match(controller, new RegExp(`from '\\.\\./world/${lane}'`), `${lane} is the town's own polish`);
  }
  assert.match(controller, /audio-manager/, 'and the sound goes through the shared audio manager');
  // The modes it borrows from must not learn about it in return.
  for (const file of ['src/mathsrally/model.mjs', 'src/mathsrally/flow.mjs', 'src/maths3d/path.mjs', 'src/maths3d/scene.ts', 'src/world/prop-instancing.ts']) {
    assert.doesNotMatch(source(file), /\.\.\/taxi|src\/taxi/, `${file} must not import the taxi`);
  }
});

test('the mode stays original, classroom-safe, and free of shader hazards', () => {
  const files = ['src/taxi/model.mjs', 'src/taxi/town-data.mjs', 'src/taxi/city.ts', 'src/taxi/actors.ts', 'src/taxi/main.ts', 'src/taxi/style.css', 'src/taxi/entry-hook.mjs', 'public/taxi.html'];
  const text = files.map(source).join('\n');
  // No third-party game names, no Arabic, no blank line inside a shader literal.
  assert.doesNotMatch(text, /Crazy Taxi|Grand Theft|Sega|Ubisoft|Nintendo|Rockstar/i);
  assert.doesNotMatch(text, /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/);
  const city = source('src/taxi/city.ts');
  const literals = city.match(/`[^`]*`/gs) ?? [];
  const shaders = literals.filter(literal => /gl_Position|gl_FragColor|varying/.test(literal));
  assert.ok(shaders.length > 0, 'the taxi town draws its own dusk dome');
  for (const literal of shaders) {
    assert.doesNotMatch(literal, /\n[ \t]*\n/, 'a shader string must not contain blank lines');
    assert.doesNotMatch(literal, /\btexture2D\s*\(\s*[^,]+,\s*[^)]+\)\s*\.a\s*\./, 'no swizzle of a sampled alpha');
  }
  // Audio stays inside the project's own volume ceiling, and the page never blocks.
  const volumes = [...source('src/taxi/main.ts').matchAll(/beep\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*'[a-z]+'\s*,\s*([\d.]+)/g)].map(match => Number(match[1]));
  assert.ok(volumes.length > 0);
  for (const volume of volumes) assert.ok(volume <= 0.22, `sharedBeep volume ${volume} is louder than the town allows`);
  // Original writing: the mode is described as the project's own work.
  assert.match(source('public/taxi.html'), /original driving mode/i);
  assert.doesNotMatch(text, /\b\d+\s*(?:fps|frames per second)\b.*(?:60|30)/i);
});

// ── the scene itself, built for real ─────────────────────────────────────────
//
// The town and the actors are loaded through the project's own source loader (the same
// one the Afterlife scene tests use), so this exercises `city.ts` and `actors.ts` as
// code rather than as text: geometry attributes, instance capacities, NaN safety, the
// deck read-out the HUD shows, and a dispose that leaves nothing behind.

test('the taxi town builds as a merged, instanced, NaN-free scene graph', async () => {
  const canvas = new Proxy({createLinearGradient: () => ({addColorStop() {}}), measureText: value => ({width: String(value).length * 12})},
    {get: (target, key) => target[key] ?? (() => {}), set: (target, key, value) => (target[key] = value, true)});
  const own = globalThis.document;
  globalThis.document = {
    createElement: () => ({width: 512, height: 512, style: {}, getContext: () => canvas}),
    createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(_value) {}}),
  };
  const loadTexture = T.TextureLoader.prototype.load;
  T.TextureLoader.prototype.load = () => new T.Texture();
  try {
    const {createTaxiCity, deckInfoAt, CITY_EXTENT} = await import(await sourceURL(resolve(root, 'src/taxi/city.ts')));
    const {createTaxiActors} = await import(await sourceURL(resolve(root, 'src/taxi/actors.ts')));
    const city = createTaxiCity({density: 6});
    const actors = createTaxiActors({traffic: 12, stands: TAXI_STOP_COUNT, riders: 16});
    const state = createTaxiState({seed: 2026});
    assert.ok(city.root.children.length > 0, 'the town must actually be built');
    assert.equal(CITY_EXTENT.x1, TOWN_BOUNDS.x1);
    assert.equal(CITY_EXTENT.mathsSpan, TOTAL_SPAN);

    let meshes = 0, instanced = 0, instances = 0, lights = 0, triangles = 0, missingColour = [], nonFinite = [];
    for (const sceneRoot of [city.root, actors.root]) {
      sceneRoot.updateMatrixWorld(true);
      sceneRoot.traverse(object => {
        if (object.isLight) lights++;
        if (!object.isMesh) return;
        meshes++;
        if (object.isInstancedMesh) instanced++;
        const geometry = object.geometry;
        const position = geometry.attributes.position;
        assert.ok(position && position.count > 0, `${object.name || object.type} has no vertices`);
        if (object.material && object.material.vertexColors && !geometry.attributes.color) missingColour.push(object.name || object.type);
        for (let i = 0; i < position.count * 3; i++) if (!Number.isFinite(position.array[i])) { nonFinite.push(object.name || object.type); break; }
        if (object.isInstancedMesh) {
          instances += object.count;
          // A pool is fixed when it is built: it can hold the whole town's dressing, but
          // it is never grown per frame, and its matrix buffer is exactly its capacity.
          assert.ok(object.count <= object.instanceMatrix.count, `${object.name || 'pool'} overruns its buffer`);
          assert.ok(object.count < 2048, `${object.name || 'pool'} is a fixed pool, not an unbounded one`);
          const matrix = object.instanceMatrix.array;
          for (let i = 0; i < matrix.length; i++) if (!Number.isFinite(matrix[i])) { nonFinite.push(`matrix:${object.name}`); break; }
        }
        triangles += ((geometry.index ? geometry.index.count : position.count) / 3) * (object.isInstancedMesh ? object.count : 1);
      });
    }
    assert.deepEqual(missingColour, [], 'a vertex-coloured material needs colour data to match');
    assert.deepEqual(nonFinite, [], 'nothing in the town may be NaN');
    assert.ok(instanced >= 6, `the dressing is instanced (${instanced} InstancedMeshes)`);
    assert.ok(instances > 100, `the town's props really are placed by the hundred (${instances})`);
    assert.ok(meshes <= 64, `one merged mesh per material, was ${meshes}`);
    assert.ok(lights <= 6, `the town is lit by a handful of lights, was ${lights}`);
    assert.ok(triangles < 220000, `the taxi town is lighter than the realms it reuses (${Math.round(triangles)} triangles)`);

    // The animated path runs on real state and reports the deck the cab is standing on.
    actors.setTaxi(state.car, 1 / 60);
    actors.setTraffic(state.traffic);
    actors.setStands(state.stops, state.hail, 1.5);
    actors.setBeacon(state.hail >= 0 ? state.stops[state.hail] : null, 'pickup', 1.5);
    actors.tick(1 / 60);
    actors.pulse(1);
    city.update(1.5, true);
    city.update(2.0, false);
    assert.equal(actors.taxi.position.x, state.car.x);
    const deck = deckInfoAt(-22, VIADUCT_Z);
    assert.equal(deck.onDeck, true);
    assert.equal(deck.span, spanAt(-22).index + 1);
    assert.equal(deck.equation, SPAN_TARGETS[deck.span - 1].equation);
    assert.ok(deck.rise > 0);
    assert.equal(deckInfoAt(-22, 0).onDeck, false);
    assert.equal(deckInfoAt(-22, 0).height, 0);

    city.dispose();
    actors.dispose();
    assert.equal(city.root.children.length, 0, 'dispose() must empty the town');
    assert.equal(actors.root.children.length, 0, 'and the actors');
  } finally {
    T.TextureLoader.prototype.load = loadTexture;
    if (own === undefined) delete globalThis.document; else globalThis.document = own;
  }
});

test('the page finds every element it asks the DOM for', async () => {
  const {JSDOM} = await import('jsdom');
  const html = source('public/taxi.html');
  const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ''), {url: 'https://example.test/taxi.html?seed=7'});
  const controller = source('src/taxi/main.ts');
  const ids = new Set([...controller.matchAll(/\$<?[A-Za-z<>, ]*>?\('#([a-z0-9-]+)'\)/g)].map(match => match[1]));
  const queried = [...controller.matchAll(/querySelector(?:All)?<[^>]*>\('([^']+)'\)|\$\('([^']+)'\)/g)].map(match => match[1] ?? match[2]);
  assert.ok(ids.size >= 10, `the controller should be driving a real HUD, saw ${ids.size}`);
  // Some elements are written by the controller itself — the dialog buttons it builds and
  // then binds. Those are not the static page's business.
  const selfMade = new Set([...controller.matchAll(/id="([a-z0-9-]+)"/g)].map(match => match[1]));
  for (const id of ids) {
    if (selfMade.has(id)) continue;
    assert.ok(dom.window.document.getElementById(id), `#${id} is queried by main.ts but missing from taxi.html`);
  }
  assert.ok([...selfMade].length >= 4, 'the dialogs must build their own buttons');
  for (const selector of queried) {
    if (!selector.startsWith('#')) continue;
    assert.ok(dom.window.document.querySelector(selector), `${selector} is queried by main.ts but missing from taxi.html`);
  }
  // The dialogs build buttons the controller then binds: the intro's ids must be unique
  // per dialog so a stale listener can never fire on the wrong screen.
  for (const dialogId of ['ct-begin', 'ct-resume', 'ct-restart-pause', 'ct-again']) {
    const uses = (controller.match(new RegExp(`"${dialogId}"`, 'g')) ?? []).length;
    assert.equal(uses, 1, `${dialogId} is created by exactly one dialog`);
    assert.ok(controller.includes(`'#${dialogId}'`), `${dialogId} is bound after it is built`);
  }
  // Every control the pad buttons declare is one the town's key map knows.
  const controls = new Set([...html.matchAll(/data-control="([a-z]+)"/g)].map(match => match[1]));
  assert.deepEqual([...controls].sort(), ['brake', 'gas', 'handbrake', 'left', 'right']);
});
