#!/usr/bin/env node
/** School-PC static budget checker.
 *
 * Models a low-end school PC: integrated (shared-memory) GPU, a 1366×768
 * display at DPR 1, 4 CPU cores, 4 GB RAM, Save-Data off. That device lands in
 * the renderer's constrained automatic profile (render-policy.mjs): ~800,000
 * physical pixels/frame, detail 0.68, shadows off, 30 fps, density 1.
 *
 * Everything is measured statically from scene code — no browser, no WebGL
 * context, no frame timing. For each authored camera view it builds the living
 * town and the World of the Dead, applies frustum culling exactly as the scene
 * builders do, and counts visible mesh submissions (draw calls) and visible
 * triangles. Scene-wide it counts lights, Points particles and texture memory
 * from the authored canvas sizes.
 *
 * Usage:
 *   node tools/school-pc-budget.mjs [--width=1366 --height=768]
 *
 * Exits 0 when every budget line passes, 1 when anything is over budget.
 */

import path from 'node:path';
import * as T from 'three';
import {pathToFileURL} from 'node:url';
import {sourceURL} from '../tests/helpers/source-loader.mjs';
import {renderProfile} from '../src/render-policy.mjs';

const ROOT=process.cwd();
const width=Number(process.argv.find(a=>a.startsWith('--width='))?.slice('--width='.length))||1366;
const height=Number(process.argv.find(a=>a.startsWith('--height='))?.slice('--height='.length))||768;

if(!(width>0&&height>0))throw new Error('width and height must be positive');

/*********************************************************************************
 * School PC device model -> render profile
 ********************************************************************************/
const SCHOOL={label:'Low-end school PC · integrated GPU',width,height,dpr:1,cores:4,memory:4,saveData:false,quality:'auto',preset:'adaptive'};
const profile=renderProfile(SCHOOL);
const physicalPixels=width*height*profile.ratio*profile.ratio;

/*********************************************************************************
 * Build both realms (stubbed textures, no GPU)
 ********************************************************************************/
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const {createNeighborhood}=await import(await sourceURL(path.join(ROOT,'src/world/neighborhood.ts')));
const {createWorldOfTheDead}=await import(await sourceURL(path.join(ROOT,'src/world/world-of-the-dead.ts')));
const {interiorViewDistance}=await import(pathToFileURL(path.join(ROOT,'src/world/interior-view.mjs')).href);

const livingScene=new T.Scene(),living=createNeighborhood(livingScene);
const afterlifeScene=new T.Scene(),dead=createWorldOfTheDead(afterlifeScene,living.p,{density:profile.density});

/*********************************************************************************
 * Scene-wide counts: lights, Points particles, InstancedMesh draws
 ********************************************************************************/
function countScene(root){
  let lights=0,points=0,pointSystems=0,instanced=0,instancedInstances=0,meshes=0,sprites=0;
  root.traverse(o=>{
    if(o instanceof T.Light){lights++;return;}
    if(o instanceof T.Points){pointSystems++;points+=o.geometry.attributes.position?o.geometry.attributes.position.count:0;return;}
    if(o instanceof T.Sprite){sprites++;return;}
    if(o instanceof T.InstancedMesh){instanced++;instancedInstances+=o.count;return;}
    if(o instanceof T.Mesh)meshes++;
  });
  return {lights,points,pointSystems,instanced,instancedInstances,meshes,sprites};
}
const livingCounts=countScene(livingScene),deadCounts=countScene(afterlifeScene);
const proxyGroups=new Map();
for(const root of [livingScene,afterlifeScene])root.traverse(o=>{
  if(o instanceof T.Mesh&&o.userData.crowdProxy)proxyGroups.set(o.parent,(proxyGroups.get(o.parent)??0)+triangleCount(o.geometry));
});
const proxyCounts=[...proxyGroups.values()];
// The runtime adds the light-lane practical pool (hard cap 4 at detail 1) to the
// living realm; the standalone builder above only attaches the glow group.
const lightLanePool=4;
const lights=livingCounts.lights+deadCounts.lights+lightLanePool;
const points=livingCounts.points+deadCounts.points;
const pointSystems=livingCounts.pointSystems+deadCounts.pointSystems;

/*********************************************************************************
 * Texture memory: authored canvas sizes, scanned in source order so each
 * CanvasTexture is sized by the canvas dimensions in force at its creation.
 * Counts one entry per source call site (factories called N times at runtime
 * are counted N times via their call-site literals); an upper bound.
 ********************************************************************************/
async function scanTextureMemory(dir){
  const fs=await import('node:fs');const files=[];
  (function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){if(e.isDirectory())walk(path.join(d,e.name));else if(e.name.endsWith('.ts')||e.name.endsWith('.mjs'))files.push(path.join(d,e.name));}})(dir);
  let mem=0,count=0,dynamic=0;
  const add=(w,h,label)=>{if(w>0&&h>0){mem+=w*h*4;count++;console.log(`  texture ${label}: ${w}×${h}`);}};
  for(const file of files){
    let code=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,'');
    // Canvas size assignments and CanvasTexture creations, in source order.
    const events=[];
    for(const m of code.matchAll(/([a-zA-Z_$]\w*)\s*\.\s*(width|height)\s*=\s*(\d+)/g))
      events.push({i:m.index,k:'set',v:m[1],a:m[2],n:Number(m[3])});
    for(const m of code.matchAll(/([a-zA-Z_$]\w*)\s*\.\s*(width|height)\s*=\s*\1\s*\.\s*(width|height)\s*=\s*(\d+)/g))
      events.push({i:m.index,k:'chain',v:m[1],n:Number(m[4])});
    for(const m of code.matchAll(/new\s+T\.CanvasTexture\s*\(\s*([a-zA-Z_$]\w*)\s*\)/g))
      events.push({i:m.index,k:'tex',v:m[1]});
    events.sort((a,b)=>a.i-b.i);
    const sizes=new Map();
    for(const e of events){
      if(e.k==='chain')sizes.set(e.v,{w:e.n,h:e.n});
      else if(e.k==='set'){const s=sizes.get(e.v)||{};s[e.a]=e.n;sizes.set(e.v,s);}
      else{const s=sizes.get(e.v);if(s&&s.w&&s.h)add(s.w,s.h,`${path.relative(ROOT,file)}#${e.v}`);else dynamic++;}
    }
    // Factory call sites whose canvas is built inside a shared helper.
    for(const m of code.matchAll(/paperTexture\s*\(\s*\)/g))add(256,320,`${path.relative(ROOT,file)}#paperTexture`);
    for(const m of code.matchAll(/labelTexture\s*\([^)]*?\{[^}]*?\bwidth\s*:\s*(\d+)[^}]*?\bheight\s*:\s*(\d+)[^}]*\}/gs))add(Number(m[1]),Number(m[2]),`${path.relative(ROOT,file)}#labelTexture`);
    for(const m of code.matchAll(/labelTexture\s*\([^)]*?\{[^}]*?\bheight\s*:\s*(\d+)[^}]*?\bwidth\s*:\s*(\d+)[^}]*\}/gs))add(Number(m[2]),Number(m[1]),`${path.relative(ROOT,file)}#labelTexture`);
    for(const m of code.matchAll(/createPortraitTexture\s*\(/g))add(256,320,`${path.relative(ROOT,file)}#createPortraitTexture`);
  }
  return {mem,count,dynamic};
}
const tex=await scanTextureMemory(path.join(ROOT,'src/world'));
const textureMemoryMiB=tex.mem/1048576;

/*********************************************************************************
 * Visible draw calls and triangles per authored view (frustum culled)
 ********************************************************************************/
const {concertPosition,concertLook}=await import(pathToFileURL(path.join(ROOT,'src/world/afterlife-concert.mjs')).href);
const views=[['arrival',[0,2.65,7.9],[0,2.35,0],false],['street',[0,1.75,-9.5],[0,2.35,-23],false],['family-home',[-10.5,1.75,-13.8],[-10.5,1.35,-10.5],false],['living-concert',[0,1.75,-39],[0,2,-48],false],['cemetery',[54,1.75,-29],[54,1.8,-33],false],['tomb',[65.5,1.75,-21],[69,1.8,-21],false],['portal',[57.2,38.2,-28],[58,60,-60],true],['afterlife-arrival',[58,83.75,-98],[58,85,-110],true],['afterlife-concert',concertPosition,concertLook,true],['afterlife-shop',[76,83.75,-99],[73.05,83.6,-101.85],true]];
const progressByName={arrival:0,street:.27,'family-home':.54,'living-concert':.915,cemetery:.989,tomb:.9924,portal:1,'afterlife-arrival':1,'afterlife-concert':1,'afterlife-shop':1};
function triangleCount(geometry){return(geometry.index?geometry.index.count:geometry.attributes.position.count)/3;}

const camera=new T.PerspectiveCamera(58,width/height,.08,950);
const frustum=new T.Frustum(),matrix=new T.Matrix4();
const results=[];
for(const[name,position,look,inDead]of views){
  camera.position.fromArray(position);
  const direction=new T.Vector3(...look).sub(camera.position).normalize();
  camera.far=inDead?950:interiorViewDistance(position,direction.toArray(),camera.aspect,camera.fov);
  camera.lookAt(...look);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const activeScene=inDead?afterlifeScene:livingScene;
  dead.setVisible(inDead);
  if(!inDead)living.update(12,progressByName[name],true,true,camera.position,{frustum,far:camera.far,inRoom:camera.far<40,detail:profile.detail,crowd:profile.density.crowd,particles:profile.density.particles});
  else dead.update(12,true,1,1,0,1,camera.position,1,frustum);
  activeScene.updateMatrixWorld(true);
  let draws=0,triangles=0;
  function walk(o){if(!o.visible)return;if(o instanceof T.Mesh&&(!o.frustumCulled||frustum.intersectsObject(o))){draws++;triangles+=triangleCount(o.geometry)*(o instanceof T.InstancedMesh?o.count:1);}for(const c of o.children)walk(c);}walk(activeScene);
  results.push({name,meshSubmissions:draws,triangles:Math.round(triangles),cameraFar:camera.far});
}

/*********************************************************************************
 * Budgets
 ********************************************************************************/
const BUDGETS={
  'Draw calls per view (visible submissions)':{limit:1200,unit:'draws',worst:Math.max(...results.map(r=>r.meshSubmissions))},
  'Visible triangles per view':{limit:1750000,unit:'triangles',worst:Math.max(...results.map(r=>r.triangles))},
  'Texture memory (authored canvases, upper bound)':{limit:24,unit:'MiB',worst:textureMemoryMiB},
  'Lights (both realms, incl. practical pool)':{limit:16,unit:'lights',worst:lights},
  'Points particles (both realms)':{limit:3000,unit:'particles',worst:points},
};

let failures=0;
const fail=(msg)=>{console.error(`OVER BUDGET — ${msg}`);failures++;};
const pass=(msg)=>{console.log(`ok — ${msg}`);};

for(const[name,b]of Object.entries(BUDGETS)){
  const over=b.worst>b.limit;
  if(over)fail(`${name}: ${format(b.worst)} > budget ${format(b.limit)} ${b.unit}`);
  else pass(`${name}: ${format(b.worst)} ≤ budget ${format(b.limit)} ${b.unit}`);
}

console.log(`\nSchool PC model: ${SCHOOL.label} · ${width}×${height}@DPR${SCHOOL.dpr} · ${physicalPixels.toFixed(0)} physical pixels/frame`);
console.log(`Render profile: detail ${profile.detail} · ratio ${profile.ratio} · shadows ${profile.shadows} · ${profile.fps} fps · preset ${profile.preset}`);
console.log(`Scene-wide: ${lights} lights · ${points} Points particles in ${pointSystems} systems · ${livingCounts.instanced+deadCounts.instanced} InstancedMesh draws (${livingCounts.instancedInstances+deadCounts.instancedInstances} instances) · ${textureMemoryMiB.toFixed(2)} MiB authored texture memory (${tex.count} canvas sites, ${tex.dynamic} runtime-sized)`);
if(proxyCounts.length)console.log(`Far crowd proxies: ${proxyCounts.length} figures · mean ${Math.round(proxyCounts.reduce((a,b)=>a+b,0)/proxyCounts.length)} · max ${Math.max(...proxyCounts)} triangles · ${proxyCounts.filter(n=>n>1500).length} above 1500`);
console.log(`\nPer view at ${width}×${height}, detail ${profile.detail}:`);
for(const r of results){
  const bDraw=BUDGETS['Draw calls per view (visible submissions)'].limit;
  const bTri=BUDGETS['Visible triangles per view'].limit;
  const overDraw=r.meshSubmissions>bDraw;
  const overTri=r.triangles>bTri;
  console.log(`  ${r.name.padEnd(16)} draws ${String(r.meshSubmissions).padStart(5)}${overDraw?'  OVER':'     '} · triangles ${String(r.triangles).padStart(7)}${overTri?'  OVER':'     '} · far ${r.cameraFar}`);
}
console.log(`\n${failures} budget line(s) over budget.`);
process.exitCode=failures?1:0;

function format(x){return Number.isFinite(x)?(x%1===0?String(x):x.toFixed(2)):String(x);}
