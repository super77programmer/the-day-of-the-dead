import test from 'node:test';
import assert from 'node:assert/strict';
import { auditSuite } from './audit.mjs';
import { buildRooms } from './rooms.mjs';

/** Print a defect table row set for one result. */
function printTable(t, results) {
  for (const r of results) {
    console.log(`  [${r.label}] ${r.room} (${r.variant}): ${r.defects.length} defect(s)` +
      ` | meshes=${r.metrics.meshes} instanced=${r.metrics.instanced} triangles=${r.metrics.triangles}` +
      ` | textured=${r.metrics.textured}/${r.metrics.untextured}` +
      ` | props/m²=${r.metrics.propsPerSqm} | lights=${r.metrics.lightsOn}`);
    for (const d of r.defects) {
      console.log(`    ├─ ${d.severity.toUpperCase()} ${d.rule} · ${d.object} · ${d.detail}`);
    }
    if (r.defects.length === 0) console.log(`    └─ CLEAN`);
  }
}

test('remaster audit: Rooms 4, 5 and 6 — BEFORE vs AFTER at 1366x768 and 1920x1080', async (t) => {
  // Build both variants.
  const beforeRooms = buildRooms({ variant: 'before' });
  const afterRooms = buildRooms({ variant: 'after' });

  const beforeResults = auditSuite(beforeRooms);
  const afterResults = auditSuite(afterRooms);

  console.log('\n=== BEFORE defect table (Rooms 4/5/6, both desktop viewports) ===');
  printTable(t, beforeResults);
  const beforeDefects = beforeResults.flatMap(r => r.defects);
  console.log(`BEFORE total defects: ${beforeDefects.length}`);

  console.log('\n=== AFTER defect table (Rooms 4/5/6, both desktop viewports) ===');
  printTable(t, afterResults);
  const afterDefects = afterResults.flatMap(r => r.defects);
  console.log(`AFTER total defects: ${afterDefects.length}`);

  // The acceptance bar: AFTER must have zero defects.
  assert.equal(afterDefects.length, 0, `AFTER still has ${afterDefects.length} defect(s)`);

  // Sanity: BEFORE must actually have contained defects to remaster (proves the audit catches regressions).
  assert.ok(beforeDefects.length > 0, 'expected BEFORE variant to contain defects to remaster');
});
