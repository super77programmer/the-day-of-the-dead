import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createBodyDamage, dentDepth, dentFalloff} from '../src/taxi/fx/deformation.ts';

const panel = () => {
  const geometry = new T.BoxGeometry(2, 1.2, 4.4, 8, 3, 12);
  return geometry;
};

test('dent depth is nothing for light bumps and capped for hard hits', () => {
  assert.equal(dentDepth(2), 0);
  assert.ok(dentDepth(8) > 0);
  assert.ok(dentDepth(8) > dentDepth(5));
  assert.equal(dentDepth(200, 0.22), 0.22);
  assert.equal(dentDepth(NaN), 0);
});

test('falloff is 1 at the contact, 0 at the radius, and never negative', () => {
  assert.equal(dentFalloff(0, 0.5), 1);
  assert.equal(dentFalloff(0.5, 0.5), 0);
  assert.equal(dentFalloff(0.9, 0.5), 0);
  assert.ok(dentFalloff(0.25, 0.5) > 0 && dentFalloff(0.25, 0.5) < 1);
});

test('an impact pushes the struck vertices inward and leaves distant vertices alone', () => {
  const geometry = panel();
  const position = geometry.getAttribute('position');
  const before = Float32Array.from(position.array);
  const damage = createBodyDamage(geometry, {radius: 0.55, maxDepth: 0.22});
  // Strike the front face (+z) at the centre, pushing outward normal +z.
  damage.addImpact(0, 2.2, 0, 1, 12);
  assert.equal(damage.dirty, true);
  assert.equal(damage.apply(), true);
  let movedNear = 0, movedFar = 0, inward = true;
  for (let v = 0; v < position.count; v++) {
    const i = v * 3;
    const dz = Math.abs(before[i + 2] - 2.2);
    const dx = Math.abs(before[i] - 0);
    const moved = Math.hypot(position.array[i] - before[i], position.array[i + 2] - before[i + 2]) > 1e-6;
    if (dz < 0.5 && dx < 0.5) {
      if (moved) movedNear++;
      if (position.array[i + 2] > before[i + 2] + 1e-6) inward = false;
    }
    if (dz > 1.0 || dx > 1.0) if (moved) movedFar++;
  }
  assert.ok(movedNear > 0, 'vertices near the contact move');
  assert.equal(movedFar, 0, 'vertices beyond the radius do not move');
  assert.ok(inward, 'the front face moves inward (toward -z), not outward');
});

test('the largest displacement is bounded by the configured maximum depth', () => {
  const geometry = panel();
  const position = geometry.getAttribute('position');
  const before = Float32Array.from(position.array);
  const damage = createBodyDamage(geometry, {maxDepth: 0.2});
  for (let k = 0; k < 6; k++) damage.addImpact(0, 2.2, 0, 1, 40);
  damage.apply();
  let worst = 0;
  for (let v = 0; v < position.count; v++) {
    const i = v * 3;
    const d = Math.hypot(position.array[i] - before[i], position.array[i + 2] - before[i + 2]);
    if (d > worst) worst = d;
  }
  assert.ok(worst <= 0.2 + 1e-5, `largest push ${worst} should not exceed 0.2`);
  assert.ok(damage.total > 0 && damage.total <= 1);
});

test('the elastic part springs back and the plastic part stays after the hit', () => {
  const geometry = panel();
  const damage = createBodyDamage(geometry, {elasticShare: 0.5, recoverRate: 1});
  damage.addImpact(0, 2.2, 0, 1, 12);
  damage.apply();
  const hit = damage.total;
  for (let i = 0; i < 40; i++) {
    damage.update(0.1);
    damage.apply();
  }
  assert.ok(damage.total < hit, 'recovery reduces the readout');
  assert.ok(damage.total > 0, 'a plastic dent stays');
});

test('repeated scrapes at one spot stack into one source instead of filling the budget', () => {
  const damage = createBodyDamage(panel(), {maxSources: 4});
  for (let k = 0; k < 10; k++) damage.addImpact(0.1, 2.0, 0, 1, 6);
  assert.equal(damage.sources, 1);
});

test('when the source budget is full, the weakest source is recycled', () => {
  const damage = createBodyDamage(panel(), {maxSources: 2});
  damage.addImpact(-0.6, 0, -1, 0, 4);
  damage.addImpact(0.6, 0, 1, 0, 14);
  damage.addImpact(0, -1.9, 0, -1, 9);
  assert.equal(damage.sources, 2);
});

test('reset restores the pristine shape exactly', () => {
  const geometry = panel();
  const position = geometry.getAttribute('position');
  const pristine = Float32Array.from(position.array);
  const damage = createBodyDamage(geometry);
  damage.addImpact(0, 2.2, 0, 1, 14);
  damage.apply();
  damage.reset();
  assert.deepEqual(Array.from(position.array), Array.from(pristine));
  assert.equal(damage.sources, 0);
  assert.equal(damage.total, 0);
});

test('a light bump changes nothing, so no geometry rebuild is wasted', () => {
  const damage = createBodyDamage(panel());
  damage.addImpact(0, 2, 0, 1, 2);
  assert.equal(damage.dirty, false);
  assert.equal(damage.apply(), false);
});

test('geometry without a three-component position attribute is rejected', () => {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(8), 2));
  assert.throws(() => createBodyDamage(geometry), RangeError);
});
