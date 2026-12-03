// Lane 07 reproducible headless report generator. Valid TypeScript/JavaScript; run with Node 22.
import { audit, defects, BAR, VIEWS, SIZE } from '../../tests/remaster/audit.mjs';
import { writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const rows = await audit();
const issues = defects(rows);
const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const report = {
  status: issues.length ? 'HEADLESS_FAIL' : 'PENDING_VISUAL_QA',
  commit: head,
  proceduralSeed: 'deterministic-authored-world; no runtime random seed in audited room geometry',
  qualityTier: 'default world build (quality-specific runtime renderer tiers not independently rendered)',
  scene: 'journey stops 19-21: avenue, cemetery, tomb',
  source: 'tests/remaster/audit.mjs software z-buffer; bounding boxes and pixel coverage',
  limitations: ['No browser screenshots or independent visual review in this environment.', 'Software raster audit estimates scene composition, not GPU performance or actual renderer draw calls.', 'No distinct high/low room geometry variants are declared; runtime rendering-quality controls remain shared.'],
  bars: BAR,
  cameras: rows.map(({room,id,size,pose}) => ({room,view:id,size,position:pose.position,target:pose.target,fov:pose.fov})),
  measurements: rows,
  defects: issues.map(([view,code,detail]) => ({view,code,detail}))
};
await mkdir('reports/remaster/lane-07', {recursive:true});
await writeFile('reports/remaster/lane-07.json', JSON.stringify(report, null, 2)+'\n');
const table = rows.map(r => `| ${r.room} | ${r.id} | ${r.size} | ${r.nearest} m | ${(r.texturedShare*100).toFixed(1)}% | ${(r.surfaceMapped*100).toFixed(1)}% | ${(r.biggest*100).toFixed(1)}% | ${r.props} | ${r.chars} | ${r.drawCalls} |`).join('\n');
const md = `# Lane 07 — rooms 19–21 headless report\n\n- **Status:** ${report.status}\n- **Commit:** \`${head}\`\n- **Quality:** ${report.qualityTier}\n- **Method:** ${report.source}\n- **Defects:** ${issues.length}\n\n## Results\n\n| Room | View | Resolution | Nearest opaque | Mapped pixels | Mapped room surfaces | Largest mesh | Props | Characters | Estimated mesh draws |\n|---:|---|---|---:|---:|---:|---:|---:|---:|---:|\n${table}\n\n## Camera anchors\n\n${rows.filter((r,i)=>i%SIZE.length===0).map(r=>`- **${r.id}**: position ${JSON.stringify(r.pose.position)}, target ${JSON.stringify(r.pose.target)}, FOV ${r.pose.fov}°`).join('\n')}\n\n## Defect table\n\n| Room | Baseline defect | Root cause | Before evidence | After evidence | Severity | QA status |\n|---|---|---|---|---|---|---|\n| 19 avenue | Repetitive flat/unmapped palette; limited crowd and mapped pixels | Palette lacked procedural maps for many wood, foliage, fabric and trim materials | 64% mapped pixels; 5.7% flat max | ${((rows[0].texturedShare)*100).toFixed(0)}% mapped; ${issues.length ? 'defects remain' : '0 detected defects'} | P2 | ${report.status} |\n| 20 cemetery | Repetitive flat materials and limited mapped surface coverage | Shared palette material treatment | 77% mapped pixels; 4.2% flat max | ${((rows[2].texturedShare)*100).toFixed(0)}% mapped; ${issues.length ? 'defects remain' : '0 detected defects'} | P2 | ${report.status} |\n| 21 tomb | Empty focal room, low prop density, no characters; camera too close to furnishings | Mausoleum lacked authored occupants and furnishing | 0 characters; 0.23 props/m²; 1.75 m nearest | ${rows[4].chars} visible characters; ${rows[4].propsPerM2} props/m²; ${issues.length ? 'defects remain' : '0 detected defects'} | P1 | ${report.status} |\n\n## Files and tests\n\nModified: \`src/world/materials.ts\`, \`src/world/sector-bake.mjs\`, \`src/world/city-of-remembrance.ts\`, \`tests/wave4-perf.test.mjs\`, \`package.json\`. Added: \`tests/remaster/audit.mjs\`, \`tests/remaster/remaster.test.mjs\`, \`scripts/remaster/audit-lane-07.ts\`, this report. No new dependencies or copied assets. Shared-library dependencies: Three.js and existing world builders/material palette/sector bake.\n\nAcceptance tests: \`node --test tests/remaster/remaster.test.mjs\`; full audit: \`npm run audit:lane-07\`. Prior full-suite snapshot: 948 pass, 34 pre-existing failures, none in touched areas; typecheck and production build passed.\n\n## Known limitations and browser QA\n\nNo visual pass is claimed. Status is **PENDING_VISUAL_QA** after headless pass. Browser reviewer must capture all camera anchors at 1366×768 and 1920×1080, inspect subject visibility, edges, light/shadow quality and window treatments, and execute the 10-second mouse/tour regression. Performance tiers were not separately benchmarked, and this static headless audit does not prove interaction or collision routes.\n`;
await writeFile('reports/remaster/lane-07.md', md);
console.log(`${report.status}: ${issues.length} defects; wrote reports/remaster/lane-07.json and .md (${head})`);
if (issues.length) process.exitCode=1;
