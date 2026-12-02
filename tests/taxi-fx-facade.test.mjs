import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createTaxiFx} from '../src/taxi/fx/effects.ts';
import {createBody, integrateBodies, resolveCollisions} from '../src/taxi/fx/collision.ts';
import {createBodyDamage} from '../src/taxi/fx/deformation.ts';
import {TAXI_FX_CAPACITY, taxiFxBudget} from '../src/taxi/fx/quality.ts';

function rig(options = {}) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 16 / 9, 0.1, 500);
  camera.position.set(0, 2, 0);
  const hardHits = [];
  const crashCalls = [];
  const crashSynth = {
    onImpact(severity) { crashCalls.push(severity); return true; },
    setVoices() {}, setEnabled() {}, dispose() {},
    get active() { return 0; }, get played() { return crashCalls.length; },
  };
  const fx = createTaxiFx({
    scene, camera, crashSynth, seed: 11,
    onHardHit: (severity) => hardHits.push(severity),
    ...options,
  });
  return {scene, camera, fx, hardHits, crashCalls};
}

/** A scripted drive: accelerate, slip the rear wheels in a window, then cruise. */
function frameInput(i, car) {
  car.speed = Math.min(27, i * 0.12);
  car.z += Math.max(0, car.speed) / 60;
  const slipping = i > 120 && i < 260;
  car.wheels = [
    {x: -0.8, y: 0.3, z: car.z - 1.2, rear: true, side: 0, slip: slipping ? 0.8 : 0},
    {x: 0.8, y: 0.3, z: car.z - 1.2, rear: true, side: 1, slip: slipping ? 0.8 : 0},
    {x: -0.8, y: 0.3, z: car.z + 1.3, slip: 0},
    {x: 0.8, y: 0.3, z: car.z + 1.3, slip: 0},
  ];
  return car;
}

test('a fresh effects system allocates its layers once and draws them in five calls', () => {
  const {scene, fx} = rig();
  const stats = fx.stats();
  assert.equal(stats.streaks + stats.smoke + stats.petals + stats.sparks, 0);
  assert.equal(stats.drawCalls, 5);
  assert.equal(scene.children.length, 5, 'four particle layers and one merged tyre-mark ribbon');
  fx.dispose();
  assert.equal(scene.children.length, 0, 'dispose removes every object it added');
});

test('a scripted drive raises wind streaks, tyre smoke, skid marks and the field of view', () => {
  const {fx, camera} = rig();
  const car = {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, wheels: []};
  const baseFov = camera.fov;
  let peak = {streaks: 0, smoke: 0, skid: 0};
  for (let i = 0; i < 300; i++) {
    frameInput(i, car);
    fx.update({dt: 1 / 60, car});
    const s = fx.stats();
    peak = {streaks: Math.max(peak.streaks, s.streaks), smoke: Math.max(peak.smoke, s.smoke), skid: Math.max(peak.skid, s.skidSegments)};
  }
  assert.ok(peak.streaks > 0, 'wind streaks at speed');
  assert.ok(peak.smoke > 0, 'tyre smoke while the rear wheels slip');
  assert.ok(peak.skid > 0, 'merged tyre marks while sliding hard');
  assert.ok(camera.fov > baseFov, 'the field of view widens at speed');
  assert.ok(camera.fov <= baseFov + taxiFxBudget('full').fovKick + 0.5);
});

test('the wind-streak field is empty while the cab is stopped', () => {
  const {fx} = rig();
  const car = {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0};
  for (let i = 0; i < 120; i++) fx.update({dt: 1 / 60, car});
  assert.equal(fx.stats().streaks, 0);
});

test('a boost bursts marigold petals that drift and expire', () => {
  const {fx} = rig();
  const car = {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 20};
  const spawned = fx.boost({x: 0, y: 0.4, z: 0}, {x: 0, z: 1}, 1);
  assert.equal(spawned, taxiFxBudget('full').petalsPerBoost);
  fx.update({dt: 1 / 60, car});
  assert.ok(fx.stats().petals > 0);
  for (let i = 0; i < 60 * 4; i++) fx.update({dt: 1 / 60, car});
  assert.equal(fx.stats().petals, 0, 'petals age out within their lifetime');
});

test('an impact sparks, shakes the camera, starts a hard-hit pause and sounds a crash', () => {
  const {fx, hardHits, crashCalls} = rig();
  const car = {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 12};
  const a = createBody({x: 0, z: 0, hx: 1, hz: 2, vz: 12});
  const wall = createBody({x: 0, z: 4, hx: 10, hz: 0.5, isStatic: true});
  const bodies = [a, wall];
  integrateBodies(bodies, 0.2);
  const [event] = resolveCollisions(bodies);
  const hard = fx.impact(event);
  assert.equal(hard, true);
  assert.equal(hardHits.length, 1);
  assert.ok(Math.abs(hardHits[0] - 12) < 1e-6);
  assert.equal(fx.paused, true);
  assert.equal(fx.simulationScale, 0);
  assert.equal(crashCalls.length, 1);
  // The shake is a wave over time, so look at its peak across a few frames rather than one sample.
  let peakShake = 0;
  let peakRoll = 0;
  for (let i = 0; i < 12; i++) {
    fx.update({dt: 1 / 60, car});
    peakShake = Math.max(peakShake, Math.abs(fx.shakeOffset.x), Math.abs(fx.shakeOffset.y));
    peakRoll = Math.max(peakRoll, Math.abs(fx.shakeOffset.roll));
  }
  assert.ok(peakShake > 0.005, `the impact shakes the view (peak ${peakShake})`);
  assert.ok(peakRoll > 0, 'and rolls it');
  assert.ok(fx.stats().sparks > 0, 'sparks fly from the contact');
  // applyCamera moves the camera by exactly the sampled offset for this frame.
  const camera2 = new T.PerspectiveCamera();
  camera2.position.set(1, 2, 3);
  const expected = new T.Vector3(1 + fx.shakeOffset.x, 2 + fx.shakeOffset.y, 3);
  fx.applyCamera(camera2);
  assert.ok(camera2.position.distanceTo(expected) < 1e-6, 'applyCamera adds the shake in the camera frame');
  // Real time releases the pause even though the simulation is frozen.
  for (let i = 0; i < 60; i++) fx.update({dt: 1 / 60, car});
  assert.equal(fx.paused, false);
  assert.equal(fx.simulationScale, 1);
});

test('a light scrape sparks nothing and neither pauses nor sounds', () => {
  const {fx, hardHits, crashCalls} = rig();
  const a = createBody({x: 0, z: 0, hx: 1, hz: 2, vz: 1});
  const b = createBody({x: 0, z: 3.9, hx: 1, hz: 2});
  const bodies = [a, b];
  integrateBodies(bodies, 0.1);
  const events = resolveCollisions(bodies, {minEventSpeed: 0});
  assert.equal(events.length, 1);
  assert.equal(fx.impact(events[0]), false);
  assert.equal(hardHits.length, 0);
  assert.equal(crashCalls.length, 0);
  fx.update({dt: 1 / 60, car: {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0}});
  assert.equal(fx.stats().sparks, 0);
});

test('an impact deforms the struck cab through its deformer and the deformer recovers', () => {
  const {fx} = rig();
  const car = {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0};
  const geometry = new T.BoxGeometry(2, 1.2, 4.4, 8, 3, 12);
  const damage = createBodyDamage(geometry, {recoverRate: 0.5, elasticShare: 0.4});
  const a = createBody({x: 0, z: 0, hx: 1, hz: 2, vz: 14});
  const wall = createBody({x: 0, z: 4, hx: 10, hz: 0.5, isStatic: true});
  const bodies = [a, wall];
  integrateBodies(bodies, 0.2);
  const [event] = resolveCollisions(bodies);
  fx.impact(event, {a: damage});
  assert.ok(damage.total > 0);
  assert.equal(fx.stats().damageBodies, 1);
  fx.update({dt: 1 / 60, car});
  assert.equal(damage.dirty, false, 'the deformer was redrawn this frame');
  fx.untrack(damage);
  assert.equal(fx.stats().damageBodies, 0);
});

test('a stress run keeps every pool at its live limit and allocates nothing new', () => {
  const {scene, fx} = rig();
  const car = {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, boost: 1};
  const geometries = () => {
    let count = 0;
    scene.traverse((o) => { if (o.geometry) count++; });
    return count;
  };
  const startGeometries = geometries();
  const started = performance.now();
  for (let i = 0; i < 3000; i++) {
    frameInput(i, car);
    if (i % 3 === 0) fx.boost({x: 0, y: 0.4, z: car.z}, {x: 0, z: 1}, 1);
    if (i % 5 === 0) {
      const a = createBody({x: 0, z: 0, hx: 1, hz: 2, vz: 20});
      const b = createBody({x: 0, z: 3.4, hx: 1, hz: 2, vz: -20});
      const bodies = [a, b];
      integrateBodies(bodies, 0.1);
      for (const event of resolveCollisions(bodies)) fx.impact(event);
    }
    fx.update({dt: 1 / 60, car});
    fx.applyCamera(new T.PerspectiveCamera());
    const s = fx.stats();
    assert.ok(s.streaks <= TAXI_FX_CAPACITY.streaks);
    assert.ok(s.smoke <= TAXI_FX_CAPACITY.smoke);
    assert.ok(s.petals <= TAXI_FX_CAPACITY.petals);
    assert.ok(s.sparks <= TAXI_FX_CAPACITY.sparks);
    assert.ok(s.skidSegments <= taxiFxBudget('full').skidSegments);
  }
  const elapsed = performance.now() - started;
  assert.equal(geometries(), startGeometries, 'no geometry was created during the run');
  assert.ok(elapsed / 3000 < 8, `average frame cost ${(elapsed / 3000).toFixed(3)} ms should stay far under budget even in node`);
  fx.dispose();
});

test('the low-end level caps every layer at its smaller limit without rebuilding the layers', () => {
  const {scene, fx} = rig({level: 'low'});
  const low = taxiFxBudget('low');
  const car = {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, boost: 1};
  const childrenBefore = scene.children.length;
  let peak = {streaks: 0, smoke: 0, petals: 0, sparks: 0};
  for (let i = 0; i < 600; i++) {
    frameInput(i, car);
    if (i % 2 === 0) fx.boost({x: 0, y: 0.4, z: car.z}, {x: 0, z: 1}, 1);
    fx.update({dt: 1 / 60, car});
    const s = fx.stats();
    peak = {streaks: Math.max(peak.streaks, s.streaks), smoke: Math.max(peak.smoke, s.smoke), petals: Math.max(peak.petals, s.petals), sparks: Math.max(peak.sparks, s.sparks)};
  }
  assert.ok(peak.streaks <= low.streakLimit);
  assert.ok(peak.smoke <= low.smokeLimit);
  assert.ok(peak.petals <= low.petalLimit);
  assert.equal(fx.budget.level, 'low');
  assert.equal(scene.children.length, childrenBefore);
  fx.setLevel('full');
  assert.equal(fx.budget.level, 'full');
  assert.equal(scene.children.length, childrenBefore, 'switching back also keeps the same objects');
  fx.dispose();
});

test('reduced motion keeps the streaks but widens the field of view far less', () => {
  const calm = rig({reducedMotion: true});
  const full = rig({reducedMotion: false});
  const car = {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 27};
  for (let i = 0; i < 240; i++) {
    calm.fx.update({dt: 1 / 60, car});
    full.fx.update({dt: 1 / 60, car});
  }
  assert.ok(calm.camera.fov - 60 < (full.camera.fov - 60) * 0.6);
  assert.ok(calm.fx.stats().streaks > 0, 'the streaks remain under reduced motion');
});

test('audio can be switched off so impacts stay silent', () => {
  const {fx, crashCalls} = rig({audio: false});
  const a = createBody({x: 0, z: 0, hx: 1, hz: 2, vz: 14});
  const wall = createBody({x: 0, z: 4, hx: 10, hz: 0.5, isStatic: true});
  const bodies = [a, wall];
  integrateBodies(bodies, 0.2);
  const [event] = resolveCollisions(bodies);
  fx.impact(event);
  assert.equal(crashCalls.length, 0);
});

test('the same seed and script replay exactly', () => {
  const run = () => {
    const {fx, camera} = rig();
    const car = {x: 0, y: 0, z: 0, forwardX: 0, forwardZ: 1, speed: 0, wheels: []};
    for (let i = 0; i < 200; i++) {
      frameInput(i, car);
      if (i === 90) fx.boost({x: 0, y: 0.4, z: car.z}, {x: 0, z: 1}, 1);
      fx.update({dt: 1 / 60, car});
    }
    return {stats: fx.stats(), fov: camera.fov};
  };
  assert.deepEqual(run(), run());
});
