import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';
import {nightPlaces} from '../src/world/night-locations.mjs';
import {eveningWalkers} from '../src/world/evening-walkers.mjs';
import {blockedAt,journeyPose,resolveWalk,stops} from '../src/world/journey.mjs';
import {scratchModuleURL} from './helpers/source-loader.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),urls=new Map();
async function sourceURL(file){
  if(urls.has(file))return urls.get(file);
  let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  for(const specifier of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match=>match[1]))){
    let target;
    if(specifier.startsWith('.')){const resolved=path.resolve(path.dirname(file),specifier);target=path.extname(resolved)==='.mjs'?pathToFileURL(resolved).href:await sourceURL(path.extname(resolved)?resolved:resolved+'.ts');}
    else target=import.meta.resolve(specifier);
    code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
  }
  const url=scratchModuleURL(code);urls.set(file,url);return url;
}
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
const scene=new T.Scene(),world=createNeighborhood(scene);

test('guitarist mausoleum is registered, open through the central cemetery path, and walkable around the tomb',()=>{
  const tombPlace=nightPlaces.find(p=>p.id==='tomb');
  assert.ok(tombPlace,'nightPlaces includes the guitarist mausoleum');
  assert.ok(!blockedAt(tombPlace.position[0],tombPlace.position[2],world.colliders,.24,tombPlace.position[1]),'mausoleum spawn stays clear');
  // Walk continuously from the cemetery gate through the open archway to the chapel floor and around both sides of the coffin bier.
  let at=[44,1.75,-21];
  for(const target of [[54,1.75,-21],[62.4,1.75,-21],[64.5,1.75,-21],[65.0,1.75,-22.6],[67.0,1.75,-22.6],[65.0,1.75,-19.4],[67.0,1.75,-19.4]]){
    const from=at;
    for(let i=1;i<=120;i++){
      const step=from.map((v,j)=>v+(target[j]-v)*i/120);
      at=resolveWalk(step,at,world.colliders);
    }
    assert.ok(Math.hypot(at[0]-target[0],at[2]-target[2])<.15,`walk blocked toward ${target}: stopped at ${at}`);
    // Walk back out cleanly onto the main aisle before testing the opposite side aisle.
    if(target[0]===67&&target[2]===-22.6){
      const back=[64.6,1.75,-21];
      for(let i=1;i<=120;i++){const step=at.map((v,j)=>v+(back[j]-v)*i/120);at=resolveWalk(step,at,world.colliders);}
    }
  }
  assert.ok(blockedAt(66.5,-21,world.colliders,.24,1.75),'solid sarcophagus and coffin cannot be walked through');
  assert.ok(blockedAt(66.5,-23.72,world.colliders,.24,1.75),'solid mausoleum side wall blocks out-of-bounds clipping');
});

test('cemetery vigil walkers, altars, Coco-inspired companions and marigold crossing stay unobstructed and respect motion toggle',()=>{
  const vigil=eveningWalkers.find(w=>w.id==='cemetery-vigil');
  assert.ok(vigil);
  for(let t=-1;t<=1;t+=.1){
    const x=vigil.x+(vigil.axis==='x'?t*vigil.reach:0),z=vigil.z+(vigil.axis==='z'?t*vigil.reach:0);
    assert.ok(!blockedAt(x,z,world.colliders,.24,1.75),`cemetery-vigil intersects collider at (${x.toFixed(2)},${z.toFixed(2)})`);
  }
  // Marigold crossing remains clear from end to end across the bridge.
  let bridge=[13,1.75,-51.5];
  for(let i=1;i<=100;i++){bridge=resolveWalk([13+15*i/100,1.75,-51.5],bridge,world.colliders);}
  assert.ok(Math.hypot(bridge[0]-28,bridge[2]+51.5)<.1,'marigold bridge crossing remains unobstructed');
  const alebrije=scene.getObjectByName('Alebrije spirit guardian');
  const xolo=scene.getObjectByName('Xoloitzcuintli cemetery companion');
  assert.ok(alebrije&&xolo,'Coco-inspired spirit guide and companion exist');
  world.update(10,.991,false,false,new T.Vector3(50,1.75,-21));
  const snapWing=alebrije.children[alebrije.children.length-1].rotation.z;
  world.update(14,.991,false,false,new T.Vector3(50,1.75,-21));
  assert.equal(alebrije.children[alebrije.children.length-1].rotation.z,snapWing,'alebrije freezes when motion is disabled');
});

test('cemetery hotspot to enter the guitarist tomb is reachable right from the cemetery guided stop',()=>{
  const cemeteryStop=stops.find(s=>s.id==='cemetery');
  assert.ok(cemeteryStop);
  const cam=journeyPose(cemeteryStop.progress).position;
  const tombHotspot=world.hotspots.find(h=>h.id==='night-tomb');
  const shrineHotspot=world.hotspots.find(h=>h.id==='tomb-shrine');
  const altarHotspot=world.hotspots.find(h=>h.id==='cemetery-altar');
  const guideHotspot=world.hotspots.find(h=>h.id==='alebrije');
  assert.ok(tombHotspot&&shrineHotspot&&altarHotspot&&guideHotspot,'all phase 2 cemetery/mausoleum hotspots exist');
  const d=Math.hypot(tombHotspot.position.x-cam[0],tombHotspot.position.y-cam[1],tombHotspot.position.z-cam[2]);
  assert.ok(d<9,`night-tomb hotspot distance from cemetery stop is ${d.toFixed(2)}m (< 9m required)`);
});
