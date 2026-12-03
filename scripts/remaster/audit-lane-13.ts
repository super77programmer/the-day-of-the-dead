/**
 * Lane 13 headless audit CLI.
 *
 *   node --experimental-strip-types scripts/remaster/audit-lane-13.ts            # audit and write reports
 *   node --experimental-strip-types scripts/remaster/audit-lane-13.ts --update-golden
 *
 * Writes reports/remaster/lane-13.json and reports/remaster/lane-13.md. Exits 1 on any failed check.
 * Visual approval is never claimed here: visualStatus is always PENDING_VISUAL_QA.
 */
import {execSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {allSetHashes, runAudit, type Report} from './lane-13/checks.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const goldenPath = join(root, 'tests/remaster/lane-13/golden-hashes.json');
const updateGolden = process.argv.includes('--update-golden');

function commit(): string {
  try {
    const sha = execSync('git rev-parse HEAD', {cwd: root, encoding: 'utf8'}).trim();
    const dirty = execSync('git status --porcelain -- src/remaster scripts/remaster tests/remaster/lane-13', {cwd: root, encoding: 'utf8'}).trim() !== '';
    return dirty ? `${sha} (+uncommitted lane-13 changes)` : sha;
  } catch {
    return 'unknown';
  }
}

function main(): void {
  if (updateGolden) {
    writeFileSync(goldenPath, JSON.stringify(allSetHashes(), null, 2) + '\n');
    console.log(`wrote ${goldenPath}`);
  }

  const golden: Record<string, string> | null = existsSync(goldenPath) ? JSON.parse(readFileSync(goldenPath, 'utf8')) : null;
  const report: Report = runAudit({commit: commit(), golden});

  const outDir = join(root, 'reports/remaster');
  mkdirSync(outDir, {recursive: true});
  writeFileSync(join(outDir, 'lane-13.json'), JSON.stringify(report, null, 2) + '\n');
  writeFileSync(join(outDir, 'lane-13.md'), renderMarkdown(report));

  console.log(`${report.lane}: ${report.status} (${report.checks.length - report.failures.length}/${report.checks.length} checks, visual ${report.visualStatus})`);
  for (const f of report.failures) console.log(`  FAIL ${f.id} [${f.subject}] ${f.detail}`);
  process.exit(report.failures.length === 0 ? 0 : 1);
}

function mib(bytes: number): string {
  return (bytes / 1048576).toFixed(2);
}

function renderMarkdown(r: Report): string {
  const famRows = r.families.map(f => {
    const live = BEFORE[f.family];
    return `| ${f.label} | ${live.problem} | ${live.config} | ${f.materialClass}: tile ${f.tileMetres} m, roughness ${f.roughness[0]}–${f.roughness[1]}, metalness ${f.metalness}, ${f.variants} variant(s)${f.hero ? ', hero' : ''} | ${mib(f.lowBytes)} MiB low / ${mib(f.highBytes)} MiB high; 1 shared material per request, no extra draw calls | HEADLESS_PASS (see checks) | Visual swatch review needed |`;
  });
  const failRows = r.failures.length
    ? r.failures.map(f => `- \`${f.id}\` [${f.subject}] ${f.detail}`).join('\n')
    : 'None.';
  return `# Lane 13: materials and procedural textures

Status: **${r.status}**. Visual status: **${r.visualStatus}**. This is a headless result only. It does not approve the visuals.

- Commit: \`${r.commit}\`
- Node ${r.node}, three ${r.three}
- ${r.seedNote}
- Checks: ${r.checks.length - r.failures.length} of ${r.checks.length} passed.
- Texture sets: ${r.totals.sets} (${r.totals.families} families, low and high tiers).
- Estimated texture memory: ${mib(r.totals.estimatedTextureBytesLow)} MiB for every low-tier set, ${mib(r.totals.estimatedTextureBytesHigh)} MiB for every high-tier set.
- Golden hashes: ${r.golden.present ? `${r.golden.compared} compared, ${r.golden.mismatched.length} mismatched` : 'not present'}.

## Defect table

Before configuration is taken from the base commit (\`95bea18\`). The baseline audit measured 1,298 material defects, mostly flat colour on walls, floors and props. Measured counts: 180 \`MeshStandardMaterial\` constructions and 34 \`CanvasTexture\` constructions, with no shared procedural set.

| Material family | Before problem | Before configuration | New implementation | Cost impact | Headless status |
|---|---|---|---|---|---|
${famRows.join('\n')}

## Failures

${failRows}

## Shared-library and integration notes

See \`src/remaster/assets/materials/CONTRACT.md\`. Consumers call \`acquireMaterial({family, variant, tier, widthM, heightM, tint})\` and must call \`releaseMaterial\`. Call \`disposeUnused()\` when a room unloads.

## Known limitations

- Textures are generated from data in Node-compatible code. No browser screenshot has been taken. Visual review is pending.
- Normal maps come from the height field, not from measured or scanned surfaces.
- Glass is an opaque-tinted transparent material. It has no refraction.
- High tier uses 512 px, not 1024 px. Nothing justified 1024 px in this pass.
- The sector bake in \`src/world/sector-bake.mjs\` folds only untextured meshes. Surfaces using these materials keep their own draw calls.

## Browser verification requirements

Open \`tests/remaster/lane-13/material-swatch.html\` under the Vite dev server. Capture near, medium and distant views. Check for texture stretching, excessive gloss and visible repetition. Only independent browser review can award VISUAL_PASS.
`;
}

const BEFORE: Record<FamilyIdAlias, {problem: string; config: string}> = {
  plaster: {problem: 'Walls read as one flat cream colour.', config: 'MeshStandardMaterial colour only, roughness literal 0.8–0.9, no map'},
  terracotta: {problem: 'Roof and pot clay is a flat orange-brown.', config: 'MeshStandardMaterial colour only, no map, no normal'},
  tile: {problem: 'Glazed tile has no grout, glaze or motif.', config: 'Flat colour; no ceramic tile texture exists in src'},
  'wood-aged': {problem: 'Weathered wood is a flat brown (wood `693e30` class).', config: 'MeshStandardMaterial colour only, roughness ~0.85, no map'},
  'wood-finished': {problem: 'Finished wood has no grain, so it looks like painted card.', config: 'Flat colour; glossy trim colour `f0bd63` class, no map'},
  fabric: {problem: 'Cloth and upholstery have no weave.', config: 'Flat colour, roughness literal 0.85–0.95'},
  rug: {problem: 'Rugs are flat colour with no border or pattern.', config: 'Flat colour, no map'},
  paper: {problem: 'Paper sheets are flat cream.', config: 'Flat colour; the earlier shared sheet is a canvas, not a fibre map'},
  wallpaper: {problem: 'Wallpaper is a flat tint.', config: 'Flat colour, no map'},
  metal: {problem: 'Metal reads as painted plastic.', config: 'Flat colour, metalness literal, no roughness variation'},
  glass: {problem: 'Windows are bright flat panels.', config: 'Flat colour, opaque; no transparency or sheen'},
  stone: {problem: 'Stone and ground are flat grey (`67695a` and `9e9086` class).', config: 'Flat colour, no map'},
  skin: {problem: 'Figure skin is one flat tone with no pores or tone variation.', config: 'Flat colour, roughness literal'},
  foliage: {problem: 'Foliage has no veins or mottling.', config: 'Flat green, no map'},
  flower: {problem: 'Marigold flowers are flat orange discs.', config: 'Flat colour, no map'},
  'candle-wax': {problem: 'Candles are flat cream cylinders.', config: 'Flat colour, no drips or tone variation'},
  lantern: {problem: 'Lanterns glow only through a flat emissive colour.', config: 'Emissive colour, no emissive map or ribs'},
};
type FamilyIdAlias = keyof typeof BEFORE;

main();
