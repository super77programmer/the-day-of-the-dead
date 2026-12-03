import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const REPORT = join(process.cwd(), 'reports', 'remaster', 'lane-02.json');

test('lane 02 QA audit: Rooms 4-6 AFTER = 0 defects at 1366x768 and 1920x1080 (headless)', () => {
  const report = JSON.parse(readFileSync(REPORT, 'utf8'));
  assert.equal(report.lane, '02');
  assert.equal(report.pass, true, 'Lane 02 audit report must report pass');
  assert.equal(report.afterDefectCount, 0, `Expected 0 AFTER defects, got ${report.afterDefectCount}`);
  assert.ok(report.beforeDefectCount > 0, 'Expected BEFORE variant to contain defects to remaster');
  assert.deepEqual(report.viewports, ['1366x768', '1920x1080']);
  // Every room/after/viewport must be CLEAN.
  for (const a of report.after) {
    assert.equal(a.defects.length, 0, `Expected ${a.metrics.room} @ ${a.metrics.viewport} to be CLEAN, got ${a.defects.length} defect(s)`);
  }
  // Thresholds must match the QA bar (Lane 02 / Master Acceptance Standard).
  assert.equal(report.thresholds.camHeight[0], 1.55);
  assert.equal(report.thresholds.camHeight[1], 1.75);
  assert.equal(report.thresholds.fov[0], 55);
  assert.equal(report.thresholds.fov[1], 65);
  assert.equal(report.thresholds.furnitureClearance, 0.75);
});
