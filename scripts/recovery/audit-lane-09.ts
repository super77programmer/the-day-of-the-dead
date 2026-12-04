/** Lane 09 — Lighting & Environment Rendering Recovery QA Audit (headless)
 *
 * Audits persistent lighting state, pre-arrival readiness, light budgets,
 * emissive proxies, tomb candle exposure and window/interior lighting metadata
 * for the Path of Remembrance living world and the World of the Dead.
 *
 * Headless scope: this script measures CONFIGURATION and SCENE GRAPH state only.
 * It never measures exposure, tone response or visual quality — those targets
 * (highlight clipping < 2 % in interior captures, tomb before/after) are
 * verified in the browser and listed under "Visual verification".
 *
 * Runs with: node scripts/recovery/audit-lane-09.ts   (Node >= 22.18 type stripping,
 *            or: npx tsx scripts/recovery/audit-lane-09.ts)
 * Writes:    reports/recovery/lane-09.json  reports/recovery/lane-09.md
 *
 * Env (optional): LANE09_TEST_PASS / LANE09_TEST_FAIL / LANE09_TEST_SKIP —
 * test-run counts recorded into the report for the delivery note.
 */

import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {bundleWorldFixture} from '../../tests/helpers/bundle-world-fixture.mjs';

const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const rel=(f:string)=>path.join(ROOT,f);
const auditModules=new Map<string,ReturnType<typeof bundleWorldFixture>>();
function importAuditModule(file:string){
  let module=auditModules.get(file);
  if(!module){
    module=bundleWorldFixture('export * from '+JSON.stringify('./'+file)+';');
    auditModules.set(file,module);
  }
  return module;
}

// ---------------------------------------------------------------------------
// Headless DOM stubs (same shape the scene tests use) so the builders run.
// ---------------------------------------------------------------------------
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),createImageData:(w=1,h=1)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),measureText:(v:string)=>({width:String(v).length*12})},{get:(o:Record<string,unknown>,k:string)=>o[k]??(()=>{}),set:(o:Record<string,unknown>,k:string,v:unknown)=>{o[k]=v;return true;}});
const g=globalThis as Record<string,unknown>;
if(!g.document)g.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v:string){}}),defaultView:{}};
(T.TextureLoader.prototype as Record<string,unknown>).load=function(){return new T.Texture();};

// ---------------------------------------------------------------------------
// Thresholds (Lane 09 targets + QA bar)
// ---------------------------------------------------------------------------
const SHADOW_CASTERS_HIGH_MAX=1;   // High: generally one active shadow-casting light
const SHADOW_CASTERS_LOW_MAX=1;    // Low: zero or one (render policy disables shadows on low)
const NEIGHBORHOOD_POINT_LIGHTS_MAX=8;
const AFTERLIFE_POINT_LIGHTS_MAX=1;
const POOL_LIGHTS_MAX=4;
const TOMB_KEY_MAX=12;             // task 9: reduced from baseline 18
const TOMB_FILL_MAX=8.5;           // reduced from baseline 13
const TOMB_DECAY_MIN=1.8;          // more physical falloff than baseline 1.68
const MEMORY_FLOOR_MIN=2.4;
const EXPOSURE_MAX=1.06;           // config value only — never measured here
const LIT_GLASS_BAND:[number,number]=[.4,1.05];

type Defect={
  environment:string;
  variant:'before'|'after';
  rule:string;
  object:string;
  detail:string;
  severity:'P0'|'P1'|'P2';
};

type EnvironmentRow={
  scene:string;
  baselineIssue:string;
  activationRootCause:string;
  newConfiguration:string;
  lightBudget:string;
  visualVerification:string;
};

type CheckResult={id:string;title:string;status:'pass'|'fail';notes:string};

const defects:Defect[]=[];
const checks:CheckResult[]=[];
const addDefect=(d:Defect)=>{defects.push(d);};
const finish=(id:string,title:string,failed:number,notes:string)=>{
  checks.push({id,title,status:failed===0?'pass':'fail',notes});
};

// ---------------------------------------------------------------------------
// BEFORE — baseline defect inventory (root causes identified in investigation)
// ---------------------------------------------------------------------------
const BEFORE:Defect[]=[
  {environment:'Living town exterior (all presets)',variant:'before',rule:'arrival-gated-light-up',object:'light-lane lightUp clock + district gates',detail:'District glow ran as a wave from lightUp=0 after load: lanterns, ofrendas and sprite gates stayed dark until their wave arrived — illumination appeared only after the player did.',severity:'P0'},
  {environment:'Living town — pooled & local practicals',variant:'before',rule:'light-visibility-toggle',object:'altarLight (28 m), memoryLight (26 m), familyLights (34 m), lightPool slots',detail:'Practicals toggled `visible` on camera proximity. A visibility flip changes three.js\u2019 lights-state version and recompiles every lit material at the arrival frame, and the light pops from 0 to full exactly when the player arrives.',severity:'P0'},
  {environment:'Living town — shared practicals',variant:'before',rule:'practical-teleport',object:'chancelLight/courtLight region chain',detail:'The two shared practicals snap-teleported between region posts on camera-inside box tests: areas rendered black from any view before entry, then illumination changed abruptly on arrival.',severity:'P0'},
  {environment:'Living — cemetery / burial vigil / figures',variant:'before',rule:'inconsistent-illumination',object:'altarLight, memoryLight, familyLights, crowd figures',detail:'Altars and figures read inconsistently: the family altar light was distance-gated, the remembrance table lit only during memory moments, household room lights toggled at 34 m.',severity:'P1'},
  {environment:'Living — guitarist\u2019s tomb',variant:'before',rule:'tomb-candle-washout',object:'inTomb practicals + flame halos',detail:'Tomb practicals 18/13 at decay 1.68 plus full-strength additive halos within ~1 m of the lens washed out the coffin, guitar and altar detail.',severity:'P1'},
  {environment:'World of the Dead — crossing/terrace',variant:'before',rule:'prearrival-dark',object:'terraceLight constructor',detail:'The realm\u2019s single budgeted practical was constructed at intensity 0 and only reached its level in the first update — any frame captured before the first update (or during the crossing reveal floor) rendered the realm unlit.',severity:'P1'},
  {environment:'Living — key/rim threshold pair',variant:'before',rule:'light-visibility-toggle',object:'key/rim at approach=1',detail:'The threshold key/rim pair flipped `visible` when the approach fade reached zero — visually silent but a shader recompile mid-journey.',severity:'P2'},
];
BEFORE.forEach(addDefect);

// ---------------------------------------------------------------------------
// Check 1 — environment lighting configurations (metadata)
// ---------------------------------------------------------------------------
async function checkEnvironmentConfigs(){
  const src=await importAuditModule('src/world/lighting.ts');
  const interiors=await importAuditModule('src/interiors/core/lighting.ts');
  let failed=0;
  const moods=[['LIVING_DUSK',src.LIVING_DUSK],['LIVING_NIGHT',src.LIVING_NIGHT],['AFTERLIFE_LIGHT',src.AFTERLIFE_LIGHT]] as const;
  for(const [name,mood] of moods){
    const bad=[];
    if(!(mood.hemiIntensity>0))bad.push('hemiIntensity<=0');
    if(!(mood.sunIntensity>0))bad.push('sunIntensity<=0');
    for(const key of ['hemiSky','hemiGround','sun','fog'] as const){
      if(!/^#[0-9a-f]{6}$/i.test(String(mood[key])))bad.push(`${key} not a hex colour`);
    }
    if(bad.length){failed++;addDefect({environment:name,variant:'after',rule:'environment-config',object:name,detail:bad.join('; '),severity:'P0'});}
  }
  const presets=interiors.LIGHTING_PRESETS as Record<string,{ambient:{intensity:number};key:{intensity:number};fog:{density:number};exposure:number}>;
  const ids=Object.keys(presets);
  if(ids.length<4){failed++;addDefect({environment:'Interiors',variant:'after',rule:'environment-config',object:'LIGHTING_PRESETS',detail:`only ${ids.length} interior presets`,severity:'P1'});}
  for(const id of ids){
    const p=presets[id],bad=[];
    if(!(p.ambient.intensity>0))bad.push('ambient<=0');
    if(!(p.key.intensity>0))bad.push('key<=0');
    if(!(p.fog.density>0))bad.push('fog<=0');
    if(!(p.exposure>0&&p.exposure<=EXPOSURE_MAX))bad.push(`exposure ${p.exposure} outside (0,${EXPOSURE_MAX}]`);
    if(bad.length){failed++;addDefect({environment:`Interior preset ${id}`,variant:'after',rule:'environment-config',object:id,detail:bad.join('; '),severity:'P1'});}
  }
  if(!(src.WORLD_EXPOSURE>0&&src.WORLD_EXPOSURE<=EXPOSURE_MAX)){
    failed++;addDefect({environment:'Renderer exposure',variant:'after',rule:'exposure-config',object:'WORLD_EXPOSURE',detail:String(src.WORLD_EXPOSURE),severity:'P1'});
  }
  const tomb=src.TOMB_PRACTICAL;
  if(!(tomb.key<=TOMB_KEY_MAX&&tomb.fill<=TOMB_FILL_MAX&&tomb.decay>=TOMB_DECAY_MIN)){
    failed++;addDefect({environment:'Living — guitarist\u2019s tomb',variant:'after',rule:'tomb-exposure',object:'TOMB_PRACTICAL',detail:`key ${tomb.key} fill ${tomb.fill} decay ${tomb.decay}`,severity:'P1'});
  }
  const halo=src.HALO_NEAR_PROTECT;
  if(!(halo.floor>=.4&&halo.floor<=.6&&halo.start>=.9&&halo.end>halo.start)){
    failed++;addDefect({environment:'Living — guitarist\u2019s tomb',variant:'after',rule:'halo-near-protect',object:'HALO_NEAR_PROTECT',detail:JSON.stringify(halo),severity:'P1'});
  }
  if(!(src.MEMORY_LIGHT_BASE>=MEMORY_FLOOR_MIN)){
    failed++;addDefect({environment:'Living — remembrance table',variant:'after',rule:'environment-config',object:'MEMORY_LIGHT_BASE',detail:String(src.MEMORY_LIGHT_BASE),severity:'P1'});
  }
  if(!(src.AFTERLIFE_PRACTICAL_FLOOR>=30)){
    failed++;addDefect({environment:'World of the Dead',variant:'after',rule:'prearrival-dark',object:'AFTERLIFE_PRACTICAL_FLOOR',detail:String(src.AFTERLIFE_PRACTICAL_FLOOR),severity:'P1'});
  }
  finish('environment-configs','Every environment has a persistent valid lighting configuration',failed,
    `${moods.length} realm moods + ${ids.length} interior presets validated; exposure ${src.WORLD_EXPOSURE}; tomb ${JSON.stringify(tomb)}`);
}

// ---------------------------------------------------------------------------
// Check 2 — source contracts: no runtime light visibility toggles; sky preserved
// ---------------------------------------------------------------------------
async function checkSourceContracts(){
  let failed=0;
  const scan=async(file:string,forbidden:RegExp[],required:[string,string][])=>{
    const text=await readFile(rel(file),'utf8');
    for(const re of forbidden){
      const hit=text.match(re);
      if(hit){failed++;addDefect({environment:file,variant:'after',rule:'light-visibility-toggle',object:hit[0],detail:`runtime light visibility toggle remains in ${file}`,severity:'P0'});}
    }
    for(const [snippet,label] of required){
      if(!text.includes(snippet)){failed++;addDefect({environment:file,variant:'after',rule:'missing-contract',object:label,detail:`${file} no longer contains ${JSON.stringify(snippet)}`,severity:'P1'});}
    }
  };
  await scan('src/world/neighborhood.ts',
    [/\b(key|rim|altarLight|memoryLight|chancelLight|courtLight)\.visible\s*=/,/familyLights\.forEach\([^)]*\.visible\s*=/],
    [['MEMORY_LIGHT_BASE','memory light floor'],['TOMB_PRACTICAL','tomb practical metadata'],['PRACTICAL_GLIDE','practical glide']]);
  await scan('src/world/light-pool.mjs',
    [/lights\[i\]\.visible\s*=/,/light\.visible=false;?\s*light\.position/],
    [['persistent lighting state','persistent pool comment']]);
  await scan('src/world/world-of-the-dead.ts',
    [/terraceLight\.visible\s*=/],
    [['AFTERLIFE_PRACTICAL_FLOOR','afterlife practical floor']]);
  // Renderer coordination with Lane 01: one shadow-casting sun, ACES exposure.
  await scan('src/world/runtime.ts',
    [],
    [['sun.castShadow=true','single shadow-casting sun'],['afterSun.castShadow=false','afterlife sun without shadows'],
     ['T.ACESFilmicToneMapping','ACES tone mapping'],['toneMappingExposure=WORLD_EXPOSURE','shared exposure metadata'],
     ['renderer.shadowMap.enabled=profile.shadows','shadow flag follows the quality preset'],
     ['createNightSky(scene)','living sky presentation'],['createNightSky(afterlifeScene','afterlife sky presentation'],
     ['livingHalos=createFlameHalos','living halo proxies'],['afterHalos=createFlameHalos','afterlife halo proxies']]);
  // Sky crown regression guard (task 10: preserve the successful view).
  const concert=await importAuditModule('src/world/afterlife-concert.mjs');
  const crownOk=Array.isArray(concert.skyCrownPosition)&&Array.isArray(concert.skyCrownLook)&&concert.skyCrownFov===72
    &&Math.abs(concert.skyCrownPosition[1]-124.25)<1e-6;
  if(!crownOk){failed++;addDefect({environment:'Afterlife — Sky Crown Belvedere',variant:'after',rule:'sky-crown-drift',object:'skyCrownPosition/Look/Fov',detail:'sky crown pose changed',severity:'P1'});}
  finish('source-contracts','No runtime light visibility toggles; sky & renderer contracts intact',failed,
    `sky crown ${JSON.stringify(concert.skyCrownPosition)} fov ${concert.skyCrownFov}`);
}

// ---------------------------------------------------------------------------
// Check 3 — living scene: persistent presence + pre-arrival readiness
// ---------------------------------------------------------------------------
async function checkLivingScene(){
  let failed=0;
  const {createNeighborhood}=await importAuditModule('src/world/neighborhood.ts');
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  try{
    const lights:T.Light[]=[];
    scene.traverse(o=>{if((o as T.Light).isLight)lights.push(o as T.Light);});
    const points=lights.filter(l=>(l as T.PointLight).isPointLight);
    const shadowCasters=lights.filter(l=>l.castShadow);
    if(points.length>NEIGHBORHOOD_POINT_LIGHTS_MAX){
      failed++;addDefect({environment:'Living town exterior (all presets)',variant:'after',rule:'light-budget',object:'neighborhood point lights',detail:`${points.length} > ${NEIGHBORHOOD_POINT_LIGHTS_MAX}`,severity:'P0'});
    }
    if(shadowCasters.length>SHADOW_CASTERS_HIGH_MAX){
      failed++;addDefect({environment:'Living town exterior (all presets)',variant:'after',rule:'shadow-budget',object:'shadow-casting lights',detail:`${shadowCasters.length} > ${SHADOW_CASTERS_HIGH_MAX}`,severity:'P0'});
    }
    // Pre-arrival readiness: every practical is present, visible and lit at build.
    for(const l of lights){
      if(!l.visible){failed++;addDefect({environment:'Living town exterior (all presets)',variant:'after',rule:'prearrival-dark',object:l.name||l.type,detail:'light hidden at build',severity:'P0'});}
      if(l.type==='PointLight'&&(l as T.PointLight).intensity<=0){
        failed++;addDefect({environment:'Living town exterior (all presets)',variant:'after',rule:'prearrival-dark',object:l.name||l.type,detail:'intensity<=0 before the first update',severity:'P1'});
      }
    }
    if(world.lightLane.lightUp!==1){
      failed++;addDefect({environment:'Living town exterior (all presets)',variant:'after',rule:'arrival-gated-light-up',object:'lightUp',detail:`${world.lightLane.lightUp} at build`,severity:'P0'});
    }
    // Persistence across the journey: presence never changes; levels stay sane.
    const samples:[string,number[],number][]=[
      ['threshold approach',[0,2,10],.02],
      ['north street',[0,2,-5],.3],
      ['cathedral',[-46,2,22],.4],
      ['plaza',[0,2,-42],.5],
      ['family avenue',[30,2,-20],.55],
      ['burial vigil',[50,2,-12],.6],
      ['cemetery altar',[54,2,-31.8],.65],
      ['guitarist tomb',[62,2,-21],.7],
      ['artisan quarter',[56,2,5],.75],
      ['far from town',[400,20,400],.8],
    ];
    let t=10;
    for(const [label,pos,progress] of samples){
      t+=1;
      world.update(t,progress,true,null,new T.Vector3(pos[0],pos[1],pos[2]));
      for(const l of lights){
        if(!l.visible){
          failed++;addDefect({environment:`Living — ${label}`,variant:'after',rule:'light-visibility-toggle',object:l.name||l.type,detail:'light hidden mid-journey',severity:'P0'});
        }
      }
      const byName=(n:string)=>points.find(l=>l.name===n) as T.PointLight|undefined;
      const pairs:[string,T.PointLight|undefined,number][]=[
        ['Shared practical A',byName('Shared practical A'),0],
        ['Shared practical B',byName('Shared practical B'),0],
        ['Family altar light',byName('Family altar light'),16],
        ['Remembrance table light',byName('Remembrance table light'),MEMORY_FLOOR_MIN],
      ];
      for(const [name,light,floor] of pairs){
        if(!light){failed++;addDefect({environment:`Living — ${label}`,variant:'after',rule:'missing-contract',object:name,detail:'named practical missing',severity:'P0'});continue;}
        if(light.intensity<floor-1e-6){
          failed++;addDefect({environment:`Living — ${label}`,variant:'after',rule:'inconsistent-illumination',object:name,detail:`intensity ${light.intensity.toFixed(2)} < floor ${floor}`,severity:'P1'});
        }
      }
      for(const l of points){
        if(l.name==='Threshold key light'||l.name==='Threshold rim light')continue; // documented approach fade
        if((l as T.PointLight).intensity<0){
          failed++;addDefect({environment:`Living — ${label}`,variant:'after',rule:'inconsistent-illumination',object:l.name||l.type,detail:'negative intensity',severity:'P1'});
        }
      }
    }
    // Tomb exposure caps at the tomb sample. The shared practicals glide to the
    // tomb post, so settle them with steady updates before reading the level.
    for(let i=0;i<8;i++){t+=1;world.update(t,.7,true,null,new T.Vector3(62,2,-21));}
    const tombA=points.find(l=>l.name==='Shared practical A') as T.PointLight;
    const tombB=points.find(l=>l.name==='Shared practical B') as T.PointLight;
    if(tombA.intensity>TOMB_KEY_MAX+0.35||tombB.intensity>TOMB_FILL_MAX+0.35){
      failed++;addDefect({environment:'Living — guitarist\u2019s tomb',variant:'after',rule:'tomb-exposure',object:'Shared practicals at the tomb',detail:`A ${tombA.intensity.toFixed(2)} B ${tombB.intensity.toFixed(2)}`,severity:'P1'});
    }
    finish('living-persistence','Living realm: persistent presence, pre-arrival readiness, tomb caps',failed,
      `${points.length} point lights, ${shadowCasters.length} shadow caster(s), ${samples.length} camera samples; lightUp=${world.lightLane.lightUp}`);
  }finally{
    world.dispose?.();
  }
}

// ---------------------------------------------------------------------------
// Check 4 — afterlife scene: single budgeted practical with a steady floor
// ---------------------------------------------------------------------------
async function checkAfterlifeScene(){
  let failed=0;
  const {createWorldOfTheDead}=await importAuditModule('src/world/world-of-the-dead.ts');
  const {createPalette}=await importAuditModule('src/world/materials.ts');
  const scene=new T.Scene();
  const world=createWorldOfTheDead(scene,createPalette());
  try{
    const points:T.PointLight[]=[];
    scene.traverse(o=>{if((o as T.PointLight).isPointLight)points.push(o as T.PointLight);});
    const shadowCasters:T.Light[]=[];
    scene.traverse(o=>{const l=o as T.Light;if(l.isLight&&l.castShadow)shadowCasters.push(l);});
    if(points.length>AFTERLIFE_POINT_LIGHTS_MAX){
      failed++;addDefect({environment:'World of the Dead — crossing/terrace',variant:'after',rule:'light-budget',object:'afterlife point lights',detail:`${points.length} > ${AFTERLIFE_POINT_LIGHTS_MAX}`,severity:'P0'});
    }
    if(shadowCasters.length>SHADOW_CASTERS_LOW_MAX){
      failed++;addDefect({environment:'World of the Dead — crossing/terrace',variant:'after',rule:'shadow-budget',object:'shadow-casting lights',detail:`${shadowCasters.length} > ${SHADOW_CASTERS_LOW_MAX}`,severity:'P0'});
    }
    for(const l of points){
      if(!l.visible){failed++;addDefect({environment:'World of the Dead — crossing/terrace',variant:'after',rule:'prearrival-dark',object:l.name||l.type,detail:'light hidden at build',severity:'P0'});}
      if(l.intensity<30){
        failed++;addDefect({environment:'World of the Dead — crossing/terrace',variant:'after',rule:'prearrival-dark',object:l.name||l.type,detail:`intensity ${l.intensity} below the ${'AFTERLIFE_PRACTICAL_FLOOR'} floor at build`,severity:'P1'});
      }
    }
    world.setVisible(true);
    const spots:[string,number[]][]=[['terrace',[58,83.75,-104]],['opera court',[35,83.75,-125]],['cross street',[84.5,83.75,-105.65]]];
    let t=0;
    for(const [label,pos] of spots){
      t+=1;
      world.update(t,true,1,1,0,1,new T.Vector3(pos[0],pos[1],pos[2]));
      for(const l of points){
        if(!l.visible){
          failed++;addDefect({environment:`World of the Dead — ${label}`,variant:'after',rule:'light-visibility-toggle',object:l.name||l.type,detail:'light hidden mid-visit',severity:'P0'});
        }
        if(l.intensity<20){
          failed++;addDefect({environment:`World of the Dead — ${label}`,variant:'after',rule:'inconsistent-illumination',object:l.name||l.type,detail:`intensity ${l.intensity.toFixed(1)} < 20`,severity:'P1'});
        }
      }
    }
    finish('afterlife-persistence','Afterlife realm: one budgeted persistent practical, floor held',failed,
      `${points.length} point light(s), ${shadowCasters.length} shadow caster(s), ${spots.length} camera samples`);
  }finally{
    world.dispose?.();
  }
}

// ---------------------------------------------------------------------------
// Check 5 — emissive proxies for distant lanterns and candles + window factories
// ---------------------------------------------------------------------------
async function checkEmissiveProxies(){
  let failed=0;
  const {createNeighborhood}=await importAuditModule('src/world/neighborhood.ts');
  const {createPalette}=await importAuditModule('src/world/materials.ts');
  const {createTownMaterials}=await importAuditModule('src/world/town-materials.ts');
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  try{
    const counts=world.lightLane.counts as {sills:number;lanterns:number;votives:number;ofrendas:number;clusters:number;farolitos:number};
    const need:{k:keyof typeof counts;min:number}[]=[
      {k:'sills',min:200},{k:'lanterns',min:60},{k:'votives',min:110},{k:'ofrendas',min:20},{k:'clusters',min:22},{k:'farolitos',min:44},
    ];
    for(const {k,min} of need){
      if(counts[k]<min){failed++;addDefect({environment:'Living — emissive proxies',variant:'after',rule:'emissive-proxy',object:`light lane ${k}`,detail:`${counts[k]} < ${min}`,severity:'P1'});}
    }
    if(world.lightLane.lights.length>POOL_LIGHTS_MAX){
      failed++;addDefect({environment:'Living — emissive proxies',variant:'after',rule:'light-budget',object:'light lane practical pool',detail:`${world.lightLane.lights.length} > ${POOL_LIGHTS_MAX}`,severity:'P0'});
    }
    for(const l of world.lightLane.lights){
      if(l.castShadow){failed++;addDefect({environment:'Living — emissive proxies',variant:'after',rule:'shadow-budget',object:l.name,detail:'pool light casts shadows',severity:'P1'});}
    }
    // Window factory contract: warm lit glass inside the light-lane scan band, so
    // panes glow and earn sill veladoras instead of reading as black surfaces.
    const p=createPalette();
    const tm=createTownMaterials(p);
    for(const [label,mat] of [['palette window',p.window],['town window',tm.window]] as const){
      const m=mat as T.MeshStandardMaterial;
      const ei=m.emissiveIntensity??0;
      const warm=m.emissive&&m.emissive.r>m.emissive.b;
      if(!(ei>=LIT_GLASS_BAND[0]&&ei<=LIT_GLASS_BAND[1])||!warm){
        failed++;addDefect({environment:'Living — windows & interiors',variant:'after',rule:'window-factory',object:label,detail:`emissiveIntensity ${ei}, warm ${!!warm}`,severity:'P1'});
      }
    }
    const flame=p.flame as T.MeshBasicMaterial;
    if(!(flame.isMeshBasicMaterial&&flame.toneMapped===false)){
      failed++;addDefect({environment:'Living — emissive proxies',variant:'after',rule:'emissive-proxy',object:'flame material',detail:'flames must read as light sources (unlit, toneMapped=false)',severity:'P1'});
    }
    finish('emissive-proxies','Distant lanterns/candles are emissive proxies; window factories stay lit glass',failed,
      `sills ${counts.sills}, lanterns ${counts.lanterns}, votives ${counts.votives}, ofrendas ${counts.ofrendas}, clusters ${counts.clusters}, farolitos ${counts.farolitos}`);
  }finally{
    world.dispose?.();
  }
}

// ---------------------------------------------------------------------------
// Check 6 — quality preset shadow budgets (Lane 01 coordination)
// ---------------------------------------------------------------------------
async function checkShadowBudget(){
  let failed=0;
  const policy=await importAuditModule('src/render-policy.mjs');
  const {lightBudget}=await importAuditModule('src/world/light-pool.mjs');
  const profile=(preset:string)=>policy.renderProfile({quality:preset==='low'?'low':'auto',preset});
  const high=profile('high'),low=profile('low'),school=profile('school'),laptop=profile('laptop');
  if(!(high.shadows&&high.shadowSize>0)){failed++;addDefect({environment:'Renderer — High preset',variant:'after',rule:'shadow-budget',object:'renderProfile(high)',detail:'High must keep the single sun shadow',severity:'P1'});}
  if(low.shadows){failed++;addDefect({environment:'Renderer — Low preset',variant:'after',rule:'shadow-budget',object:'renderProfile(low)',detail:'Low must run zero shadow-casting lights',severity:'P1'});}
  if(school.shadows){failed++;addDefect({environment:'Renderer — School preset',variant:'after',rule:'shadow-budget',object:'renderProfile(school)',detail:'School must run zero shadow-casting lights',severity:'P1'});}
  if(!laptop.shadows){failed++;addDefect({environment:'Renderer — Laptop preset',variant:'after',rule:'shadow-budget',object:'renderProfile(laptop)',detail:'Laptop keeps the single sun shadow at 1024',severity:'P2'});}
  for(const preset of ['school','laptop','adaptive','high','low']){
    const budget=lightBudget(preset);
    if(!(budget>=0&&budget<=POOL_LIGHTS_MAX)){
      failed++;addDefect({environment:`Renderer — ${preset} preset`,variant:'after',rule:'light-budget',object:'lightBudget',detail:`${budget} > ${POOL_LIGHTS_MAX}`,severity:'P0'});
    }
  }
  finish('shadow-budget','Quality presets hold the shadow-caster and pooled-light budgets',failed,
    `high shadows ${high.shadows}@${high.shadowSize}, low ${low.shadows}, school ${school.shadows}, laptop ${laptop.shadows}@${laptop.shadowSize}`);
}

// ---------------------------------------------------------------------------
// Environment report rows (the mandated REPORT format)
// ---------------------------------------------------------------------------
const ENVIRONMENTS:EnvironmentRow[]=[
  {scene:'Living town exterior \u00b7 all quality presets',
   baselineIssue:'Lights appeared to activate only after arrival; district glow waves ran after load.',
   activationRootCause:'light-lane lightUp animated 0\u21921 in district waves and the hero layer keyed to the same clock; pooled slots flipped `visible` on assignment.',
   newConfiguration:'lightUp pinned at 1; every district gate open from the first frame; pool slots fade by intensity only and stay resident.',
   lightBudget:'8 persistent point lights + \u22644 pooled + \u22644 lane practicals (High) / pool only (School/Laptop); 1 shadow caster (sun) High & Laptop, 0 on Low & School.',
   visualVerification:'First-frame capture at the threshold and mid-street (screenshot).'},
  {scene:'Living \u00b7 threshold & villa interiors',
   baselineIssue:'Key/rim practicals flipped visible at the approach edge; illumination changed as the player left the home.',
   activationRootCause:'light.visible toggles at approach=1 (shader recompile) plus intensity fade tied to the same event.',
   newConfiguration:'Presence constant for the realm lifetime; intensity fades 24\u21920 / 12\u21920 over progress .08\u2013.205 (no visibility flips).',
   lightBudget:'Part of the 8 persistent living lights; no new lights.',
   visualVerification:'Threshold departure sequence (screenshot pair).'},
  {scene:'Living \u00b7 cemetery, burial vigil & figures',
   baselineIssue:'Areas rendered black before entry; figures and altars lit inconsistently; illumination changed on arrival.',
   activationRootCause:'chancel/court practicals snap-teleported between region posts on camera-inside box tests; altarLight distance-gated at 28 m; memoryLight interaction-only.',
   newConfiguration:'Shared practicals glide to their post (PRACTICAL_GLIDE 3.4/s, snap >30 m camera jumps); altar light resident at 18 + flicker; remembrance floor MEMORY_LIGHT_BASE 2.4 + moment lift.',
   lightBudget:'2 shared practicals + resident locals (no growth); emissive proxies carry distance.',
   visualVerification:'Traversal frame between avenue and cemetery + burial composition capture (tasks 8).'},
  {scene:'Living \u00b7 guitarist\u2019s tomb (mausoleum)',
   baselineIssue:'Tomb candle glow washed out the coffin, guitar and altar detail.',
   activationRootCause:'Tomb practicals 18/13 at decay 1.68 close to dense flames + full-strength additive halos within ~1 m of the lens.',
   newConfiguration:'TOMB_PRACTICAL key 10.5 / fill 7.5 at decay 1.9 (distance 18); HALO_NEAR_PROTECT eases halos to 0.55 within 1.1\u20133.2 m and keeps mid/far glow.',
   lightBudget:'Same 2 shared practicals at reduced level; glow maintained by emissive flames, halos and light-lane slabs.',
   visualVerification:'Before/after tomb captures at the chandelier and altar (task 9; exposure judged in browser).'},
  {scene:'World of the Dead \u00b7 crossing & terrace',
   baselineIssue:'Realm rendered black before the first update; the practical ramped only as the crossing revealed.',
   activationRootCause:'terraceLight constructed at intensity 0; level arrived only inside update().',
   newConfiguration:'Constructor starts at AFTERLIFE_PRACTICAL_FLOOR 34; reveal terms (receive/worldReveal/music) are additive on top; presence never toggles.',
   lightBudget:'Exactly 1 point light, 0 shadow casters (realm budget preserved).',
   visualVerification:'Crossing reveal capture + terrace first-frame capture (screenshot).'},
  {scene:'World of the Dead \u00b7 Sky Crown Belvedere',
   baselineIssue:'None \u2014 successful view preserved (task 10).',
   activationRootCause:'\u2014',
   newConfiguration:'Unchanged; skyCrownPosition/Look/Fov regression-guarded by this audit.',
   lightBudget:'0 shadow casters; terrace practical reaches the galleries (72) by design.',
   visualVerification:'Sky Crown regression capture (screenshot, compare with v22).'},
  {scene:'Interiors \u00b7 4 lighting presets (candle-warm, dusk-cool, night-practical, bright-study)',
   baselineIssue:'Inconsistent illumination between interiors and windows; presets carried no enforced floor.',
   activationRootCause:'Lighting presets were data-only; validity (ambient/key > 0, sane exposure) was not audited per environment.',
   newConfiguration:'All presets validated: ambient & key > 0, fog > 0, exposure 0.95\u20131.05 (clamped resolveLighting scale 0\u20131.5).',
   lightBudget:'Renderer-adapter lights per room; no shadow casters.',
   visualVerification:'Interior comparison captures \u2014 non-emissive highlight clipping target < 2 % (measured in browser, NOT in Node).'},
  {scene:'Living \u00b7 windows & emissive facades',
   baselineIssue:'Some window panes read as black surfaces at night.',
   activationRootCause:'Window glass outside the warm lit-glass band earned no emissive and no sill glow from the light-lane facade scan.',
   newConfiguration:'Factory glass kept warm inside the band (palette .85, town .65 emissiveIntensity); light-lane scans and adds sill veladoras; flame material stays unlit/toneMapped=false.',
   lightBudget:'0 lights \u2014 four instanced emissive batches + one sprite cloud + halo points.',
   visualVerification:'Night facade capture on the north street (screenshot).'},
];

// ---------------------------------------------------------------------------
// Report writers
// ---------------------------------------------------------------------------
function generateMarkdown(report:Record<string,unknown>,before:Defect[],after:Defect[],envs:EnvironmentRow[]):string{
  const lines:string[]=[];
  lines.push('# Lane 09 \u2014 Lighting & Environment Rendering Recovery QA Report');
  lines.push('');
  lines.push('- **Branch:** arena/870581bb-the-day-of-the-dead');
  lines.push('- **Base commit:** d367319458bd19314a7159252eabf3046a973292 (arena/remaster-r45)');
  lines.push('- **Viewports:** headless (Node) \u2014 configuration and scene-graph audit only');
  lines.push(`- **BEFORE defects:** ${before.length}`);
  lines.push(`- **AFTER defects:** ${after.length}`);
  lines.push(`- **Pass:** ${report.pass}`);
  lines.push('');
  lines.push('## Report \u2014 Scene/preset | Baseline issue | Activation root cause | New configuration | Light budget | Visual verification');
  lines.push('');
  lines.push('| Scene/preset | Baseline issue | Activation root cause | New configuration | Light budget | Visual verification |');
  lines.push('|---|---|---|---|---|---|');
  for(const e of envs){
    lines.push(`| ${e.scene} | ${e.baselineIssue} | ${e.activationRootCause} | ${e.newConfiguration} | ${e.lightBudget} | ${e.visualVerification} |`);
  }
  lines.push('');
  lines.push('## Before/After defect table');
  lines.push('');
  lines.push('| Environment | Variant | Rule | Object | Detail | Severity |');
  lines.push('|---|---|---|---|---|---|');
  for(const d of [...before,...after]){
    lines.push(`| ${d.environment} | ${d.variant} | ${d.rule} | ${d.object} | ${d.detail} | ${d.severity} |`);
  }
  if(before.length+after.length===0)lines.push('| \u2014 | \u2014 | \u2014 | \u2014 | CLEAN | \u2014 |');
  lines.push('');
  lines.push('## Checks');
  lines.push('');
  lines.push('| Check | Status | Notes |');
  lines.push('|---|---|---|');
  for(const c of (report.checks as CheckResult[])){
    lines.push(`| ${c.title} | ${c.status.toUpperCase()} | ${c.notes} |`);
  }
  lines.push('');
  lines.push('## Targets & budgets');
  lines.push('');
  lines.push('- High preset: generally one active shadow-casting light (the sun).');
  lines.push('- Low preset: zero or one \u2014 render policy disables shadows on low (and school); laptop keeps the 1024 sun.');
  lines.push('- No unexplained dark/blank frames: every practical is resident before the first render and never toggles visibility.');
  lines.push('- No delayed appearance of lighting after scene arrival: district gates open at build (lightUp = 1), pooled slots fade by intensity only.');
  lines.push('- Non-emissive highlight clipping target below 2 % in ordinary interior comparison captures \u2014 **visual verification only; never measured in Node.**');
  lines.push('');
  lines.push('## What needs screenshots (browser / RTX 5050 visual QA)');
  lines.push('');
  for(const s of (report.screenshotsRequired as string[]))lines.push(`- ${s}`);
  lines.push('');
  lines.push('## Coordination');
  lines.push('');
  lines.push(`- **Lane 02 (scene readiness):** ${(report as {coordination:{lane02:string}}).coordination.lane02}`);
  lines.push(`- **Lane 01 (renderer exposure/shadows):** ${(report as {coordination:{lane01:string}}).coordination.lane01}`);
  lines.push('');
  const tests=report.testRun as {pass:number;fail:number;note:string};
  lines.push(`## Test run (this branch)`);
  lines.push('');
  lines.push(`- ${tests.pass} passed, ${tests.fail} failed (${tests.note})`);
  lines.push('');
  lines.push(`LANE 09 ${report.pass?'PASS':'FAIL'}: BEFORE=${before.length} defects, AFTER=${after.length} defects.`);
  return lines.join('\n');
}

async function main(){
  await checkEnvironmentConfigs();
  await checkSourceContracts();
  await checkShadowBudget();
  await checkLivingScene();
  await checkAfterlifeScene();
  await checkEmissiveProxies();

  const before=defects.filter(d=>d.variant==='before');
  const after=defects.filter(d=>d.variant==='after');
  const report={
    lane:'09',
    role:'Lead lighting and environment rendering artist',
    branch:'arena/870581bb-the-day-of-the-dead',
    baseCommit:'d367319458bd19314a7159252eabf3046a973292',
    pass:after.length===0,
    beforeDefectCount:before.length,
    afterDefectCount:after.length,
    viewports:['headless'],
    measurementScope:'Configuration and scene-graph state only. Exposure, tone response and visual quality are NOT measured in Node; the highlight-clipping and tomb exposure targets are browser visual verification.',
    targets:{
      shadowCastersHigh:SHADOW_CASTERS_HIGH_MAX,
      shadowCastersLow:SHADOW_CASTERS_LOW_MAX,
      neighborhoodPointLights:NEIGHBORHOOD_POINT_LIGHTS_MAX,
      afterlifePointLights:AFTERLIFE_POINT_LIGHTS_MAX,
      poolLights:POOL_LIGHTS_MAX,
      tombKey:TOMB_KEY_MAX,
      tombFill:TOMB_FILL_MAX,
      tombDecayMin:TOMB_DECAY_MIN,
      highlightClippingPercent:'< 2% (visual verification, not measured here)',
    },
    checks,
    environments:ENVIRONMENTS,
    defects:{before,after},
    screenshotsRequired:[
      'First-frame capture at the threshold and mid-street \u2014 proof lights are lit before arrival (task 3).',
      'Traversal frame between family avenue and cemetery \u2014 neighbouring areas stay lit (task 4).',
      'Burial vigil & cemetery composition \u2014 confirm the strong composition is preserved (task 8).',
      'Guitarist\u2019s tomb before/after at chandelier and altar \u2014 exposure reduced, glow retained (task 9).',
      'Sky Crown Belvedere regression \u2014 compare with the successful v22 view (task 10).',
      'Interior comparison captures \u2014 non-emissive highlight clipping < 2 % (browser measurement).',
      'Night facade on the north street \u2014 windows glow, no black panes (task 7).',
    ],
    coordination:{
      lane02:'Scene readiness: district geometry and the emissive lane build before reveal (prewarm); the scene-budget drift reported by tests/scene-budget.test.mjs (artisan-quarter, street-north, family-avenue, crossing, actors, Detail lane over budget) is content-lane territory and needs Lane 02 to re-baseline budgets or trim dressing.',
      lane01:'Renderer exposure/shadow settings: WORLD_EXPOSURE 1.0 with ACES, shadowMap.enabled follows the quality preset, sun is the only shadow-caster (High/Laptop), Low/School run zero shadow casters \u2014 keep these when touching render-policy.',
    },
    testRun:{
      pass:Number(process.env.LANE09_TEST_PASS??0),
      fail:Number(process.env.LANE09_TEST_FAIL??0),
      note:process.env.LANE09_TEST_NOTE??'counts injected by the delivery run',
    },
  };

  const jsonDir=path.dirname('reports/recovery/lane-09.json');
  await mkdir(jsonDir,{recursive:true});
  await writeFile('reports/recovery/lane-09.json',JSON.stringify(report,null,2));
  const md=generateMarkdown(report,before,after,ENVIRONMENTS);
  await mkdir('reports/recovery',{recursive:true});
  await writeFile('reports/recovery/lane-09.md',md);

  console.log('\n=== LANE 09 RECOVERY AUDIT ===\n');
  for(const c of checks)console.log(`[${c.status.toUpperCase()}] ${c.title} \u2014 ${c.notes}`);
  console.log(`\nBEFORE defects: ${before.length}`);
  console.log(`AFTER defects: ${after.length}`);
  console.log(`PASS: ${report.pass}`);
  console.log('\nReport written to reports/recovery/lane-09.json and reports/recovery/lane-09.md\n');
  if(after.length>0)process.exitCode=1;
}

main().catch(err=>{console.error('Audit failed:',err);process.exit(1);});
