import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyPose, chapterAt, adjacentStop } from '../src/world/journey.mjs';
import { createRouteMeasure, advanceTravel, advanceManualTravel, scrollIntent } from '../src/world/travel.mjs';
import { afterlifePose, afterlifeSpiritPose, afterlifeTourPose, advanceAfterlifeTour, afterlifeChapterAt } from '../src/world/afterlife-layout.mjs';

test('journeyPose is finite and continuous at boundaries and NaN inputs', () => {
  for (const p of [0, 0.27, 0.42, 0.54, 0.64, 0.865, 1, NaN, undefined, Infinity, -0.5, 1.5]) {
    const pose = journeyPose(p);
    assert.ok(Array.isArray(pose.position) && pose.position.length === 3, `position for ${p}`);
    assert.ok(pose.position.every(Number.isFinite), `finite position for ${p}`);
    assert.ok(Array.isArray(pose.target) && pose.target.length === 3, `target for ${p}`);
    assert.ok(pose.target.every(Number.isFinite), `finite target for ${p}`);
    assert.ok(Number.isFinite(pose.fov), `finite fov for ${p}`);
  }
  // Continuity: small step should not cause NaN/infinite jumps; large jumps only at known town teleports.
  let prev = journeyPose(0).position;
  for (let i = 1; i <= 100; i++) {
    const cur = journeyPose(i / 100).position;
    const dist = Math.hypot(cur[0] - prev[0], cur[1] - prev[1], cur[2] - prev[2]);
    assert.ok(Number.isFinite(dist), `finite step ${i / 100}`);
    // Known teleport near 0.84 (plazuela→market) can jump ~20m; otherwise keep <12m.
    const allow = (i / 100 >= 0.83) ? 35 : 12;
    assert.ok(dist < allow, `continuity step ${i / 100} jump ${dist}`);
    prev = cur;
  }
});

test('journeyPose yaw does not spin the long way around', () => {
  // Sample densely around the study detour where yaw changes quickly
  const yaws = [];
  for (let i = 0; i <= 200; i++) {
    const p = 0.64 + (0.022 * i) / 200;
    const pose = journeyPose(p);
    const yaw = Math.atan2(pose.target[0] - pose.position[0], -(pose.target[2] - pose.position[2]));
    yaws.push(yaw);
  }
  for (let i = 1; i < yaws.length; i++) {
    let d = yaws[i] - yaws[i - 1];
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    assert.ok(Math.abs(d) < 0.5, `yaw step ${i} delta ${d}`);
  }
});

test('chapterAt and adjacentStop handle edge progress', () => {
  assert.equal(chapterAt(0).id, 'threshold');
  assert.equal(chapterAt(1).id, 'garden');
  assert.equal(chapterAt(NaN).id, 'threshold');
  assert.equal(adjacentStop(0, 1).progress > 0, true);
  assert.equal(adjacentStop(1, -1).progress < 1, true);
});

test('createRouteMeasure and advanceTravel handle invalid inputs', () => {
  const dummyPose = p => ({ position: [p * 10, 0, 0], target: [p * 10, 0, -10] });
  const measure = createRouteMeasure(dummyPose, 100);
  assert.ok(Number.isFinite(measure.length));
  assert.equal(measure.distanceAt(NaN), measure.distanceAt(0));
  assert.equal(measure.progressAt(NaN), measure.progressAt(0));
  assert.ok(measure.progressAt(measure.length) >= 0.99);

  const state = { distance: 0, velocity: 0 };
  const r1 = advanceTravel(state, 1, 0.016);
  assert.ok(Number.isFinite(r1.distance) && Number.isFinite(r1.velocity));
  const r2 = advanceTravel({ distance: NaN, velocity: NaN }, NaN, NaN, NaN, NaN);
  assert.ok(Number.isFinite(r2.distance) && Number.isFinite(r2.velocity));
  const r3 = advanceTravel(state, 0, 0.1);
  assert.equal(r3.distance, 0);

  const manual = advanceManualTravel(state, 1, 0.016, 1, false);
  assert.equal(manual.distance, state.distance);

  const s1 = scrollIntent(0, 0, 100);
  assert.ok(Number.isFinite(s1));
  const s2 = scrollIntent(NaN, NaN, NaN);
  assert.ok(Number.isFinite(s2));
  // Direction reversal cancels queue
  const a = scrollIntent(0, 1, 100);
  const b = scrollIntent(0, a, -100);
  assert.ok(b < a, 'reverse cancels');
});

test('afterlife poses are finite and scene-ready', () => {
  for (const fn of [afterlifePose, afterlifeSpiritPose, afterlifeTourPose]) {
    for (const p of [0, 0.2, 0.5, 0.8, 1, NaN, -1, 2]) {
      const pose = fn(p);
      assert.ok(Array.isArray(pose.position) && pose.position.every(Number.isFinite), `${fn.name} position ${p}`);
      assert.ok(Array.isArray(pose.look || pose.target) && (pose.look || pose.target).every(Number.isFinite), `${fn.name} look ${p}`);
      assert.ok(Number.isFinite(pose.fov ?? 58), `${fn.name} fov ${p}`);
    }
  }
  assert.equal(afterlifeChapterAt(0).id, 'terrace');
  assert.equal(afterlifeChapterAt(1).id, 'sky-crown');
});

test('advanceAfterlifeTour is monotonic and handles invalid elapsed', () => {
  let p = 0;
  for (let i = 0; i < 10; i++) {
    const next = advanceAfterlifeTour(p, 0.5);
    assert.ok(next >= p && next <= 1, `monotonic ${p} -> ${next}`);
    p = next;
  }
  assert.equal(advanceAfterlifeTour(NaN, NaN), 0);
  // Infinity elapsed is treated as 0 (invalid input) for scene safety; negative also no-ops.
  assert.equal(advanceAfterlifeTour(0.5, Infinity), 0.5);
  assert.equal(advanceAfterlifeTour(0.5, -5), 0.5);
});
