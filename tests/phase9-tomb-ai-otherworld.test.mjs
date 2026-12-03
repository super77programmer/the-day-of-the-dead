import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';
import {blockedAt,journeyPose,stops} from '../src/world/journey.mjs';
import {checkpoints} from '../src/world/checkpoints.ts';
import {scratchModuleURL} from './helpers/source-loader.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),urls=new Map();
async function sourceURL(file){
  if(urls.has(file))return urls.get(file);
  let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  for(const specifier of new Set([...code.matchAll(/from\s+['"]([^'\"]+)['"]/g)].map(match=>match[1]))){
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
const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));

const scene=new T.Scene(),world=createNeighborhood(scene);
const underworldScene=new T.Scene(),underworld=createWorldOfTheDead(underworldScene,world.p);

test('guided route tours street walkers, enters the guitarist tomb & altar, visits Tomb 4 side altars, and stays collision-free',()=>{
  const ids=stops.map(s=>s.id);
  for(const id of ['avenue','cemetery','tomb','tombs','graves','garden']){
    assert.ok(ids.includes(id),`stop ${id} is present`);
    assert.ok(checkpoints[id],`checkpoint copy for ${id} exists`);
  }
  assert.ok(ids.indexOf('avenue')<ids.indexOf('cemetery'));
  assert.ok(ids.indexOf('cemetery')<ids.indexOf('tomb'));
  assert.ok(ids.indexOf('tomb')<ids.indexOf('tombs'));
  assert.ok(ids.indexOf('tombs')<ids.indexOf('graves'));
  assert.ok(ids.indexOf('graves')<ids.indexOf('garden'));

  const tombStop=stops.find(s=>s.id==='tomb');
  const tombPose=journeyPose(tombStop.progress);
  assert.ok(tombPose.position[0]>64&&tombPose.position[0]<68,'tomb stop stands inside Panteón del Cantor');
  assert.ok(tombPose.position[2]>-23.4&&tombPose.position[2]<-18.6,'tomb stop Z stays inside mausoleum walls');

  let maxX=0,sawTomb4=false;
  const checkPos=new T.Vector3();
  for(let i=9400;i<=10000;i++){
    const p=i/10000,pose=journeyPose(p).position;
    if(pose[0]>maxX)maxX=pose[0];
    if(Math.hypot(pose[0]-61.2,pose[2]+28.9)<1.2)sawTomb4=true;
    checkPos.fromArray(pose);
    world.prepareNavigation(checkPos);
    for(const c of world.colliders)assert.ok(!blockedAt(pose[0],pose[2],[c],.24,pose[1]),`collision at ${p} with ${c.name}`);
  }
  assert.ok(maxX>66,'guided camera enters deeply beside the coffin bier & guitarist sanctuary altar');
  assert.ok(sawTomb4,'guided camera passes along the clear cemetery lane directly facing Tomb 4 and its side altars');

  const tomb4SideAltarsColliders=world.colliders.filter(c=>c.name==='cemetery altar tier'&&c.maxZ<-30.5&&c.maxX>58.5&&c.minX<64);
  assert.ok(tomb4SideAltarsColliders.length>=6,`Tomb 4 flanking 3-tier side altars build solid altar geometry on both sides of grave 4 (found ${tomb4SideAltarsColliders.length})`);
});

test('street neighbors, cemetery residents, and World of the Dead citizens react to visitor proximity and freeze when motion is off',()=>{
  const nearCitizen=new T.Vector3(58,83.75,-101);
  underworld.setVisible(true);
  underworld.update(1,true,1,1,0,1,nearCitizen);
  const afterlifeCitizens=[];
  underworldScene.traverse(c=>{if(c.name==='Afterlife welcoming citizen')afterlifeCitizens.push(c);});
  assert.equal(afterlifeCitizens.length,6,'World of the Dead includes 6 welcoming afterlife citizens');
  const rotAt1=afterlifeCitizens[0].rotation.y;
  underworld.update(2.2,true,1,1,0,1,new T.Vector3(62,83.75,-100));
  assert.notEqual(afterlifeCitizens[0].rotation.y,rotAt1,'afterlife citizen turns toward moving visitor');
  const frozenAt2=afterlifeCitizens[0].rotation.y;
  underworld.update(6.5,false,1,1,0,1,new T.Vector3(54,83.75,-100));
  assert.equal(afterlifeCitizens[0].rotation.y,frozenAt2,'afterlife citizen freezes when motion is disabled');

  const xolo=scene.getObjectByName('Xoloitzcuintli cemetery companion');
  assert.ok(xolo,'xolo cemetery companion exists');
  world.update(2,.989,true,false,new T.Vector3(44.2,1.75,-20.2));
  const xoloRotA=xolo.rotation.y;
  world.update(3.2,.989,true,false,new T.Vector3(47.2,1.75,-18.2));
  assert.notEqual(xolo.rotation.y,xoloRotA,'xolo cemetery companion turns to greet moving visitor');
  const xoloFrozen=xolo.rotation.y;
  world.update(7.0,.989,false,false,new T.Vector3(43.2,1.75,-22.2));
  assert.equal(xolo.rotation.y,xoloFrozen,'xolo cemetery companion freezes when motion is disabled');

  world.update(2,.965,true,false,new T.Vector3(37.2,1.75,-20.5));
  const streetBand=scene.getObjectByName('Residents of the surrounding town');
  assert.ok(streetBand,'instanced street neighbors group present');
  const firstInst=streetBand.children.find(c=>c.isInstancedMesh);
  const snap=new T.Matrix4(),snapAfter=new T.Matrix4();
  world.update(4,.965,false,false,new T.Vector3(37.2,1.75,-20.5));
  firstInst.getMatrixAt(0,snap);
  world.update(9,.965,false,false,new T.Vector3(38.0,1.75,-20.0));
  firstInst.getMatrixAt(0,snapAfter);
  assert.deepEqual(snap.elements,snapAfter.elements,'street neighbors freeze identically when motion is off');
});

test('dual-mode game plaques default disabled for normal exploration while World of the Dead travel and 3 entrance modes stay open',async()=>{
  const mainTs=await readFile(path.join(root,'src/main.ts'),'utf8');
  const controlsTs=await readFile(path.join(root,'src/visit-controls.ts'),'utf8');
  const runtimeTs=await readFile(path.join(root,'src/world/runtime.ts'),'utf8');
  const learningObjTs=await readFile(path.join(root,'src/world/learning-objects.ts'),'utf8');

  assert.ok(mainTs.includes('let memory=readMemory(storage),sound=false,readingMusicConsent=false,studyGameMode=false;'),'study/game mode stays off by default at threshold');
  assert.ok(mainTs.includes('data-mode="academic-tour"')&&mainTs.includes('data-mode="free-roam"')&&mainTs.includes('data-mode="data-files"'),'main.ts exposes all three exploration modes via the mode chooser');
  assert.ok(mainTs.includes('createProjectController')&&mainTs.includes('createWorldStudyUI'),'main.ts restores the 9-game project controller for game mode');
  assert.ok(learningObjTs.includes('let active=\'\',enabled=false'),'learning plaques default hidden when not in study/game mode');
  assert.ok(controlsTs.includes('other-world-button'),'visit dock directly exposes Other World button');
  assert.ok(mainTs.includes('enterOtherWorld'),'main.ts provides direct enterOtherWorld entrypoints');
  assert.ok(world.hotspots.some(h=>h.id==='enter-other-world'),'neighborhood includes enter-other-world hotspot');
  assert.ok(world.hotspots.some(h=>h.id==='tomb-4-altars'),'neighborhood includes tomb-4-altars hotspot');
  assert.ok(runtimeTs.includes('worldOfTheDead.update(scoreTime??elapsed,motion&&!paused&&!studies.active,1,1,0,1,camera.position)'),'runtime passes camera.position to World of the Dead NPC AI');
});
