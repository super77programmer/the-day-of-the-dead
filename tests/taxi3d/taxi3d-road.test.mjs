import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from '../helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const road = await import(await sourceURL(path.join(root, 'src/taxi3d/calle-taxi/road.ts')));

test('buildRoads lays out 4 m lanes across the 600 x 600 m world', () => {
  const roads = road.buildRoads();
  assert.equal(roads.length, 22, 'one road each way per grid line');
  for (const r of roads) {
    assert.equal(r.width, 4, 'every lane is 4 metres wide');
    assert.ok(r.axis === 'x' || r.axis === 'z');
    assert.ok(r.min <= r.max);
  }
});

test('nearestLanePoint finds the closest lane centre-line', () => {
  const roads = road.buildRoads();
  const hit = road.nearestLanePoint({ x: 0, z: 0 }, roads);
  assert.ok(hit, 'a lane exists at the centre');
  assert.equal(hit.offset, 0, 'centre sits on a lane');
  assert.deepEqual(hit.point, { x: 0, z: 0 });

  const off = road.nearestLanePoint({ x: 10, z: 25 }, roads);
  assert.ok(off);
  assert.ok(off.offset >= 0);
});

test('snapToRoad returns a point on a lane', () => {
  const roads = road.buildRoads();
  const snapped = road.snapToRoad({ x: 10, z: 25 }, roads);
  assert.ok(snapped, 'a road is reachable from anywhere in the world');
  // snapped point lies on some road centre-line
  let onRoad = false;
  for (const r of roads) {
    const match =
      r.axis === 'z'
        ? Math.abs(snapped.z - r.fixed) < 0.01 &&
          snapped.x >= r.min &&
          snapped.x <= r.max
        : Math.abs(snapped.x - r.fixed) < 0.01 &&
          snapped.z >= r.min &&
          snapped.z <= r.max;
    if (match) onRoad = true;
  }
  assert.ok(onRoad, 'the snapped point is on a lane centre-line');
});

test('isOnRoad is true near lanes and false between them', () => {
  const roads = road.buildRoads();
  assert.ok(road.isOnRoad({ x: 0, z: 0 }, roads), 'on a lane');
  assert.ok(road.isOnRoad({ x: 2, z: 0 }, roads), 'within half a lane');
  assert.ok(
    !road.isOnRoad({ x: 100, z: 100 }, roads),
    'far between lanes is not on road'
  );
});
