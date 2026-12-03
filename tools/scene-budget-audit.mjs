#!/usr/bin/env node
/**
 * Per-district draw, instancing and memory audit for both realms.
 *
 * This is a CPU census of the built scene: what was submitted to three.js, not
 * what the GPU did. It answers "did a lane add 400 draws or 20 MB unnoticed",
 * which the runtime pixel and draw budgets cannot, because those only measure a
 * frame that is already drawing.
 *
 *   node tools/scene-budget-audit.mjs            # check against the pinned budgets
 *   node tools/scene-budget-audit.mjs --json     # machine-readable census
 *   node tools/scene-budget-audit.mjs --report   # always print every owner
 *   node tools/scene-budget-audit.mjs --detail=1.75
 *
 * Exit code 1 means a budget is breached, a budgeted district vanished, or an
 * owner draws without a budget row. See docs/performance/scene-budgets-and-warmup.md.
 */
import path from 'node:path';
import * as T from 'three';
import {sourceURL} from '../tests/helpers/source-loader.mjs';

const args=process.argv.slice(2);
const wants=name=>args.includes(`--${name}`);
const option=(name,fallback)=>{const hit=args.find(arg=>arg.startsWith(`--${name}=`));return hit?hit.slice(name.length+3):fallback;};
const JSON_OUT=wants('json'),REPORT=wants('report'),DETAIL=Number(option('detail',1));

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const root=path.resolve(option('root','.'));
const {measureScene,checkBudgets,SCENE_BUDGETS,collectWarmupMaterials}=await import(await sourceURL(path.join(root,'src/world/scene-budget.mjs')));
const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));
const {collectMaterials}=await import(path.join(root,'src/world/shader-warmup.mjs'));

const scene=new T.Scene();
const world=createNeighborhood(scene);
world.setPrewarm(true);
const afterlifeScene=new T.Scene();
const dead=createWorldOfTheDead(afterlifeScene,world.p,{density:{crowd:1,particles:1,effects:1}});
dead.setVisible(true);dead.setPrewarm(true);

const realms={
 living:{scene,root:scene.children.find(child=>child.name==='Living World realm')??scene,budget:SCENE_BUDGETS.living},
 afterlife:{scene:afterlifeScene,root:afterlifeScene,budget:SCENE_BUDGETS.afterlife},
};
const result={detail:DETAIL,realms:{}};
let failed=false;
for(const [name,{scene:realmScene,root:realmRoot,budget}] of Object.entries(realms)){
 const census=measureScene(realmRoot,{visibleOnly:false});
 const check=checkBudgets(census,budget);
 const materials=collectMaterials(realmScene).materials.length;
 if(!check.ok)failed=true;
 result.realms[name]={
  totals:{...census.totals,geometryMB:+(census.totals.geometryBytes/1048576).toFixed(2),textureMB:+(census.totals.textureBytes/1048576).toFixed(2)},
  warmupMaterials:materials,
  owners:census.rows.map(row=>({key:row.key,kind:row.kind,draws:row.draws,instances:row.instances,lights:row.lights,geometries:row.geometries,geometryKB:+(row.geometryBytes/1024).toFixed(1)})),
  violations:check.violations,unbudgeted:check.unbudgeted,uncovered:check.uncovered,
 };
}

if(JSON_OUT){
 console.log(JSON.stringify(result,null,2));
}else{
 for(const [name,data] of Object.entries(result.realms)){
  const t=data.totals;
  console.log(`\n== ${name} ==`);
  console.log(`  ${t.draws} draws · ${t.instances} instances · ${t.geometries} geometries (${t.geometryMB} MB) · ${t.textures} textures (${t.textureMB} MB) · ${t.pointLights} point lights · ${data.warmupMaterials} shader variants`);
  if(REPORT||data.violations.length){
   for(const owner of data.owners.filter(row=>row.draws||row.lights))
    console.log(`    ${owner.key.padEnd(24)} ${String(owner.draws).padStart(5)}d ${String(owner.instances).padStart(6)}i ${String(owner.lights).padStart(2)}L ${String(owner.geometryKB).padStart(8)}KB  ${owner.kind}`);
  }
  for(const v of data.violations)console.log(`  BREACH ${v.scope} ${v.metric}: ${v.actual} > ${v.budget} ${v.unit??''}`);
  for(const key of data.unbudgeted)console.log(`  STALE budget row for "${key}" — that owner no longer exists`);
  for(const key of data.uncovered)console.log(`  UNBUDGETED owner "${key}" draws but has no budget row`);
  if(!data.violations.length&&!data.unbudgeted.length&&!data.uncovered.length)console.log('  all budgets held');
 }
}
process.exitCode=failed?1:0;
