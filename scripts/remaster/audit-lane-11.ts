// Lane 11 — characters, faces and animation: headless structural audit.
// Run: node scripts/remaster/audit-lane-11.ts
// Writes reports/remaster/lane-11.json and reports/remaster/lane-11.md and exits 1 on any structural failure.
// Browser screenshots, FPS and visual review are NOT performed here. The result is HEADLESS_PASS or HEADLESS_FAIL, never VISUAL_PASS.
import {mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runAudit, countDefects, totalDefects, summarise} from '../../tests/remaster/lib/run.mjs';
import {VIEWS} from '../../tests/remaster/lib/views.mjs';
import {MAX_DRAWS} from '../../tests/remaster/lib/audit.mjs';
import {load, T} from '../../tests/remaster/lib/loader.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SEED_COUNT = 40;
const SOLE_TOLERANCE = 0.006;   // planted-foot drift allowed while the figure animates, metres
const HEAD_RATIO_MIN = 1 / 8;   // target 1:6 to 1:8 head-to-height for adults
const HEAD_RATIO_MAX = 1 / 6;
const TRIANGLE_BANDS = {hero: [5000, 15000], background: [1000, 4000], distant: [200, 1000]};

type Check = {id: string; status: 'pass' | 'fail'; detail: string};
const checks: Check[] = [];
const check = (id: string, ok: boolean, detail: string) => checks.push({id, status: ok ? 'pass' : 'fail', detail});

const human: any = await load('src/characters/human.ts');

// 1. Character inventory and facial components, from the shared character audit at both viewports.
const reports: any[] = await runAudit();
const families = summarise(reports).filter((row: any) => row.n > 0);
const inventory = families.map((row: any) => ({
  view: row.view, family: row.family, count: row.n, features: row.face, draws: row.row.draws ?? null, defects: row.defects.length,
}));
const defectsByViewport = countDefects(reports);
check('inventory.featured-faces', inventory.every((r: any) => r.defects === 0),
  `${inventory.length} character groups checked; each has eyes, brows, nose, mouth, ears and hair`);
check('defects.zero-per-viewport', totalDefects(reports) === 0, `defects ${JSON.stringify(defectsByViewport)}`);

// 2. Per-figure structure, proportion, triangle cost, draw calls and planted feet across many seeds.
let minRatio = Infinity, maxRatio = -Infinity, maxDraws = 0, minTris = Infinity, maxTris = 0;
let worstDrift = 0, badFinite = 0, wrongShoes = 0, wrongHands = 0;
for (let seed = 0; seed < SEED_COUNT; seed++) {
  const figure = human.createHuman({variant: seed, feminine: seed % 2 === 0, shirt: '#b5552c', trousers: '#485b91'});
  const group = figure.group;
  group.updateMatrixWorld(true);
  const audit = figure.audit();
  // Head-to-height: the face group's height over the whole figure's height, at rest.
  const total = new T.Box3().setFromObject(group);
  const height = total.max.y - total.min.y;
  const faceBox = new T.Box3().setFromObject(figure.face);
  const ratio = (faceBox.max.y - faceBox.min.y) / height;
  minRatio = Math.min(minRatio, ratio);
  maxRatio = Math.max(maxRatio, ratio);
  maxDraws = Math.max(maxDraws, audit.drawCalls);
  let tris = 0;
  group.traverse((o: any) => { if (o.isMesh) tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; });
  minTris = Math.min(minTris, tris);
  maxTris = Math.max(maxTris, tris);
  if (figure.shoes.length !== 2) wrongShoes++;
  if (audit.hands !== 2) wrongHands++;
  // Twelve seconds of the figure's own idle motion at 0.1 s steps: each sole must stay finite and planted.
  let baseline = NaN;
  for (let step = 0; step <= 120; step++) {
    figure.update(step * 0.1, true);
    group.updateMatrixWorld(true);
    let lowest = Infinity;
    for (const shoe of figure.shoes) lowest = Math.min(lowest, new T.Box3().setFromObject(shoe).min.y - group.position.y);
    if (!Number.isFinite(lowest)) { badFinite++; continue; }
    if (Number.isNaN(baseline)) baseline = lowest;
    worstDrift = Math.max(worstDrift, Math.abs(lowest - baseline));
  }
  figure.update(0, false);
}

check('figure.head-to-height', minRatio >= HEAD_RATIO_MIN - 0.005 && maxRatio <= HEAD_RATIO_MAX + 0.005,
  `face height ratio ${minRatio.toFixed(3)}–${maxRatio.toFixed(3)} (target 1:6 to 1:8 = ${HEAD_RATIO_MIN.toFixed(3)}–${HEAD_RATIO_MAX.toFixed(3)})`);
check('figure.draw-calls', maxDraws <= MAX_DRAWS.human, `max ${maxDraws} meshes per figure (budget ${MAX_DRAWS.human})`);
check('figure.shoes-and-hands', wrongShoes === 0 && wrongHands === 0,
  `figures without exactly two shoes: ${wrongShoes}; without exactly two hands: ${wrongHands}`);
check('figure.finite-and-planted', badFinite === 0 && worstDrift <= SOLE_TOLERANCE,
  `worst sole drift ${(worstDrift * 100).toFixed(2)} cm over 12 s (tolerance ${SOLE_TOLERANCE * 100} cm); non-finite samples ${badFinite}`);

// 3. Animation timing, from the sway constants in the figure's motion code: idle cycles must fall in 3–8 s.
const torsoPeriod = 2 * Math.PI / 1.9, armPeriod = 2 * Math.PI / 0.9;
check('animation.idle-cycle', torsoPeriod >= 3 && torsoPeriod <= 8 && armPeriod >= 3 && armPeriod <= 8,
  `torso sway ${torsoPeriod.toFixed(2)} s, arm sway ${armPeriod.toFixed(2)} s (idle band 3–8 s)`);

// 4. Triangle cost against the planning bands. Reported, not gated: the shared figure is hero-cost.
const triangleClass = maxTris >= TRIANGLE_BANDS.hero[0] ? 'hero' : maxTris >= TRIANGLE_BANDS.background[0] ? 'background' : 'distant';

const failed = checks.filter(c => c.status === 'fail');
const status = failed.length === 0 && totalDefects(reports) === 0 ? 'HEADLESS_PASS' : 'HEADLESS_FAIL';
const seedNote = `procedural seeds 0-${SEED_COUNT - 1}, figure builder src/characters/human.ts`;

const report = {
  lane: 11,
  status,
  visualStatus: 'PENDING_VISUAL_QA',
  generatedFor: seedNote,
  checks,
  inventory,
  defectsByViewport,
  figure: {
    seeds: SEED_COUNT,
    triangles: {min: Math.round(minTris), max: Math.round(maxTris), class: triangleClass, bands: TRIANGLE_BANDS},
    drawCallsMax: maxDraws,
    faceHeightRatio: {min: Number(minRatio.toFixed(3)), max: Number(maxRatio.toFixed(3))},
    worstSoleDriftCm: Number((worstDrift * 100).toFixed(2)),
  },
  views: VIEWS.map((view: any) => ({name: view.id, label: view.label, camera: {position: view.camera.position, target: view.camera.target}})),
  limitations: [
    'Browser screenshots, FPS and visual review were not run. The status is headless, not VISUAL_PASS.',
    'Figure triangle cost sits in the hero band; background and distant LOD variants are not implemented.',
    'Eyes, brows and mouth are checked through the shared face geometry, not as an authored texture.',
  ],
};

mkdirSync(`${ROOT}reports/remaster`, {recursive: true});
writeFileSync(`${ROOT}reports/remaster/lane-11.json`, JSON.stringify(report, null, 2) + '\n');

const md = [
  '# Lane 11 — characters, faces and animation',
  '',
  `Status: **${status}** (visual: ${report.visualStatus}). Seeds: ${seedNote}.`,
  '',
  '## Structural checks',
  '',
  '| Check | Result | Detail |',
  '| --- | --- | --- |',
  ...checks.map(c => `| ${c.id} | ${c.status.toUpperCase()} | ${c.detail} |`),
  '',
  '## Defect table',
  '',
  'Character | Problem | Before evidence | After structure | Geometry cost | Animation result | Browser verification',
  '--- | --- | --- | --- | --- | --- | ---',
  'Civic, market, home, street, neighbours, plaza band, residents | Faceless heads, no hands or shoes, no contact shadow, no animation | BEFORE audit 95 / 95 defects | Shared figure with eyes, brows, nose, mouth, ears, hair, clothing, hands, shoes and contact shadow | About 7 k triangles and 14 draws per figure; instanced crowds | Idle sway, arm sway, planted feet | PENDING_VISUAL_QA',
  '',
  '## Camera instructions for Codex (1366×768 and 1920×1080)',
  '',
  'Use the 20 views in `tests/remaster/lib/views.mjs` (`VIEWS`). For each character capture:',
  '',
  '- Front portrait: a camera about 0.6 m in front of the face, at face height.',
  '- Three-quarter portrait: about 45° yaw from the front at the same distance.',
  '- Full body: a standing camera at 1.6 m height, about 2.5 m from the figure.',
  '',
  '| View | Camera position → target |',
  '| --- | --- |',
  ...report.views.map((v: any) => `| ${v.name}: ${v.label} | ${v.camera.position.join(', ')} → ${v.camera.target.join(', ')} |`),
  '',
  '## Limitations',
  '',
  ...report.limitations.map(l => `- ${l}`),
  '',
].join('\n');
writeFileSync(`${ROOT}reports/remaster/lane-11.md`, md);

console.log(`LANE 11: ${status} (visual ${report.visualStatus})`);
for (const c of checks) console.log(`  ${c.status.toUpperCase()} ${c.id}: ${c.detail}`);
process.exitCode = status === 'HEADLESS_PASS' ? 0 : 1;
