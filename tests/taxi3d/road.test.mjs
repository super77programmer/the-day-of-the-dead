import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoadNetwork, laneCenter, roadColliders, isOnRoad, snapToRoad,
  ROAD_SPACING, ROAD_WIDTH,
} from '../../src/taxi3d/calle-taxi/road.ts';

test('buildRoadNetwork creates a grid covering the world', () => {
  const roads = buildRoadNetwork();
  assert.ok(roads.length > 10);
  // All roads are within world bounds.
  for (const r of roads) {
    assert.ok(r.start >= -300 && r.end <= 300);
    assert.equal(r.width, ROAD_WIDTH);
    assert.equal(r.lanes, 2);
    assert.ok(r.axis === 'x' || r.axis === 'z');
  }
  // Both axes are represented.
  assert.ok(roads.some(r => r.axis === 'x'));
  assert.ok(roads.some(r => r.axis === 'z'));
});

test('road spacing matches ROAD_SPACING', () => {
  const roads = buildRoadNetwork();
  const zRoads = roads.filter(r => r.axis === 'z').map(r => r.fixed).sort((a, b) => a - b);
  for (let i = 1; i < zRoads.length; i++) {
    assert.equal(zRoads[i] - zRoads[i - 1], ROAD_SPACING);
  }
});

test('laneCenter returns offsets within the road width', () => {
  const road = {axis: 'z', fixed: 0, start: -300, end: 300, width: ROAD_WIDTH, lanes: 2};
  for (let lane = 0; lane < road.lanes; lane++) {
    const c = laneCenter(road, lane);
    assert.ok(c >= -road.width / 2 && c <= road.width / 2);
  }
  // Two lanes are at -2 and +2 (4 m wide each, centred).
  assert.equal(laneCenter(road, 0), -2);
  assert.equal(laneCenter(road, 1), 2);
});

test('roadColliders produces one collider per road', () => {
  const roads = buildRoadNetwork();
  const cols = roadColliders(roads);
  assert.equal(cols.length, roads.length);
  assert.ok(cols.every(c => c.kind === 'road'));
});

test('isOnRoad returns true on a road and false off-road', () => {
  const roads = buildRoadNetwork();
  // On a Z-axis road at fixed z.
  const zRoad = roads.find(r => r.axis === 'z');
  assert.ok(zRoad);
  assert.ok(isOnRoad(roads, 0, zRoad.fixed));
  // On an X-axis road at fixed x.
  const xRoad = roads.find(r => r.axis === 'x');
  assert.ok(xRoad);
  assert.ok(isOnRoad(roads, xRoad.fixed, 0));
  // Far off-road (between grid lines).
  assert.ok(!isOnRoad(roads, 30, 30));
});

test('snapToRoad snaps to nearest lane centreline', () => {
  const roads = buildRoadNetwork();
  const zRoad = roads.find(r => r.axis === 'z' && r.fixed === 0);
  assert.ok(zRoad);
  const snapped = snapToRoad(roads, 10, 0);
  assert.ok(snapped);
  // At z=0 (between two 4m lanes), snap lands on a lane centreline (-2 or +2).
  assert.ok(snapped.z === -2 || snapped.z === 2, `snapped to lane centre, got z=${snapped.z}`);
  assert.equal(snapped.road.fixed, 0);
  // Snapping x stays the same (we're already on the road).
  assert.equal(snapped.x, 10);
});
