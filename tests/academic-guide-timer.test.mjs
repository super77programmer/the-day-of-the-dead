import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGuideTimer, guideElapsed, toggleGuideTimer, resetGuideTimer,
  markGuideSection, guideTimerSnapshot, applyGuideTimerSnapshot,
} from '../src/academics/guide-timer.mjs';

test('the presentation clock starts, pauses and resets without losing banked time', () => {
  const timer = createGuideTimer();
  toggleGuideTimer(timer, 1000);
  assert.equal(guideElapsed(timer, 4000), 3);
  toggleGuideTimer(timer, 4000);
  assert.equal(guideElapsed(timer, 9000), 3, 'paused clock does not advance');
  toggleGuideTimer(timer, 9000);
  assert.equal(guideElapsed(timer, 10000), 4, 'resumed clock keeps the earlier 3 seconds');
  resetGuideTimer(timer);
  assert.deepEqual([timer.running, timer.banked, timer.sectionAt], [false, 0, 0]);
});

test('the audience window measures a section from when the presenter changed it, not from the last toggle', () => {
  // Presenter: starts at t=0, moves to the next section at t=40s and broadcasts the snapshot.
  const presenter = createGuideTimer();
  toggleGuideTimer(presenter, 0);
  const sectionStart = markGuideSection(presenter, 40_000);
  assert.equal(sectionStart, 40);
  const snapshot = guideTimerSnapshot(presenter, 40_000);
  assert.equal(snapshot.sectionAt, 40);
  assert.equal(snapshot.banked, 40, 'a snapshot taken while running carries the live time');

  // Audience: receives the snapshot at t=40.1s, then checks its used time 10s later.
  const audience = createGuideTimer();
  applyGuideTimerSnapshot(audience, snapshot, 40_100);
  const used = guideElapsed(audience, 50_100) - audience.sectionAt;
  assert.ok(Math.abs(used - 10) < 0.01, `section has used ${used}s, expected 10s`);
});

test('a snapshot taken while the clock runs does not restart it from a stale base', () => {
  const presenter = createGuideTimer();
  toggleGuideTimer(presenter, 0);
  const late = guideTimerSnapshot(presenter, 10_000);
  const audience = createGuideTimer();
  applyGuideTimerSnapshot(audience, late, 10_000);
  assert.equal(guideElapsed(audience, 12_000), 12, 'audience clock reads the presenter time, not 2s');
});

test('pausing and resuming in the presenter window keep both windows on the same clock', () => {
  const presenter = createGuideTimer();
  const audience = createGuideTimer();
  toggleGuideTimer(presenter, 0);
  applyGuideTimerSnapshot(audience, guideTimerSnapshot(presenter, 0), 0);
  toggleGuideTimer(presenter, 5_000);
  applyGuideTimerSnapshot(audience, guideTimerSnapshot(presenter, 5_000), 5_000);
  assert.equal(guideElapsed(audience, 20_000), 5, 'paused presenter is paused for the audience too');
  toggleGuideTimer(presenter, 20_000);
  applyGuideTimerSnapshot(audience, guideTimerSnapshot(presenter, 20_000), 20_000);
  assert.ok(Math.abs(guideElapsed(audience, 22_000) - 7) < 0.01, 'resumed audience clock keeps counting from the presenter time');
});

test('the team guide broadcasts the clock whenever the presenter changes section, using the shared clock rules', async () => {
  const { readFile } = await import('node:fs/promises');
  const { fileURLToPath } = await import('node:url');
  const path = await import('node:path');
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const guide = await readFile(path.join(root, 'src/academics/team-guide.ts'), 'utf8');
  assert.ok(guide.includes("from './guide-timer.mjs'"), 'team guide uses the shared clock module');
  assert.ok(guide.includes('markGuideSection(timer,performance.now());save();broadcastTimer();'), 'a section change is broadcast with the clock');
  assert.ok(!guide.includes('banked:timer.banked'), 'snapshots never send the stale stored base');
});
