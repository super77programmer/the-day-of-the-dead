#!/usr/bin/env node
// Afterlife drawn-geometry audit: clipping, floating props and degenerate meshes.
//
//   node tools/afterlife-geometry-audit.mjs [--min-height 0.25] [--json]
//
// The Afterlife keeps two independent descriptions of the same street: what is *drawn* (the meshes
// world-of-the-dead.ts and afterlife-districts.ts build) and what is *solid* (the AABBs in
// `districtSolids` plus the two `pushOutAABB` boxes runtime.ts subtracts). Nothing keeps them in
// step, so a prop can be added to one and not the other. This tool builds the real scene headlessly
// and cross-checks the two:
//
//   CLIPPING  — drawn geometry that rises through the visitor's body volume and stands on ground the
//               visitor is allowed to walk on, with no collider covering it. The visitor walks
//               through it. Ground decals (petals, paving inlay) are excluded by the height floor.
//   FLOATING  — a prop that should rest on the floor at y=82 but whose lowest point is above it, and
//               which is not supported by anything drawn beneath it.
//   DEGENERATE— an empty, zero-extent or non-finite world bounding box.
//
// CPU geometry only. This is not a visual review and does not judge whether anything looks right.
import path from 'node:path';import * as T from 'three';import {pathToFileURL} from 'node:url';
import {sourceURL} from '../tests/helpers/source-loader.mjs';
import {districtSolids} from '../src/world/afterlife-layout.mjs';
import {AFTERLIFE_STATIC_SOLIDS,afterlifeWalkable} from '../tests/helpers/afterlife-walkable.mjs';

const flag=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>=0?Number(process.argv[i+1]):fallback;};
const MIN_HEIGHT=flag('min-height',0.25),JSON_OUT=process.argv.includes('--json');
const FLOOR=82,EYE=83.75,CELL=0.1;
// Everything the movement code treats as solid, in world x/z.
const COLLIDERS=[...districtSolids,...AFTERLIFE_STATIC_SOLIDS];
const coveredByCollider=(x,z)=>COLLIDERS.some(([x0,x1,z0,z1])=>x>x0-0.28&&x<x1+0.28&&z>z0-0.28&&z<z1+0.28);

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const root=path.resolve('.');
const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));
const {interiorViewDistance}=await import(pathToFileURL(path.join(root,'src/world/interior-view.mjs')).href);

const scene=new T.Scene(),world=createNeighborhood(scene);
const afterlifeScene=new T.Scene(),dead=createWorldOfTheDead(afterlifeScene,world.p);
const camera=new T.PerspectiveCamera(58,16/9,0.08,950),frustum=new T.Frustum(),matrix=new T.Matrix4();
camera.position.set(86,EYE,-126);camera.lookAt(86,EYE,-160);camera.updateProjectionMatrix();camera.updateMatrixWorld();
frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
void interiorViewDistance;
dead.setVisible(true);dead.update(12,true,1,1,0,1,camera.position,1,frustum);
// The update above applies v38's building culling (visibleBounds, radius 15), so a single camera only
// sees part of the street. Record what was hidden, then force everything visible: this audit is about
// the geometry that exists, not about what one frustum happened to include.
const culledNames=new Set();
afterlifeScene.traverse(o=>{if(!o.visible&&o.name)culledNames.add(o.name);});
let forced=0;
afterlifeScene.traverse(o=>{if(!o.visible){o.visible=true;o.userData.auditForcedVisible=true;forced++;}});
afterlifeScene.updateMatrixWorld(true);

const box=new T.Box3(),instanceMatrix=new T.Matrix4(),worldMatrix=new T.Matrix4();
const clipping=[],floating=[],degenerate=[];let meshes=0,instances=0;

/** Walkable, uncovered ground under a footprint — sampled, because a footprint can straddle a wall. */
function exposedGround(minX,maxX,minZ,maxZ){
 let open=0,sampled=0,example=null;
 for(let x=Math.max(minX,69);x<=Math.min(maxX,104);x+=CELL)
  for(let z=Math.max(minZ,-161);z<=Math.min(maxZ,-92);z+=CELL){
   sampled++;
   if(afterlifeWalkable(x,z)&&!coveredByCollider(x,z)){open++;example??=[x,z];}
  }
 return {open,sampled,example};
}

// Same exclusions the petal occupancy model uses, plus the moving actors: runtime.ts pushes the
// visitor out of every `npcSpaces()` entry each step, so a pedestrian is a collider even though no
// AABB in districtSolids describes it. Petal carpets and blooms are ground decals by design, and the
// sky gondolas hang 16 m above the street.
const SKIP=/pedestrian|neighbor|Marigold petal carpet|Cempasúchil blooms|Sky gondolas|Distance proxy/i;
const allBoxes=[];
function collect(object,owner,path){
 if(!object.visible)return;
 if(object.isMesh){
  const label=object.name||object.geometry?.type||object.type;
  const group=owner||label;
  if(object.isInstancedMesh){
   // Instanced petals, poms and swags: expand each instance into world space.
   box.setFromBufferAttribute(object.geometry.attributes.position);
   const base=box.clone();
   for(let i=0;i<object.count;i++){
    meshes++;instances++;
    object.getMatrixAt(i,instanceMatrix);
    worldMatrix.multiplyMatrices(object.matrixWorld,instanceMatrix);
    const b=base.clone().applyMatrix4(worldMatrix);
    if(!Number.isFinite(b.min.x)||!Number.isFinite(b.max.y)||b.isEmpty()){degenerate.push({owner:group,name:label});continue;}
    allBoxes.push({owner:group,name:label,box:b,instanced:true,path});
   }
  }else{
   meshes++;
   const b=new T.Box3().setFromObject(object);
   if(!Number.isFinite(b.min.x)||!Number.isFinite(b.max.y)||b.isEmpty())degenerate.push({owner:group,name:label,
    reason:`empty=${b.isEmpty()} min=${b.min.toArray().map(v=>v.toFixed(2))} max=${b.max.toArray().map(v=>v.toFixed(2))} posCount=${object.geometry?.attributes?.position?.count} visible=${object.visible} scale=${object.scale.toArray().map(v=>v.toFixed(3))}`});
   else allBoxes.push({owner:group,name:label,box:b,instanced:false,path});
  }
 }
 // Prefer the closest named ancestor so a district's props report under that district.
 const nextPath=object.name?[...(path??[]),object.name]:path??[];
 for(const child of object.children)collect(child,object.name||owner,nextPath);
}
collect(afterlifeScene,null,[]);

function describe(b){return `x ${b.min.x.toFixed(2)}..${b.max.x.toFixed(2)}, y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)}, z ${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)}`;}
const volume=b=>Math.max(0,b.max.x-b.min.x)*Math.max(0,b.max.y-b.min.y)*Math.max(0,b.max.z-b.min.z);

/**
 * Only prop-sized geometry can be a clipping hazard, and `batchRigid` merges each prop into one mesh,
 * so size has to be judged by *footprint* rather than volume: a merged courtyard planter is a tall,
 * narrow box, while a wall, roof, ceiling or arch is 8 m across. Candidates are narrow boxes that
 * reach up through the visitor's body band.
 */
const CANDIDATE_FOOTPRINT=2.4;
const skipped=allBoxes.filter(e=>(e.path??[]).some(n=>SKIP.test(n))).length;
const candidates=allBoxes.filter(e=>{
 if((e.path??[]).some(n=>SKIP.test(n)))return false;
 const b=e.box,rise=b.max.y-FLOOR;
 return rise>MIN_HEIGHT&&b.min.y<EYE
  &&(b.max.x-b.min.x)<CANDIDATE_FOOTPRINT&&(b.max.z-b.min.z)<CANDIDATE_FOOTPRINT;
});
console.log(`candidates: ${candidates.length} prop-sized boxes reach the visitor's body band `
 +`(${skipped} excluded as moving actors, ground decals or overhead scenery)`);

// Aggregate per (owner, name): a district may repeat the same prop ten times.
const groups=new Map();
for(const entry of candidates){
 const key=`${entry.owner||'(root)'} / ${entry.name}`;
 const row=groups.get(key)??{key,owner:entry.owner,name:entry.name,total:0,openTotal:0,worst:null,worstOpen:0,floating:0,gap:0};
 groups.set(key,row);row.total++;
 const ground=exposedGround(entry.box.min.x,entry.box.max.x,entry.box.min.z,entry.box.max.z);
 row.openTotal+=ground.open;
 if(ground.open>row.worstOpen){row.worstOpen=ground.open;row.worst={box:describe(entry.box),at:ground.example,
  clearance:+Math.min(...COLLIDERS.map(([x0,x1,z0,z1])=>Math.hypot(Math.max(x0-ground.example[0],0,ground.example[0]-x1),
   Math.max(z0-ground.example[1],0,ground.example[1]-z1)))).toFixed(2)};}
 // FLOATING: the prop stops short of the floor with nothing drawn immediately beneath it.
 const hangs=entry.box.min.y-FLOOR;
 if(hangs>0.06&&entry.box.max.y<FLOOR+3.4){
  const supported=allBoxes.some(o=>o.box!==entry.box&&o.box.max.y>=entry.box.min.y-0.07&&o.box.min.y<entry.box.min.y-0.02
   &&o.box.max.x>entry.box.min.x-0.06&&o.box.min.x<entry.box.max.x+0.06
   &&o.box.max.z>entry.box.min.z-0.06&&o.box.min.z<entry.box.max.z+0.06);
  if(!supported){row.floating++;row.gap=Math.max(row.gap,+hangs.toFixed(3));}
 }
}
const clip=[...groups.values()].filter(g=>g.openTotal>0).sort((a,b)=>b.openTotal-a.openTotal);
const float=[...groups.values()].filter(g=>g.floating>0).sort((a,b)=>b.gap-a.gap);

if(JSON_OUT){
 console.log(JSON.stringify({method:'CPU scene-graph AABB cross-check against districtSolids and the runtime pushOutAABB boxes; no rendering',
  meshes,instances,boxes:allBoxes.length,candidates:candidates.length,clipping:clip,floating:float,
  degenerate:degenerate.slice(0,40)},null,2));
}else{
 console.log(`scene: ${meshes} mesh submissions (${instances} instanced), ${allBoxes.length} world boxes`);
 console.log(`forced visible: ${forced} node(s) hidden by building culling from this camera (${culledNames.size} named groups)`);
 console.log(`visitor band: floor y=${FLOOR}, eye y=${EYE}, props counted from ${MIN_HEIGHT} m above the floor`);
 console.log(`\nCLIPPING — prop geometry standing on walkable ground no collider covers (${clip.length} groups)`);
 for(const c of clip.slice(0,40))
  console.log(`  ${c.key.padEnd(56)} ${String(c.openTotal).padStart(5)} open cells over ${c.total} mesh(es)  worst: ${c.worst.box}  at (${c.worst.at[0].toFixed(2)},${c.worst.at[1].toFixed(2)})  nearest collider ${c.worst.clearance} m`);
 console.log(`\nFLOATING — props above the floor with nothing drawn beneath (${float.length} groups)`);
 for(const f of float.slice(0,40))
  console.log(`  ${f.key.padEnd(56)} ${f.floating}/${f.total} mesh(es) up to ${f.gap} m above the floor`);
 console.log(`\nDEGENERATE — ${degenerate.length} empty or non-finite bounds`);
 for(const d of degenerate.slice(0,10))console.log(`  ${(d.owner?d.owner+' / ':'')+d.name}${d.reason?'  '+d.reason:''}`);
 const bad=clip.length+float.length+degenerate.length;
 console.log(bad?`\n${bad} issue group(s) to review`:'\nno clipping, floating or degenerate geometry found');
 if(bad)process.exitCode=1;
}
dead.dispose();world.dispose?.();
