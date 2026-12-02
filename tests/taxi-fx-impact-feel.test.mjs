import test from 'node:test';
import assert from 'node:assert/strict';
import {createCameraShake} from '../src/taxi/fx/camera-shake.ts';
import {createHitPause} from '../src/taxi/fx/hit-pause.ts';

test('camera shake is silent at rest and decays back to rest', () => {
  const shake = createCameraShake();
  const out = {x: 1, y: 1, z: 1, roll: 1};
  shake.sample(out);
  assert.deepEqual(out, {x: 0, y: 0, z: 0, roll: 0});
  shake.add(1);
  for (let i = 0; i < 200; i++) shake.update(1 / 60);
  assert.equal(shake.trauma, 0);
  shake.sample(out);
  assert.deepEqual(out, {x: 0, y: 0, z: 0, roll: 0});
});

test('shake grows with trauma squared, so a hard hit jolts far more than a bump', () => {
  const small = createCameraShake();
  const big = createCameraShake();
  small.add(0.2);
  big.add(0.9);
  const a = small.sample({x: 0, y: 0, z: 0, roll: 0});
  const b = big.sample({x: 0, y: 0, z: 0, roll: 0});
  const magA = Math.hypot(a.x, a.y), magB = Math.hypot(b.x, b.y);
  assert.ok(magB > magA * 5, `${magB} should dwarf ${magA}`);
  assert.ok(magB <= 0.16 + 1e-9, 'bounded by the configured maximum offset');
});

test('shake is deterministic for the same timeline and bounded by the scale', () => {
  const run = (scale) => {
    const shake = createCameraShake({scale});
    shake.add(1);
    const samples = [];
    for (let i = 0; i < 30; i++) {
      shake.update(1 / 60);
      samples.push(shake.sample({x: 0, y: 0, z: 0, roll: 0}));
    }
    return samples;
  };
  assert.deepEqual(run(1), run(1));
  const full = run(1), low = run(0.3);
  for (let i = 0; i < full.length; i++) {
    assert.ok(Math.abs(low[i].x - full[i].x * 0.3) < 1e-9, 'the same timeline scaled by the multiplier');
    assert.ok(Math.abs(low[i].roll - full[i].roll * 0.3) < 1e-9);
  }
});

test('trauma never exceeds one, however many impacts pile up', () => {
  const shake = createCameraShake();
  for (let i = 0; i < 20; i++) shake.add(0.8);
  assert.equal(shake.trauma, 1);
  shake.add(-5);
  shake.add(NaN);
  assert.equal(shake.trauma, 1);
});

test('setScale changes amplitude without losing trauma', () => {
  const shake = createCameraShake({scale: 1});
  shake.add(0.8);
  const before = shake.trauma;
  shake.setScale(0);
  assert.equal(shake.trauma, before);
  assert.deepEqual(shake.sample({x: 0, y: 0, z: 0, roll: 0}), {x: 0, y: 0, z: 0, roll: 0});
});

test('a hard hit freezes the simulation, and a light scrape does not', () => {
  const pause = createHitPause({threshold: 8, pauseSeconds: 0.8, hitStopSeconds: 0.09});
  assert.equal(pause.hit(4), false, 'a scrape below the threshold does not pause');
  assert.equal(pause.paused, false);
  assert.equal(pause.simulationScale, 1);
  assert.equal(pause.hit(12), true);
  assert.equal(pause.paused, true);
  assert.equal(pause.hitStop, true);
  assert.equal(pause.simulationScale, 0);
  assert.equal(pause.triggers, 1);
});

test('the pause runs on real time and releases after its duration', () => {
  const pause = createHitPause({pauseSeconds: 0.5, hitStopSeconds: 0.05});
  pause.hit(12);
  pause.update(0.2);
  assert.equal(pause.paused, true, 'still held after 0.2 s');
  assert.equal(pause.hitStop, false, 'the hit-stop beat ends first');
  pause.update(0.2);
  pause.update(0.2);
  assert.equal(pause.paused, false, 'released after 0.5 s of real time');
  assert.equal(pause.simulationScale, 1);
});

test('a cooldown stops a scrape from re-triggering the pause on every contact', () => {
  const pause = createHitPause({cooldownSeconds: 2});
  assert.equal(pause.hit(12), true);
  assert.equal(pause.hit(12), false, 'refused during the cooldown');
  // Each update is clamped to a quarter second, so a long hitch is walked through in steps.
  for (let i = 0; i < 9; i++) pause.update(0.25);
  assert.equal(pause.hit(12), true, 'allowed again once the cooldown has passed');
  assert.equal(pause.triggers, 2);
});

test('non-finite severities never pause the drive', () => {
  const pause = createHitPause();
  assert.equal(pause.hit(NaN), false);
  assert.equal(pause.hit(Infinity - Infinity), false);
  assert.equal(pause.paused, false);
});
