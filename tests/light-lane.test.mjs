import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundleWorldFixture} from './helpers/bundle-world-fixture.mjs';
import * as THREE from 'three';

const root=fileURLToPath(new URL('../',import.meta.url));
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture();};

const {createNeighborhood}=await bundleWorldFixture(`
  export {createNeighborhood} from './src/world/neighborhood.ts';
`);

const scene=new THREE.Scene();
const world=createNeighborhood(scene);
const lane=world.lightLane;
assert.ok(lane,'neighborhood exposes the light lane layer');

const camera=new THREE.Vector3(0,2,-42); // the plaza, mid-town
let simTime=0;
const advance=(seconds,frameStep=.25,motion=true,progress=.5)=>{
  const end=simTime+seconds;
  while(simTime<end-.0001){
    simTime=Math.min(end,simTime+frameStep);
    world.update(simTime,progress,motion,null,camera);
  }
};
const named=name=>scene.getObjectByName(name);
const scalesOf=im=>{
  const e=im.instanceMatrix.array,out=[];
  for(let i=0;i<im.count;i++)out.push(Math.hypot(e[i*16],e[i*16+1],e[i*16+2]));
  return out;
};
const bytesOf=im=>new Uint8Array(im.instanceMatrix.array.buffer).join(',');

test('every facade glow fixture is instanced: four emissive batches, one sprite cloud, farolitos',()=>{
  const counts=lane.counts;
  assert.ok(counts.sills>=200,`windowsill veladoras from facade scan (got ${counts.sills})`);
  assert.ok(counts.lanterns>=60,`doorway farolitos beside ground-floor windows (got ${counts.lanterns})`);
  assert.ok(counts.votives>=110,`luminaria bags along paths, rim, canal, market (got ${counts.votives})`);
  assert.ok(counts.ofrendas>=20,`lit-ofrenda slabs on graves and altars (got ${counts.ofrendas})`);
  assert.equal(counts.farolitos,44,'sparse rising farolitos');
  const group=lane.group;
  assert.equal(group.children.length,8,'four emissive batches + ofrenda clusters + sprite cloud + farolito batch + halo points');
  for(const child of group.children){
    if(child instanceof THREE.Mesh)assert.ok(child instanceof THREE.InstancedMesh,`${child.name} is an InstancedMesh`);
    else assert.ok(child instanceof THREE.Points,`${child.name} is a single Points cloud`);
    assert.equal(child.castShadow,false,'glow never casts shadows');
  }
  assert.ok(named('Light lane windowsill veladoras')&&named('Light lane doorway farolitos')&&named('Light lane path luminarias')&&named('Light lane lit ofrendas'));
});

test('the marigold palette holds and the capped practical pool stays out of the town light budget',()=>{
  const candle=named('Light lane windowsill veladoras').material;
  assert.ok(candle.emissive.r>candle.emissive.g&&candle.emissive.g>candle.emissive.b,'marigold orange, not white');
  assert.ok(candle.emissiveIntensity<=1.6,'gentle, not blown out');
  const farolito=named('Light lane rising farolitos').material;
  assert.equal(farolito.toneMapped,false,'farolitos read as light sources');
  assert.ok(lane.lights.length>0&&lane.lights.length<=4,`pool capped at 4 (got ${lane.lights.length})`);
  for(const l of lane.lights)assert.equal(l.parent,null,'the pool is parented by the runtime, not the town builder');
  let sceneLights=0;
  scene.traverse(o=>{if(o instanceof THREE.PointLight)sceneLights++;});
  assert.ok(sceneLights<=8,`the neighborhood still keeps its 8-light budget (got ${sceneLights})`);
});

test('lighting is persistent: every district is lit from the first frame, no dusk wave',()=>{
  const lanternIM=named('Light lane doorway farolitos'),ofrendaIM=named('Light lane lit ofrendas'),candleIM=named('Light lane windowsill veladoras');
  simTime=100;world.update(simTime,.5,true,null,camera);
  // Lane 09 contract: lights are on 24/7. Nothing waits for an arrival, a wave
  // or elapsed motion time — the very first frame is already the steady state.
  assert.equal(lane.lightUp,1,'lighting is on before any arrival — no wave sequence');
  assert.ok(scalesOf(candleIM).some(s=>s>.05),'windowsill veladoras are lit on the first frame');
  assert.ok(scalesOf(ofrendaIM).every(s=>s>=.4),'the cemetery ofrendas glow before anyone arrives');
  const gates=named('Light lane glow sprites').geometry.attributes.gate.array;
  assert.ok([...gates].every(g=>g===1),'every sprite gate is open from the start');
  advance(9.5,.1);
  assert.equal(lane.lightUp,1,'steady state is the only state');
  assert.ok(scalesOf(lanternIM).every(s=>s>.5),'every doorway farolito is lit');
  assert.ok(scalesOf(ofrendaIM).every(s=>s>=.4),'every ofrenda glows');
  assert.ok([...named('Light lane glow sprites').geometry.attributes.gate.array].every(g=>g===1),'every glow sprite stays on');
});

test('gentle flicker with motion, a clean freeze without',()=>{
  const candleIM=named('Light lane windowsill veladoras');
  advance(.4,.1,true);
  const a=bytesOf(candleIM);
  advance(.4,.1,true);
  const b=bytesOf(candleIM);
  assert.notEqual(a,b,'candle instances flicker while the town is alive');
  const frozenTime=simTime;
  world.update(frozenTime,.5,false,null,camera);
  const frozen=bytesOf(candleIM);
  world.update(frozenTime+3,.5,false,null,camera);
  assert.equal(frozen,bytesOf(candleIM),'motion=false freezes the lane exactly');
});

test('the practical pool glides near the camera, distance-culled and detail-capped',()=>{
  lane.setQuality(.6);           // constrained tier: at most two real lights
  advance(2,.05);
  const lit=lane.lights.filter(l=>l.intensity>.1);
  assert.ok(lit.length>0&&lit.length<=2,`low detail keeps <=2 pool lights lit (got ${lit.length})`);
  const farCam=new THREE.Vector3(420,20,420);
  for(let i=0;i<40;i++)world.update(simTime+=.05,.5,true,null,farCam);
  assert.ok(lane.lights.every(l=>l.intensity<.5),'lights fade to nothing far from any glow');
  lane.setQuality(1);
  for(let i=0;i<40;i++)world.update(simTime+=.05,.5,true,null,camera);
  assert.ok(lane.lights.every(l=>l.intensity<=11.2),'pool lights stay at their marigold base');
});

test('farolitos rise gently forever and freeze without motion',()=>{
  const farIM=named('Light lane rising farolitos');
  const ys=()=>{const e=farIM.instanceMatrix.array,out=[];for(let i=0;i<farIM.count;i++)out.push(e[i*16+13]);return out;};
  advance(.5,.1,true);
  const y0=ys();
  advance(2,.1,true);
  const y1=ys();
  assert.ok(y1.some((y,i)=>y>y0[i]),'farolitos climb into the sky');
  assert.ok(Math.max(...y1)<95,'the loop wraps before the lanterns escape');
  const frozenTime=simTime;
  world.update(frozenTime,.5,false,null,camera);
  const frozen=bytesOf(farIM);
  world.update(frozenTime+2,.5,false,null,camera);
  assert.equal(frozen,bytesOf(farIM),'farolitos freeze with motion off');
  // A fresh page starts lit: lighting state is persistent, never arrival-driven.
  const fresh=new THREE.Scene();
  const freshWorld=createNeighborhood(fresh);
  assert.equal(freshWorld.lightLane.lightUp,1,'a fresh page starts fully lit');
  freshWorld.update(.01,.5,true,null,new THREE.Vector3(0,2,-42));
  assert.equal(freshWorld.lightLane.lightUp,1,'the first frame is already the steady state');
});

test('prewarmed audits and screenshots see the finished steady state',()=>{
  lane.prewarm();
  assert.equal(lane.lightUp,1,'prewarm completes the dusk sequence');
  assert.ok(lane.group.visible,'the lane is visible for the prewarm render');
  const ofrendaIM=named('Light lane lit ofrendas');
  assert.ok(scalesOf(ofrendaIM).every(s=>s>=.4),'ofrendas lit in the prewarm frame');
});

test('the runtime feeds the pool and quality tier, and culls the lane with the living realm',async()=>{
  const runtimeSrc=await readFile(path.join(root,'src/world/runtime.ts'),'utf8');
  const hoodSrc=await readFile(path.join(root,'src/world/neighborhood.ts'),'utf8');
  assert.ok(runtimeSrc.includes('world.lightLane.lights.forEach(l=>livingRoot.add(l))'),'the pool rides with the living realm');
  assert.ok(runtimeSrc.includes('world.lightLane.setQuality(profile.detail,preset)'),'pool size follows adaptive DPR');
  assert.ok(hoodSrc.includes('lightLane.update(time,motion,camera,cull,progress,breathValue)'),'the lane updates with the town tick');
  assert.ok(hoodSrc.includes('lightLane.group.visible=false'),'out-of-frustum frames hide the lane');
  assert.ok(hoodSrc.includes('lightLane.prewarm()'),'prewarmed screenshots see steady state');
});

test('fixed lanterns exist before motion and near-camera practicals are seated on the first still frame and after a cut',()=>{
  const scene=new THREE.Scene();
  const fresh=createNeighborhood(scene);
  const lane=fresh.lightLane;
  const lanterns=scene.getObjectByName('Light lane doorway farolitos');
  const candles=scene.getObjectByName('Light lane windowsill veladoras');
  const m=new THREE.Matrix4(),position=new THREE.Vector3(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3();
  lanterns.getMatrixAt(0,m);m.decompose(position,rotation,scale);
  assert.ok(scale.x>.1&&lane.group.visible,'the fixed lantern is already in place before update');
  candles.getMatrixAt(0,m);m.decompose(position,rotation,scale);
  assert.ok(scale.x>.05,'the fixed candle is already in place before update');
  for(const cam of [new THREE.Vector3(0,2,-42),new THREE.Vector3(-12,2,-11),new THREE.Vector3(54,2,-28)]){
    fresh.update(0,.5,false,false,cam);
    assert.ok(lane.lights.some(l=>l.intensity>.1&&l.position.distanceTo(cam)<22),'usable light on the first non-animated frame at '+cam.toArray());
  }
  assert.equal(lane.lights.length,4,'uses the same fixed slots');
});

test('the runtime seeds practical lighting before startup, pause and study renders',async()=>{
  const runtime=await readFile(path.join(root,'src/world/runtime.ts'),'utf8');
  for(const anchor of ['const ready=prepareFirstView','    openStudy(id:','    setPaused(value:boolean)']){
    const start=runtime.indexOf(anchor);
    assert.ok(start>=0,anchor);
    const chunk=runtime.slice(start,start+2000);
    assert.ok(chunk.includes('syncLivingPracticalLights();'),anchor+' has immediate camera-based light state');
    assert.ok(chunk.indexOf('syncLivingPracticalLights();')<chunk.indexOf('renderFrame()'),anchor+' syncs before rendering');
  }
});
