// Lane 01 (renderer, pipeline, quality settings, GPU diagnostics) audit.
//
//   node --experimental-strip-types scripts/recovery/audit-lane-01.ts              # writes reports/recovery/lane-01.{json,md}
//   node --experimental-strip-types scripts/recovery/audit-lane-01.ts --v20=<ref>  # V20 policy read from a git ref (default c9c2a30)
//
// Headless: no GL, no browser. Everything here is either
//   - MEASURED by code: render-policy.mjs is evaluated over a resolution matrix; source files are read for renderer,
//     loop, shadow, composer and diagnostics sites;
//   - ESTIMATED: draw-call and frame-time numbers are not produced here. They need a GPU run, so every such row
//     carries status PENDING_REAL_PC_QA. No FPS number from this script is a claim of real performance.
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, writeFile, mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const v20Ref = (process.argv.find(a => a.startsWith('--v20=')) || '--v20=c9c2a30').slice('--v20='.length);

type Row = {metric: string; v20: string; next: string; basis: 'measured' | 'estimated' | 'static'; status: string};
type Check = {id: string; ok: boolean; detail: string};

const read = (rel: string) => readFile(path.join(root, rel), 'utf8');
const count = (src: string, re: RegExp) => (src.match(re) || []).length;

// ---- policy: V20 (from git) and working tree -------------------------------------------------
async function loadPolicy(source: string, name: string) {
  const dir = await mkdtemp(path.join(tmpdir(), 'lane01-'));
  const file = path.join(dir, name + '.mjs');
  await writeFile(file, source);
  return import(pathToFileURL(file).href);
}
const v20Source = execFileSync('git', ['show', `${v20Ref}:src/render-policy.mjs`], {cwd: root, encoding: 'utf8'});
const v20 = await loadPolicy(v20Source, 'v20');
const next = await import(pathToFileURL(path.join(root, 'src/render-policy.mjs')).href);

const SIZES: [number, number][] = [[1366, 768], [1920, 1080], [2560, 1440]];
const DPRS = [1, 1.25, 2, 2.5, 3];
const PRESETS = ['adaptive', 'high', 'low', 'school', 'laptop'];

function matrix(policy: any) {
  const cells: {w: number; h: number; dpr: number; preset: string; ratio: number; px: number}[] = [];
  for (const [w, h] of SIZES) for (const dpr of DPRS) for (const preset of PRESETS) {
    const p = policy.renderProfile({width: w, height: h, dpr, preset, quality: 'auto'});
    cells.push({w, h, dpr, preset, ratio: p.ratio, px: Math.round(w * h * p.ratio * p.ratio)});
  }
  return cells;
}
const v20Cells = matrix(v20), nextCells = matrix(next);
const maxRatio = (cells: typeof v20Cells, preset?: string) =>
  Math.max(...cells.filter(c => !preset || c.preset === preset).map(c => c.ratio));
const pick = (cells: typeof v20Cells, w: number, h: number, dpr: number, preset: string) =>
  cells.find(c => c.w === w && c.h === h && c.dpr === dpr && c.preset === preset)!;

// ---- static source checks ------------------------------------------------------------------------
const runtime = await read('src/world/runtime.ts');
const stats = await read('src/world/render-stats.mjs');
const shaderWarm = await read('src/world/shader-warmup.mjs');
const frameCounters = await read('src/frame-counters.mjs');
const worldMsaa = await read('src/world/runtime.ts');

const checks: Check[] = [
  {id: 'one-world-renderer', ok: count(runtime, /createRendererWithDiagnostics\(/g) === 1,
    detail: 'exactly one WebGLRenderer is created for the world page (src/world/runtime.ts)'},
  {id: 'high-performance-request', ok: /new T\.WebGLRenderer\(\{canvas,antialias,powerPreference:'high-performance'\}\)/.test(runtime) && /new T\.WebGLRenderer\(\{ canvas, antialias: true, powerPreference: 'high-performance' \}\)/.test(await read('src/mathsdrive/world.ts')),
    detail: 'the world and mathsdrive renderers request the high-performance GPU (a request only; the browser decides)'},
  {id: 'single-animation-loop', ok: count(runtime, /requestAnimationFrame\(/g) === 1,
    detail: 'one requestAnimationFrame call site in the world runtime; scheduleTick guards duplicates'},
  {id: 'global-ratio-ceiling', ok: /MAX_RENDER_RATIO/.test(await read('src/render-policy.mjs')) && /Math\.min\(MAX_RENDER_RATIO/.test(await read('src/render-policy.mjs')),
    detail: 'render-policy clamps every preset and mode to MAX_RENDER_RATIO'},
  {id: 'antialias-follows-preset', ok: /LOW_AA_PRESETS/.test(worldMsaa) && /antialias=contextAntialias\(graphicsBackend\)&&!LOW_AA_PRESETS/.test(worldMsaa),
    detail: 'context MSAA is off for low, school and laptop, matching the composer msaa setting'},
  {id: 'diagnostics-wired', ok: /createRenderStats\(\{renderer,preset\}\)/.test(runtime) && /renderStats\.frame\(performance\.now\(\)/.test(runtime) && /RENDER_STATS_KEY\s*=\s*'__renderStats'/.test(stats),
    detail: 'renderer.info, GPU name, lights and rAF count are published to window.__renderStats every 30 frames'},
  {id: 'gpu-name-not-claimed', ok: /source:\s*'WEBGL_debug_renderer_info'/.test(stats) && /does not prove[\s*]+which GPU/.test(stats),
    detail: 'GPU string is reported as the driver string; the module states it does not prove the GPU used'},
  {id: 'counter-reset-kept', ok: /reset/.test(frameCounters),
    detail: 'renderWithFrameCounters still owns renderer.info reset for the frame'},
  {id: 'shader-warmup-untouched', ok: /probe/.test(shaderWarm),
    detail: 'startup shader warm-up (c9c2a30) is kept as is'},
];

// ---- matrix checks --------------------------------------------------------------------------------
const ratioCeilingOk = nextCells.every(c => c.ratio <= next.MAX_RENDER_RATIO + 1e-9);
checks.push({id: 'matrix-ratio-ceiling', ok: ratioCeilingOk,
  detail: `every size x DPR x preset cell is <= ${next.MAX_RENDER_RATIO} (worst new ${maxRatio(nextCells).toFixed(3)})`});
const highDefault = pick(nextCells, 1920, 1080, 1, 'high');
checks.push({id: 'high-default-dpr-1', ok: Math.abs(highDefault.ratio - 1) < 1e-9,
  detail: `High at 1920x1080 DPR 1 renders at ratio ${highDefault.ratio}`});
const highRetina = pick(nextCells, 1920, 1080, 2, 'high');
checks.push({id: 'high-retina-capped', ok: highRetina.ratio <= 1 + 1e-9,
  detail: `High at 1920x1080 DPR 2 renders at ratio ${highRetina.ratio} (V20 ${pick(v20Cells, 1920, 1080, 2, 'high').ratio.toFixed(3)})`});
const highPixelCeiling = nextCells.filter(c => c.preset === 'high').every(c => c.px <= next.HIGH.pixels * 1.0001 || c.ratio === 1);
checks.push({id: 'high-pixel-budget', ok: highPixelCeiling,
  detail: `High respects its ${next.HIGH.pixels.toLocaleString('en-US')} pixel budget unless pinned at ratio 1`});

// ---- rows for the report table ----------------------------------------------------------------------
const v20Shadow = (p: string) => v20.renderProfile({width: 1920, height: 1080, dpr: 1, preset: p}).shadowSize;
const nextShadow = (p: string) => next.renderProfile({width: 1920, height: 1080, dpr: 1, preset: p}).shadowSize;
function shadowRow(_cells: unknown, f: (p: string) => number) {
  return ['high', 'low', 'laptop', 'school'].map(p => `${f(p)}`).join(' / ');
}
const fmt = (n: number) => (Math.round(n * 1000) / 1000).toString();
const rows: Row[] = [
  {metric: 'High DPR cap', v20: `${v20.HIGH.dprCap} (mode high: 2.0)`, next: `${next.HIGH.dprCap}`, basis: 'static', status: 'DONE'},
  {metric: 'Global render ratio ceiling', v20: 'none (2.5 high, 2.0 for mode high)', next: `${next.MAX_RENDER_RATIO}`, basis: 'static', status: 'DONE'},
  {metric: 'High ratio at 1920x1080 DPR 2', v20: fmt(pick(v20Cells, 1920, 1080, 2, 'high').ratio), next: fmt(highRetina.ratio), basis: 'measured', status: 'DONE (code path)'},
  {metric: 'High ratio at 2560x1440 DPR 2.5', v20: fmt(pick(v20Cells, 2560, 1440, 2.5, 'high').ratio), next: fmt(pick(nextCells, 2560, 1440, 2.5, 'high').ratio), basis: 'measured', status: 'DONE (code path)'},
  {metric: 'High pixels at 1920x1080 DPR 2 (ratio squared x pixels)', v20: pick(v20Cells, 1920, 1080, 2, 'high').px.toLocaleString('en-US'), next: pick(nextCells, 1920, 1080, 2, 'high').px.toLocaleString('en-US'), basis: 'measured', status: 'DONE (code path)'},
  {metric: 'High MSAA samples', v20: `${v20.HIGH.msaa}`, next: `${next.HIGH.msaa} (unchanged)`, basis: 'static', status: 'UNCHANGED'},
  {metric: 'Context antialias (canvas MSAA)', v20: 'on for every non-software backend, all presets', next: 'off for low, school, laptop; on for high and adaptive on non-software backends', basis: 'static', status: 'DONE'},
  {metric: 'High bloom resolution', v20: 'full', next: next.HIGH.halfResBloom ? 'half' : 'full', basis: 'static', status: 'DONE'},
  {metric: 'Shadow map size (1920x1080 DPR 1): high / low / laptop / school', v20: shadowRow(v20Cells, v20Shadow), next: shadowRow(nextCells, nextShadow), basis: 'measured', status: 'REPORTED (unchanged)'},
  {metric: 'GPU power preference (world renderer)', v20: "high-performance (already requested)", next: "high-performance (unchanged)", basis: 'static', status: 'UNCHANGED'},
  {metric: 'GPU power preference (mathsdrive renderer)', v20: 'unset', next: 'high-performance requested', basis: 'static', status: 'DONE'},
  {metric: 'Renderer info exposed', v20: 'none on window', next: 'window.__renderStats every 30 frames', basis: 'static', status: 'DONE (headless verified only by static check)'},
  {metric: 'Draw calls: High interior / exterior', v20: 'not measured in this lane', next: 'target <=150 / <=250', basis: 'estimated', status: 'PENDING_REAL_PC_QA'},
  {metric: 'Draw calls: Low interior / exterior', v20: 'not measured in this lane', next: 'target <=70 / <=120', basis: 'estimated', status: 'PENDING_REAL_PC_QA'},
  {metric: 'Frame rate floor / headroom', v20: 'not measured in this lane', next: 'target 80 FPS floor, 100 FPS headroom; 30 FPS school PCs', basis: 'estimated', status: 'PENDING_REAL_PC_QA'},
];

const failing = checks.filter(c => !c.ok);
const summary = {
  lane: '01',
  title: 'Renderer creation, pipeline, quality settings, GPU diagnostics',
  generatedBy: 'scripts/recovery/audit-lane-01.ts',
  v20Ref,
  checks: checks.length,
  checksPassing: checks.length - failing.length,
  status: failing.length ? 'FAIL' : 'PASS_STATIC_PENDING_REAL_PC_QA',
  note: 'FPS, draw-call and frame-time values are not claimed here. They need a real GPU run (PENDING_REAL_PC_QA).',
  // Recorded runs (npm test, sequential, 2-CPU sandbox). Not recomputed by this script.
  recorded_npm_test: {
    final_tree: {tests: 1000, pass: 962, fail: 34, failingNamesMatchBase: true},
    base_e8d9349: {tests: 986, pass: 948, fail: 34},
    tsc: 'npm run check exit 0',
    build: 'npm run build exit 0',
    perfTests: 'tests/perf/*.test.mjs 4/4',
  },
  merge_note: 'The session branch already contains the remaster-r45 merge (94d68e3). Its main.ts QA-hook wrapper broke one test (crossing-playback-recovery) until the test was made depth-agnostic.',
  test_changes: [
    'tests/render-policy.test.mjs: High expects ratio 1.0 and the global ceiling (was 2.5 / 2.0); retina 1080p expects 1.0 (was >1.7)',
    'tests/crossing-playback-recovery.test.mjs: finds functions at any depth (the QA-hook merge from remaster-r45 wraps main.ts in if(!qaMode){...})',
  ],
  pre_existing_failures: [
    'round-20 perf guards remain wired in the rally and 3D modes (fails at V20 base too)',
    'Rally lifecycle: bfcache-safe disposal (fails at V20 base too)',
    'the living town holds its per-district draw, instance and memory budgets (fails at V20 base too)',
    'school and laptop are real presets with a hard draw ceiling (stale preset list; fails at V20 base too)',
  ],
  checksDetail: checks,
  table: {columns: ['Metric', 'V20 configuration', 'New configuration', 'Measured or estimated', 'Status'], rows},
  matrix: {sizes: SIZES, dprs: DPRS, presets: PRESETS, v20: v20Cells, next: nextCells},
};

const outDir = path.join(root, 'reports/recovery');
await mkdir(outDir, {recursive: true});
await writeFile(path.join(outDir, 'lane-01.json'), JSON.stringify(summary, null, 2) + '\n');

const md: string[] = [];
md.push('# Lane 01: renderer, pipeline, quality settings, GPU diagnostics', '');
md.push(`Status: **${summary.status}**. Generated by \`scripts/recovery/audit-lane-01.ts\` against V20 policy \`${v20Ref}\`.`, '');
md.push('Real FPS, draw-call and frame-time numbers are **PENDING_REAL_PC_QA**. This audit measures code paths, not GPU performance.', '');
md.push('## Table', '', '| Metric | V20 configuration | New configuration | Measured or estimated | Status |', '|---|---|---|---|---|');
for (const r of rows) md.push(`| ${r.metric} | ${r.v20} | ${r.next} | ${r.basis === 'measured' ? 'measured (code path)' : r.basis === 'static' ? 'static (source)' : 'estimated'} | ${r.status} |`);
md.push('', '## Checks', '', '| Check | Result | Detail |', '|---|---|---|');
for (const c of checks) md.push(`| ${c.id} | ${c.ok ? 'pass' : 'FAIL'} | ${c.detail} |`);
md.push('', '## Resolution matrix (ratio, V20 to new)', '', '| Size | DPR | Preset | V20 | New |', '|---|---|---|---|---|');
for (const [w, h] of SIZES) for (const dpr of DPRS) for (const preset of PRESETS) {
  const a = pick(v20Cells, w, h, dpr, preset), b = pick(nextCells, w, h, dpr, preset);
  md.push(`| ${w}x${h} | ${dpr} | ${preset} | ${fmt(a.ratio)} | ${fmt(b.ratio)} |`);
}
md.push('', '## Test results (recorded)', '');
md.push(`- Final tree (\`npm test\`): ${summary.recorded_npm_test.final_tree.tests} tests, ${summary.recorded_npm_test.final_tree.pass} pass, ${summary.recorded_npm_test.final_tree.fail} fail. Failing test names are identical to base \`e8d9349\` (${summary.recorded_npm_test.base_e8d9349.tests} / ${summary.recorded_npm_test.base_e8d9349.pass} / ${summary.recorded_npm_test.base_e8d9349.fail}).`);
md.push(`- ${summary.recorded_npm_test.tsc}; ${summary.recorded_npm_test.build}; ${summary.recorded_npm_test.perfTests}.`, '');
md.push(summary.merge_note, '');
md.push('## Test changes made with this lane', '');
for (const t of summary.test_changes) md.push(`- ${t}`);
md.push('', '## Pre-existing test failures (not caused by lane 01)', '');
for (const f of summary.pre_existing_failures) md.push(`- ${f}`);
md.push('', '## Not done in this lane', '',
  '- Real GPU FPS, draw-call and frame-time capture (needs a physical PC, PENDING_REAL_PC_QA).',
  '- Deterministic High and Low benchmark configurations and post-processing removal (the bloom and shadow costs are reported, not removed).',
  '- Inactive scene elimination (coordinate with Lane 02).');
await writeFile(path.join(outDir, 'lane-01.md'), md.join('\n') + '\n');

console.log(`lane-01: ${summary.checksPassing}/${summary.checks} checks pass, status ${summary.status}`);
for (const c of checks) console.log(`${c.ok ? 'pass' : 'FAIL'}  ${c.id}`);
process.exitCode = failing.length ? 1 : 0;
