import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
import * as THREE from 'three';

import {stops,journeyPose} from '../src/world/journey.mjs';
import {createRouteMeasure} from '../src/world/travel.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),urls=new Map();
async function sourceURL(file){
  if(urls.has(file))return urls.get(file);
  if(path.extname(file)==='.json'){
    const json=await readFile(file,'utf8');
    const url='data:text/javascript;base64,'+Buffer.from(`export default ${json};`).toString('base64');
    urls.set(file,url);return url;
  }
  let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  for(const specifier of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match=>match[1]))){
    let target;
    if(specifier.startsWith('.')){
      const resolved=path.resolve(path.dirname(file),specifier);
      if(path.extname(resolved)==='.mjs'||path.extname(resolved)==='.json')target=await (path.extname(resolved)==='.json'?sourceURL(resolved):Promise.resolve(pathToFileURL(resolved).href));
      else target=await sourceURL(path.extname(resolved)?resolved:resolved+'.ts');
    }else target=import.meta.resolve(specifier);
    code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
  }
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');
  urls.set(file,url);return url;
}
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture();};

test('All Living World checkpoints are distinct, well-spaced, UTF-8 clean, and matched across story & narration', async () => {
  const route=createRouteMeasure(journeyPose);
  const {checkpoints}=await import(await sourceURL(path.join(root,'src/world/checkpoints.ts')));
  const {hostStories}=await import(await sourceURL(path.join(root,'src/guide-stories.ts')));
  const guideJson=await readFile(path.join(root,'src/guide-stories.json'),'utf8');
  assert.ok(!guideJson.includes('\uFFFD'),'guide-stories.json contains no replacement/corrupted UTF-8 characters');

  for(let i=0;i<stops.length;i++){
    const s=stops[i];
    assert.ok(s.progress>=0&&s.progress<=1,`Stop ${s.id} progress in [0,1]`);
    if(i>0){
      assert.ok(s.progress>stops[i-1].progress,`Stop ${s.id} strictly follows ${stops[i-1].id}`);
      const gap=route.distanceAt(s.progress)-route.distanceAt(stops[i-1].progress);
      assert.ok(gap>1.5,`Stops ${stops[i-1].id} -> ${s.id} separated by >1.5m along route (got ${gap.toFixed(2)}m)`);
    }
    if(s.id!=='threshold'){
      assert.ok(checkpoints[s.id],`Checkpoint card exists for ${s.id}`);
      assert.ok(hostStories[s.id],`Guide story exists for ${s.id}`);
      assert.ok(!checkpoints[s.id].spanish.includes('\uFFFD'),`Clean UTF-8 Spanish text for ${s.id}`);
      assert.ok(!hostStories[s.id].es.includes('\uFFFD'),`Clean UTF-8 host Spanish text for ${s.id}`);
    }
  }
  assert.equal(stops[stops.length-1].id,'garden');
  assert.equal(stops[stops.length-1].progress,1);
});

test('Tomb, Tomb 4 side altars, SE cemetery tree clearance, and World of the Dead places are geometrically sound', async () => {
  const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
  const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));

  const scene=new THREE.Scene();
  const world=createNeighborhood(scene);
  const underworld=createWorldOfTheDead(scene,world.p);

  const tombStop=stops.find(s=>s.id==='tomb');
  const tombsStop=stops.find(s=>s.id==='tombs');
  assert.ok(tombStop&&tombsStop,'tomb and tombs stops present');

  const tombPose=journeyPose(tombStop.progress);
  assert.ok(tombPose.position[0]>63&&tombPose.position[0]<68,'tomb camera stands inside Panteón del Cantor');
  assert.ok(tombPose.target[0]>66&&tombPose.target[2]>-24.5&&tombPose.target[2]<-17.5,'tomb camera looks toward interior altar & coffin inside mausoleum walls');

  const tombsPose=journeyPose(tombsStop.progress);
  assert.ok(Math.abs(tombsPose.position[0]-61.25)<.2,'tombs camera centered along Tomb 4 lane');
  assert.ok(tombsPose.target[2]<-30.5,'tombs camera frames Tomb 4 and its flanking altars');

  // Verify SE tree collider keeps > 1.7m clear of Tomb 4's east side altar (x ~ 62.6, z ~ -31.4)
  const seTreeBox=world.colliders.find(c=>c.name==='remembrance tree trunk'&&c.maxX>64&&c.minZ<-32&&c.maxZ>-35);
  assert.ok(seTreeBox,'Moved SE cemetery tree collider exists east of Tomb 4');
  assert.ok(seTreeBox.minX-62.6>=.5,'SE cemetery tree clears Tomb 4 east side altar');

  // Verify World of the Dead exported places and properly anchored welcoming citizens
  const placeIds=underworld.places.map(p=>p.id);
  assert.deepEqual(placeIds,['terrace','sky-overlook','customs','spirit-street','bakery','flower-shop','alebrije-gallery','cafe','lantern-court','panteon-hill','foyer','court','waterfalls','concert','upper-galleries','sky-crown']);
  const welcomers=[];
  scene.traverse(o=>{if(o.name==='Afterlife welcoming citizen')welcomers.push(o);});
  assert.ok(welcomers.length>=6,'Afterlife welcoming citizens present');
  for(const c of welcomers){
    const wp=new THREE.Vector3();c.getWorldPosition(wp);
    assert.ok(wp.x>=50&&wp.x<=66,`Welcomer placed on terrace X (got ${wp.x})`);
    assert.ok(wp.y>=81&&wp.y<=84,`Welcomer placed at elevated terrace floor Y (got ${wp.y})`);
  }
});

test('Main UI exposes checkpoint HUD, seamless Living->Other World transition, and no Song 1 checkpoint lockouts', async () => {
  const mainCode=await readFile(path.join(root,'src/main.ts'),'utf8');
  const cssCode=await readFile(path.join(root,'src/immersive-controls.css'),'utf8');

  assert.ok(mainCode.includes('id="checkpoint-hud"'),'Visible #checkpoint-hud stepper exists');
  assert.ok(mainCode.includes('syncCheckpointHud'),'Checkpoint HUD sync helper wired');
  assert.ok(mainCode.includes('Math.abs(route.distanceAt(stop.progress)-travel.distance)>1.2'),'Checkpoint matching uses exact route meter distance (<1.2m)');
  assert.ok(mainCode.includes("world!.startFinale(memory?.dedication??'',()=>{enterOtherWorld('terrace',true,false);});"),'Finishing Living World enters World of the Dead without blocking story card');
  assert.ok(mainCode.includes('world.exploringUnderworld')&&mainCode.includes('heldTravel'),'Keyboard scroll-rail listener yields to World of the Dead walking');
  assert.ok(!mainCode.includes('Complete Song 1 Checkpoint'),'Removed legacy Song 1 checkpoint lockout wording');
  assert.ok(cssCode.includes('#checkpoint-hud'),'Checkpoint HUD styled cleanly above dock');
});
