// R1 gate: every character in every civic room, market shop, home, street and the plaza band must
// pass the remaster audit at both 16:9 viewports (1366x768 and 1920x1080). Any defect fails the test.
// The table is printed by `node tests/remaster/character-audit.mjs`.
import test from 'node:test';
import assert from 'node:assert/strict';
import {runAudit, totalDefects, countDefects, defectDetails} from './remaster/lib/run.mjs';

test('every character in every room and street passes the R1 audit at both viewports', async () => {
  const reports = await runAudit();
  assert.ok(reports.length > 0, 'the audit must visit at least one view');
  assert.equal(totalDefects(reports), 0, `defects ${JSON.stringify(countDefects(reports))}:\n${defectDetails(reports).join('\n')}`);
});
