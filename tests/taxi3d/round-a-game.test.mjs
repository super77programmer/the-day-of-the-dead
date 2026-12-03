/** Calle Taxi 3D round A · full game step, radio synth, chase camera and the headless scene build. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from './load.mjs';

const G = await load('game');
const RA = await load('radio');
const CAM = await load('camera');
const CON = await load('constants');
const PH = await load('physics');
const SCN = await load('scene');

const IDLE = {throttle: 0, brake: 0, steer: 0, handbrake: false, boost: false};
const DRIVE = {...IDLE, throttle: 1};

function drive(state, input, seconds, dt = 1 / 60) {
  let s = state;
  const events = [];
  for (let t = 0; t < seconds; t += dt) {
    s = G.stepGame(s, input, dt);
    events.push(...s.events);
  }
  return {state: s, events};
}

test('createGame is deterministic for a seed and starts on the avenue at rest', () => {
  const a = G.createGame(2026), b = G.createGame(2026);
  assert.deepEqual(a.car, b.car);
  assert.deepEqual(a.traffic, b.traffic);
  assert.equal(a.car.speed, 0);
  assert.equal(a.car.pos.x, 0);
  assert.equal(a.world.roads.length, 10);
  assert.equal(a.traffic.length, 12);
  assert.equal(a.radio.on, true);
  assert.equal(a.boostFuel, 1);
});

test('stepGame advances time and drives the cab forward on throttle', () => {
  const s0 = G.createGame(2026);
  const {state} = drive(s0, DRIVE, 3);
  assert.ok(Math.abs(state.time - 3) < 0.05, `time ${state.time}`);
  assert.ok(state.car.pos.z < s0.car.pos.z - 10, 'moved north (-Z) along the avenue');
  assert.ok(Math.abs(state.car.pos.x) < 0.5, 'stayed on the avenue');
});

test('a frame longer than MAX_FRAME is clamped, so a stall cannot teleport the cab', () => {
  const s0 = G.createGame(2026);
  const long = G.stepGame(s0, DRIVE, 5);
  assert.ok(Math.abs(long.time - G.MAX_FRAME) < 1e-9, `time advanced ${long.time}`);
  assert.ok(long.car.pos.z > s0.car.pos.z - 10, 'no huge jump');
});

test('steady driving never exceeds the boost-free top speed by much', () => {
  const {state} = drive(G.createGame(2026), DRIVE, 30);
  assert.ok(state.car.speed <= CON.MAX_SPEED + 0.5, `speed ${state.car.speed}`);
});

test('boost drains fuel only while it is held, and fuel is capped at 1', () => {
  const s0 = G.createGame(2026);
  const boosting = drive(s0, {...DRIVE, boost: true}, 2).state;
  assert.ok(boosting.boostFuel < 1 && boosting.boostFuel > 0.2, `fuel ${boosting.boostFuel}`);
  assert.equal(drive(s0, DRIVE, 2).state.boostFuel, 1);
  const empty = {...s0, boostFuel: 0};
  assert.equal(G.stepGame(empty, {...DRIVE, boost: true}, 0.1).car.boost, false, 'no boost on an empty tank');
});

test('driving the cab into a building produces bump events and counts them', () => {
  // Start the cab at a real building face and drive at it.
  const s0 = G.createGame(2026);
  const b = s0.world.buildings.find((x) => Math.abs(x.box.min.x) > 10) ?? s0.world.buildings[0];
  const face = b.box.min.x > 0 ? b.box.min.x : b.box.max.x;
  const pos = {...s0.car.pos, x: face + (b.box.min.x > 0 ? -8 : 8), z: (b.box.min.z + b.box.max.z) / 2};
  const yaw = b.box.min.x > 0 ? -Math.PI / 2 : Math.PI / 2; // face the building
  const car = {...PH.createCar(pos.x, pos.z, yaw), vel: {x: 0, z: 0}};
  const start = {...s0, car};
  const {state, events} = drive(start, DRIVE, 2);
  assert.ok(state.bumps >= 1, 'a bump was counted');
  assert.ok(events.some((e) => e.type === 'bump' && e.speed >= G.BUMP_MIN_SPEED));
});

test('driving into traffic pushes the cab out and records a traffic hit', () => {
  const s0 = G.createGame(2026);
  const target = s0.traffic[0];
  // Put the cab just behind the traffic car, moving into it at the same spot.
  const back = {x: target.pos.x + Math.sin(target.yaw) * 2, z: target.pos.z + Math.cos(target.yaw) * 2};
  // 22 m/s into a car doing about 11 m/s: a closing speed well above the bump threshold
  const car = {...PH.createCar(back.x, back.z, target.yaw), vel: {x: -Math.sin(target.yaw) * 22, z: -Math.cos(target.yaw) * 22}, speed: 22};
  const s1 = G.stepGame({...s0, car, traffic: [target]}, IDLE, 0.05);
  assert.ok(s1.events.some((e) => e.type === 'traffic-hit'), 'hit reported');
  assert.ok(s1.trafficHits >= 1);
});

test('a long slide banks points and pays them out when it ends', () => {
  let s = G.createGame(2026);
  s = drive(s, DRIVE, 4).state;
  // slide: handbrake, steer hard, keep throttle, then release to bank the points
  const slide = drive(s, {...IDLE, throttle: 0.6, steer: 1, handbrake: true}, 1.6);
  const end = drive(slide.state, {...IDLE, throttle: 1}, 2.5);
  const paid = [...slide.events, ...end.events].find((e) => e.type === 'drift-end');
  assert.ok(paid, 'a drift-end event fired');
  assert.ok(paid.points >= G.DRIFT_MIN_BANK, `banked ${paid.points}`);
  assert.ok(end.state.drift.score >= paid.points);
  assert.ok(end.state.drift.best >= paid.points);
});

test('radio: toggle and station cycling are one-shot presses, applied once per frame', () => {
  const s0 = G.createGame(2026);
  const toggled = G.stepGame(s0, {...IDLE, radioToggle: true}, 1 / 60);
  assert.equal(toggled.radio.on, false);
  assert.ok(toggled.events.some((e) => e.type === 'radio' && e.on === false));
  const next = G.stepGame(s0, {...IDLE, radioNext: true}, 1 / 60);
  assert.equal(next.radio.station, 1);
  const longFrame = G.stepGame(s0, {...IDLE, radioNext: true}, 0.2); // several sub-steps, one press
  assert.equal(longFrame.radio.station, 1, 'a long frame does not cycle more than once');
});

test('the radio cycles through three original stations and wraps', () => {
  assert.equal(RA.STATIONS.length, 3);
  let r = RA.createRadio(true);
  const names = [];
  for (let i = 0; i < 4; i++) { names.push(RA.currentStation(r).name); r = RA.nextStation(r); }
  assert.equal(new Set(names).size, 3);
  assert.equal(names[0], names[3], 'wraps back to the first station');
  assert.equal(RA.toggleRadio(r).on, false);
});

test('station loops are finite, normalised to a 0.8 peak, and exactly bars*4 beats long', () => {
  const sr = 8000;
  for (const st of RA.STATIONS) {
    const pcm = RA.renderStationLoop(st, sr, 1);
    const beat = 60 / st.bpm;
    assert.equal(pcm.length, Math.floor(4 * beat * sr));
    let peak = 0;
    for (const v of pcm) {
      assert.ok(Number.isFinite(v), 'finite sample');
      peak = Math.max(peak, Math.abs(v));
    }
    assert.ok(Math.abs(peak - 0.8) < 1e-4, `${st.id} peak ${peak}`);
    const again = RA.renderStationLoop(st, sr, 1);
    assert.deepEqual(Array.from(pcm.slice(0, 64)), Array.from(again.slice(0, 64)), 'deterministic');
  }
});

test('horn and crash renderers are short, bounded and non-silent', () => {
  const sr = 8000;
  const horn = RA.renderHorn(sr);
  const crash = RA.renderCrash(sr, 3);
  assert.ok(Math.abs(horn.length / sr - 0.6) < 0.01);
  assert.ok(Math.abs(crash.length / sr - 0.4) < 0.01);
  for (const buf of [horn, crash]) {
    let peak = 0;
    for (const v of buf) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)); }
    assert.ok(peak > 0.05 && peak <= 1.0, `peak ${peak}`);
  }
});

test('chase camera sits behind the cab, looks ahead, and converges on its ideal place', () => {
  const car = {...PH.createCar(10, 20, 0.7), vel: {x: 0, z: 0}, speed: 0};
  let cam = CAM.createChaseCamera(car);
  const f = PH.forwardOf(car.yaw);
  const behind = (cam.position.x - car.pos.x) * f.x + (cam.position.z - car.pos.z) * f.z;
  assert.ok(behind < -CAM.CHASE.distance + 1e-6, 'camera is behind the cab');
  assert.ok(Math.abs(cam.position.y - CAM.CHASE.height) < 1e-9);
  const moved = {...car, pos: {x: 30, y: 0, z: -5}, yaw: -1.2};
  for (let i = 0; i < 600; i++) cam = CAM.updateChaseCamera(cam, moved, 1 / 60);
  const g = PH.forwardOf(moved.yaw);
  const e = (cam.position.x - moved.pos.x) * g.x + (cam.position.z - moved.pos.z) * g.z;
  assert.ok(Math.abs(e + CAM.CHASE.distance) < 0.01, `converged behind at ${e}`);
});

test('chase camera widens its field of view with speed and boost', () => {
  const base = {...PH.createCar(0, 0, 0), vel: {x: 0, z: 0}, speed: 0};
  const fast = {...base, speed: CON.MAX_SPEED, boost: false};
  const boosted = {...base, speed: CON.MAX_SPEED, boost: true};
  const settle = (c) => { let k = CAM.createChaseCamera(base); for (let i = 0; i < 400; i++) k = CAM.updateChaseCamera(k, c, 1 / 60); return k.fov; };
  assert.ok(settle(fast) > settle(base) + 3);
  assert.ok(settle(boosted) > settle(fast) + 5);
});

test('scene: builds the town headlessly in a small, bounded number of objects, with finite transforms', () => {
  const state = G.createGame(2026);
  const scene = SCN.buildCityScene(state);
  const n = scene.objectCount();
  assert.ok(n > 10 && n < 80, `objects ${n}`);

  let tris = 0, lights = 0, instanced = 0;
  scene.root.traverse((o) => {
    if (o.isLight) lights += 1;
    if (o.isInstancedMesh) {
      instanced += 1;
      const count = o.count;
      assert.ok(count <= o.instanceMatrix.count, 'instance count within buffer');
      for (const v of o.instanceMatrix.array) assert.ok(Number.isFinite(v), 'finite instance matrix');
      tris += (o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3) * Math.max(1, o.count);
    } else if (o.isMesh) {
      tris += (o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3);
    }
  });
  assert.equal(lights, 2, 'one sky light and one sun');
  assert.ok(instanced >= 5, 'batched into instanced meshes');
  assert.ok(tris < 250000, `triangles ${tris}`);
});

test('scene: sync places the cab, traffic and kerbs from the state, and dispose empties the root', () => {
  let state = G.createGame(2026);
  const scene = SCN.buildCityScene(state);
  state = drive(state, DRIVE, 2).state;
  scene.sync(state);
  const cab = scene.root.children.find((c) => c.isGroup && c.children.length > 3);
  assert.ok(cab, 'cab group found');
  assert.ok(Math.abs(cab.position.z - state.car.pos.z) < 1e-9);
  assert.ok(Math.abs(cab.rotation.y - state.car.yaw) < 1e-9);
  scene.sync(state);
  scene.dispose();
  assert.equal(scene.root.children.length, 0);
});
