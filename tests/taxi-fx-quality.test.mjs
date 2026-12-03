import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveTaxiFxLevel, taxiFxBudget, TAXI_FX_CAPACITY} from '../src/taxi/fx/quality.ts';

const LIMIT_KEYS = ['streakLimit', 'smokeLimit', 'petalLimit', 'sparkLimit', 'skidSegments', 'streakRate', 'smokeRate', 'petalsPerBoost', 'sparksPerImpact', 'audioVoices'];

test('the low-end level resolves from explicit parameters before the device hint', () => {
  assert.equal(resolveTaxiFxLevel({search: '?taxi-fx=low'}), 'low');
  assert.equal(resolveTaxiFxLevel({search: '?fx=low'}), 'low');
  assert.equal(resolveTaxiFxLevel({search: '?quality=low'}), 'low');
  // An explicit full-quality request wins over a low-end device.
  assert.equal(resolveTaxiFxLevel({search: '?taxi-fx=full', lowEnd: true}), 'full');
  assert.equal(resolveTaxiFxLevel({search: '?quality=high', lowEnd: true}), 'full');
  assert.equal(resolveTaxiFxLevel({search: '', lowEnd: true}), 'low');
  assert.equal(resolveTaxiFxLevel({}), 'full');
  assert.equal(resolveTaxiFxLevel({search: '?taxi-fx=%%%'}), 'full');
});

test('the low budget never exceeds the full budget and stays within the allocated capacity', () => {
  const full = taxiFxBudget('full');
  const low = taxiFxBudget('low');
  for (const key of LIMIT_KEYS) assert.ok(low[key] <= full[key], `${key} should not rise on low-end`);
  assert.ok(low.deformEvery >= full.deformEvery);
  assert.ok(full.streakLimit <= TAXI_FX_CAPACITY.streaks);
  assert.ok(full.smokeLimit <= TAXI_FX_CAPACITY.smoke);
  assert.ok(full.petalLimit <= TAXI_FX_CAPACITY.petals);
  assert.ok(full.sparkLimit <= TAXI_FX_CAPACITY.sparks);
  assert.equal(full.skidSegments, TAXI_FX_CAPACITY.skidSegments);
});

test('reduced motion keeps the effects but cuts shake and the field-of-view kick', () => {
  const normal = taxiFxBudget('full');
  const calm = taxiFxBudget('full', {reducedMotion: true});
  assert.ok(calm.shakeScale < normal.shakeScale * 0.5);
  assert.ok(calm.fovKick < normal.fovKick * 0.5);
  assert.equal(calm.streakLimit, normal.streakLimit);
});

test('budgets are frozen so a caller cannot widen a live limit by mutation', () => {
  const budget = taxiFxBudget('low');
  assert.throws(() => { 'use strict'; budget.streakLimit = 9999; }, TypeError);
});
