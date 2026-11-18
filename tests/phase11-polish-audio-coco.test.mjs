import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';
import {streetWalkers,sampleStreetWalker} from '../src/world/street-neighbor-motion.mjs';
import {eveningWalkers} from '../src/world/evening-walkers.mjs';
import {cityMusicMix,MUSIC_STAGES} from '../src/city-audio-model.mjs';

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
      const resolved=path.resolve(path.dirname(file),specifier),ext=path.extname(resolved);
      if(ext==='.mjs'||ext==='.json')target=ext==='.json'?await sourceURL(resolved):pathToFileURL(resolved).href;
      else target=await sourceURL(ext?resolved:resolved+'.ts');
    }else target=import.meta.resolve(specifier);
    code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
  }
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');
  urls.set(file,url);return url;
}
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

test('Zero collisions across all NPCs, SpatialLettering signs, and walking routes against static solids',async()=>{
  const {createPalette}=await import(await sourceURL(path.join(root,'src/world/materials.ts')));
  const {buildCityEnvelope}=await import(await sourceURL(path.join(root,'src/world/city-envelope.ts')));
  const {buildEntranceHome}=await import(await sourceURL(path.join(root,'src/world/entrance-home.ts')));
  const {buildFamilyHome}=await import(await sourceURL(path.join(root,'src/world/family-home.ts')));
  const {buildUpperHome}=await import(await sourceURL(path.join(root,'src/world/upper-home.ts')));
  const {buildCelebration}=await import(await sourceURL(path.join(root,'src/world/celebration.ts')));
  const {buildPlazuela}=await import(await sourceURL(path.join(root,'src/world/plazuela.ts')));
  const {buildEverydayStreet}=await import(await sourceURL(path.join(root,'src/world/everyday-street.ts')));
  const {buildLanternQuarter}=await import(await sourceURL(path.join(root,'src/world/lantern-quarter.ts')));
  const {buildCityOfRemembrance}=await import(await sourceURL(path.join(root,'src/world/city-of-remembrance.ts')));
  const {buildEveningArchitecture,buildEveningResidents}=await import(await sourceURL(path.join(root,'src/world/evening-world.ts')));
  const {createLettering}=await import(await sourceURL(path.join(root,'src/world/lettering.ts')));

  const p=createPalette();
  const staticRoot=new T.Group(),dynamic=new T.Group();
  buildCityEnvelope(staticRoot,p);
  buildEntranceHome(staticRoot,p);
  buildFamilyHome(staticRoot,dynamic,p);
  buildUpperHome(staticRoot,dynamic,p);
  buildCelebration(staticRoot,dynamic,p);
  buildPlazuela(staticRoot,dynamic,p);
  buildEverydayStreet(staticRoot,p);
  buildLanternQuarter(staticRoot,dynamic,p);
  const city=buildCityOfRemembrance(staticRoot,dynamic,p);
  buildEveningArchitecture(staticRoot,p);
  buildEveningResidents(dynamic,p,city.resident);
  const lScene=new T.Scene();createLettering(lScene);
  staticRoot.updateMatrixWorld(true);dynamic.updateMatrixWorld(true);lScene.updateMatrixWorld(true);

  const solids=[];
  staticRoot.traverse(o=>{if(o.userData.solid)solids.push({name:o.userData.solid,b:new T.Box3().setFromObject(o)});});
  const npcs=[];
  dynamic.traverse(o=>{
    if(/^(Community|Neighbor|Family|Seated|Relative|Quietly|Neighborhood|Market|Lantern market|Afterlife|Plaza|Living town|Everyday|Visiting family member|Living visitor|Kneeling mourner)/.test(o.name)){
      if(o.children.length>0&&!['Family at dinner','Community quarter neighbors','Family square residents','Families keeping an evening vigil','Avenue neighbors','Cemetery families','Memorial pavilion family','Lantern Quarter residents'].includes(o.name))
        npcs.push({name:o.name,b:new T.Box3().setFromObject(o)});
    }
  });
  for(const n of npcs){
    const hits=solids.filter(s=>n.b.max.x>s.b.min.x+.02&&n.b.min.x<s.b.max.x-.02&&n.b.max.y>s.b.min.y+.08&&n.b.min.y<s.b.max.y-.04&&n.b.max.z>s.b.min.z+.02&&n.b.min.z<s.b.max.z-.02)
      .filter(s=>!/chair|bench|sofa|footrest|ladder|table|counter|pew/.test(s.name));
    assert.deepEqual(hits.map(h=>h.name),[],`NPC "${n.name}" intersects static solids`);
  }
  for(const lg of lScene.children){
    const b=new T.Box3().setFromObject(lg);
    const hits=solids.filter(s=>b.max.x>s.b.min.x+.01&&b.min.x<s.b.max.x-.01&&b.max.y>s.b.min.y+.01&&b.min.y<s.b.max.y-.01&&b.max.z>s.b.min.z+.01&&b.min.z<s.b.max.z-.01);
    assert.deepEqual(hits.map(h=>h.name),[],`Lettering "${lg.name}" intersects static solids`);
  }
  for(const [label,list] of [['streetWalkers',streetWalkers],['eveningWalkers',eveningWalkers]]){
    for(const w of list)for(let t=0;t<w.period;t+=.5){
      const pose=sampleStreetWalker(w,t);
      const wb={minX:pose.x-.24,maxX:pose.x+.24,minY:.08,maxY:w.height,minZ:pose.z-.24,maxZ:pose.z+.24};
      const hits=solids.filter(s=>wb.maxX>s.b.min.x+.02&&wb.minX<s.b.max.x-.02&&wb.maxY>s.b.min.y+.02&&wb.minY<s.b.max.y-.02&&wb.maxZ>s.b.min.z+.02&&wb.minZ<s.b.max.z-.02);
      assert.deepEqual(hits.map(h=>h.name),[],`${label} "${w.id}" hits static solids at ${pose.x.toFixed(2)},${pose.z.toFixed(2)}`);
    }
  }
});

test('Mexican villa craft, flickering town candles, animated evening vigil residents, and Coco World of the Dead animate and freeze cleanly',async()=>{
  const {createDomesticSurfaces}=await import(await sourceURL(path.join(root,'src/world/domestic-surfaces.ts')));
  const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
  const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));

  const scene=new T.Scene(),world=createNeighborhood(scene);
  const domestic=createDomesticSurfaces(world.p);
  assert.ok(domestic.talavera&&domestic.talavera.map,'Shared Talavera procedural surface created');

  // Verify ALL town candles/lanterns flicker via InstancedMesh batches when motion=true and freeze when motion=false.
  const flameInstanced=[];
  scene.traverse(o=>{if(o instanceof T.InstancedMesh&&o.name.startsWith('Town flickering candle and lantern flames'))flameInstanced.push(o);});
  assert.ok(flameInstanced.length>=1,'Static candles & lanterns extracted into animated instanced flicker batches');
  const m0=new T.Matrix4(),m1=new T.Matrix4(),m2=new T.Matrix4();
  const camPlaza=new T.Vector3(0,1.75,-38);
  world.update(1.0,.9,true,false,camPlaza);
  flameInstanced[0].getMatrixAt(0,m0);
  world.update(1.75,.9,true,false,camPlaza);
  flameInstanced[0].getMatrixAt(0,m1);
  assert.notDeepEqual(m0.elements,m1.elements,'Town candles & lanterns flicker actively when motion is enabled');
  world.update(8.0,.9,false,false,camPlaza);
  flameInstanced[0].getMatrixAt(0,m2);
  assert.deepEqual(m1.elements,m2.elements,'Town flames freeze cleanly when motion is off');

  // Verify evening vigil residents animate dynamically and freeze cleanly.
  const vigilGroup=scene.getObjectByName('Families keeping an evening vigil');
  assert.ok(vigilGroup,'Evening residents placed in dynamic group');
  const sampleVisitor=vigilGroup.children.find(c=>c.name==='Visiting family member');
  assert.ok(sampleVisitor);
  const cathedralCam=new T.Vector3(-48.5,1.75,20.5);
  world.update(2.0,.8,true,false,cathedralCam);
  const headA=sampleVisitor.children[0].children.find(c=>c.position.y>1.4).rotation.y;
  world.update(3.4,.8,true,false,new T.Vector3(-44.0,1.75,20.5));
  const headB=sampleVisitor.children[0].children.find(c=>c.position.y>1.4).rotation.y;
  assert.notEqual(headA,headB,'Evening residents turn/breathe dynamically when motion is true');
  world.update(9.0,.8,false,false,new T.Vector3(-50,1.75,25));
  const headC=sampleVisitor.children[0].children.find(c=>c.position.y>1.4).rotation.y;
  assert.equal(headB,headC,'Evening residents freeze cleanly when motion is off');

  // Verify focused Coco-inspired World of the Dead Arrival Terrace & Grand Opera.
  const uScene=new T.Scene(),underworld=createWorldOfTheDead(uScene,world.p);
  assert.ok(underworld.root.getObjectByName('World of the Dead Arrival Terrace'),'World of the Dead Arrival Terrace built');
  assert.ok(underworld.root.getObjectByName('Grand Afterlife Plaza'),'Grand Afterlife Plaza built');
  assert.ok(underworld.root.getObjectByName('Teatro de los Recuerdos · indoor opera house'),'Grand Opera built');
  underworld.setVisible(true);
  underworld.update(1,true,1,1,0,1,new T.Vector3(58,83.75,-104));
  underworld.dispose();
});

test('Audio has zero unsolicited click auto-start hijack and aligns proximity mix with all 5 real stages',async()=>{
  const mainTs=await readFile(path.join(root,'src/main.ts'),'utf8');
  assert.ok(!mainTs.includes("cityAudio.selectTrack('moonlit-bells')"),'Removed unsolicited click capture listener auto-starting moonlit-bells');
  assert.ok(!mainTs.includes("$('#enter-guided').onclick=()=>{setGuide(true);if(!sound)toggleSound();"),'Entering guided journey does not force-enable music without consent');
  assert.ok(mainTs.includes('recommendedTrackForWorld'),'Dynamic sound tracks align contextually with districts and concerts');
  assert.equal(MUSIC_STAGES.length,5,'Audio anchors to all 5 live stages across Living Town & World of the Dead');
  assert.ok(cityMusicMix({position:[0,1.75,-5]}).gain<.04,'Entrance does not surge louder before reaching stages');
});
