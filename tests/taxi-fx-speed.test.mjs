import test from 'node:test';
import assert from 'node:assert/strict';
import {approach, fovTarget, speedRatio, streakOpacity, streakRateFor, smoothstep} from '../src/taxi/fx/speed-feel.ts';
import {taxiFxBudget} from '../src/taxi/fx/quality.ts';

test('speed is normalised to top speed and clamped, with reverse reading as magnitude', () => {
  assert.equal(speedRatio(0, 27), 0);
  assert.equal(speedRatio(27, 27), 1);
  assert.equal(speedRatio(60, 27), 1);
  assert.equal(speedRatio(-13.5, 27), 0.5);
  assert.equal(speedRatio(NaN, 27), 0);
  assert.equal(speedRatio(10, 0), 0);
});

test('the field of view widens with speed, never past the budgeted kick, and boost adds a short push', () => {
  const budget = taxiFxBudget('full');
  const rest = fovTarget(60, 0, 0, budget);
  const mid = fovTarget(60, 0.5, 0, budget);
  const top = fovTarget(60, 1, 0, budget);
  assert.equal(rest, 60);
  assert.ok(mid > rest && top > mid);
  assert.ok(top - 60 <= budget.fovKick + 1e-9);
  assert.ok(fovTarget(60, 1, 1, budget) > top, 'boost adds on top');
  // Cruising stays calm: under half the kick at half speed.
  assert.ok(mid - 60 < budget.fovKick * 0.5);
});

test('wind streaks start only near speed, and the low-end rate is lower', () => {
  const full = taxiFxBudget('full');
  const low = taxiFxBudget('low');
  assert.equal(streakRateFor(0.1, full), 0);
  assert.equal(streakRateFor(0.2, full), 0);
  assert.ok(streakRateFor(1, full) > streakRateFor(0.6, full));
  assert.ok(streakRateFor(1, low) < streakRateFor(1, full));
  assert.ok(smoothstep(0, 1, 0.5) === 0.5);
});

test('streak opacity is faint at moderate speed and strongest at top speed', () => {
  assert.ok(streakOpacity(0) < streakOpacity(1));
  assert.ok(streakOpacity(1) <= 0.7);
});

test('approach is frame-rate independent and converges toward the target', () => {
  const oneBig = approach(0, 10, 0.5, 4);
  const many = Array.from({length: 50}, () => 0.01).reduce((v, dt) => approach(v, 10, dt, 4), 0);
  assert.ok(Math.abs(oneBig - many) < 0.05, 'half a second in one step matches fifty steps');
  assert.equal(approach(3, 3, 0.1, 4), 3);
  assert.ok(approach(0, 10, 100, 4) > 9.99);
});
