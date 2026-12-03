import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const REPORT = join(process.cwd(), 'reports', 'remaster', 'lane-02.json');

test('room-06 obstruction regression: no yellow rectangles / near-opaque meshes in AFTER Family Room', () => {
  const report = JSON.parse(readFileSync(REPORT, 'utf8'));
  const room6After = report.after.filter(r => r.metrics.room === 'room-06-family-room' && r.metrics.variant === 'after');
  assert.equal(room6After.length, 2, 'Expected room-06 after at both 1366x768 and 1920x1080');
  for (const r of room6After) {
    const obstruction = r.defects.filter(d =>
      d.rule === 'near-opaque-mesh' || d.object.includes('yellow rectangle') || d.rule === 'oversized-object');
    assert.equal(obstruction.length, 0,
      `Room 06 Family Room AFTER @ ${r.metrics.viewport} still has foreground-obstruction defects: ${JSON.stringify(obstruction)}`);
  }
  // BEFORE must have contained the obstruction (proves the regression test is meaningful).
  const room6Before = report.before.filter(r => r.metrics.room === 'room-06-family-room' && r.metrics.variant === 'before');
  const beforeObstruction = room6Before.flatMap(r => r.defects).filter(d =>
    d.rule === 'near-opaque-mesh' || d.object.includes('yellow rectangle'));
  assert.ok(beforeObstruction.length > 0, 'Expected BEFORE room-06 to contain yellow-rectangle obstruction defects');
});
