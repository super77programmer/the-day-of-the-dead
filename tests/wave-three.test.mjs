import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as THREE from 'three';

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
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');urls.set(file,url);return url;
}
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture();};

const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));

const scene=new THREE.Scene();
const world=createNeighborhood(scene);
const festoons=world.festoons,lane=world.lightLane;
assert.ok(festoons,'neighborhood exposes the street festoons layer');

const camera=new THREE.Vector3(0,2,-42);
let simTime=0;
const advance=(seconds,frameStep=.1,motion=true,progress=.5)=>{
  const end=simTime+seconds;
  while(simTime<end-.0001){simTime=Math.min(end,simTime+frameStep);world.update(simTime,progress,motion,null,camera);}
};
const named=name=>scene.getObjectByName(name);
const bytesOf=im=>new Uint8Array(im.instanceMatrix.array.buffer).join(',');
const positions=im=>{
  const e=im.instanceMatrix.array,out=[];
  for(let i=0;i<im.count;i++)out.push([e[i*16+12],e[i*16+13],e[i*16+14]]);
  return out;
};
const scales=im=>{
  const e=im.instanceMatrix.array,out=[];
  for(let i=0;i<im.count;i++)out.push(Math.hypot(e[i*16],e[i*16+1],e[i*16+2]));
  return out;
};

test('papel picado garlands string the remaining main streets as instanced swaying flags',()=>{
  const counts=festoons.counts;
  assert.ok(counts.spans>=19,`garland spans across market lane, avenue, plaza, artisan lane, cemetery and cathedral (got ${counts.spans})`);
  assert.ok(counts.flags>=140,`flags hung along the strings (got ${counts.flags})`);
  const flagIMs=festoons.group.children.filter(c=>c.name.startsWith('Festoon picado flags'));
  assert.ok(flagIMs.length>=3&&flagIMs.length<=6,'flags batch per paper colour');
  for(const im of flagIMs){
    assert.ok(im instanceof THREE.InstancedMesh,`${im.name} is instanced`);
    assert.equal(im.castShadow,false,'flags never cast shadows');
  }
  const strings=named('Festoon strings and poles');
  assert.ok(strings&&!(strings instanceof THREE.InstancedMesh),'strings and poles are one merged mesh');
  // Spots where the centre street never had picado now carry spans.
  const spanCenters=festoons.group.children.filter(c=>c.name==='Festoon strings and poles');
  assert.ok(spanCenters.length===1,'one strings draw');
});

test('garland flags sway in the breeze and freeze exactly without motion',()=>{
  advance(.3,.1,true);
  const first=festoons.group.children.find(c=>c.name.startsWith('Festoon picado flags'));
  const a=bytesOf(first);
  advance(.4,.1,true);
  const b=bytesOf(first);
  assert.notEqual(a,b,'flags swing with the breeze while the town is alive');
  world.update(simTime,.5,false,null,camera);
  const frozen=bytesOf(first);
  world.update(simTime+2.5,.5,false,null,camera);
  assert.equal(frozen,bytesOf(first),'motion=false freezes the flags exactly');
});

test('garland spans cull as units: unseen spans collapse their flags',()=>{
  // Camera inside the cathedral approach with a 50 m far plane: every garland but the
  // two approach spans is distance-culled, so their flags collapse.
  const frustum=new THREE.Frustum();
  const cam=new THREE.PerspectiveCamera(60,16/9,.1,200);
  cam.position.set(-46,2,12);cam.lookAt(-46,2,2);cam.updateMatrixWorld();
  frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  simTime+=.2;
  world.update(simTime,.5,true,false,camera.clone().set(-46,2,12),{frustum,far:50,detail:1,near:2});
  const all=festoons.group.children.find(c=>c.name.startsWith('Festoon picado flags'));
  const sc=scales(all);
  assert.ok(sc.some(s=>s>.3),'spans inside the view keep their flags');
  assert.ok(sc.some(s=>s<.01),'spans outside the view collapse their flags');
});

test('marigold petal trails line the main streets as two static instanced draws',()=>{
  const counts=festoons.counts;
  assert.ok(counts.petals>=560,`petals along the kerbs (got ${counts.petals})`);
  const orange=named('Marigold petal trail orange'),yellow=named('Marigold petal trail yellow');
  assert.ok(orange instanceof THREE.InstancedMesh&&yellow instanceof THREE.InstancedMesh,'petals are instanced');
  for(const im of [orange,yellow]){
    assert.equal(im.castShadow,false,'petals never cast shadows');
    assert.ok(im.frustumCulled,'petals frustum-cull');
  }
  const pts=positions(orange).concat(positions(yellow));
  const near=(x,z,tol)=>pts.some(([px,,pz])=>Math.abs(px-x)<tol&&Math.abs(pz-z)<tol);
  assert.ok(near(14.7,-44,1),'canal towpath west has petals');
  assert.ok(near(26.8,-44,1),'canal towpath east has petals');
  assert.ok(near(30.7,2,1),'family avenue west kerb has petals');
  assert.ok(near(53.6,-16,2.5),'cemetery path has petals');
  assert.ok(near(-48.3,12,1),'cathedral approach has petals');
  assert.ok(near(10,-41.8,2.2),'plaza ring has petals');
  // Static: petal matrices never change.
  const a=bytesOf(orange);
  advance(.5,.1,true);
  assert.equal(a,bytesOf(orange),'petal trails are static decoration');
});

test('candle clusters crown the big ofrendas, lit from the first frame and gently flickering',()=>{
  const counts=lane.counts;
  assert.ok(counts.clusters>=22,`cluster veladoras across family, cathedral, cemetery and vigil ofrendas (got ${counts.clusters})`);
  const clusterIM=named('Light lane ofrenda candle clusters');
  assert.ok(clusterIM instanceof THREE.InstancedMesh,'clusters are one instanced batch');
  // Lane 09 contract: persistent lighting. Family and burial vigil clusters are
  // both lit before anyone arrives — no wave, no arrival-gated activation.
  simTime=300;world.update(simTime,.5,true,null,camera);
  const sc=scales(clusterIM);
  const homeIdx=positions(clusterIM).map((p,i)=>p[0]<-11&&p[0]>-13?i:-1).filter(i=>i>=0);
  const cemIdx=positions(clusterIM).map((p,i)=>p[0]>49&&p[0]<52?i:-1).filter(i=>i>=0);
  assert.ok(homeIdx.some(i=>sc[i]>.05),'family ofrenda cluster is lit on the first frame');
  assert.ok(cemIdx.every(i=>sc[i]>.05),'burial vigil cluster is lit on the first frame too');
  assert.ok(scales(clusterIM).every(s=>s>.5),'every cluster veladora is lit at steady state');
  // Flicker with motion, freeze without.
  advance(.3,.1,true);
  const a=bytesOf(clusterIM);
  advance(.3,.1,true);
  assert.notEqual(a,bytesOf(clusterIM),'cluster candles flicker');
  world.update(simTime,.5,false,null,camera);
  const frozen=bytesOf(clusterIM);
  world.update(simTime+2,.5,false,null,camera);
  assert.equal(frozen,bytesOf(clusterIM),'clusters freeze exactly without motion');
});

test('the wave-3 fixes keep candles grounded: veladoras stand on sills and bags on the ground',()=>{
  lane.prewarm();advance(.15,.05,true);
  // Veladora candles are real size now (geo is 11 cm tall at scale ~1).
  const sillIM=named('Light lane windowsill veladoras');
  const e=sillIM.instanceMatrix.array;
  let minHeight=9;
  for(let i=0;i<sillIM.count;i++){
    const sy=e[i*16+5];
    if(sy>.001)minHeight=Math.min(minHeight,sy*.11);
  }
  assert.ok(minHeight>=.085,`windowsill veladoras stand ~11cm tall (smallest ${(minHeight*100).toFixed(1)}cm)`);
  // Luminaria bags rest on their ground plane (bottom within 3cm of the path).
  const bags=named('Light lane path luminarias');
  const bagPos=positions(bags);
  const cemeteryBags=bagPos.filter(([x,,z])=>x>44&&x<64&&z<-8&&z>-24);
  assert.ok(cemeteryBags.length>30,'cemetery path bags present');
  for(const [,y] of cemeteryBags)assert.ok(Math.abs(y-.2)<.04,`cemetery bag centre ~${y.toFixed(3)} sits on the .072 path`);
  const plazaBags=bagPos.filter(([x,,z])=>Math.abs(x)<11&&z<-33&&z>-53);
  for(const [,y] of plazaBags)assert.ok(Math.abs(y-.15)<.04,`plaza bag centre ~${y.toFixed(3)} sits on the plaza floor`);
});

test('wave 3 stays inside the perf budget: few draws, no shadows, no new lights',()=>{
  assert.ok(festoons.group.children.length<=8,`festoons layer is <=8 draws (got ${festoons.group.children.length})`);
  let lights=0;
  scene.traverse(o=>{if(o.isPointLight)lights++;});
  assert.ok(lights<=8,`no PointLights added by wave 3 (scene total ${lights})`);
  for(const child of festoons.group.children)assert.equal(child.castShadow,false);
  const clusterIM=named('Light lane ofrenda candle clusters');
  assert.equal(clusterIM.castShadow,false);
  // The light-lane grows by exactly one batch.
  assert.equal(lane.group.children.length,8,'light lane stays at 8 draws');
});

test('festoons prewarm shows the dressed streets',()=>{
  festoons.prewarm();
  assert.ok(festoons.group.visible,'festoons visible in the prewarm frame');
});
