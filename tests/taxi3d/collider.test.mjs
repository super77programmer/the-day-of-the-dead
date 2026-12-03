import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeCollider, boxCollider, overlaps, containsPoint, clampPoint,
  distanceTo, inflate, queryOverlaps, nearestOfKind,
} from '../../src/taxi3d/calle-taxi/collider.ts';

test('makeCollider normalises min/max regardless of argument order', () => {
  const c = makeCollider(10, 10, 0, 0, 'building');
  assert.deepEqual(c.min, {x: 0, z: 0});
  assert.deepEqual(c.max, {x: 10, z: 10});
});

test('boxCollider builds a square around a centre', () => {
  const c = boxCollider(5, 5, 2, 'car');
  assert.deepEqual(c.min, {x: 3, z: 3});
  assert.deepEqual(c.max, {x: 7, z: 7});
  assert.equal(c.kind, 'car');
});

test('overlaps detects intersecting AABBs', () => {
  const a = makeCollider(0, 0, 4, 4, 'car');
  const b = makeCollider(2, 2, 6, 6, 'building');
  assert.ok(overlaps(a, b));
  assert.ok(overlaps(b, a));
});

test('overlaps returns false for separated AABBs', () => {
  const a = makeCollider(0, 0, 2, 2, 'car');
  const b = makeCollider(5, 5, 7, 7, 'building');
  assert.ok(!overlaps(a, b));
});

test('overlaps counts touching edges as a collision', () => {
  const a = makeCollider(0, 0, 2, 2, 'car');
  const b = makeCollider(2, 0, 4, 2, 'building');
  assert.ok(overlaps(a, b));
});

test('containsPoint tests point inclusion', () => {
  const c = makeCollider(0, 0, 4, 4, 'road');
  assert.ok(containsPoint(c, 2, 2));
  assert.ok(containsPoint(c, 0, 0));
  assert.ok(containsPoint(c, 4, 4));
  assert.ok(!containsPoint(c, -1, 2));
  assert.ok(!containsPoint(c, 2, 5));
});

test('clampPoint returns the closest point inside the collider', () => {
  const c = makeCollider(0, 0, 4, 4, 'road');
  assert.deepEqual(clampPoint(c, 2, 2), {x: 2, z: 2});
  assert.deepEqual(clampPoint(c, -5, 2), {x: 0, z: 2});
  assert.deepEqual(clampPoint(c, 2, 10), {x: 2, z: 4});
  assert.deepEqual(clampPoint(c, -5, 10), {x: 0, z: 4});
});

test('distanceTo is zero inside and positive outside', () => {
  const c = makeCollider(0, 0, 4, 4, 'road');
  assert.equal(distanceTo(c, 2, 2), 0);
  assert.equal(distanceTo(c, 6, 2), 2);
  assert.equal(distanceTo(c, 2, -3), 3);
  assert.ok(distanceTo(c, 10, 10) > 0);
});

test('inflate expands a collider on all sides', () => {
  const c = makeCollider(0, 0, 4, 4, 'road');
  const big = inflate(c, 2);
  assert.deepEqual(big.min, {x: -2, z: -2});
  assert.deepEqual(big.max, {x: 6, z: 6});
  assert.equal(big.kind, 'road');
});

test('queryOverlaps returns all overlapping colliders', () => {
  const list = [
    makeCollider(0, 0, 2, 2, 'car', 'a'),
    makeCollider(1, 1, 3, 3, 'building', 'b'),
    makeCollider(10, 10, 12, 12, 'car', 'c'),
  ];
  const target = makeCollider(1.5, 1.5, 2.5, 2.5, 'car');
  const hits = queryOverlaps(list, target);
  assert.equal(hits.length, 2);
  assert.ok(hits.some(h => h.id === 'a'));
  assert.ok(hits.some(h => h.id === 'b'));
});

test('nearestOfKind finds the closest collider of a kind', () => {
  const list = [
    makeCollider(0, 0, 1, 1, 'passenger', 'near'),
    makeCollider(100, 100, 101, 101, 'passenger', 'far'),
    makeCollider(5, 5, 6, 6, 'car', 'wrongKind'),
  ];
  const nearest = nearestOfKind(list, 'passenger', 0, 0);
  assert.ok(nearest);
  assert.equal(nearest.id, 'near');
  assert.equal(nearestOfKind(list, 'car', 0, 0)?.id, 'wrongKind');
  assert.equal(nearestOfKind(list, 'speedCamera', 0, 0), null);
});
