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
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),createImageData:(w=1,h=1)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture();};

const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
const {createMusicBreath}=await import(await sourceURL(path.join(root,'src/world/hero-lighting.ts')));
const {musicBeatClock}=await import(await sourceURL(path.join(root,'src/city-audio.ts')));

const scene=new THREE.Scene();
const world=createNeighborhood(scene);
const hero=world.hero, lane=world.lightLane;
assert.ok(hero,'neighborhood exposes the hero lighting layer');

const camera=new THREE.Vector3(0,2,-42);
let simTime=0;
const advance=(seconds,frameStep=.1,motion=true)=>{
  const end=simTime+seconds;
  while(simTime<end-.0001){simTime=Math.min(end,simTime+frameStep);world.update(simTime,.5,motion,null,camera);}
};
const named=name=>scene.getObjectByName(name);
const poolSum=()=>{
  const im=named('Hero glow pools');let total=0;
  const c=im.instanceColor.array;
  for(let i=0;i<im.count;i++)total+=c[i*3]+c[i*3+1]+c[i*3+2];
  return total;
};
const gateAt=(im,quad)=>im.geometry.attributes.gate.array[quad*4];

test('hero moments build as four additive draws with zero new PointLights',()=>{
  const counts=hero.counts;
  assert.equal(counts.pools,10,'ten hero light pools and facade washes');
  assert.ok(counts.shafts>=14,`god-ray shafts across cathedral, stage and ofrendas (got ${counts.shafts})`);
  assert.ok(counts.sparkles>=150,`sparkle glints on the wet cobbles (got ${counts.sparkles})`);
  assert.ok(counts.streaks>=60,`fake planar-reflection candle smears (got ${counts.streaks})`);
  assert.equal(hero.group.children.length,4,'pools + shafts + streaks + sparkles, nothing else');
  for(const child of hero.group.children){
    assert.equal(child.castShadow,false,'hero glow never casts shadows');
    if(child.isMesh)assert.ok(child.isInstancedMesh||child.name==='Hero god-ray shafts',`${child.name} is one draw`);
    else assert.ok(child.isPoints,`${child.name} is one Points cloud`);
  }
  let lights=0;
  scene.traverse(o=>{if(o.isPointLight)lights++;});
  assert.ok(lights<=8,`hero lighting adds no PointLights (scene total ${lights})`);
  assert.ok(named('Hero glow pools')&&named('Hero god-ray shafts')&&named('Candle reflection streaks')&&named('Wet cobble sparkle glints'));
});

test('reflection smears lie flat on the paving beneath real glow anchors',()=>{
  const im=named('Candle reflection streaks');
  const anchors=lane.reflectAnchors;
  const e=im.instanceMatrix.array;
  for(let i=0;i<im.count;i++){
    const x=e[i*16+12],y=e[i*16+13],z=e[i*16+14];
    assert.ok(y>0&&y<.18,'streak sits just above the cobble plane');
    const near=anchors.some(a=>Math.abs(a.x-x)<.45&&Math.abs(a.z-z)<.45);
    assert.ok(near,`streak at (${x.toFixed(1)}, ${z.toFixed(1)}) mirrors a nearby candle anchor`);
  }
});

test('pools and rays are lit from the first frame — persistent hero lighting',()=>{
  simTime=50;world.update(simTime,.5,true,null,camera);
  // Lane 09 contract: no district wave. The hero layer is present and fully
  // gated the moment the world updates — nothing lights up after an arrival.
  assert.ok(hero.group.visible,'hero layer is present on the first update');
  const pools=named('Hero glow pools'),shafts=named('Hero god-ray shafts');
  const color=i=>{const c=pools.instanceColor.array;return c[i*3]+c[i*3+1]+c[i*3+2];};
  assert.ok(color(3)>.3,'the family altar pool glows before anyone arrives');
  assert.ok(color(6)>.3,'the cemetery altar pool is lit from the first frame too');
  assert.ok(gateAt(shafts,16)>.6,'family ofrenda up-shaft is lit');
  assert.ok(gateAt(shafts,18)>.6,'cemetery ofrenda shaft is lit from the first frame');
  advance(9.5);
  assert.equal(lane.lightUp,1,'steady state');
  for(let i=0;i<pools.count;i++)assert.ok(color(i)>.3,`pool ${i} is lit at steady state`);
  for(let q=0;q<hero.counts.shafts;q++)assert.ok(gateAt(shafts,q)>.6,`shaft quad ${q} is lit at steady state`);
});

test('glow breathes with the music: energy onsets and the shared beat clock',()=>{
  const breath=createMusicBreath();
  assert.ok(Math.abs(breath.update(0,0)-1)<.001,'silent world holds a calm value of 1');
  assert.ok(breath.update(.5,.4)>1.04,'a music onset lifts the glow');
  for(let t=1;t<=8;t+=.1)breath.update(t,0);
  assert.ok(Math.abs(breath.value-1)<.005,'the glow settles back without music');
  const at=beat=>{musicBeatClock.playing=true;musicBeatClock.bpm=120;musicBeatClock.origin=0;musicBeatClock.audioNow=()=>beat;return breath.update(20,0);};
  const onBeat=at(1.0),offBeat=at(1.25);
  musicBeatClock.playing=false;
  assert.ok(onBeat>offBeat+.02,'the composed score beat clock pulses the glow on the beat');
});

test('the runtime feeds world.setBreath and pools brighten with it',async()=>{
  const runtimeSrc=await readFile(path.join(root,'src/world/runtime.ts'),'utf8');
  const citySrc=await readFile(path.join(root,'src/city-audio.ts'),'utf8');
  assert.ok(runtimeSrc.includes('world.setBreath(musicBreath.update(elapsed,smoothMusicEnergy))'),'breath follows the music energy each tick');
  assert.ok(/livingHaloStrength\((?:moodNightMix|nightMix)\)\*musicBreath\.value/.test(runtimeSrc),'flame halos breathe too');
  assert.ok(citySrc.includes('musicBeatClock.playing=true')&&citySrc.includes('musicBeatClock.bpm='),'the audio engine publishes its beat clock');
  world.setBreath(1);
  advance(.15,true);
  const calm=poolSum();
  world.setBreath(1.1);
  advance(.15,true);
  const lifted=poolSum();
  world.setBreath(1);
  assert.ok(lifted>calm*1.08,'pools brighten while the beat breathes');
});

test('wet sparkles sit near candles, freeze with motion, and thin on low detail tiers',()=>{
  const sparkles=named('Wet cobble sparkle glints');
  const near=sparkles.geometry.attributes.near.array;
  assert.ok([...near].every(n=>n>0),'every glint is near a candle');
  const anchors=lane.reflectAnchors;
  const pos=sparkles.geometry.attributes.position.array;
  for(let k=0;k<12;k++){
    const i=Math.floor(Math.random()*sparkles.geometry.drawRange.count);
    const x=pos[i*3],z=pos[i*3+2];
    assert.ok(anchors.some(a=>Math.hypot(a.x-x,a.z-z)<6),'glint has a candle within six metres');
  }
  const full=sparkles.geometry.drawRange.count;
  world.hero.update(simTime,true,camera,{frustum:new THREE.Frustum(),far:200,detail:.6},1,1);
  const low=sparkles.geometry.drawRange.count;
  assert.ok(low>0&&low<full*.75,'low detail tiers thin the glints (adaptive DPR)');
  world.hero.update(simTime,true,camera,undefined,1,1);
  const frozenPool=named('Hero glow pools').instanceColor.array.slice();
  world.hero.update(simTime+3,false,camera,undefined,1,1);
  assert.deepEqual(named('Hero glow pools').instanceColor.array,frozenPool,'hero glow freezes exactly when motion is off');
});

test('prewarmed audits and screenshots see the finished hero lighting',()=>{
  hero.prewarm();
  assert.ok(hero.group.visible,'hero layer visible in the prewarm frame');
  assert.ok(poolSum()>2,'every pool lit in the prewarm frame');
});
