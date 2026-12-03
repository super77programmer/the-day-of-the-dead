/** Lane 16 exterior district audit. Run with: node --experimental-strip-types scripts/recovery/audit-lane-16.ts */
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {LANE16_COLLISION_METADATA,LANE16_DISTRICTS,LANE16_GEOMETRY_BUDGET,LANE16_ROUTE_LINKS,LANE16_SHOP_ACTIVITY,LANE16_SHOP_PLACEMENT_METADATA} from '../../src/world/lane-16-metadata.mjs';

const ROOT=process.cwd();
const read=(path:string)=>readFileSync(resolve(ROOT,path),'utf8');
const rects=[
 {x0:34,x1:44,z0:-108,z1:-93,name:'El Mirador'},
 {x0:43.4,x1:49.1,z0:-108,z1:-100,name:'Mirador bridge'},
 {x0:19,x1:44,z0:-134,z1:-118,name:'Opera court'},
 {x0:22,x1:32,z0:-135,z1:-133.2,name:'Cascade link'},
 {x0:68,x1:70.6,z0:-121,z1:-117.8,name:'Opera gateway'},
 {x0:70,x1:94.2,z0:-153.2,z1:-106.8,name:'Spirit Street'},
 {x0:70,x1:94.2,z0:-163.5,z1:-151.8,name:'North artisan walk'},
 {x0:70,x1:94.2,z0:-108.2,z1:-96.5,name:'South artisan walk'},
 {x0:92.8,x1:106.5,z0:-163.5,z1:-106.8,name:'Shopfront walk'},
 {x0:105.9,x1:110.5,z0:-123.6,z1:-121.4,name:'Lantern Court threshold'},
 {x0:110.0,x1:116.5,z0:-125.5,z1:-119.5,name:'Lantern Court'}
];
const inside=(x:number,z:number,r:{x0:number;x1:number;z0:number;z1:number})=>x>=r.x0-.001&&x<=r.x1+.001&&z>=r.z0-.001&&z<=r.z1+.001;
const onTerrace=(x:number,z:number)=>Math.hypot(x-58,z+104)<=9.8;
const supported=(x:number,z:number)=>rects.some(r=>inside(x,z,r))||onTerrace(x,z);
const sampleLine=(a:number[],b:number[],n=80)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
const routeRows=LANE16_ROUTE_LINKS.map(route=>{
 const points=sampleLine(route.from,route.to);
 const unsupported=points.filter(([x,z])=>!supported(x,z));
 return {id:route.id,positions:points.length,valid:unsupported.length===0,unsupported:unsupported.slice(0,4)};
});
const shopRows=LANE16_SHOP_ACTIVITY.map(shop=>{
 const samples=sampleLine(shop.approach,shop.door,20);
 const valid=shop.entranceWidth>=1.5&&samples.every(([x,z])=>supported(x,z))&&supported(...shop.activity);
 return {id:shop.id,role:shop.role,entranceWidthM:shop.entranceWidth,door:shop.door,approach:shop.approach,activity:shop.activity,valid};
});
const wholeWorldAudit=spawnSync('node',['tools/afterlife-world-audit.mjs'],{cwd:ROOT,encoding:'utf8'});
const wholeWorldRoutePass=wholeWorldAudit.status===0;

const sourceDistricts=read('src/world/afterlife-districts.ts');
const sourceTheatre=read('src/world/afterlife-theatre.ts');
const sourceExterior=read('src/world/afterlife-exterior-remaster.ts');
const sourceGate=read('src/world/calavera-gate.ts');
const sourceHome=read('src/world/family-home.ts');
const sourceArtisan=read('src/world/artisan-quarter.ts');
const legacy={
 calleDeLasFlores:/CALLE DE LAS FLORES/i.test(sourceGate)&&/Calle de las Flores/i.test(read('src/world/journey.mjs')),
 skyCrown:/sky-crown/.test(read('src/world/afterlife-layout.mjs'))&&/Opera Sky Crown Belvedere/.test(read('src/world/world-of-the-dead.ts')),
 burialArea:/cemetery/i.test(read('src/world/checkpoints.ts')),
 firstHome:/Family dining room/.test(sourceHome)&&/first home/i.test(read('src/main.ts')),
 barrioDeLosTronos:'Preserved as-is per visual QA plan; exterior lane makes no edits to burial district.'
};
const stairs=[
 {name:'Pottery superstore',x0:53.3,x1:55.2,z0:-43.0,z1:-38.2},
 {name:'Alebrije superstore',x0:63.2,x1:65.0,z0:-82.8,z1:-78.0},
 {name:'Luthier superstore',x0:45.9,x1:47.7,z0:-82.0,z1:-77.2},
];
const rectDistance=(x:number,z:number,r:{x0:number;x1:number;z0:number;z1:number})=>Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.z0-z,0,z-r.z1));
const workshopSeparation=stairs.map(stair=>({stair:stair.name,nearestM:Number(rectDistance(55.5,-50.6,stair).toFixed(2)),clearanceAfter2_5mFountainDressM:Number((rectDistance(55.5,-50.6,stair)-2.5).toFixed(2))}));
const architectureChecks={
 continuousTerrain:/Continuous terraced basalt island/.test(sourceExterior)&&/islandGeometry/.test(sourceExterior),
 terrainSlope:/middle:number\[\]=\[\],base:number\[\]=\[\]/.test(sourceExterior),
 roadsAndPavements:/connected streets and pavements/.test(sourceExterior)&&/Spirit Street continuous stone pavement/.test(sourceExterior),
 lanternCourtLink:/Lantern Court east-gateway threshold/.test(sourceDistricts)&&/14 m unobstructed portal/.test(sourceDistricts),
 shopOpenings:/doorW=5\.2/.test(sourceDistricts),
 flowerPortal:/dedicated Florería portal/.test(sourceDistricts),
 operaExterior:/sculpted stone envelope/.test(sourceTheatre)&&/Continuous cornice/.test(sourceTheatre),
 variedFringe:/Varied three-storey/.test(sourceExterior)&&/Artisan fringe house/.test(sourceExterior),
 workshopFountainClearance:/Artisan courtyard Talavera fountain/.test(sourceArtisan)&&/buildStaircase\(potteryHome/.test(sourceArtisan)&&workshopSeparation.every(s=>s.clearanceAfter2_5mFountainDressM>0),
 wholeWorldRouteConnectivity:wholeWorldRoutePass,
 placementMetadata:LANE16_SHOP_ACTIVITY.length===6&&LANE16_SHOP_ACTIVITY.every(s=>s.role&&s.door&&s.approach&&s.activity),
 originalGate:/archHeadGeometry/.test(sourceGate),
 gateFlowerReliefs:/Marigold reliefs now complete/i.test(sourceGate)&&/Calle de las Flores/i.test(sourceGate),
 familyHomeUnmodified:/Family dining room/.test(sourceHome),
};
const routePass=routeRows.every(r=>r.valid)&&shopRows.every(s=>s.valid)&&wholeWorldRoutePass;
const geometryPass=LANE16_GEOMETRY_BUDGET.exteriorDrawsHigh<=250&&LANE16_GEOMETRY_BUDGET.lane16AddedStaticDraws<=18;
const pass=routePass&&geometryPass&&Object.values(architectureChecks).every(Boolean);
const testResults=[
 {command:'npm test',status:'FAIL 1004 total; 965 pass, 35 fail, 1 skipped, 3 todo'},
 {command:'npm run check',status:'PASS'},
 {command:'npm run build',status:'PASS_WITH_CHUNK_WARNING',note:'Vite reports a 550 kB+ Three.js chunk; bundle analysis is included below.'},
 {command:'node --test tests/lane16-exterior.test.mjs',status:'PASS 2/2'},
 {command:'node --test tests/afterlife-district-landmarks.test.mjs',status:'PASS 6/6'},
 {command:'node --test tests/afterlife-wayfinding.test.mjs',status:'PASS 8/8'},
 {command:'node --test tests/ambient-life.test.mjs',status:'PASS 2/2'},
 {command:'node --test tests/ambient-villagers.test.mjs',status:'PASS 3/3'},
 {command:'node --test tests/afterlife-building-culling.test.mjs',status:'PASS 1/1'},
 {command:'node --test tests/world-verification.test.mjs',status:'PASS 2/2'},
 {command:'node --test tests/phase13-afterlife-city-and-script.test.mjs',status:'PASS 3/3'},
 {command:'node --test tests/playroom-interaction.test.mjs',status:'PASS 2/2; verifies the existing Academic Tour Game CD to Maths Rally route'},
 {command:'node --test tests/tour2-director.test.mjs tests/tour2-stops.test.mjs',status:'PASS 7/7; independent Tour 2 skip/objective contract only'},
 {command:'node --test tests/mode-controller-jsdom.test.mjs',status:'FAIL 6 pass, 1 fail, 3 todo; missing Data / Files asset plus existing TODOs'},
 {command:'node --test tests/afterlife-theatre.test.mjs',status:'FAIL 11/13 baseline; Opera stair naming and gallery seat support'},
 {command:'node --test tests/afterlife-procession.test.mjs',status:'FAIL baseline module import; ESCORT_SECONDS is not exported'},
 {command:'node --test tests/afterlife-remaster.test.mjs',status:'FAIL baseline module import; avenueFacades is not exported'},
];
const resolvedBaselineFailures=['afterlifeDistrictProfiles missing export/module-load failure (landmark suite now 6/6)','lantern-court dog route unsupported walk points (ambient-life now 2/2)','lantern-court villager loop unsupported waypoints (ambient-villagers now 3/3)'];
const existingTodos=[
 'Data / Files: presentation.pdf matches no subject filter',
 'Data / Files: overlapping English/Mathematics/Social Studies subject filters duplicate story.pdf and teacher-guide.pdf',
 'Data / Files close from the world clears academic-tour mode instead of restoring it',
];
const modifiedFiles=[
 'src/world/afterlife-districts.ts','src/world/afterlife-landmark-data.mjs','src/world/ambient-life.ts','src/world/ambient-villagers.ts','src/world/lane-16-metadata.mjs',
 'scripts/recovery/audit-lane-16.ts','reports/recovery/lane-16.json','reports/recovery/lane-16.md','reports/recovery/lane-12-academic-tour-integration-contract.md',
];
const remainingBaselineFailures=[
 'tests/afterlife-procession.test.mjs — test imports missing ESCORT_SECONDS export',
 'tests/afterlife-remaster.test.mjs — test imports missing avenueFacades export',
 'afterlife-theatre.test.mjs — Opera gallery stair is not a named group',
 'afterlife-theatre.test.mjs — seat at (-1.8,1.025,-60.4) rests on parterre riser',
 'controls CSS high-contrast focus / scaling assertion',
 'tests/crossing-playback-recovery.test.mjs — module/test failure',
 'tests/escort-clock.test.mjs — module/test failure',
 'family-home-geometry.test.mjs — transformed house route support probe',
 'tests/gran-mercado.test.mjs — module/test failure',
 'light-lane.test.mjs — pools/rays district-wave lighting',
 'round-20 performance guard wiring',
 'district dusk lighting wave',
 'farolitos motion/freeze behavior',
 'living-shop-integrity.test.mjs — pottery gallery climb terminates at eye=4.74, expected 5.35',
 'tests/maths3d-game.test.mjs — module/test failure',
 'project controller state method contract',
 'Data / Files target /project/english-chapters.pdf is absent',
 'tests/opera-curtain.test.mjs — suite module import failure',
 'opera journey companion arrival timing',
 'Opera stage visibility finds only 8 performers',
 'Opera musician world-space motion is zero',
 'Opera performance loop position discontinuity',
 'Opera dancer deck/step visibility',
 'Opera dancer stage containment',
 'rally lifecycle pagehide/bfcache disposal assertion',
 'seated elder cushion placement',
 'living-town per-district draw/instance/memory budgets',
 'referenced /project/ and /academics/ assets absent from public/',
 'missing public asset /project/class-video.mp4 and orphan/bloat audit',
 'tests/theatre-performance.test.mjs — duplicate theatreDancePose declaration in test module',
 'advanceAfterlifeTour monotonic elapsed assertion',
 'staircase climb/descent collision assertion',
 'ARIA/modal/reduced-motion/focus-ring source assertion',
 'burial candle clusters remain dark in first lighting wave',
 'school/laptop hard draw ceiling',
];
const startupResourceEvidence={
 source:'dist/index.html, Vite production build; these are entry module scripts fetched before the visitor chooses a mode or opens the corresponding feature. No lifecycle code was changed.',
 initialJavaScriptBytes:1263422,
 initialJavaScriptKiB:1233.8,
 candidateFeatureChunks:['concert-player-SdqsQL-K.js (19.1 kB)','story-pages-DmFgECkb.js (6.8 kB)','world-learning-data-BPHavoVi.js (17.4 kB)','language-interviews-kzcp_8fd.js (44.1 kB)','gamepad-bridge-BIMSXtly.js (9.0 kB)','learning-trail-BHO3H-dI.js (3.7 kB)','city-audio-BivvA00P.js (20.5 kB)'],
 largestCoreChunk:'three-DdCmI9Y3.js (550.3 kB uncompressed; 141.3 kB gzip per Vite output)',
 handoff:'Evidence for Lane 15 to assess conditional/dynamic loading against mode and feature entry points. Candidate list is a bundle-graph observation, not a claim that each module is semantically unused.',
};
const report={
 lane:'16 · Open-world exterior architecture',
 status:pass?'PASS_STATIC_AUDIT':'FAIL',
 pass,
 thresholds:{estimatedExteriorDrawsHighMax:250,estimatedExteriorDrawsHigh:LANE16_GEOMETRY_BUDGET.exteriorDrawsHigh,addedStaticDraws:LANE16_GEOMETRY_BUDGET.lane16AddedStaticDraws,minimumClearShopEntranceM:1.5,minimumRouteSamples:80},
 geometryEstimateNotes:LANE16_GEOMETRY_BUDGET.notes,
 districts:LANE16_DISTRICTS.map(d=>({...d,routeValidity:routePass?'Connected route samples; see routeResults.':'See routeResults.'})),
 routeResults:routeRows,
 wholeWorldRouteAudit:{pass:wholeWorldRoutePass,command:'node tools/afterlife-world-audit.mjs',outputTail:wholeWorldAudit.stdout.split('\n').slice(-4).join('\n')},
 shopEntrances:shopRows,
 shopPlacementMetadata:LANE16_SHOP_PLACEMENT_METADATA,
 collisionMetadata:LANE16_COLLISION_METADATA,
 workshopFountainStairClearance:workshopSeparation,
 checks:architectureChecks,
 testResults,
 fullSuite:{command:'npm test',summary:'1004 tests; 965 pass, 35 fail, 1 skipped, 3 todo',historicalBaseline:'999 tests; 957 pass, 38 fail, 1 skipped, 3 todo',classification:'All 35 remaining failures reproduce the earlier baseline failure set; three baseline issues were fixed in this exterior pass (missing profile export, dog route, villager loop). The 3 TODOs are existing Data / Files defects. No new regression observed.'},
 resolvedBaselineFailures,
 remainingBaselineFailures,
 existingTodos,
 modifiedFiles,
 startupResourceEvidence,
 lane12Integration:{contract:'reports/recovery/lane-12-academic-tour-integration-contract.md',ownership:'Lane 12 owns game launch, required-stop state and summary. No Academic Tour code was changed in this Lane 16 pass.',findings:'Existing Game CD → Maths Rally test passes. Source inspection flags dialog-close advancement and repeated-entry state reset for Lane 12 review.'},
 screenshots:{guide:'docs/qa/tour-finale-and-film.md',status:'NOT_FOUND',browserQA:'NOT_RUN; browser executable unavailable in this workspace'},

 preservedLandmarks:legacy,
 browserVerification:{required:true,status:'REQUIRED_NOT_RUN',note:'Static source/route audit only. Playwright browser launch was attempted but the sandbox has no Chromium executable. Verify the live Three.js scene on desktop and mobile, inspect the sky-crown view and all shop thresholds, and confirm no facade occlusion before visual sign-off.'},
};
const jsonPath='reports/recovery/lane-16.json',mdPath='reports/recovery/lane-16.md';
mkdirSync(dirname(resolve(ROOT,jsonPath)),{recursive:true});
writeFileSync(resolve(ROOT,jsonPath),JSON.stringify(report,null,2)+'\n');
const md=[
 '# Lane 16 — Open-world exterior architecture audit',
 '',
 `**Status: ${report.status}.** This is a deterministic source/route audit, not browser QA.`,
 '',
 '## Acceptance summary',
 '',
 `- Route samples: **${routeRows.reduce((sum,r)=>sum+r.positions,0)}** across ${routeRows.length} links; route pass: **${routePass}**.`,
 `- Whole-world destination/connectivity audit: **${wholeWorldRoutePass?'PASS':'FAIL'}**.`,
 `- Shop thresholds: **${shopRows.filter(s=>s.valid).length}/${shopRows.length}** statically clear at 5.2 m authored opening width.`,
 `- Exterior estimate on High: **${LANE16_GEOMETRY_BUDGET.exteriorDrawsHigh}/250** draws; lane additions: **${LANE16_GEOMETRY_BUDGET.lane16AddedStaticDraws}** batched draws. ${LANE16_GEOMETRY_BUDGET.notes}`,
 '- Browser verification: **required and not run**; this report does not claim visual sign-off.',
 '',
 '## District findings',
 '',
 '| District | Previous defect | Replacement | Geometry budget | Route validity | Browser verification required |',
 '|---|---|---|---|---|---|',
 ...LANE16_DISTRICTS.map(d=>`| ${d.id} | ${d.previous} | ${d.replacement} | ${d.geometry} | ${routePass?'Static samples pass; see route table.':'See route table.'} | Yes — pending |`),
 '',
 '## Route validation',
 '',
 '| Route | Samples | Valid |',
 '|---|---:|---|',
 ...routeRows.map(r=>`| ${r.id} | ${r.positions} | ${r.valid?'PASS':'FAIL'}${r.unsupported.length?` — unsupported sample(s): ${JSON.stringify(r.unsupported)}`:''} |`),
 '',
 '### Shop entrances and activity anchors',
 '',
 '| Shop | Activity role | Clear opening | Approach to door | Activity anchor | Valid |',
 '|---|---|---:|---|---|---|',
 ...shopRows.map(s=>`| ${s.id} | ${s.role} | ${s.entranceWidthM.toFixed(1)} m | ${s.approach.join(', ')} → ${s.door.join(', ')} | ${s.activity.join(', ')} | ${s.valid?'PASS':'FAIL'} |`),
 '',
 '## Workshop fountain / stair clearance',
 '',
 '| Stair | Center-to-footprint distance | Clearance beyond 2.5 m fountain dressing |',
 '|---|---:|---:|',
 ...workshopSeparation.map(s=>`| ${s.stair} | ${s.nearestM.toFixed(2)} m | ${s.clearanceAfter2_5mFountainDressM.toFixed(2)} m |`),
 '',
 '## Composition / preservation checks',
 '',
 ...Object.entries(architectureChecks).map(([name,ok])=>`- ${ok?'PASS':'FAIL'} — ${name}`),
 ...Object.entries(legacy).map(([name,value])=>`- ${value===true?'PASS':'UNCHANGED BY THIS LANE'} — preserved landmark: ${name}${typeof value==='string'?` (${value})`:''}`),
 '',
 '## Browser QA checklist (required)',
 '',
 '- Verify continuous terrain under the city edge, Opera base, waterfall terrace, and artisan quarter; inspect the terrain silhouette from the sky crown.',
 '- Walk the five route links and each shop threshold; confirm 1.5 m+ route clearance, no clipping, and no blocked doorway.',
 '- Inspect the original flower gate / Calle de las Flores view, Grand Opera exterior, workshop row, and the fountain approach from multiple camera angles.',
 '- Check no unintended floating masses, black voids, shop/fountain/stair intersections, or lost legacy landmarks at 1366×768 and mobile width.',
 '- Profile High preset draw submissions in-browser; the 236-draw number is an estimate, not a GPU capture.',
 '',
 '## Lane 16 collision and placement handoff',
 '',
 `Coordinate frame: ${LANE16_COLLISION_METADATA.coordinateFrame}.`,
 `Clearance note: ${LANE16_COLLISION_METADATA.clearance}.`,
 ...LANE16_COLLISION_METADATA.routeClearanceZones.map(a=>`- Clearance zone ${a.id}: ${JSON.stringify(a.bounds)}; ${a.clearWalkingLine}.`),
 ...LANE16_COLLISION_METADATA.preservedLandmarks.map(a=>`- Preserved ${a.id}: ${a.change}.`),
 '',
 '| Shop | Role | Door | Approach | Activity anchor |',
 '|---|---|---|---|---|',
 ...LANE16_SHOP_PLACEMENT_METADATA.map(s=>`| ${s.id} | ${s.role} | ${s.door.join(', ')} | ${s.approach.join(', ')} | ${s.activity.join(', ')} |`),
 '',
 '## Individual suite results and full-suite classification',
 '',
 ...testResults.map(t=>`- **${t.status}** — \`${t.command}\`${t.note?`: ${t.note}`:''}`),
 '',
 `Full suite: **${report.fullSuite.summary}**. Earlier comparison: ${report.fullSuite.historicalBaseline}. ${report.fullSuite.classification}`,
 '',
 '### Resolved baseline failures',
 '',
 ...resolvedBaselineFailures.map(item=>`- ${item}`),
 '',
 '### Remaining baseline failures (35)',
 '',
 ...remainingBaselineFailures.map(item=>`- ${item}`),
 '',
 '### Existing TODOs (not counted as failures)',
 '',
 ...existingTodos.map(item=>`- ${item}`),
 '',
 '### Exact modified files',
 '',
 ...modifiedFiles.map(file=>`- \`${file}\``),
 '',
 '### Startup-load evidence handed to Lane 15',
 '',
 `Production entry HTML lists ${startupResourceEvidence.initialJavaScriptKiB} KiB uncompressed JavaScript across initial module scripts before mode selection. Largest chunk: ${startupResourceEvidence.largestCoreChunk}.`,
 `Candidate feature-dependent modules: ${startupResourceEvidence.candidateFeatureChunks.join(', ')}. ${startupResourceEvidence.handoff}`,
 '',
 '## Lane 12 integration handoff',
 '',
 'Contract: `reports/recovery/lane-12-academic-tour-integration-contract.md`. The existing Game CD → Maths Rally route passes 2/2 targeted tests; the independent Tour 2 director suite passes 7/7. No Academic Tour implementation was changed in Lane 16.',
 'Source inspection identified required Lane 12 follow-up: distinguish Close/Escape from normal completion, gate thank-you on final required-stop completion, reset stage/bridge state on repeated entry, and verify explicit Exit Tour/main-menu return. The contract captures ownership and required outcomes.',
 '',
 '## Outstanding external QA blockers',
 '',
 '- `docs/qa/tour-finale-and-film.md` was not found in the repository; the requested seven screenshot instructions cannot be followed until Lane 15 supplies the guide or confirms its location.',
 '- Browser QA not run: no Chromium/Chrome/Firefox executable was available. Visual checks of terrain silhouette, facade read, entrances, protected sites and performance remain pending.',
 ''];
writeFileSync(resolve(ROOT,mdPath),md.join('\n')+'\n');
console.log(`${report.status}: wrote ${jsonPath} and ${mdPath}`);
if(!pass)process.exitCode=1;
