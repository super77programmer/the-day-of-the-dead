import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTaxiCar, stepTaxiCar, TAXI_DRIVE_LIMITS } from '../src/taxi/drive.mjs';
import { CITY_SIZE, isOnTaxiRoad, roadDistance, TAXI_STOPS } from '../src/taxi/district.mjs';

const run = (car, controls, count, dt = 1 / 60, grip = 1) => {
  for (let frame = 0; frame < count; frame += 1) car = stepTaxiCar(car, controls, dt, grip);
  return car;
};

test('taxi physics has acceleration, bounded top speed, braking and reverse', () => {
  const idle = createTaxiCar();
  const moving = run(idle, { throttle: 1 }, 100);
  assert.ok(moving.speed > 250);
  assert.ok(moving.speed <= TAXI_DRIVE_LIMITS.forwardSpeed);
  const braked = run(moving, { brake: true }, 30);
  assert.ok(braked.speed < moving.speed);
  const reverse = run(createTaxiCar(), { throttle: -0.7 }, 60);
  assert.ok(reverse.vx < 0);
  assert.ok(Math.abs(reverse.speed) <= TAXI_DRIVE_LIMITS.reverseSpeed);
  assert.equal(idle.distance, 0, 'step returns new state and leaves the prior state untouched');
});

test('handbrake creates a controllable rear slide and regular steering settles lateral motion', () => {
  const moving = run(createTaxiCar(), { throttle: 1 }, 100);
  const normalTurn = run(moving, { steering: 1 }, 15);
  const driftTurn = run(moving, { steering: 1, handbrake: true }, 15);
  assert.ok(Math.abs(driftTurn.slip) > Math.abs(normalTurn.slip));
  assert.ok(Math.abs(driftTurn.angle) > Math.abs(normalTurn.angle));
  const settled = run(driftTurn, {}, 90);
  assert.ok(Math.abs(settled.slip) < Math.abs(driftTurn.slip));
});

test('time steps are capped, road grip is stronger than off-road grip, and invalid inputs fail', () => {
  const longFrame = stepTaxiCar(createTaxiCar(), { throttle: 1 }, 1);
  const shortFrame = stepTaxiCar(createTaxiCar(), { throttle: 1 }, 0.05);
  assert.deepEqual(longFrame, shortFrame);
  const road = run(createTaxiCar(), { throttle: 1 }, 60, 1 / 60, 1);
  const dirt = run(createTaxiCar(), { throttle: 1 }, 60, 1 / 60, 0.22);
  assert.ok(dirt.speed < road.speed);
  assert.throws(() => stepTaxiCar(createTaxiCar(), {}, -1), /elapsedSeconds/);
  assert.throws(() => stepTaxiCar(createTaxiCar(), {}, 0.1, 2), /surfaceGrip/);
});

test('fictional district map has connected road lanes and the three fare destinations lie on roads', () => {
  assert.equal(CITY_SIZE.width, 2800);
  assert.equal(CITY_SIZE.height, 1800);
  assert.equal(TAXI_STOPS.length, 3);
  for (const stop of TAXI_STOPS) {
    assert.equal(isOnTaxiRoad(stop.x, stop.y), true, `${stop.name} pickup is road-accessible`);
    assert.equal(isOnTaxiRoad(stop.destination.x, stop.destination.y), true, `${stop.destination.name} is road-accessible`);
    assert.ok(roadDistance(stop, stop.destination) > 0);
  }
});

test('standalone mode uses the taxi maths contract, includes Mexico-facing controls, and stays out of entry flow', () => {
  const page = readFileSync(new URL('../taxi.html', import.meta.url), 'utf8');
  const source = readFileSync(new URL('../src/taxi/main.ts', import.meta.url), 'utf8');
  const vite = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
  assert.match(page, /Marigold Meter/);
  assert.match(page, /MXN · kilometres/);
  assert.match(page, /SPACE/);
  assert.match(page, /Ofrenda Radio/);
  assert.match(source, /createPickupChallenge/);
  assert.match(source, /createMidRideChallenge/);
  assert.match(source, /createDropOffChallenge/);
  assert.match(source, /stepTaxiCar/);
  assert.match(source, /playHorn/);
  assert.match(source, /calculateFare/);
  assert.match(vite, /taxi:resolve\(__dirname,'taxi\.html'\)/);
  assert.doesNotMatch(source, /from ['"].*main\.ts['"]|src\/main\.ts/);
});
