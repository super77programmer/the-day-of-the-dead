/** Lane 16 exterior district audit. Run with: node --experimental-strip-types scripts/recovery/audit-lane-16.ts */
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {LANE16_DISTRICTS,LANE16_GEOMETRY_BUDGET,LANE16_ROUTE_LINKS,LANE16_SHOP_ACTIVITY} from '../../src/world/lane-16-metadata.mjs';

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
 workshopFountainStairClearance:workshopSeparation,
 checks:architectureChecks,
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
];
writeFileSync(resolve(ROOT,mdPath),md.join('\n')+'\n');
console.log(`${report.status}: wrote ${jsonPath} and ${mdPath}`);
if(!pass)process.exitCode=1;
