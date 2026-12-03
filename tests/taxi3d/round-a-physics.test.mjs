/** Calle Taxi 3D round A · physics and collision. Pure numbers, no renderer. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from './load.mjs';

const P = await load('physics');
const C = await load('constants');
const DRIVE = {throttle: 1, brake: 0, steer: 0, handbrake: false, boost: false};
const IDLE = {throttle: 0, brake: 0, steer: 0, handbrake: false, boost: false};

function run(car, input, seconds, surface = 'road', dt = 1 / 60) {
  let c = car;
  for (let t = 0; t < seconds; t += dt) c = P.stepCar(c, input, dt, surface);
  return c;
}

test('yaw 0 faces -Z and right is +X, matching Three.js rotation.y', () => {
  const f = P.forwardOf(0), r = P.rightOf(0);
  assert.ok(Math.abs(f.x) < 1e-12 && Math.abs(f.z + 1) < 1e-12);
  assert.ok(Math.abs(r.x - 1) < 1e-12 && Math.abs(r.z) < 1e-12);
  // quarter turn to the left (yaw +pi/2) faces -X
  const g = P.forwardOf(Math.PI / 2);
  assert.ok(Math.abs(g.x + 1) < 1e-12 && Math.abs(g.z) < 1e-12);
});

test('createCar returns a complete car state at rest', () => {
  const c = P.createCar(3, -4, 0.5);
  assert.deepEqual(c.pos, {x: 3, y: 0, z: -4});
  assert.equal(c.speed, 0);
  assert.equal(c.drifting, false);
  assert.equal(c.boost, false);
  assert.ok(Object.keys(c).sort().join() === 'boost,drifting,pos,speed,steer,vel,yaw');
});

test('throttle from rest drives forward (-Z) with no sideways drift', () => {
  const c = run(P.createCar(0, 0, 0), DRIVE, 2);
  assert.ok(c.vel.z < -5, `forward speed ${c.vel.z}`);
  assert.ok(Math.abs(c.vel.x) < 1e-9);
  assert.ok(c.pos.z < -10);
});

test('top speed is capped near MAX_SPEED on the road', () => {
  const c = run(P.createCar(0, 0, 0), DRIVE, 40);
  assert.ok(c.speed <= C.MAX_SPEED + 0.5, `speed ${c.speed}`);
  assert.ok(c.speed > C.MAX_SPEED * 0.9, `speed ${c.speed}`);
});

test('boost reaches a higher speed than the normal limit', () => {
  const normal = run(P.createCar(0, 0, 0), DRIVE, 40);
  const boosted = run(P.createCar(0, 0, 0), {...DRIVE, boost: true}, 40);
  assert.ok(boosted.speed > normal.speed + 3, `${boosted.speed} vs ${normal.speed}`);
  assert.ok(boosted.speed <= C.BOOST_SPEED + 0.5);
  assert.equal(boosted.boost, true);
});

test('braking brings the car to a stop, and releasing the brake lets it rest', () => {
  let c = run(P.createCar(0, 0, 0), DRIVE, 6);
  const start = c.speed;
  for (let t = 0; t < 5 && c.speed > 1; t += 1 / 60) c = P.stepCar(c, {...IDLE, brake: 1}, 1 / 60, 'road');
  assert.ok(c.speed <= 1, `braked from ${start} to ${c.speed}`);
  for (let t = 0; t < 4; t += 1 / 60) c = P.stepCar(c, IDLE, 1 / 60, 'road');
  assert.ok(c.speed < 0.3, `resting at ${c.speed}`);
});

test('holding the brake past a standstill reverses the car, slowly', () => {
  const c = run(P.createCar(0, 0, 0), {...IDLE, brake: 1}, 4);
  const along = c.vel.x * P.forwardOf(c.yaw).x + c.vel.z * P.forwardOf(c.yaw).z;
  assert.ok(along < 0, 'the car moves opposite to its forward vector, i.e. in reverse');
  assert.ok(Math.hypot(c.vel.x, c.vel.z) <= 8.01);
});

test('reverse is slower than forward', () => {
  const back = run(P.createCar(0, 0, 0), {...IDLE, brake: 1}, 20);
  const speedBack = Math.hypot(back.vel.x, back.vel.z);
  assert.ok(speedBack <= 8.01, `reverse speed ${speedBack}`);
});

test('steering is zero while stationary and turns the car when moving', () => {
  const still = run(P.createCar(0, 0, 0), {...IDLE, steer: 1}, 1);
  assert.ok(Math.abs(still.yaw) < 1e-9, 'no turning on the spot');

  const rolling = run(P.createCar(0, 0, 0), DRIVE, 3);
  const left = run(rolling, {...DRIVE, steer: 1}, 1);
  const right = run(rolling, {...DRIVE, steer: -1}, 1);
  assert.ok(left.yaw > rolling.yaw + 0.5, 'left steer increases yaw');
  assert.ok(right.yaw < rolling.yaw - 0.5, 'right steer decreases yaw');
});

test('smoothed steer approaches the input rate-limited', () => {
  const c1 = P.stepCar(P.createCar(), {...IDLE, steer: 1}, 1 / 60);
  assert.ok(c1.steer > 0 && c1.steer < 0.2, `steer after one frame ${c1.steer}`);
  const c2 = run(P.createCar(), {...IDLE, steer: 1}, 2);
  assert.ok(Math.abs(c2.steer - 1) < 1e-9);
});

test('a normal steady corner keeps the slip angle small', () => {
  const rolling = run(P.createCar(0, 0, 0), DRIVE, 4);
  const corner = run(rolling, {...DRIVE, steer: 0.4}, 1.5);
  assert.equal(corner.drifting, false, 'ordinary cornering is not a drift');
  assert.ok(P.slipAngle(corner.vel, corner.yaw) < 0.3);
});

test('handbrake at speed produces a slide: drifting flag and large slip angle', () => {
  // Speed scrubs off during the slide, so track the peak over the slide rather than the last frame.
  let c = run(P.createCar(0, 0, 0), DRIVE, 4);
  let peakSlip = 0, sawDrift = false;
  for (let t = 0; t < 1; t += 1 / 60) {
    c = P.stepCar(c, {...IDLE, throttle: 0.5, steer: 1, handbrake: true}, 1 / 60);
    peakSlip = Math.max(peakSlip, P.slipAngle(c.vel, c.yaw));
    sawDrift = sawDrift || c.drifting;
  }
  assert.equal(sawDrift, true, 'the drifting flag is raised during the slide');
  assert.ok(peakSlip > 0.5, `peak slip ${peakSlip}`);
});

test('handbrake while stationary or crawling does not start a drift', () => {
  const crawl = run(P.createCar(0, 0, 0), {...IDLE, throttle: 0.2, steer: 1, handbrake: true}, 1);
  assert.equal(crawl.drifting, false);
});

test('verge (off-road) caps speed lower than the road', () => {
  const road = run(P.createCar(0, 0, 0), DRIVE, 40, 'road');
  const verge = run(P.createCar(0, 0, 0), DRIVE, 40, 'verge');
  assert.ok(verge.speed < road.speed * 0.7, `verge ${verge.speed} road ${road.speed}`);
});

test('dt <= 0 leaves the car untouched and long frames are clamped to SIM_DT_MAX', () => {
  const c = P.createCar(1, 1, 0);
  assert.equal(P.stepCar(c, DRIVE, 0), c);
  const a = P.stepCar(c, DRIVE, 1);
  const b = P.stepCar(c, DRIVE, C.SIM_DT_MAX);
  assert.deepEqual(a, b);
});

test('stepCar is deterministic for identical inputs', () => {
  const a = run(P.createCar(0, 0, 0.3), {...DRIVE, steer: 0.5}, 3);
  const b = run(P.createCar(0, 0, 0.3), {...DRIVE, steer: 0.5}, 3);
  assert.deepEqual(a, b);
});

test('wrapAngle keeps angles in (-pi, pi]', () => {
  for (const a of [0, 3, -3, 7, -7, 100, -100]) {
    const w = P.wrapAngle(a);
    assert.ok(w > -Math.PI - 1e-12 && w <= Math.PI + 1e-12, `${a} -> ${w}`);
  }
});

test('collision pushes a car out of a box and removes the velocity into it', () => {
  const box = {min: {x: 10, z: -2}, max: {x: 12, z: 2}};
  // Start inside the contact radius (1.1 m) so the first step is a real hit.
  const car = {...P.createCar(9.5, 0, 0), vel: {x: 10, z: 0}, speed: 10};
  const r = P.resolveCollisions(car, [box]);
  assert.ok(r.car.pos.x <= box.min.x - C.CAR_RADIUS + 1e-9, `x ${r.car.pos.x}`);
  assert.ok(r.car.vel.x <= 0, 'no longer moving into the wall');
  assert.equal(r.impacts.length, 1);
  assert.ok(Math.abs(r.impacts[0] - 10) < 1e-6, 'closing speed reported');
  assert.ok(r.car.speed < 10, 'contact costs speed');
});

test('a car whose centre is inside a box leaves through the nearest face', () => {
  const box = {min: {x: -10, z: -10}, max: {x: 10, z: 10}};
  const car = P.createCar(9.5, 0, 0);
  const r = P.resolveCollisions(car, [box]);
  assert.ok(r.car.pos.x >= 10 + C.CAR_RADIUS - 1e-9, `pushed to ${r.car.pos.x}`);
});

test('a car away from every box is not touched', () => {
  const car = P.createCar(0, 0, 0);
  const r = P.resolveCollisions(car, [{min: {x: 50, z: 50}, max: {x: 60, z: 60}}]);
  assert.deepEqual(r.car.pos, car.pos);
  assert.deepEqual(r.impacts, []);
});

test('world bounds keep the car inside the 600 m square', () => {
  const car = {...P.createCar(400, 0, 0), vel: {x: 20, z: 0}, speed: 20};
  const r = P.resolveCollisions(car, []);
  assert.ok(r.car.pos.x <= C.WORLD_HALF - C.CAR_RADIUS + 1e-9);
  assert.ok(r.car.vel.x <= 0);
  assert.equal(r.impacts.length, 1);
});
