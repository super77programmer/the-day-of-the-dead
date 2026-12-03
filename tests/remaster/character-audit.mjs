// Prints the character remaster defect table. Run: node tests/remaster/character-audit.mjs
// Exit code 1 when any defect remains, so the same command serves as the gate.
import {runAudit, formatTable, defectDetails, countDefects, totalDefects} from './lib/run.mjs';

const reports = await runAudit();
console.log(formatTable(reports));
const details = defectDetails(reports);
const perViewport = countDefects(reports);
console.log(`\nDEFECTS: ${Object.entries(perViewport).map(([viewport, n]) => `${viewport} ${n}`).join(', ')} (table shows 1366x768; the two 16:9 viewports are measured separately)`);
for (const line of details) console.log('  - ' + line);
process.exitCode = totalDefects(reports) === 0 ? 0 : 1;
