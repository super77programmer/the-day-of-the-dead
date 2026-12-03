/** Calle Taxi 3D round A · city layout, traffic, passengers and speed cameras. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from './load.mjs';

const K = await load('constants');
const W = await load('city');
const T = await load('traffic');
const PS = await load('passengers');
const SC = await load('speed-cameras');
const PH = await load('physics');
const R = await load('rng');

const world = W.createWorld(2026);

test('constants match the shared contract: 600 m world, 4 m lanes', () => {
  assert.equal(K.WORLD_SIZE, 600);
  assert.equal(K.WORLD_HALF, 300);
  assert.equal(K.LANE_WIDTH, 4);
  assert.equal(K.STREET_HALF * 2, 8, 'a two-way street is two 4 m lanes');
  assert.equal(K.AVENUE_HALF * 2, 16, 'an avenue is four 4 m lanes');
});

test('roads: five north-south and five east-west, with two avenues on the centre lines', () => {
  const ns = world.roads.filter((r) => r.axis === 'ns');
  const ew = world.roads.filter((r) => r.axis === 'ew');
  assert.equal(ns.length, 5);
  assert.equal(ew.length, 5);
  const avenues = world.roads.filter((r) => r.avenue);
  assert.equal(avenues.length, 2);
  assert.ok(avenues.every((r) => r.at === 0 && r.half === K.AVENUE_HALF));
});

test('the world is generated from its seed: same seed, same city; another seed differs', () => {
  assert.deepEqual(W.createWorld(2026), W.createWorld(2026));
  assert.notDeepEqual(W.createWorld(2026).buildings, W.createWorld(7).buildings);
});

test('every building sits inside the world with at least a sidewalk from every road', () => {
  assert.ok(world.buildings.length > 80, `only ${world.buildings.length} buildings`);
  for (const b of world.buildings) {
    assert.ok(b.box.min.x >= -K.WORLD_HALF && b.box.max.x <= K.WORLD_HALF, 'x within world');
    assert.ok(b.box.min.z >= -K.WORLD_HALF && b.box.max.z <= K.WORLD_HALF, 'z within world');
    assert.ok(b.box.max.x > b.box.min.x && b.box.max.z > b.box.min.z, 'non-empty footprint');
    for (const r of world.roads) {
      if (r.axis === 'ns') {
        assert.ok(!(b.box.min.x < r.at + r.half && b.box.max.x > r.at - r.half), 'x-band clear of north-south road');
      } else {
        assert.ok(!(b.box.min.z < r.at + r.half && b.box.max.z > r.at - r.half), 'z-band clear of east-west road');
      }
    }
    assert.ok(b.height >= 8 && b.height <= 30, `height ${b.height}`);
  }
});

test('buildings never overlap each other', () => {
  const bs = world.buildings.map((b) => b.box);
  for (let i = 0; i < bs.length; i++) {
    for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], b = bs[j];
      const overlap = a.min.x < b.max.x && a.max.x > b.min.x && a.min.z < b.max.z && a.max.z > b.min.z;
      assert.ok(!overlap, `buildings ${i} and ${j} overlap`);
    }
  }
});

test('passenger kerbs are on the sidewalk: off the road and clear of every building', () => {
  assert.equal(world.stops.length, 10);
  for (const p of world.stops) {
    assert.equal(W.isOnRoad(world, p.x, p.z), false, `kerb ${p.x},${p.z} is on the road`);
    const inside = world.buildings.some((b) => p.x > b.box.min.x && p.x < b.box.max.x && p.z > b.box.min.z && p.z < b.box.max.z);
    assert.equal(inside, false, `kerb ${p.x},${p.z} is inside a building`);
  }
});

test('speed cameras sit on the road: avenues at 50 km/h, streets at 30 km/h', () => {
  assert.equal(world.cameraSpots.length, 6);
  for (const c of world.cameraSpots) {
    assert.ok(W.isOnRoad(world, c.pos.x, c.pos.z), `camera ${c.pos.x},${c.pos.z} is off the road`);
    const avenue = c.pos.x === 0 || c.pos.z === 0;
    assert.ok(Math.abs(c.limit - (avenue ? K.SPEED_LIMIT_AVENUE : K.SPEED_LIMIT_STREET)) < 1e-9);
  }
});

test('traffic rings are rectangles whose lane sits to the right of travel (right-hand traffic)', () => {
  assert.equal(world.rings.length, 2);
  for (const ring of world.rings) {
    const pts = ring.points;
    assert.equal(pts.length, 4, 'a rectangle');
    for (let i = 0; i < 4; i++) {
      const a = pts[i], b = pts[(i + 1) % 4];
      const mid = {x: (a.x + b.x) / 2, z: (a.z + b.z) / 2};
      const yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      const right = PH.rightOf(yaw);
      // The loop is clockwise seen from above, so the ring centre is on the car's right and
      // the lane runs inside the ring, one traffic-lane offset in from the road centre line.
      assert.ok(right.x * -mid.x + right.z * -mid.z > 0, `segment ${i} keeps its lane on the right`);
    }
  }
  // Lanes are one lane offset in from the road centre lines at 120 and 240 m.
  assert.equal(world.rings[0].points[0].x, -(120 - K.TRAFFIC_LANE_OFFSET));
  assert.equal(world.rings[1].points[0].x, -(240 - K.TRAFFIC_LANE_OFFSET));
});

test('the start position is on the avenue, clear of buildings', () => {
  const start = {x: 0, z: 60};
  assert.equal(W.isOnRoad(world, start.x, start.z), true);
  assert.equal(W.surfaceAt(world, start.x, start.z), 'road');
  assert.equal(W.surfaceAt(world, 200, 200), 'verge');
});

test('rings are closed loops with correct arc length and positions', () => {
  const ring = T.makeRing(world.rings[0]);
  // a square of half-size 118 has perimeter 4 * 236
  assert.ok(Math.abs(ring.length - 4 * 236) < 1e-9);
  const p0 = T.pointOnRing(ring, 0);
  const pEnd = T.pointOnRing(ring, ring.length - 1e-6);
  assert.ok(Math.hypot(p0.pos.x - pEnd.pos.x, p0.pos.z - pEnd.pos.z) < 1e-3, 'loop closes');
  const mid = T.pointOnRing(ring, 118);
  assert.ok(Math.abs(mid.pos.z - (-118)) < 1e-9 && Math.abs(mid.pos.x) < 1e-9, 'half-way along the first edge');
});

test('traffic keeps every car on its ring and reaches cruise speed', () => {
  const rings = world.rings.map(T.makeRing);
  let cars = T.createTraffic(world.rings, R.createRng(3), 12);
  assert.equal(cars.length, 12);
  for (let step = 0; step < 60 * 30; step++) cars = T.stepTraffic(cars, rings, 1 / 60);
  for (const c of cars) {
    const ring = rings[c.ring];
    const onRing = T.pointOnRing(ring, c.s).pos;
    assert.ok(Math.hypot(onRing.x - c.pos.x, onRing.z - c.pos.z) < 1e-9, 'car stays on its ring');
    assert.ok(c.speed > 0 && c.speed < 14, `speed ${c.speed}`);
  }
});

test('a slow car ahead on the same loop makes the follower brake and never overlap it', () => {
  const rings = world.rings.map(T.makeRing);
  const ring = rings[0];
  let cars = [
    // a stopped car 30 m ahead of a follower already at cruise speed
    {id: 0, ring: 0, s: 40, speed: 0, cruise: 0, pos: {x: 0, z: 0}, yaw: 0, tint: 0},
    {id: 1, ring: 0, s: 10, speed: 12, cruise: 12, pos: {x: 0, z: 0}, yaw: 0, tint: 0},
  ];
  let minGap = Infinity;
  for (let step = 0; step < 60 * 12; step++) {
    cars = T.stepTraffic(cars, rings, 1 / 60);
    const gap = (((cars[0].s - cars[1].s) % ring.length) + ring.length) % ring.length;
    minGap = Math.min(minGap, gap);
  }
  assert.ok(minGap > 1, `closest approach ${minGap}`);
  assert.ok(cars[1].speed < 0.5, 'the follower came to rest behind the stopped car');
});

test('passengers: a rider waits, the cab picks up at the kerb, drives, and is paid at the drop', () => {
  const rng = R.createRng(11);
  let p = PS.createPassengers();
  let events = [];
  // wait out the first delay
  for (let i = 0; i < 200 && p.phase !== 'waiting'; i++) {
    ({state: p, events} = PS.stepPassengers(p, {x: 500, z: 500}, 0, world.stops, rng, 0.05));
  }
  assert.equal(p.phase, 'waiting');
  const pickup = world.stops[p.pickup];
  ({state: p, events} = PS.stepPassengers(p, pickup, 0, world.stops, rng, 0.05));
  assert.equal(p.phase, 'riding');
  assert.equal(events[0].type, 'pickup');
  assert.equal(events[0].name, PS.kerbName(p.pickup));

  // drive a bit, then stop at the drop
  p = {...p, meters: 400, timeLeft: 999};
  const drop = world.stops[p.dropoff];
  ({state: p, events} = PS.stepPassengers(p, drop, 0, world.stops, rng, 0.05));
  const drop_ = events.find((e) => e.type === 'dropoff');
  assert.ok(drop_, 'dropoff event');
  assert.ok(drop_.fare > 30 + 400 * 0.02 - 1, `fare ${drop_.fare}`);
  assert.equal(p.fares, 1);
  assert.equal(p.phase, 'idle');
});

test('a cab must be nearly stopped to take a fare: rolling past the kerb does not count', () => {
  const rng = R.createRng(5);
  const p = {...PS.createPassengers(), phase: 'waiting', pickup: 0, dropoff: 1, waitTimer: 0};
  const rolling = PS.stepPassengers(p, world.stops[0], 15, world.stops, rng, 0.05);
  assert.equal(rolling.state.phase, 'waiting', 'no pickup at speed');
});

test('a ride that runs out of time fails and the cab goes idle', () => {
  const rng = R.createRng(5);
  const p = {...PS.createPassengers(), phase: 'riding', pickup: 0, dropoff: 1, timeLeft: 0.01, meters: 0};
  const out = PS.stepPassengers(p, {x: 400, z: 400}, 10, world.stops, rng, 0.05);
  assert.equal(out.state.failed, 1);
  assert.equal(out.events[0].type, 'ride-failed');
});

test('a rider is always asked for a trip of at least MIN_TRIP metres', () => {
  const rng = R.createRng(99);
  for (let trial = 0; trial < 50; trial++) {
    const p = PS.stepPassengers({...PS.createPassengers(), waitTimer: 0}, {x: 0, z: 0}, 0, world.stops, rng, 0.01).state;
    const a = world.stops[p.pickup], b = world.stops[p.dropoff];
    assert.ok(p.pickup !== p.dropoff, 'pickup and drop-off differ');
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 150 || p.pickup === p.dropoff, 'long enough trip');
  }
});

test('speed camera: flashes once when the cab passes over the limit, then re-arms after pulling away', () => {
  const cams = SC.createSpeedCameras([{pos: {x: 0, z: 0}, limit: K.SPEED_LIMIT_AVENUE}]);
  const over = 25;
  let r = SC.stepSpeedCameras(cams, {x: 2, z: 0}, over);
  assert.equal(r.events.length, 1);
  assert.equal(r.events[0].type, 'flash');
  assert.ok(r.fines > 0 && r.fines <= 400);
  assert.equal(r.cameras[0].armed, false);
  // still close and still speeding: no second flash
  r = SC.stepSpeedCameras(r.cameras, {x: 1, z: 0}, over);
  assert.equal(r.events.length, 0);
  // drive well away, then re-arm
  r = SC.stepSpeedCameras(r.cameras, {x: 60, z: 0}, 10);
  assert.equal(r.cameras[0].armed, true);
});

test('a camera stays quiet below the limit and the fine rises with speed', () => {
  const cams = SC.createSpeedCameras([{pos: {x: 0, z: 0}, limit: K.SPEED_LIMIT_STREET}]);
  assert.equal(SC.stepSpeedCameras(cams, {x: 0, z: 0}, K.SPEED_LIMIT_STREET - 1).events.length, 0);
  assert.equal(SC.fineFor(K.SPEED_LIMIT_STREET, K.SPEED_LIMIT_STREET), 0);
  assert.ok(SC.fineFor(30, K.SPEED_LIMIT_STREET) > SC.fineFor(15, K.SPEED_LIMIT_STREET));
  assert.equal(SC.fineFor(200, K.SPEED_LIMIT_STREET), 400, 'capped');
});
