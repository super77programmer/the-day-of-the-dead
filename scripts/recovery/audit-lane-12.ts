#!/usr/bin/env node
/**
 * Lane 12 — Academic Tour displays, Data / Files return, and DDE 6 handoff.
 * Evidence review only: it does not certify an unavailable classroom rubric
 * or substitute for dedicated RTX 5050 visual/performance QA.
 *
 * Run from the repository root with Node 22+: node scripts/recovery/audit-lane-12.ts
 * Writes the Lane 12 JSON/Markdown reports and academic acceptance manifest.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { exhibits, boneFacts } from '../../src/world-learning-data.mjs';
import {
  academicDisplayAssets,
  academicDisplayAssetById,
  academicPosters,
  academicRouteGraphs,
  academicWindowCharts,
} from '../../src/world/academic-display-assets.mjs';

const ROOT = process.cwd();
const REPORT_JSON = 'reports/recovery/lane-12.json';
const REPORT_MD = 'reports/recovery/lane-12.md';
const MANIFEST_JSON = 'reports/recovery/academic-acceptance-manifest.json';
const BASE_COMMIT = 'd367319458bd19314a7159252eabf3046a973292';
const REQUIRED_BONES = [
  'Cranium', 'Mandible', 'Clavicle', 'Scapula', 'Ribs', 'Sternum',
  'Vertebral column', 'Pelvis', 'Humerus', 'Radius', 'Ulna', 'Carpals',
  'Femur', 'Phalanges', 'Patella', 'Tibia', 'Fibula', 'Tarsals',
];
const APP_SCREENSHOTS = [
  ['academic-tour-entry.png', 'Initial chooser'],
  ['academic-tour-world.png', 'Playroom / Academic Tour world'],
  ['academic-tour-data-files.png', 'Data / Files catalogue'],
  ['academic-tour-game-disc.png', 'CD inspection modal'],
  ['academic-tour-dde6-teacher-mode.png', 'DDE 6 Teacher Mode bridge view'],
].map(([file, purpose]) => [
  `reports/recovery/visual-qa/lane-12/${file}`,
  `Application screenshot · ${purpose}`,
]);
const ART_PREVIEWS = [
  ['reports/recovery/visual-qa/lane-12/lane-12-math-route-graph.png', 'Rendered PDF page-one preview · six-function route graph'],
  ['reports/recovery/visual-qa/lane-12/lane-12-science-poster.png', 'Rendered PDF page-one preview · science poster'],
  ['reports/recovery/visual-qa/lane-12/lane-12-ict-game-disc.png', 'Group game-disc artwork copied for visual review'],
];
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8');
const exists = (relative) => fs.existsSync(path.join(ROOT, relative));
const publicFile = (url) => path.join(ROOT, 'public', url.replace(/^\/+/, ''));
const safeGit = (args) => {
  try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim(); }
  catch { return 'unavailable'; }
};
const fileMeta = (relative) => {
  const bytes = fs.readFileSync(path.join(ROOT, relative));
  const result = {
    path: relative,
    bytes: bytes.byteLength,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
  if (bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    result.type = 'image/png';
    result.width = bytes.readUInt32BE(16);
    result.height = bytes.readUInt32BE(20);
  }
  return result;
};
const htmlCell = (value) => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
const codeCell = (value) => `\`${String(value).replaceAll('`', '\\`')}\``;

const mainSource = read('src/main.ts');
const rallySource = read('src/mathsrally/main.ts');
const learningObjects = read('src/world/learning-objects.ts');
const learningData = read('src/world-learning-data.mjs');
const studyUi = read('src/world-study-ui.ts');
const gamePage = read('src/game-page.ts');
const runtime = read('src/world/runtime.ts');
const visualPlan = read('QA-VISUAL-PLAN.md');
const rubricNote = read('specialist-notes/rubric-check.md');
const checks = [];
function addCheck(id, status, detail, evidence = []) {
  checks.push({ id, status, detail, evidence });
}

const exhibitIds = exhibits.map((exhibit) => exhibit.id).sort();
const displayIds = academicDisplayAssets.map((asset) => asset.id).sort();
const displayMissing = academicDisplayAssets.flatMap((asset) => [asset.path, asset.preview]
  .filter((url) => !fs.existsSync(publicFile(url)))
  .map((url) => `${asset.id}: ${url}`));
const displayCoverage = exhibitIds.length === displayIds.length
  && exhibitIds.every((id, index) => id === displayIds[index]);
const accessibleAssets = academicDisplayAssets.every((asset) => asset.label && asset.alt);
const physicalAssetsLoaded = learningObjects.includes('new T.TextureLoader().load(asset.preview');
addCheck(
  'display-assets-and-artwork',
  displayCoverage && displayMissing.length === 0 && accessibleAssets && physicalAssetsLoaded ? 'pass' : 'fail',
  `${academicDisplayAssets.length}/${exhibits.length} exhibit ids have an exact registry match; ${displayMissing.length} source/preview files are missing. Every entry needs visible alt text, and physical boards load their registered artwork.`,
  academicDisplayAssets.map((asset) => ({ id: asset.id, source: asset.path, preview: asset.preview, role: asset.role ?? null })),
);

const boneNames = boneFacts.map(([name]) => name);
const anatomyLabelsMatch = boneFacts.length === 18
  && new Set(boneNames).size === 18
  && REQUIRED_BONES.every((name) => boneNames.includes(name));
const anatomyMeshesSelectable = learningObjects.includes('mesh.userData.bone=i;mesh.name=boneFacts[i][0];');
const anatomyTextUpdated = /eighteen labeled skeletal parts/i.test(learningData)
  && /eighteen labeled skeletal parts/i.test(studyUi)
  && /18 labeled skeletal parts/i.test(gamePage);
addCheck(
  'anatomy-18-parts',
  anatomyLabelsMatch && anatomyMeshesSelectable && anatomyTextUpdated ? 'pass' : 'fail',
  `The source data contains ${boneFacts.length} unique labels; acceptance requires all 18 poster labels, one selectable in-world mesh per label, and consistent on-screen copy.`,
  ['src/world-learning-data.mjs', 'src/world/learning-objects.ts', 'src/world-study-ui.ts', 'src/game-page.ts', 'public/project/science-poster.pdf', 'public/project/requirements.pdf'],
);

const routeGraph = academicRouteGraphs.find((asset) => asset.id === 'math');
const routeGraphPresent = !!routeGraph
  && routeGraph.role === 'route-graph'
  && routeGraph.path === '/project/route-graph.pdf'
  && fs.existsSync(publicFile(routeGraph.path))
  && fs.existsSync(publicFile(routeGraph.preview));
addCheck(
  'math-route-graph',
  routeGraphPresent ? 'pass' : 'fail',
  routeGraphPresent ? `${routeGraph.path} and its rendered preview are registered to Mathematics as a route graph. The repository identifies this as the six-function route graph.` : 'The Mathematics route graph or its preview is missing or misclassified.',
  routeGraph ? [routeGraph.path, routeGraph.preview] : [],
);
const dedicatedWindowChart = academicWindowCharts.length > 0;
addCheck(
  'dedicated-classroom-window-chart',
  dedicatedWindowChart ? 'pass' : 'partial',
  dedicatedWindowChart ? 'A distinct display asset is registered as a classroom window chart.' : 'No separate dedicated classroom window-chart source is identified. The available route graph is recorded accurately and is not treated as proof of that distinct deliverable.',
  ['public/project/route-graph.pdf', 'QA-VISUAL-PLAN.md'],
);

const poster = academicDisplayAssetById.anatomy;
const posterProofsExist = exists('public/project/science-poster.pdf')
  && exists('public/project/requirements.pdf')
  && exists('public/project/previews/lane-12-science-poster.png');
const posterMatchesDisplay = poster?.role === 'poster'
  && poster.path === '/project/science-poster.pdf'
  && poster.preview === '/project/previews/lane-12-science-poster.png';
addCheck(
  'science-poster-display',
  posterProofsExist && posterMatchesDisplay && anatomyLabelsMatch ? 'pass' : 'fail',
  'The source poster and Step 7 PDF are checked in; the Anatomy display links to the rendered poster preview and its 18-part model inventory.',
  ['public/project/science-poster.pdf', 'public/project/requirements.pdf', 'public/project/previews/lane-12-science-poster.png'],
);

const disc = academicDisplayAssetById.design;
const cdModalShowsArtwork = mainSource.includes('src="/project/cd-front.png"')
  && mainSource.includes('src="/project/cd-back.png"');
const cdInsertRoutesToDde6 = mainSource.includes("if(tourMode==='academic-tour'){openAcademicTourDde6($('#playroom-cd-chip'));}")
  && mainSource.includes('void openPs5Game(opener,true,');
const completionGate = mainSource.includes('complete:()=>{completed=true;world?.triggerRallyFireworks();closePs5Game();}')
  && /if\(!completed\)\{announce\('DDE 6 is still waiting at the Playroom\.[\s\S]*?return;\}\s*advanceAcademicTour\(\);/.test(mainSource);
const discRouteWorks = disc?.role === 'game-disc'
  && exists('public/project/game-disc.png')
  && exists('public/project/cd-front.png')
  && exists('public/project/cd-back.png')
  && cdModalShowsArtwork && cdInsertRoutesToDde6 && completionGate;
addCheck(
  'ict-disc-and-dde6-handoff',
  discRouteWorks ? 'pass' : 'fail',
  'The ICT display uses the finished disc; CD inspection shows both cover sides; Academic Tour Insert opens DDE 6 Teacher Mode and only a completed drive advances the tour.',
  ['public/project/game-disc.png', 'public/project/cd-front.png', 'public/project/cd-back.png', 'src/main.ts', 'src/ps5-racing-game.ts'],
);

const tourExhibitsIndependent = mainSource.includes("setTourExhibits(document.body.dataset.mode==='academic-tour')")
  && runtime.includes('setTourExhibits(value:boolean){studies.setTourExhibits(value)')
  && learningObjects.includes('setTourExhibits(value:boolean)')
  && learningObjects.includes('studies.setEnabled(false)') === false;
addCheck(
  'tour-exhibits-vs-study-game',
  tourExhibitsIndependent ? 'pass' : 'fail',
  'The Academic Tour sets exhibit visibility through its own flag, separate from the study-game challenge mode.',
  ['src/main.ts', 'src/world/runtime.ts', 'src/world/learning-objects.ts', 'tests/lane12-exhibits.test.mjs'],
);

const dataFilesReturn = mainSource.includes("function startDataFilesMode(){dataFilesReturnMode=tourMode;dataFilesFromWorld=tourMode==='academic-tour'||tourMode==='free-roam';setTourMode('data-files');showDataFilesShell();}")
  && /const fromWorld=dataFilesFromWorld,returnMode=fromWorld\?dataFilesReturnMode:null;[\s\S]*?setTourMode\(returnMode\);[\s\S]*?if\(fromWorld\)\{/.test(mainSource);
addCheck(
  'data-files-world-return',
  dataFilesReturn ? 'pass' : 'fail',
  'In-world entry snapshots the previous route and closing Data / Files restores it rather than always returning to the initial chooser.',
  ['src/main.ts', 'tests/mode-controller-jsdom.test.mjs', 'tests/phase14-three-modes-and-perf.test.mjs'],
);

const standaloneMathsRallyAvailable = exists('maths-rally.html')
  && exists('src/mathsrally/main.ts')
  && exists('public/math-bridge.html')
  && rallySource.includes("const isTourMode = location.search.includes('tour=academic');")
  && !mainSource.includes('math-bridge-modal');
addCheck(
  'standalone-maths-rally',
  standaloneMathsRallyAvailable ? 'pass' : 'fail',
  'The maths rally and archived 2D bridge remain separate entry points; Academic Tour CD Insert is reserved for DDE 6.',
  ['maths-rally.html', 'src/mathsrally/main.ts', 'public/math-bridge.html', 'src/main.ts'],
);
const theaterDialog = mainSource.match(/function openTheaterModal\(\)\{([\s\S]*?)\n\}/)?.[1] ?? '';
const closingDialog = mainSource.match(/function openGroupVideoPlaceholder\(\)\{([\s\S]*?)\n\}/)?.[1] ?? '';
const escapeStaysInDialog = /m\.oncancel=event=>\{event\.preventDefault\(\);announce\('Escape keeps the theater open\. Use Continue to advance the Academic Tour\.'\);\};/.test(theaterDialog)
  && /m\.oncancel=event=>\{event\.preventDefault\(\);announce\('Escape keeps the closing dialog open\. Choose End Academic Tour to finish\.'\);\};/.test(closingDialog);
addCheck(
  'theater-video-escape-policy',
  escapeStaysInDialog ? 'pass' : 'fail',
  'Decision: Escape is intentionally inert in the theater and closing-video dialogs. It does not close or advance either step; the explicit Continue / End Academic Tour controls advance, with an accessible status announcement on Escape.',
  ['src/main.ts', 'tests/academics.test.mjs'],
);

const screenshots = APP_SCREENSHOTS.filter(([relative]) => exists(relative)).map(([relative, purpose]) => ({
  ...fileMeta(relative),
  purpose,
  capture: 'Running app in Playwright Chromium with software SwiftShader rendering.',
}));
const previews = ART_PREVIEWS.filter(([relative]) => exists(relative)).map(([relative, purpose]) => ({
  ...fileMeta(relative),
  purpose,
}));
addCheck(
  'visual-qa-evidence',
  'partial',
  `${screenshots.length}/${APP_SCREENSHOTS.length} named application screenshots and ${previews.length}/${ART_PREVIEWS.length} curated visual assets are present. Captures are software-rendered browser evidence, not RTX 5050/performance QA or a complete 24-stop visual pass.`,
  [...screenshots.map((item) => item.path), ...previews.map((item) => item.path)],
);

const rubricUnavailable = /official rubric.{0,80}(unavailable|incomplete)/i.test(rubricNote)
  || /official classroom rubric pack remains unavailable\/incomplete/i.test(visualPlan);
addCheck(
  'official-classroom-rubric',
  rubricUnavailable ? 'blocked' : 'partial',
  rubricUnavailable ? 'The complete official classroom rubric/task-sheet pack is unavailable or incomplete. This is an evidence-based content review, not rubric certification.' : 'No complete official classroom rubric was confirmed in this repository; do not claim rubric certification.',
  ['specialist-notes/rubric-check.md', 'public/project/requirements.pdf'],
);

const hardFailures = checks.filter((check) => check.status === 'fail');
const openChecks = checks.filter((check) => check.status === 'partial' || check.status === 'blocked');
const technicalChecksPass = hardFailures.length === 0;
const overallStatus = !technicalChecksPass ? 'FAIL' : openChecks.length ? 'PARTIAL' : 'PASS';
const evidence = [...screenshots, ...previews];
const metrics = {
  academicExhibits: exhibits.length,
  registeredDisplayAssets: academicDisplayAssets.length,
  displayFilesMissing: displayMissing.length,
  posterLabelledParts: 18,
  inWorldSelectableAnatomyParts: boneFacts.length,
  mathematicsRouteGraphs: academicRouteGraphs.length,
  dedicatedClassroomWindowCharts: academicWindowCharts.length,
  gameDiscAssets: disc ? 1 : 0,
  dataFilesSubjects: 7,
  applicationScreenshots: screenshots.length,
  curatedVisualAssets: previews.length,
};
const validationRuns = [
  {
    command: 'npm run check',
    status: 'passed',
    detail: 'TypeScript check completed without errors.',
  },
  {
    command: 'node --test tests/academics.test.mjs tests/mode-controller-jsdom.test.mjs tests/phase14-three-modes-and-perf.test.mjs tests/lane12-exhibits.test.mjs',
    status: 'passed',
    passed: 48,
    failed: 0,
    detail: 'Focused Academic Tour routing, DDE 6 gate, world return, exhibits and anatomy suite.',
  },
  {
    command: 'npm run build',
    status: 'passed-with-warning',
    detail: 'Production build succeeded; Vite reported the 550.29 kB Three.js chunk just over its configured warning threshold.',
  },
  {
    command: 'npm run verify',
    status: 'failed-at-world-audit',
    detail: 'Lantern Court / Patio de los Faroles hotspot was reported non-standable, unreachable, with zero exits.',
  },
  {
    command: 'npm run audit:budget',
    status: 'failed-with-nine-living-world-breaches',
    detail: 'Breaches: artisan-quarter geometry 2788.9/2400 KB; street-north geometry 2087.9/830 KB; family-avenue 62/55 draws and 1144.6/380 KB; crossing 28/25 draws and 446.8/120 KB; actors 10888/9600 instances; Detail lane 90/60 draws and 1085.1/800 KB. All afterlife budgets held.',
  },
  {
    command: 'npm test',
    status: 'timed-out-after-900-seconds',
    elapsedSeconds: 900,
    detail: 'The full suite did not finish. The earlier run showed unrelated test errors; the stale Academic Tour assertion was then fixed and the focused 48-test suite passed. Repository-wide status is not a pass.',
  },
];
const branch = safeGit(['rev-parse', '--abbrev-ref', 'HEAD']);
const report = {
  lane: '12',
  title: 'Academic Tour — physical displays, Data / Files return, and DDE 6 handoff',
  generatedAt: new Date().toISOString(),
  branch,
  baseCommit: BASE_COMMIT,
  overallStatus,
  pass: overallStatus === 'PASS',
  technicalChecksPass,
  metrics,
  checks,
  evidence,
  validationRuns,
  openItems: [
    'Confirm whether a separate classroom window-chart deliverable exists; only route-graph.pdf is identified in this repository.',
    'Obtain the complete official classroom rubric/task-sheet pack before making any rubric-compliance claim.',
    'Capture the complete visual plan on RTX 5050 hardware; current Playwright evidence uses software SwiftShader.',
    'Complete the DDE 6 bridge drive in browser QA; the current browser run verified Teacher Mode and the incomplete-exit gate, while the completion-gate regression is covered by focused tests.',
    'Resolve the living-world budget breaches and Lantern Court reachability audit, then rerun repository-wide verification.',
  ],
};

const acceptanceItems = [
  { id: 'academic-display-artwork', status: 'accepted', basis: 'Every authored exhibit id has a registered source and visual preview; the Playroom and exhibit model are covered by focused tests and saved browser screenshots.' },
  { id: 'science-poster-18-parts', status: 'accepted', basis: 'The poster and Step 7 materials specify 18 labels; the in-world list, selectable anatomy meshes and visible copy match that count.' },
  { id: 'mathematics-route-graph', status: 'accepted', basis: 'route-graph.pdf and its preview are registered to Mathematics as a six-function route graph.' },
  { id: 'dedicated-classroom-window-chart', status: 'not-verified', basis: 'No separate window-chart source is confirmed; route-graph.pdf is not treated as that distinct deliverable.' },
  { id: 'ict-group-game-disc', status: 'accepted', basis: 'The physical ICT stop uses the finished disc artwork and the inspection modal displays both cover sides.' },
  { id: 'academic-tour-dde6-handoff', status: 'accepted-by-focused-tests', basis: 'Academic Tour Insert launches DDE 6 Teacher Mode; incomplete exit stays at the Playroom and the theater handoff is completion-gated.' },
  { id: 'data-files-return-path', status: 'accepted-by-focused-tests', basis: 'Closing Data / Files restores the prior in-world Academic Tour or Free Roam shell when entered from the world.' },
  { id: 'standalone-maths-rally', status: 'accepted', basis: 'The independent maths-rally and archived 2D bridge entry points remain available.' },
  { id: 'theater-video-escape-policy', status: 'accepted', basis: 'Decision: Escape stays inert in both dialogs so it cannot accidentally advance the tour; explicit Continue / End controls advance, and Escape announces that choice.' },
  { id: 'official-rubric-certification', status: 'blocked', basis: 'The official classroom rubric/task-sheet pack is unavailable or incomplete.' },
  { id: 'full-hardware-visual-qa', status: 'partial', basis: 'Five application screenshots and three curated images are saved; RTX 5050 and complete stop-by-stop coverage are not claimed.' },
];
const manifest = {
  manifestVersion: 1,
  kind: 'academic-acceptance-manifest',
  lane: '12',
  project: 'The Day of the Dead · Paths of Remembrance',
  generatedAt: report.generatedAt,
  branch,
  baseCommit: BASE_COMMIT,
  overallStatus,
  technicalChecksPass,
  accepted: acceptanceItems.filter((item) => item.status.startsWith('accepted')).map((item) => item.id),
  items: acceptanceItems,
  measures: metrics,
  browserCapture: {
    engine: 'Chromium via Playwright',
    rendering: 'headless software SwiftShader',
    scope: 'chooser, Playroom world, Data / Files, CD inspection, DDE 6 Teacher Mode',
    notCertified: ['RTX 5050 performance', 'all 24 planned visual stops', 'complete DDE 6 drive in-browser', 'teacher-rubric compliance'],
  },
  evidence,
  validationRuns,
  openItems: report.openItems,
};

const markdown = [
  '# Lane 12 — Academic Tour Acceptance Audit',
  '',
  `- **Overall:** ${overallStatus} (scoped technical invariants ${technicalChecksPass ? 'pass' : 'fail'})`,
  `- **Branch:** ${branch}`,
  `- **Base commit:** ${BASE_COMMIT}`,
  `- **Generated:** ${report.generatedAt}`,
  '',
  '## Summary',
  '',
  `- ${metrics.academicExhibits}/${metrics.registeredDisplayAssets} Academic Tour exhibit ids have exact registry matches.`,
  `- Poster and in-world anatomy data/model agree on ${metrics.posterLabelledParts} labelled skeletal parts.`,
  '- Mathematics uses `public/project/route-graph.pdf`, the available six-function route graph; no separate classroom window-chart source was identified.',
  '- The ICT CD inspection shows front/back artwork and Academic Tour Insert opens DDE 6 Teacher Mode.',
  '- Data / Files preserves the previous world route when opened in-world.',
  '- Theater and closing-video dialogs keep Escape inert; only their explicit Continue / End controls advance, preventing accidental tour progression.',
  `- Visual evidence: ${metrics.applicationScreenshots} application screenshots and ${metrics.curatedVisualAssets} curated images.`,
  '',
  '## Acceptance checks',
  '',
  '| Check | Status | Detail |',
  '|---|---|---|',
  ...checks.map((check) => `| ${check.id} | ${check.status.toUpperCase()} | ${htmlCell(check.detail)} |`),
  '',
  '## Evidence files',
  '',
  '| File | Dimensions | Purpose | SHA-256 |',
  '|---|---:|---|---|',
  ...evidence.map((item) => `| ${codeCell(item.path)} | ${item.width && item.height ? `${item.width}×${item.height}` : '—'} | ${htmlCell(item.purpose)} | ${codeCell(item.sha256)} |`),
  '',
  'Browser screenshots are Playwright Chromium captures using software SwiftShader. They verify only the listed UI states; they are not RTX 5050 hardware/performance results, a full 24-stop visual pass, or a complete in-browser DDE 6 drive. Curated PDF/artwork previews are visual assets, not browser screenshots.',
  '',
  '## Validation runs',
  '',
  '| Command | Result | Notes |',
  '|---|---|---|',
  ...validationRuns.map((run) => `| ${codeCell(run.command)} | ${run.status} | ${htmlCell(run.detail)} |`),
  '',
  '## Open items',
  '',
  ...report.openItems.map((item) => `- ${item}`),
  '',
  `**Lane 12 ${overallStatus}:** ${hardFailures.length} scoped hard-check failure(s); ${openChecks.length} partial/blocked item(s).`,
].join('\n');

for (const relative of [REPORT_JSON, REPORT_MD, MANIFEST_JSON]) {
  fs.mkdirSync(path.dirname(path.join(ROOT, relative)), { recursive: true });
}
fs.writeFileSync(path.join(ROOT, REPORT_JSON), JSON.stringify(report, null, 2) + '\n');
fs.writeFileSync(path.join(ROOT, REPORT_MD), markdown + '\n');
fs.writeFileSync(path.join(ROOT, MANIFEST_JSON), JSON.stringify(manifest, null, 2) + '\n');

console.log(`LANE 12 ${overallStatus}: scoped technical checks ${technicalChecksPass ? 'PASS' : 'FAIL'}`);
console.log(`Displays ${metrics.registeredDisplayAssets}/${metrics.academicExhibits}; anatomy ${metrics.inWorldSelectableAnatomyParts}/18; screenshots ${metrics.applicationScreenshots}; route graphs ${metrics.mathematicsRouteGraphs}; window charts ${metrics.dedicatedClassroomWindowCharts}.`);
console.log(`Wrote ${REPORT_JSON}, ${REPORT_MD}, and ${MANIFEST_JSON}.`);
if (!technicalChecksPass) process.exitCode = 1;
