import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from '../helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const psg = await import(await sourceURL(path.join(root, 'src/taxi3d/calle-taxi/passengers.ts')));

test('createPassengers creates waiting fares', () => {
  const passengers = psg.createPassengers(6, 3);
  assert.equal(passengers.length, 6);
  for (const p of passengers) {
    assert.equal(p.state, 'waiting');
    assert.ok(p.fare > 0);
    assert.ok(typeof p.pickup.x === 'number');
    assert.ok(typeof p.dropoff.x === 'number');
  }
});

test('tryPickup takes the nearest waiting passenger', () => {
  const passengers = psg.createPassengers(4, 3);
  const target = passengers[0];
  const picked = psg.tryPickup({ x: target.pickup.x, z: target.pickup.z }, passengers);
  assert.equal(picked, target, 'returns the picked passenger');
  assert.equal(target.state, 'in-car', 'passenger is now in car');
  const again = psg.tryPickup({ x: 999, z: 999 }, passengers);
  assert.equal(again, null, 'nothing to pick up far away');
});

test('tryDropoff completes a fare and grants a bonus', () => {
  const passengers = psg.createPassengers(4, 3);
  const p = passengers[0];
  psg.tryPickup({ x: p.pickup.x, z: p.pickup.z }, passengers);
  assert.equal(
    psg.tryDropoff({ x: 1000, z: 1000 }, p),
    false,
    'wrong dropoff does not complete'
  );
  assert.equal(p.state, 'in-car', 'still in car');
  assert.equal(
    psg.tryDropoff({ x: p.dropoff.x, z: p.dropoff.z }, p),
    true,
    'right dropoff completes'
  );
  assert.equal(p.state, 'delivered', 'passenger delivered');
});

test('deliveredCount and totalFares', () => {
  const passengers = psg.createPassengers(4, 3);
  assert.equal(psg.deliveredCount(passengers), 0);
  assert.equal(psg.totalFares(passengers), 0);
  const p = passengers[0];
  psg.tryPickup({ x: p.pickup.x, z: p.pickup.z }, passengers);
  psg.tryDropoff({ x: p.dropoff.x, z: p.dropoff.z }, p);
  assert.equal(psg.deliveredCount(passengers), 1);
  assert.equal(psg.totalFares(passengers), p.fare);
});
