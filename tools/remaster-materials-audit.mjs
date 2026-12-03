#!/usr/bin/env node
// Prints the remaster materials defect table. Exit 1 when any defect remains.
//   node tools/remaster-materials-audit.mjs            # table + defect list
//   node tools/remaster-materials-audit.mjs --json
import {buildWorld, ROOT} from '../tests/remaster/lib/headless-world.mjs';
import {auditWorld, formatTable} from '../tests/remaster/lib/material-audit.mjs';

const world = await buildWorld(ROOT);
const report = auditWorld(world);
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(formatTable(report));
  const shown = new Map();
  for (const d of report.defects) {
    const key = `${d.realm} ${d.rule} ${d.object}`;
    if (shown.has(key)) continue;
    shown.set(key, true);
    if (shown.size <= 60) console.log(`- [${d.realm}] ${d.rule}: ${d.object} (${d.detail})`);
  }
  if (shown.size > 60) console.log(`... ${shown.size - 60} more distinct rows`);
}
process.exit(report.total === 0 ? 0 : 1);
