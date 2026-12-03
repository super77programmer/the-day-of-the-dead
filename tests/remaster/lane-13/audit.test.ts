import test from 'node:test';
import assert from 'node:assert/strict';
import {runAudit} from '../../../scripts/remaster/lane-13/checks.ts';

test('the lane 13 headless audit passes every check', () => {
  const report = runAudit({commit: 'test', golden: null});
  assert.deepEqual(report.failures.map(f => `${f.id} ${f.subject}: ${f.detail}`), []);
  assert.equal(report.status, 'HEADLESS_PASS');
  assert.equal(report.visualStatus, 'PENDING_VISUAL_QA');
});
