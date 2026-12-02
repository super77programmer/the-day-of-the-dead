import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {STORM,stormFrame,createPetalStorm} from '../src/world/petal-storm.mjs';

const canvasContext=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),measureText:()=>({width:8})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document??=({createElement:()=>({width:64,height:64,getContext:()=>canvasContext})});

test('the storm lasts about one and a half seconds and never flashes',()=>{
 assert.ok(STORM.totalSeconds>=1&&STORM.totalSeconds<=1.5,'1–1.5 s is the approved length');
 let previous=0,swapCount=0,wasSwapped=false,peak=0;
 for(let t=0;t<=STORM.totalSeconds*1.4;t+=1/120){
  const frame=stormFrame(t);
  assert.ok(frame.opacity>=0&&frame.opacity<=1,'opacity is a real alpha');
  assert.ok(Math.abs(frame.opacity-previous)<.12,'the veil ramps, never pops');
  peak=Math.max(peak,frame.opacity);
  if(frame.swapped&&!wasSwapped)swapCount++;
  wasSwapped=frame.swapped;
  previous=frame.opacity;
 }
 assert.ok(peak>.99,'the scene swap is fully hidden at its centre');
 assert.equal(swapCount,1,'the swap moment happens exactly once');
 assert.equal(stormFrame(0).swapped,false,'the very first frame still shows the living world');
 assert.equal(stormFrame(STORM.totalSeconds*1.4).done,true);
 assert.equal(stormFrame(STORM.totalSeconds*1.4).opacity,0);
});

test('the swap lands while the veil is closed, not before it opens',()=>{
 const frame=stormFrame(STORM.inSeconds+STORM.holdSeconds*.5);
 assert.equal(frame.swapped,true);
 assert.ok(frame.opacity>.99);
 const early=stormFrame(STORM.inSeconds*.5);
 assert.equal(early.swapped,false,'the scene cannot swap while the living world is still visible');
 assert.ok(early.opacity>0,'but petals are already flowing');
 for(const bad of [NaN,-4,Infinity]){const f=stormFrame(bad);assert.ok(Number.isFinite(f.opacity)&&Number.isFinite(f.progress));}
});

test('the storm is one instanced draw and touches no lights',()=>{
 const storm=createPetalStorm();
 const meshes=[];let lights=0,points=0;
 storm.root.traverse(o=>{if(o.isMesh)meshes.push(o);if(o.isLight)lights++;if(o.isPoints)points++;});
 assert.equal(meshes.length,1,'one draw call for every petal');
 assert.ok(meshes[0].isInstancedMesh);
 assert.equal(meshes[0].count,STORM.petals);
 assert.equal(lights,0,'the storm adds no scene light');
 assert.equal(points,0);
 assert.equal(meshes[0].material.depthTest,false,'petals may pass in front of geometry');
 assert.equal(meshes[0].material.blending,T.NormalBlending,'marigold petals, not an additive white-out at the lens');
 assert.equal(meshes[0].material.transparent,true);
 assert.ok(meshes[0].geometry.parameters.height<.2,'no petal fills the lens');
 assert.equal(meshes[0].material.boneMorph,undefined);
 assert.equal(storm.root.visible,false,'hidden until a crossing starts');
});

test('a full storm runs once, then hides itself and frees its geometry',()=>{
 const storm=createPetalStorm();
 const camera=new T.PerspectiveCamera(55,16/9,.1,900);camera.position.set(1,2,3);camera.lookAt(0,1,0);
 const total=storm.start(false);
 assert.equal(storm.root.visible,true);
 assert.equal(total,STORM.totalSeconds);
 let frames=0,swappedAt=-1,seenSwap=false;
 for(let i=0;i<Math.ceil(total*1.3*60);i++){
  const frame=storm.step(1/60,camera,1);
  frames++;
  if(frame.swapped&&!seenSwap){seenSwap=true;swappedAt=frames;}
  assert.ok([frame.opacity,frame.progress].every(Number.isFinite));
 }
 assert.ok(seenSwap&&swappedAt>0);
 assert.equal(storm.active,false);
 assert.equal(storm.root.visible,false);
 assert.equal(storm.stop(),undefined);
 storm.stop();
 const meshes=[];storm.root.traverse(o=>{if(o.isMesh)meshes.push(o);});
 assert.equal(meshes.length,1);
 storm.dispose();
 assert.equal(storm.root.parent,null,'dispose detaches the storm from the scene');
 storm.dispose();
});

test('reduced motion keeps a shorter, gentler storm and still hides the swap',()=>{
 const storm=createPetalStorm();
 const camera=new T.PerspectiveCamera(55,1,0.1,900);
 const total=storm.start(true);
 assert.ok(total<STORM.totalSeconds&&total>=.4,'a shorter whisper of petals');
 assert.equal(storm.root.visible,true);
 let swapped=false;
 for(let i=0;i<Math.ceil(total*60)+10;i++){const frame=storm.step(1/60,camera,.3);swapped=swapped||frame.swapped;}
 assert.equal(swapped,true,'the scene swap is still masked');
 assert.equal(storm.active,false,'the storm can only run once per crossing');
 assert.equal(storm.step(1/60,camera,.3).active,false);
 assert.equal(storm.start(false),STORM.totalSeconds,'a fresh crossing re-arms the same reused field');
 assert.equal(storm.root.visible,true);
 storm.stop();
 assert.equal(storm.root.visible,false);
});

test('a covered start hides a swap that has just landed and blows clear of it',()=>{
 const storm=createPetalStorm();
 const camera=new T.PerspectiveCamera(55,16/9,.1,900);camera.position.set(4,3,-8);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
 // A crossing that is cut short still needs the new realm veiled at once.
 const revealed=storm.start(false,true,camera);
 assert.equal(storm.root.visible,true);
 assert.ok(revealed>0&&revealed<STORM.totalSeconds,'the reveal is shorter than a full storm');
 let first=true,swappedAfterStart=false;
 for(let i=0;i<Math.ceil(revealed*60)+6;i++){
  const frame=storm.step(1/60,camera,1);
  assert.ok(frame.opacity>=0&&frame.opacity<=1&&Number.isFinite(frame.progress));
  if(first){assert.ok(frame.opacity>.9,'the very first drawn frame is already closed');first=false;}
  swappedAfterStart=swappedAfterStart||frame.swapped;
 }
 assert.equal(swappedAfterStart,true,'the covered curve stays past the swap point while it unwinds');
 assert.equal(storm.root.visible,false,'the veil clears itself, in time');
 assert.equal(storm.active,false);
 // Reduced motion shortens it without reopening on a bare scene.
 for(const reduced of [false,true]){
  const t=storm.start(reduced,true,camera);
  assert.ok(t<(reduced?STORM.totalSeconds:STORM.coveredSeconds)+.001,`covered ${reduced?'reduced':'full'} run stays short`);
  storm.stop();
 }
 storm.dispose();
});

test('the runtime veils the realm swap itself and leaves the entry cross-fade alone',async()=>{
 const runtime=await readFile(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.ok(runtime.includes("from './petal-storm.mjs'"),'runtime owns the storm');
 assert.ok(runtime.includes('Math.max(frame.veil,petalVeil)'),'petals ride on the realm veil instead of replacing its timing');
 assert.ok(runtime.includes('petalStorm.step(dt,camera)'),'the storm is stepped with the final camera pose of the frame');
 assert.match(runtime,/if\(enteredFromLiving\)startPetalStorm\(\);/,'only a true realm change starts the storm');
 assert.ok(runtime.includes('petalStorm.active||'),'a running storm keeps requesting frames');
 assert.ok(runtime.includes('petalStorm.dispose()'),'the storm is freed with the world');
 for(const leaked of ['petalStorm','startPetalStorm','realmVeil'])assert.ok(!main.includes(leaked),`main.ts stays free of the storm (${leaked})`);
});
