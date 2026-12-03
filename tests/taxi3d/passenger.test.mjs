import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generatePassengers, tryPickup, pickupPassenger, tryDropoff,
  carriedPassenger, activeCount, carriedCount, dist,
  DEFAULT_PASSENGERS,
} from '../../src/taxi3d/calle-taxi/passenger.ts';

test('generatePassengers creates the requested count with valid fares', () => {
  const ps = generatePassengers(DEFAULT_PASSENGERS);
  assert.equal(ps.length, DEFAULT_PASSENGERS.count);
  for (const p of ps) {
    assert.ok(p.pickedUp === false);
    assert.ok(p.droppedOff === false);
    assert.ok(p.fare > 0);
    assert.ok(p.pos.x >= -280 && p.pos.x <= 280);
    assert.ok(p.pos.z >= -280 && p.pos.z <= 280);
  }
});

test('dist computes Euclidean distance in XZ', () => {
  assert.equal(dist(0, 0, 3, 4), 5);
  assert.equal(dist(0, 0, 0, 0), 0);
});

test('tryPickup finds a passenger within pickup radius', () => {
  const ps = generatePassengers({...DEFAULT_PASSENGERS, count: 1});
  ps[0].pos = {x: 10, y: 0, z: 10};
  const idx = tryPickup(ps, 10, 10, DEFAULT_PASSENGERS);
  assert.equal(idx, 0);
  // Outside radius -> -1.
  const idx2 = tryPickup(ps, 100, 100, DEFAULT_PASSENGERS);
  assert.equal(idx2, -1);
  // Already picked up -> skipped.
  ps[0].pickedUp = true;
  const idx3 = tryPickup(ps, 10, 10, DEFAULT_PASSENGERS);
  assert.equal(idx3, -1);
});

test('pickupPassenger marks a passenger picked up without mutating input', () => {
  const ps = generatePassengers({...DEFAULT_PASSENGERS, count: 1});
  assert.ok(ps[0].pickedUp === false);
  const next = pickupPassenger(ps, 0);
  assert.notStrictEqual(next, ps);
  assert.ok(ps[0].pickedUp === false, 'input not mutated');
  assert.ok(next[0].pickedUp === true);
  // Out of range index returns unchanged.
  assert.equal(pickupPassenger(ps, 99), ps);
});

test('tryDropoff earns fare when at destination', () => {
  const ps = generatePassengers({...DEFAULT_PASSENGERS, count: 1});
  ps[0].pickedUp = true;
  ps[0].destination = {x: 10, y: 0, z: 10};
  const {passengers: next, fare} = tryDropoff(ps, 10, 10, DEFAULT_PASSENGERS);
  assert.equal(next[0].droppedOff, true);
  assert.ok(fare > 0);
  assert.equal(fare, ps[0].fare);
});

test('tryDropoff returns 0 when not at destination', () => {
  const ps = generatePassengers({...DEFAULT_PASSENGERS, count: 1});
  ps[0].pickedUp = true;
  ps[0].destination = {x: 100, y: 0, z: 100};
  const {fare} = tryDropoff(ps, 0, 0, DEFAULT_PASSENGERS);
  assert.equal(fare, 0);
});

test('tryDropoff returns 0 when no passenger is carried', () => {
  const ps = generatePassengers({...DEFAULT_PASSENGERS, count: 1});
  const {fare} = tryDropoff(ps, 0, 0, DEFAULT_PASSENGERS);
  assert.equal(fare, 0);
});

test('carriedPassenger returns the picked-up passenger', () => {
  const ps = generatePassengers({...DEFAULT_PASSENGERS, count: 2});
  ps[0].pickedUp = true;
  const c = carriedPassenger(ps);
  assert.ok(c);
  assert.equal(c.id, ps[0].id);
  assert.equal(carriedPassenger([]), null);
});

test('activeCount counts passengers not yet dropped off', () => {
  const ps = generatePassengers({...DEFAULT_PASSENGERS, count: 3});
  ps[0].droppedOff = true;
  assert.equal(activeCount(ps), 2);
  ps[1].droppedOff = true;
  assert.equal(activeCount(ps), 1);
});

test('carriedCount counts picked-up but not dropped-off passengers', () => {
  const ps = generatePassengers({...DEFAULT_PASSENGERS, count: 2});
  assert.equal(carriedCount(ps), 0);
  ps[0].pickedUp = true;
  assert.equal(carriedCount(ps), 1);
  ps[0].droppedOff = true;
  assert.equal(carriedCount(ps), 0);
});
