import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as THREE from 'three';
import {blockedAt,journeyPose,stops} from '../src/world/journey.mjs';
import {concertEmbedUrl,concertSongs,townConcerts} from '../src/music-scores.mjs';
import {concertPosition,concertLook} from '../src/world/afterlife-concert.mjs';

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
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture();};

const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));

const scene=new THREE.Scene();
const world=createNeighborhood(scene);
const underworld=createWorldOfTheDead(scene,world.p);

test('Living Town Plaza hosts a full animated Parade clear of all colliders and freezing when motion is false', () => {
  const names=new Map();
  scene.traverse(obj=>{
    if(obj.name)names.set(obj.name,(names.get(obj.name)||0)+1);
  });
  assert.equal(names.get('Living town marigold parade float'),1);
  assert.equal(names.get('Living town mojiganga Catrina'),1);
  assert.equal(names.get('Living town mojiganga Catrín'),1);
  assert.equal(names.get('Living town parade marcher'),4);

  // Verify entire elliptical parade path (rx=4.35, rz=3.05 around 0,-42.3) stays clear of bandstand & noticeboards.
  for(let i=0;i<32;i++){
    const ang=i/32*Math.PI*2;
    const x=Math.sin(ang)*4.35,z=-42.3+Math.cos(ang)*3.05;
    assert.equal(blockedAt(x,z,world.colliders,.25),false,`Living parade point (${x.toFixed(2)}, ${z.toFixed(2)}) clear`);
  }

  const floatObj=scene.getObjectByName('Living town marigold parade float');
  assert.ok(floatObj);
  const plazaCam=new THREE.Vector3(...journeyPose(stops.find(s=>s.id==='plaza').progress).position);

  world.update(0,.9107,true,null,plazaCam);
  const p0=floatObj.position.clone();
  world.update(1.5,.9107,true,null,plazaCam);
  const p1=floatObj.position.clone();
  assert.ok(p0.distanceTo(p1)>0.5,'Living Town Parade moves smoothly during update when motion=true');

  world.update(3.5,.9107,false,null,plazaCam);
  assert.equal(floatObj.position.distanceTo(p1),0,'Living Town Parade freezes cleanly when motion=false');
});

test('World of the Dead hosts a second Singer on PLAZA DE LOS ANCESTROS and an Afterlife Calavera Parade', () => {
  const afterSinger=underworld.root.getObjectByName('Afterlife plaza singer');
  const afterFloat=underworld.root.getObjectByName('Afterlife marigold parade float');
  const afterCatrina=underworld.root.getObjectByName('Afterlife mojiganga Catrina');
  const afterCatrin=underworld.root.getObjectByName('Afterlife mojiganga Catrín');
  assert.ok(afterSinger,'Second singer placed on World of the Dead stage');
  assert.ok(afterFloat,'Afterlife marigold parade float present');
  assert.ok(afterCatrina,'Afterlife mojiganga Catrina present');
  assert.ok(afterCatrin,'Afterlife mojiganga Catrín present');

  let marchers=0;
  underworld.root.traverse(obj=>{if(obj.name==='Afterlife parade marcher')marchers++;});
  assert.equal(marchers,4,'4 Afterlife Calavera Parade marchers present');

  assert.deepEqual(underworld.concertSpawn.position,concertPosition);
  assert.deepEqual(underworld.concertSpawn.look,concertLook);

  underworld.setVisible(true);
  underworld.update(0,true,1,1,0,1);
  const f0=afterFloat.position.clone();
  underworld.update(1.8,true,1,1,0,1);
  const f1=afterFloat.position.clone();
  assert.ok(f0.distanceTo(f1)>0.8,'Afterlife Calavera Parade circles Grand Afterlife Plaza when motion=true');

  // Verify the entire parade path stays safely inside Grand Afterlife Plaza (radius 11.2m around 0,0) and south of stage (z > -6.1).
  for(let t=0;t<16;t++){
    underworld.update(t*.9,true,1,1,0,1);
    const localPos=afterFloat.position;
    assert.ok(localPos.z>-6.0,`Afterlife float stays south of stage (${localPos.z.toFixed(2)})`);
    assert.ok(Math.hypot(localPos.x,localPos.z)<underworld.plazaBounds.radius,`Afterlife float stays inside Grand Plaza (${Math.hypot(localPos.x,localPos.z).toFixed(2)})`);
  }

  const frozenPos=afterFloat.position.clone();
  underworld.update(20,false,1,1,0,1);
  assert.equal(afterFloat.position.distanceTo(frozenPos),0,'Afterlife Calavera Parade freezes cleanly when motion=false');

  // Verify zero new PointLights were added (neighborhood <= 8 and World of the Dead <= 1 dormant terrace light).
  let townLights=0,underLights=0;
  scene.traverse(obj=>{if(obj instanceof THREE.PointLight)townLights++;});
  underworld.root.traverse(obj=>{if(obj instanceof THREE.PointLight)underLights++;});
  assert.ok(townLights-underLights<=8,`Neighborhood PointLights stay <= 8 (got ${townLights-underLights})`);
  assert.ok(underLights<=1,`World of the Dead PointLights stay <= 1 (got ${underLights})`);
});

test('Two-concert checkpoint progression preserves YouTube Song 1 -> Song 2 and switches smoothly across both worlds', async () => {
  assert.equal(concertSongs[0].id,'S2eXKEOw1BU');
  assert.equal(concertSongs[1].id,'OnFEO6_OrYc');
  const url0=new URL(concertEmbedUrl(0,'https://example.test'));
  assert.ok(url0.pathname.includes('/embed/S2eXKEOw1BU'));
  assert.equal(url0.searchParams.get('enablejsapi'),'1');
  assert.equal(url0.searchParams.get('playlist'),null,'the owned player advances songs');
  assert.ok(concertEmbedUrl(1,'https://example.test').includes('/embed/OnFEO6_OrYc?'));
  assert.equal(townConcerts[0].place,'plaza');
  assert.equal(townConcerts[3].place,'afterlife');

  const libCode=await readFile(path.join(root,'src/music-library.ts'),'utf8');
  assert.ok(libCode.includes("c.place==='afterlife'?1:0"),'Listening library dispatches Song 1 for Living Town and Song 2 for Afterlife Concert');

  const runtimeCode=await readFile(path.join(root,'src/world/runtime.ts'),'utf8');
  assert.ok(runtimeCode.includes("exploreUnderworld(active:boolean,destination:string='terrace')"),'runtime supports focused World of the Dead places including concert');

  const mainCode=await readFile(path.join(root,'src/main.ts'),'utf8');
  assert.ok(mainCode.includes('autoStartEntrySoundtrack'),'main.ts auto-starts Concert 1 YouTube player on visit entry');
  assert.ok(mainCode.includes('enterWorldOfDeadConcert'),'main.ts implements World of the Dead Concert 2 transition');
  assert.ok(mainCode.includes('enterLivingTownConcert'),'main.ts supports returning/switching to Living Town Concert 1');
  assert.ok(mainCode.includes('createConcertPlayer'),'the owned player sequences both songs without raw message events');
  assert.ok(mainCode.includes('id="concert-player"')&&mainCode.includes('id="concert-next"'),'Corner YouTube player includes clean track toggle');
});

test('Canal Trajineras, Sky Remembrance Lanterns, and World-of-the-Dead Canopy + Hotspots animate and respect bounds', async () => {
  const southBoat=scene.getObjectByName('Trajinera La Catrina');
  const northBoat=scene.getObjectByName('Trajinera Cempasúchil');
  const skyLanterns=scene.getObjectByName('Sky remembrance lanterns');
  assert.ok(southBoat,'South canal Trajinera present');
  assert.ok(northBoat,'North canal Trajinera present');
  assert.ok(skyLanterns,'Sky remembrance lanterns present');

  const crossingCam=new THREE.Vector3(...journeyPose(stops.find(s=>s.id==='crossing').progress).position);
  world.update(0,.5,true,null,crossingCam);
  const sb0=southBoat.position.clone(),nb0=northBoat.position.clone();
  for(let k=1;k<=12;k++){
    world.update(k*1.6,.5,true,null,crossingCam);
    assert.ok(southBoat.position.z>-49.0&&southBoat.position.z<-36.5,`South Trajinera stays clear of bridge (${southBoat.position.z.toFixed(2)})`);
    assert.ok(northBoat.position.z>-66.0&&northBoat.position.z<-53.8,`North Trajinera stays clear of bridge (${northBoat.position.z.toFixed(2)})`);
  }
  assert.ok(southBoat.position.distanceTo(sb0)>0.5,'South Trajinera cruises smoothly across canal');
  assert.ok(northBoat.position.distanceTo(nb0)>0.5,'North Trajinera cruises smoothly across canal');

  const frozenSB=southBoat.position.clone();
  world.update(30,.5,false,null,crossingCam);
  assert.equal(southBoat.position.distanceTo(frozenSB),0,'Canal Trajinera freezes cleanly when motion=false');

  world.update(5,.10,true,null,crossingCam);
  assert.equal(skyLanterns.visible,false,'Sky lanterns stay hidden before exiting threshold');
  world.update(5,.5,true,null,crossingCam);
  assert.equal(skyLanterns.visible,true,'Sky lanterns illuminate open town sky');

  assert.ok(underworld.root.getObjectByName('Afterlife plaza papel picado'),'World of the Dead plaza papel picado canopy present');
  assert.ok(underworld.root.getObjectByName('Afterlife plaza petals'),'World of the Dead plaza marigold petals present');

  const hotspotById=new Map(world.hotspots.map(h=>[h.id,h]));
  for(const uid of ['marigold-waterfalls','afterlife-alebrije']){
    assert.equal(hotspotById.get(uid)?.chapter,'underworld',`World of the Dead hotspot ${uid} scoped cleanly to underworld`);
  }
  const mainCode=await readFile(path.join(root,'src/main.ts'),'utf8');
  for(const uid of ['marigold-waterfalls','afterlife-alebrije']){
    assert.ok(mainCode.includes(`if(id==='${uid}')`),`main.ts provides detail drawer for ${uid}`);
  }
});

test('Render clarity fixes preserve HiDPI sharpness, remove heavy world blur, and add stage spotlight cones', async () => {
  const {renderProfile}=await import('../src/render-policy.mjs');
  const macRetinaAuto=renderProfile({width:1280,height:800,dpr:2,quality:'auto'});
  assert.ok(macRetinaAuto.ratio>1 && 1280*800*macRetinaAuto.ratio**2<=1200001,`Automatic laptop DPR stays above 1x within its pixel budget (got ${macRetinaAuto.ratio})`);
  const desktopBalanced=renderProfile({width:1920,height:1080,dpr:2,quality:'balanced'});
  assert.ok(desktopBalanced.ratio>=1.05,`1080p Retina balanced DPR stays >= 1.05x crisp (got ${desktopBalanced.ratio})`);

  const css=await readFile(path.join(root,'src/style.css'),'utf8');
  assert.equal(css.includes('.checkpoint-open .world{filter:blur('),false,'Checkpoint overlay dims without blurring the 3D world');
  assert.equal(css.includes('.details-open .world{filter:blur('),false,'Details drawer dims without blurring the 3D world');

  assert.ok(scene.getObjectByName('Living stage spotlight beam'),'Living Town stage spotlight cone present');
  assert.ok(underworld.root.getObjectByName('Afterlife stage spotlight beam'),'World of the Dead stage spotlight cone present');
});



test('Afterlife canopy keeps all 44 individually swaying flags in four culled batches',()=>{
 const canopy=underworld.root.getObjectByName('Afterlife plaza papel picado');
 const batches=canopy.children.filter(o=>o.isInstancedMesh);
 assert.equal(batches.length,4);assert.equal(batches.reduce((n,b)=>n+b.count,0),44);
 assert.ok(batches.every(b=>b.frustumCulled&&b.boundingSphere));
 underworld.setVisible(true);underworld.update(0,true,1,1,0,1);
 const before=batches.map(b=>Array.from(b.instanceMatrix.array));
 underworld.update(1,true,1,1,0,1);
 assert.ok(batches.every((b,i)=>Array.from(b.instanceMatrix.array).some((v,j)=>v!==before[i][j])));
 const still=batches.map(b=>Array.from(b.instanceMatrix.array));
 underworld.update(2,false,1,1,0,1);
 batches.forEach((b,i)=>assert.deepEqual(Array.from(b.instanceMatrix.array),still[i]));
});
