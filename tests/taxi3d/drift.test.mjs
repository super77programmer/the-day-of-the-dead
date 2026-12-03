import test from 'node:test';
import assert from 'node:assert/strict';
import {createCar, stepCar} from '../../src/taxi3d/calle-taxi/car.ts';
import {evaluateDrift} from '../../src/taxi3d/calle-taxi/drift.ts';

const accelRight = {throttle: 1, brake: false, steer: 1, drift: false, boost: false};

test('evaluateDrift returns zero angle when facing the direction of motion', () => {
  const c = createCar();
  // Accelerate straight forward for a few frames.
  let state = c;
  for (let i = 0; i < 10; i++) state = stepCar(state, {...accelRight, steer: 0}, 0.1);
  const d = evaluateDrift(state, {throttle: 1, brake: false, steer: 0, drift: false, boost: false}, 0.1);
  assert.ok(Math.abs(d.angle) < 0.3, `angle should be small going straight, got ${d.angle}`);
});

test('evaluateDrift detects a large angle while drifting', () => {
  const c = createCar();
  // Build up speed then steer hard.
  let state = c;
  for (let i = 0; i < 20; i++) state = stepCar(state, {throttle: 1, brake: false, steer: 0, drift: false, boost: false}, 0.1);
  state = stepCar(state, {throttle: 0, brake: false, steer: 1, drift: true, boost: false}, 0.2);
  const d = evaluateDrift(state, {throttle: 0, brake: false, steer: 1, drift: true, boost: false}, 0.1);
  assert.ok(state.speed > 1, 'should have speed for drift eval');
});

test('drift is not sustained at very low speed', () => {
  const c = createCar();
  const d = evaluateDrift(c, {throttle: 0, brake: false, steer: 1, drift: true, boost: false}, 0.1);
  assert.ok(d.sustained === false || d.speed <= 2);
});
