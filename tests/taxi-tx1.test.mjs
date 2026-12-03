import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { fileURLToPath } from 'node:url';
import { sourceURL } from './helpers/source-loader.mjs';

const MODEL_URL = await sourceURL(fileURLToPath(new URL('../src/taxi/tx1/taxi-model.ts', import.meta.url)));
const {
  Car,
  DEFAULT_SPEC,
  FareMeter,
  DEFAULT_FARE_OPTIONS,
  buildHud,
  wrapAngle,
  Radio,
} = await import(MODEL_URL);

/** Drive the car straight toward a target for `seconds`. */
function driveTowards(car, tx, tz, seconds, { throttle = 1, brake = 0, steer = 0, handbrake = false } = {}) {
  const steps = Math.ceil(seconds / 0.02);
  for (let i = 0; i < steps; i++) {
    const dx = tx - car.state.x;
    const dz = tz - car.state.z;
    const desired = Math.atan2(dx, dz);
    let steerNow = steer;
    if (steerNow === 0) {
      const diff = ((desired - car.state.heading + Math.PI) % (Math.PI * 2)) - Math.PI;
      steerNow = Math.max(-1, Math.min(1, diff / 0.6));
    }
    car.update({ throttle, brake, steer: steerNow, handbrake }, 0.02);
  }
}

test('wrapAngle normalises to (-PI, PI]', () => {
  assert.equal(wrapAngle(0), 0);
  assert.equal(wrapAngle(Math.PI), Math.PI);
  assert.equal(wrapAngle(-Math.PI), Math.PI); // normalises to +PI
  assert.equal(wrapAngle(Math.PI * 3), Math.PI);
  assert.equal(wrapAngle(-Math.PI * 3), Math.PI);
  assert.ok(wrapAngle(0.25) > 0 && wrapAngle(0.25) < Math.PI);
});

test('car accelerates forward and clamps at max speed', () => {
  const car = new Car(DEFAULT_SPEC, 0, 0, 0);
  for (let i = 0; i < 200; i++) car.update({ throttle: 1, brake: 0, steer: 0, handbrake: false }, 0.02);
  assert.ok(car.state.speed > 0);
  assert.ok(car.state.speed <= DEFAULT_SPEC.maxSpeed + 0.01);
  assert.ok(car.state.z > 0); // heading 0 -> forward is +Z
});

test('car brakes to a stop without reversing', () => {
  const car = new Car(DEFAULT_SPEC, 0, 0, 0);
  for (let i = 0; i < 100; i++) car.update({ throttle: 1, brake: 0, steer: 0, handbrake: false }, 0.02);
  assert.ok(car.state.speed > 5);
  // Brake until stopped (cap the loop so a plain brake cannot reverse).
  let stopped = false;
  for (let i = 0; i < 80; i++) {
    car.update({ throttle: 0, brake: 1, steer: 0, handbrake: false }, 0.02);
    if (Math.abs(car.state.speed) < 0.05) { stopped = true; break; }
  }
  assert.ok(stopped, 'the car comes to a stop');
  assert.ok(car.state.speed >= -0.1, 'a plain brake does not reverse');
});

test('car can reverse from a standstill', () => {
  const car = new Car(DEFAULT_SPEC, 0, 0, 0);
  for (let i = 0; i < 50; i++) car.update({ throttle: 1, brake: 0, steer: 0, handbrake: false }, 0.02);
  assert.ok(car.state.speed > 0);
  for (let i = 0; i < 80; i++) car.update({ throttle: 0, brake: 1, steer: 0, handbrake: false }, 0.02);
  assert.ok(car.state.speed <= 0.5, 'stopped or crawling');
  // Brake while stopped: reverse.
  for (let i = 0; i < 100; i++) car.update({ throttle: 0, brake: 1, steer: 0, handbrake: false }, 0.02);
  assert.ok(car.state.speed < 0, 'brake at a standstill backs up');
  assert.ok(car.state.speed >= -DEFAULT_SPEC.reverseMaxSpeed);
});

test('steering changes heading only when moving', () => {
  const still = new Car(DEFAULT_SPEC, 0, 0, 0);
  still.update({ throttle: 0, brake: 0, steer: 1, handbrake: false }, 0.05);
  assert.equal(still.state.heading, 0);

  const moving = new Car(DEFAULT_SPEC, 0, 0, 0);
  for (let i = 0; i < 40; i++) moving.update({ throttle: 1, brake: 0, steer: 1, handbrake: false }, 0.02);
  assert.ok(moving.state.heading > 0, 'turning right should rotate heading toward +X');
});

test('handbrake drift yaws harder and bleeds speed', () => {
  const a = new Car(DEFAULT_SPEC, 0, 0, 0);
  const b = new Car(DEFAULT_SPEC, 0, 0, 0);
  // Bring both up to cruising speed straight ahead.
  for (let i = 0; i < 90; i++) {
    a.update({ throttle: 1, brake: 0, steer: 0, handbrake: false }, 0.02);
    b.update({ throttle: 1, brake: 0, steer: 0, handbrake: false }, 0.02);
  }
  assert.ok(a.state.speed > 8 && b.state.speed > 8);
  assert.ok(Math.abs(a.state.speed - b.state.speed) < 1);
  // Full-lock steer at full throttle; only the handbrake car drifts. A short
  // window keeps speeds near-equal so the drift yaw bonus is what decides.
  for (let i = 0; i < 12; i++) {
    a.update({ throttle: 1, brake: 0, steer: 1, handbrake: false }, 0.02);
    b.update({ throttle: 1, brake: 0, steer: 1, handbrake: true }, 0.02);
  }
  assert.ok(b.yawTotal > a.yawTotal, 'drift yaws more');
  assert.ok(b.state.speed < a.state.speed, 'drift bleeds speed');
});

test('collision pushes the car out of an obstacle and damps speed', () => {
  const car = new Car(DEFAULT_SPEC, 0, 0, 0);
  const obstacle = { x: 0, z: 10, halfX: 2, halfZ: 2, kind: 'building' };
  let collided = false;
  let maxZ = 0;
  for (let i = 0; i < 500; i++) {
    collided = car.update({ throttle: 1, brake: 0, steer: 0, handbrake: false }, 0.02, [obstacle]);
    maxZ = Math.max(maxZ, car.state.z);
    if (collided) break;
  }
  assert.ok(collided, 'should collide with the building');
  assert.ok(maxZ < obstacle.z - obstacle.halfZ + 0.5, 'car should stop around the building');
  assert.ok(car.state.speed < 2, 'speed should be damped after impact');
});

test('fare machine: call -> pickup -> ride -> dropoff -> payment -> idle', () => {
  const meter = new FareMeter({ callInterval: 0.2, pickupRadius: 4, dropoffRadius: 4, paymentDelay: 0.2 });
  const car = new Car(DEFAULT_SPEC, 0, 0, 0);

  // Idle until the first call.
  meter.update(0, 0, 0.3);
  assert.ok(meter.state === 'CALL', 'a call should be offered');
  assert.ok(meter.fare, 'fare exists');

  const pickup = meter.fare.pickup;
  const dest = meter.fare.destination;

  // Drive to the pickup stop.
  driveTowards(car, pickup.x, pickup.z, 6);
  const events1 = meter.update(car.state.x, car.state.z, 0.05);
  assert.ok(events1.some((e) => e.kind === 'pickup'), 'should pick up');
  assert.equal(meter.state, 'PICKUP');

  // After boarding, ride toward the destination.
  for (let i = 0; i < 10; i++) meter.update(car.state.x, car.state.z, 0.2);
  assert.equal(meter.state, 'RIDE');

  driveTowards(car, dest.x, dest.z, 8);
  const events2 = meter.update(car.state.x, car.state.z, 0.05);
  assert.ok(events2.some((e) => e.kind === 'dropoff'), 'should dropoff');
  assert.ok(meter.state === 'PAYMENT' || meter.state === 'IDLE', 'payment or idle after dropoff');
  assert.ok(meter.faresCompleted >= 1, 'at least one fare completed');
  assert.ok(meter.money > 0, 'money earned');
  assert.ok(meter.tips >= 0, 'tips tracked');
});

test('timer penalty deducts money and derails the fare', () => {
  const meter = new FareMeter({
    callInterval: 0.2,
    pickupRadius: 4,
    dropoffRadius: 4,
    paymentDelay: 0.2,
    penaltyFee: 25,
  });
  const car = new Car(DEFAULT_SPEC, 0, 0, 0);

  meter.update(0, 0, 0.3);
  assert.equal(meter.state, 'CALL');
  const moneyBefore = meter.money;

  // Let the timer expire without driving to the pickup.
  meter.update(car.state.x, car.state.z, meter.fare.timer + 1);
  assert.equal(meter.state, 'PENALTY');
  assert.ok(meter.penalties >= 1);
  assert.ok(meter.money <= moneyBefore, 'penalty should not increase money');
});

test('waypoint arrow points at the pickup then the destination', () => {
  const meter = new FareMeter({ callInterval: 0.2, pickupRadius: 4, dropoffRadius: 4, paymentDelay: 0.2 });
  const car = new Car(DEFAULT_SPEC, 0, 0, 0);
  assert.equal(meter.waypoint(0, 0, 0), null, 'no waypoint while idle');

  meter.update(0, 0, 0.3);
  const wp = meter.waypoint(0, 0, car.state.heading);
  assert.ok(wp, 'waypoint exists during a call');
  assert.ok(wp.distance > 0);
  assert.ok(Number.isFinite(wp.angle));

  // Drive onto the pickup.
  driveTowards(car, meter.fare.pickup.x, meter.fare.pickup.z, 6);
  meter.update(car.state.x, car.state.z, 0.2);
  for (let i = 0; i < 8; i++) meter.update(car.state.x, car.state.z, 0.2); // into RIDE
  const wp2 = meter.waypoint(car.state.x, car.state.z, car.state.heading);
  assert.ok(wp2, 'ride has a waypoint');
  assert.ok(wp2.distance > 0);
});

test('buildHud reports speed in km/h and current fare state', () => {
  const meter = new FareMeter({ callInterval: 0.2 });
  const car = new Car(DEFAULT_SPEC, 0, 0, 0);
  const radio = new Radio();
  car.update({ throttle: 1, brake: 0, steer: 0, handbrake: false }, 0.05);
  const hud = buildHud(meter.state, meter, car, radio, null);
  assert.equal(hud.speedKmh, car.state.speed * 3.6);
  assert.equal(hud.state, 'IDLE');
  assert.equal(hud.faresCompleted, 0);
  assert.equal(hud.money, 0);
  assert.equal(hud.timer, null);
  assert.ok(radio.state.track.duration > 0);
  assert.ok(radio.state.track.name.length > 0);
});

test('createTaxiGame integrates with Three.js and steps without a real renderer', async () => {
  const { JSDOM } = await import('jsdom');
  const { fileURLToPath } = await import('node:url');
  const { sourceURL } = await import('./helpers/source-loader.mjs');

  const { window } = new JSDOM('', { url: 'https://school.test', pretendToBeVisual: true });
  const { performance } = await import('node:perf_hooks');
  const original = Object.getOwnPropertyDescriptors(globalThis);
  const frames = [];
  const install = {
    window,
    document: window.document,
    performance,
    requestAnimationFrame: (cb) => { frames.push(cb); return 1; },
    cancelAnimationFrame: () => {},
  };
  for (const [key, value] of Object.entries(install)) {
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }

  try {
    const three = import.meta.resolve('three');
    const stub = `export * from '${three}';
      export class WebGLRenderer {
        domElement = document.createElement('canvas');
        setPixelRatio() {}
        setSize() {}
        render() {}
        dispose() {}
        forceContextLoss() {}
      }`;
    const stubURL = 'data:text/javascript;base64,' + Buffer.from(stub).toString('base64');
    const url = await sourceURL(fileURLToPath(new URL('../src/taxi/tx1/taxi-game.ts', import.meta.url)));
    let source = Buffer.from(url.split(',')[1], 'base64').toString().replace(three, stubURL);
    const { createTaxiGame } = await import(
      'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
    );

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(60, 2, 0.1, 500);
    const container = document.createElement('div');
    const huds = [];
    const events = [];
    const game = createTaxiGame(scene, camera, {
      container,
      onHudUpdate: (hud) => huds.push(hud),
      onFareEvent: (kind, fare) => events.push({ kind, id: fare?.id ?? null }),
      onCollision: () => {},
    });

    game.setInputs({ throttle: 1, brake: 0, steer: 0, handbrake: false });
    let now = performance.now();
    for (let i = 0; i < 12; i++) {
      now += 20;
      const cb = frames.shift();
      assert.ok(cb, 'frame callback available');
      cb(now);
    }
    assert.ok(huds.length > 0, 'onHudUpdate fired during stepping');
    const last = huds[huds.length - 1];
    assert.equal(typeof last.state, 'string');
    assert.ok(last.money >= 0);
    assert.ok(Number.isFinite(last.speedKmh));
    assert.ok(container.querySelector('canvas'), 'renderer canvas appended to container');

    game.dispose();
  } finally {
    window.close();
    for (const key of Object.keys(install)) {
      if (original[key]) Object.defineProperty(globalThis, key, original[key]);
      else delete globalThis[key];
    }
  }
});
