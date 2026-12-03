import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from '../helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const car = await import(await sourceURL(path.join(root, 'src/taxi3d/calle-taxi/car.ts')));

test('createCarState starts at rest at the origin', () => {
  const s = car.createCarState();
  assert.deepEqual(s.pos, { x: 0, y: 0.6, z: 0 });
  assert.equal(s.yaw, 0);
  assert.deepEqual(s.vel, { x: 0, z: 0 });
  assert.equal(s.speed, 0);
  assert.equal(s.steer, 0);
  assert.equal(s.gas, 0);
  assert.equal(s.brake, 0);
  assert.equal(s.drift, 0);
  assert.equal(s.handbrake, false);
  assert.equal(s.horn, false);
  assert.equal(s.honks, 0);
  assert.equal(s.offRoad, false);
  assert.equal(s.distance, 0);
});

test('gas accelerates, drag bleeds speed, caps hold', () => {
  const s = car.createCarState();
  for (let i = 0; i < 10; i++) car.stepCar(s, { gas: 1 }, 0.1);
  assert.ok(s.speed > 5, 'one second of gas builds real speed');
  assert.ok(s.distance > 2, 'distance integrates speed');

  const speeding = s.speed;
  for (let i = 0; i < 5; i++) car.stepCar(s, { brake: 1 }, 0.1);
  assert.ok(s.speed < speeding - 4, 'brake slows the taxi');

  car.stepCar(s, {}, 0.1);
  assert.ok(s.speed >= 0, 'speed never goes negative');

  const coast = car.createCarState();
  coast.speed = 20;
  car.stepCar(coast, {}, 0.1);
  assert.ok(coast.speed < 20, 'rolling drag always bleeds speed');

  const capped = car.createCarState();
  capped.speed = 27;
  car.stepCar(capped, { gas: 1 }, 0.1);
  assert.ok(capped.speed <= 22, 'cruise cap holds');

  const boosted = car.createCarState();
  boosted.speed = 27;
  car.stepCar(boosted, { gas: 1 }, 0.1);
  assert.ok(boosted.speed <= 22, 'no boost flag keeps the cruise cap');
});

test('a stopped taxi cannot turn or drift', () => {
  const parked = car.createCarState();
  car.stepCar(parked, { steer: 1, gas: 0 }, 0.1);
  assert.equal(parked.yaw, 0, 'yaw does not change while stopped');
  assert.equal(parked.pos.x, 0, 'a stopped taxi does not move sideways');
});

test('handbrake builds a drift angle at speed', () => {
  const s = car.createCarState(0, 0, 0, 0);
  s.speed = 12;
  car.stepCar(s, { steer: 1, handbrake: true }, 0.1);
  assert.ok(Math.abs(s.drift) > 0, 'handbrake at speed builds drift');
});

test('the horn counts rising edges only', () => {
  const s = car.createCarState();
  car.stepCar(s, { horn: true }, 0.1);
  car.stepCar(s, { horn: true }, 0.1);
  assert.equal(s.honks, 1, 'holding the horn honks once');
  car.stepCar(s, { horn: false }, 0.1);
  car.stepCar(s, { horn: true }, 0.1);
  assert.equal(s.honks, 2, 'pressing again honks again');
  assert.equal(s.horn, true);
});

test('position is clamped inside the 600 x 600 m world', () => {
  const s = car.createCarState(400, 0, -400, 0);
  car.stepCar(s, {}, 0.1);
  assert.equal(s.pos.x, 300, 'east edge clamped');
  assert.equal(s.pos.z, -300, 'south edge clamped');
});

test('carSpeedKmh converts m/s to km/h', () => {
  assert.equal(car.carSpeedKmh({ speed: 10 }), 36);
  assert.equal(car.carSpeedKmh({ speed: 0 }), 0);
});
