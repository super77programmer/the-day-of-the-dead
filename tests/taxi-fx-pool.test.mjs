import test from 'node:test';
import assert from 'node:assert/strict';
import {ParticlePool} from '../src/taxi/fx/pool.ts';
import {createRng, between} from '../src/taxi/fx/rng.ts';

test('the pool never grows: spawns past the live limit are dropped', () => {
  const pool = new ParticlePool(10, 4);
  const spawned = [];
  for (let i = 0; i < 10; i++) spawned.push(pool.spawn({x: i, y: 0, z: 0, life: 1, size0: 1, r: 1, g: 1, b: 1, alpha: 1}));
  assert.equal(spawned.filter(Boolean).length, 4);
  assert.equal(pool.alive, 4);
  assert.equal(pool.px.length, 10, 'backing storage stays at the allocated capacity');
});

test('dead particles are removed and the live set stays packed at the front', () => {
  const pool = new ParticlePool(8);
  pool.spawn({x: 1, y: 0, z: 0, life: 0.1, size0: 1, r: 1, g: 0, b: 0, alpha: 1});
  pool.spawn({x: 2, y: 0, z: 0, life: 5, size0: 1, r: 0, g: 1, b: 0, alpha: 1});
  pool.spawn({x: 3, y: 0, z: 0, life: 0.1, size0: 1, r: 0, g: 0, b: 1, alpha: 1});
  pool.spawn({x: 4, y: 0, z: 0, life: 5, size0: 1, r: 1, g: 1, b: 1, alpha: 1});
  // A single step is clamped to 0.1 s, so two steps are needed to age out the short-lived pair.
  pool.step(0.1);
  pool.step(0.1);
  assert.equal(pool.alive, 2);
  const xs = [pool.px[0], pool.px[1]].sort();
  assert.deepEqual(xs, [2, 4], 'the two long-lived particles survive and keep their own data');
  assert.equal(pool.cg[0] + pool.cg[1], 2, 'colour travelled with its particle');
});

test('stepping integrates velocity, gravity and drag deterministically', () => {
  const pool = new ParticlePool(2);
  pool.spawn({x: 0, y: 10, z: 0, vx: 4, life: 9, size0: 1, r: 1, g: 1, b: 1, alpha: 1, gravity: -10});
  pool.step(0.1);
  assert.ok(Math.abs(pool.px[0] - 0.4) < 1e-5);
  assert.ok(Math.abs(pool.vy[0] + 1) < 1e-5);
  assert.ok(Math.abs(pool.py[0] - 9.9) < 1e-4);
  const damped = new ParticlePool(1);
  damped.spawn({x: 0, y: 0, z: 0, vx: 10, life: 9, size0: 1, r: 1, g: 1, b: 1, alpha: 1, drag: 2});
  damped.step(0.1);
  assert.ok(damped.vx[0] < 10 && damped.vx[0] > 7.9);
});

test('a huge frame time is clamped, so one hitch cannot fling particles across the scene', () => {
  const pool = new ParticlePool(1);
  pool.spawn({x: 0, y: 0, z: 0, vx: 10, life: 9, size0: 1, r: 1, g: 1, b: 1, alpha: 1});
  pool.step(30);
  assert.ok(pool.px[0] <= 1.0001, 'at most 0.1 s of motion for one step');
});

test('lowering the live limit culls the newest surplus without reallocating', () => {
  const pool = new ParticlePool(6);
  for (let i = 0; i < 6; i++) pool.spawn({x: i, y: 0, z: 0, life: 9, size0: 1, r: 1, g: 1, b: 1, alpha: 1});
  pool.setLimit(2);
  assert.equal(pool.alive, 2);
  assert.equal(pool.limit, 2);
  pool.setLimit(100);
  assert.equal(pool.limit, 6, 'raising the limit is capped by the allocation');
});

test('clear empties the pool and keeps the allocation', () => {
  const pool = new ParticlePool(3);
  pool.spawn({x: 0, y: 0, z: 0, life: 1, size0: 1, r: 1, g: 1, b: 1, alpha: 1});
  pool.clear();
  assert.equal(pool.alive, 0);
  assert.equal(pool.capacity, 3);
});

test('the seeded generator is repeatable and stays in range', () => {
  const a = createRng(42), b = createRng(42), c = createRng(43);
  const first = Array.from({length: 20}, () => a());
  assert.deepEqual(first, Array.from({length: 20}, () => b()));
  assert.notDeepEqual(first, Array.from({length: 20}, () => c()));
  assert.ok(first.every((v) => v >= 0 && v < 1));
  const r = createRng(9);
  for (let i = 0; i < 200; i++) {
    const v = between(r, -2, 3);
    assert.ok(v >= -2 && v < 3);
  }
});
