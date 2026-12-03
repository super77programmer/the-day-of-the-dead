import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from '../helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const traffic = await import(await sourceURL(path.join(root, 'src/taxi3d/calle-taxi/traffic.ts')));

test('createTrafficCars places cars on lanes', () => {
  const cars = traffic.createTrafficCars(18, 1);
  assert.equal(cars.length, 18);
  for (const c of cars) {
    assert.ok(c.lane === 'x' || c.lane === 'z');
    assert.ok(typeof c.speed === 'number' && c.speed > 0);
    assert.ok(typeof c.yaw === 'number');
  }
});

test('stepTraffic moves cars along their lane and wraps at the edge', () => {
  const cars = traffic.createTrafficCars(6, 1);
  const before = cars.map((c) => ({ x: c.pos.x, z: c.pos.z, lane: c.lane }));
  traffic.stepTraffic(cars, 1);
  let moved = false;
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.lane === 'x') {
      if (c.pos.z !== before[i].z) moved = true;
    } else {
      if (c.pos.x !== before[i].x) moved = true;
    }
    assert.ok(c.pos.x >= -300 && c.pos.x <= 300, 'x stays in world');
    assert.ok(c.pos.z >= -300 && c.pos.z <= 300, 'z stays in world');
  }
  assert.ok(moved, 'traffic advances');
});

test('cars wrap from one edge to the other', () => {
  const cars = traffic.createTrafficCars(2, 1);
  cars[0].lane = 'x';
  cars[0].pos.z = 350;
  traffic.stepTraffic(cars, 1);
  assert.equal(cars[0].pos.z, -300, 'wrap at the far edge');
});

test('collidesWithTraffic detects a nearby car', () => {
  const cars = traffic.createTrafficCars(4, 1);
  cars[0].pos = { x: 0, y: 0.6, z: 0 };
  assert.ok(traffic.collidesWithTraffic({ x: 0, z: 0 }, cars), 'hit');
  assert.ok(
    !traffic.collidesWithTraffic({ x: 200, z: 200 }, cars),
    'no hit far away'
  );
});
