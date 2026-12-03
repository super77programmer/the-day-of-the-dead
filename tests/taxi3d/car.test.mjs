import test from 'node:test';
import assert from 'node:assert/strict';
import {createCar, stepCar, carCollider} from '../../src/taxi3d/calle-taxi/car.ts';

const idle = () => ({throttle: 0, brake: false, steer: 0, drift: false, boost: false});

test('createCar idles at the origin facing +Z', () => {
  const c = createCar();
  assert.deepEqual(c.pos, {x: 0, y: 0, z: 0});
  assert.equal(c.yaw, 0);
  assert.deepEqual(c.vel, {x: 0, z: 0});
  assert.equal(c.speed, 0);
  assert.equal(c.drifting, false);
  assert.equal(c.boost, 0);
});

test('stepCar does not mutate the input car', () => {
  const c = createCar();
  const before = JSON.stringify(c);
  const next = stepCar(c, idle(), 0.1);
  assert.notStrictEqual(next, c);
  assert.equal(JSON.stringify(c), before, 'input car unchanged');
});

test('throttle accelerates the car forward (+Z)', () => {
  let c = createCar();
  c = stepCar(c, {...idle(), throttle: 1}, 0.5);
  assert.ok(c.speed > 0, `car should move, speed=${c.speed}`);
  assert.ok(c.pos.z > 0, `car should move forward, z=${c.pos.z}`);
});

test('brake slows the car down', () => {
  let c = createCar();
  c = stepCar(c, {throttle: 1, brake: false, steer: 0, drift: false, boost: false}, 1.0);
  const speedBefore = c.speed;
  c = stepCar(c, {...idle(), brake: true}, 1.0);
  assert.ok(c.speed < speedBefore, `brake should slow: ${speedBefore} -> ${c.speed}`);
});

test('steering rotates yaw toward +X when steering right', () => {
  let c = createCar();
  // Accelerate first so the car is moving (can't steer from a standstill).
  c = stepCar(c, {throttle: 1, brake: false, steer: 0, drift: false, boost: false}, 0.5);
  assert.ok(c.speed > 0.5, 'car must be moving to steer');
  c = stepCar(c, {throttle: 0, brake: false, steer: 1, drift: false, boost: false}, 0.5);
  assert.ok(c.yaw > 0, `steering right should yaw positive, got ${c.yaw}`);
});

test('steering rotates yaw negative when steering left', () => {
  let c = createCar();
  c = stepCar(c, {throttle: 1, brake: false, steer: 0, drift: false, boost: false}, 0.5);
  assert.ok(c.speed > 0.5, 'car must be moving to steer');
  c = stepCar(c, {throttle: 0, brake: false, steer: -1, drift: false, boost: false}, 0.5);
  assert.ok(c.yaw < 0, `steering left should yaw negative, got ${c.yaw}`);
});

test('speed clamps to max speed under full throttle', () => {
  let c = createCar();
  for (let i = 0; i < 200; i++) {
    c = stepCar(c, {throttle: 1, brake: false, steer: 0, drift: false, boost: false}, 0.05);
  }
  assert.ok(c.speed <= 22.01, `speed should clamp near max, got ${c.speed}`);
});

test('position clamps to world bounds +/-300', () => {
  let c = {id: 't', pos: {x: 0, y: 0, z: 0}, yaw: 0, vel: {x: 999, z: 999}, speed: 1410, steer: 0, drifting: false, boost: 0};
  c = stepCar(c, idle(), 1.0);
  assert.ok(c.pos.x <= 300 && c.pos.x >= -300, `x clamped: ${c.pos.x}`);
  assert.ok(c.pos.z <= 300 && c.pos.z >= -300, `z clamped: ${c.pos.z}`);
});

test('carCollider returns an AABB around the car', () => {
  const c = createCar();
  c.pos = {x: 10, y: 0, z: 20};
  c.yaw = 0;
  const col = carCollider(c);
  assert.ok(col.min.x <= 10 && col.max.x >= 10);
  assert.ok(col.min.z <= 20 && col.max.z >= 20);
  assert.equal(col.kind, 'car');
});
