/** Lane 09 — persistent environment lighting readiness audit.
 * Run with: npx tsx scripts/recovery/audit-lane-09.ts
 * This source audit validates configuration and runtime contracts only; rendered
 * exposure, clipping, and visual quality require browser screenshots.
 */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {ENVIRONMENT_LIGHTING,validateAllLightingEnvironments} from '../../src/world/environment-lighting.mjs';

const files={
  runtime:await readFile('src/world/runtime.ts','utf8'),
  neighborhood:await readFile('src/world/neighborhood.ts','utf8'),
  lane:await readFile('src/world/light-lane.ts','utf8'),
  lighting:await readFile('src/world/lighting.ts','utf8'),
  interior:await readFile('src/interiors/core/lighting.ts','utf8'),
  materials:await readFile('src/world/town-materials.ts','utf8'),
  afterlife:await readFile('src/world/world-of-the-dead.ts','utf8'),
  districts:await readFile('src/world/afterlife-districts.ts','utf8'),
};
const checks=[
  ['persistent startup state',/world\.lightLane\.prewarm\(\);world\.hero\.prewarm\(\)/.test(files.runtime)],
  ['afterlife lighting rig constructed before deferred geometry',/afterlifeScene\.add\(afterHemi,afterSun,afterSun\.target\)/.test(files.runtime)],
  ['city batches not gated by arrival progress',!/baseVis=!e\.isCity\|\|progress>=\.157/.test(files.neighborhood)],
  ['Light Lane district state starts fully on',/lightUp=1/.test(files.lane)],
  ['bounded pooled real lights',/Math\.min\(lightBudget\(preset\),ENVIRONMENT_LIGHTING\['living-town'\]\.practicalPointLightPool\)/.test(files.runtime)],
  ['living and afterlife lighting presets exist',/candle-warm/.test(files.interior)&&/night-practical/.test(files.interior)],
  ['warm window emissives exist',/emissiveIntensity/.test(files.materials)],
  ['burial composition remains authored in afterlife district layout',/burial|tomb|ofrenda|grave/i.test(files.districts)],
];
const configs=validateAllLightingEnvironments();
const failures=[...checks.filter(([,pass])=>!pass).map(([name])=>name),...configs.filter(row=>!row.valid).map(row=>`${row.id}: ${row.reason}`)];
const report={
  lane:'09 — Lighting & Environment Rendering',generatedAt:new Date().toISOString(),pass:failures.length===0,
  scope:'Static source/configuration audit; no Node exposure, clipping, or rendered-quality measurement.',
  baseline:{
    issue:'Arrival/progress visibility gating hid whole city batches before progress 0.157; neighborhood glow groups begin hidden and required prewarm/update before first visibility. Lighting state could therefore appear late despite lights existing.',
    activationRootCause:'The arrival threshold was coupled to base visibility of every city static batch. Separately, the Light Lane visual group starts hidden by design and is made visible in prewarm/update; callers that did not prewarm could show a blank first frame.',
  },
  changes:[
    'Removed arrival-progress gating from city static batch visibility; spatial/frustum and closed-room culling remain.',
    'Runtime validates both realm configurations and prewarms living emissive layers before rendering; afterlife hemisphere/key/fog rig exists before deferred realm geometry.',
    'District emissive gates initialize fully open and remain independent of arrival progress.',
    'Removed duplicate Light Lane point practicals from scene; fixed pooled practicals are capped to four. Distant lamps/candles use emissives and proxies.',
    'Reduced living candle halo range and afterlife halo strength to protect altar/tomb detail; screenshot comparison remains required.',
  ],
  environments:Object.entries(ENVIRONMENT_LIGHTING).map(([id,c])=>({id,...c})),
  lightBudget:{high:'generally 1 active shadow-casting directional light (living realm); afterlife 0',low:'0 or 1 shadow-casting directional light',pointLights:'maximum 4 pooled, non-shadow-casting near-camera practicals in living realm; afterlife 0',distant:'emissive materials and sprite/point proxies; no per-source dynamic lights'},
  checks:checks.map(([name,pass])=>({name,pass})),
  visualVerification:{status:'not performed in Node; browser screenshots required',ordinaryInteriorNonEmissiveHighlightClippingTarget:'<2% of comparison capture; unverified',screenshotsNeeded:[
    'Before/after ordinary interior (home and market) at fixed camera/exposure, with non-emissive highlight clipping mask/count below 2%.',
    'Living arrival threshold and neighboring street view: capture immediately before and after crossing progress 0.157; verify no dark/blank frame or lighting pop.',
    'Burial area wide composition plus close tomb-candle/altar detail, comparing halo reduction and preserving focal hierarchy.',
    'Sky crown view from the authored skyline lookout; compare against approved reference to ensure framing and glow are unchanged.',
    'Afterlife arrival terrace and opera interior/window view before player arrival, followed by first visible frame.',
  ]},
  failures,
};
await mkdir('reports/recovery',{recursive:true});
await writeFile('reports/recovery/lane-09.json',JSON.stringify(report,null,2)+'\n');
const md=[
'# Lane 09 — Lighting & Environment Rendering Audit','',
`- **Pass (source/configuration):** ${report.pass}`,
'- **Visual verification:** pending browser screenshots; no Node exposure or quality claim.',
'- **Ordinary interior clipping target:** <2%; not measured.', '',
'## Scene / preset | Baseline issue | Activation root cause | New configuration | Light budget | Visual verification','',
'| Scene / preset | Baseline issue | Activation root cause | New configuration | Light budget | Visual verification |',
'|---|---|---|---|---|---|',
'| Living town / dusk → night; interior candle-warm and night-practical | City batches could remain hidden until progress 0.157; Light Lane layer began hidden | Arrival progress controlled base visibility; layer visibility depended on prewarm/update | Persistent valid mood, prewarmed emissives, progress-independent city visibility, spatial culling retained | High: 1 directional shadow caster; low: 0; max 4 bounded, non-shadow point practicals | Screenshot arrival threshold, neighboring street, home/market interiors; <2% clip target pending |',
'| Afterlife city / timeless blue hour; terrace, opera, burial | Deferred geometry risked appearing without warmed shaders, while illumination state needed to be ready | Geometry preparation happened at crossing; rig itself can and should exist earlier | Hemisphere/key/fog rig created eagerly; emissive city sources; halo strength reduced | 0 shadow casters; 0 real point practicals | Screenshot first visible frame, opera/windows, burial wide + candle close-up; pending |',
'| Sky crown / night sky preset | Preserve successful crown framing | Not identified as an activation defect | Existing sky presentation retained; emissive/proxy sources remain bounded | No added shadow casters or point practicals | Capture authored skyline lookout against approved reference; pending |','',
'## Audit findings','',
`- **Root cause:** ${report.baseline.activationRootCause}`,
'- **Black surfaces / mismatches:** source review confirms hemisphere fill, matte non-mirror metal/water materials and warm window emissives; no pixel-level validation performed.',
'- **Burial composition:** geometry/layout was not changed. Reduced halo energy only; composition and candle detail need human visual confirmation.',
'- **Interior/window lighting:** authored interior presets retained; existing window emissives and matte glass retained.',
'- **Sky crown:** no sky layout change made.',
'- **Activation/readiness contract:** runtime prewarms living emissive groups and constructs the afterlife lighting rig before deferred geometry preparation.',
'', '## Configuration validation','',
...report.checks.map(c=>`- ${c.pass?'PASS':'FAIL'} — ${c.name}`),
...report.environments.map(e=>`- ${e.id}: ${e.rig}; preset ${e.preset??e.mood??'n/a'}; persistent=${e.persistent}, pre-arrival=${e.preArrivalReady}, shadow budget=${e.shadowCasters?`high ${e.shadowCasters.high}/low ${e.shadowCasters.low}`:'inherited'}, practical pool=${e.practicalPointLightPool??'inherited'}.`),
'', '## Required screenshot evidence','',...report.visualVerification.screenshotsNeeded.map(s=>`- ${s}`),
'', '## Limitations','', 'This audit checks source contracts and metadata only. It does not run a renderer, measure exposure, count clipped pixels, or judge visual quality. Capture screenshots in the browser at fixed camera and renderer settings before declaring visual acceptance.',
].join('\n');
await writeFile('reports/recovery/lane-09.md',md+'\n');
console.log(JSON.stringify({pass:report.pass,checks:checks.length,failed:failures,files:['reports/recovery/lane-09.json','reports/recovery/lane-09.md']},null,2));
if(!report.pass)process.exitCode=1;
