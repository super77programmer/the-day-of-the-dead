import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
import * as THREE from 'three';

import {stops} from '../src/world/journey.mjs';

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

test('Guide narration covers all 27 Living World stops + Afterlife shops cleanly without UTF-8 issues',async()=>{
  const guideJson=JSON.parse(await readFile(path.join(root,'src/guide-stories.json'),'utf8'));
  for(const s of stops){
    assert.ok(guideJson[s.id],`guide-stories.json has direct entry for stop '${s.id}'`);
    assert.ok(guideJson[s.id].en.length>40,`Stop '${s.id}' has full English narration`);
    assert.ok(guideJson[s.id].es.length>40,`Stop '${s.id}' has full Spanish narration`);
    assert.ok(!guideJson[s.id].es.includes('\uFFFD'),`Stop '${s.id}' Spanish UTF-8 clean`);
  }
  assert.ok(guideJson['afterlife-shops'],'Afterlife Calle de los Espíritus guide story included');
});

test('7-member presentation script, 1.2s cursor hold, context interactions, and Afterlife minimap/shops wire cleanly',async()=>{
  const {presentationTopics}=await import(await sourceURL(path.join(root,'src/presentation-notes.ts')));
  assert.equal(presentationTopics.length,7,'7 group member presentation sections present');
  for(const t of presentationTopics){
    assert.ok(t.speaker&&t.role&&t.timing,'Each presenter has speaker slot, role, and timing');
    assert.ok(t.spokenScript.length>80,'Each presenter has a full spoken script');
    assert.ok(t.talkingPoints.length>=3,'Each presenter has data & general-knowledge points');
  }
  const mainTs=await readFile(path.join(root,'src/main.ts'),'utf8');
  assert.ok(mainTs.includes('cursorHoldUntil=performance.now()+1200'),'1.2s cursor hold delay configured');
  assert.ok(mainTs.includes('id="afterlife-nav"')&&mainTs.includes('id="interact-chip"'),'Afterlife minimap & context interaction chip wired');
  assert.ok(mainTs.includes("shops:'Calle de los Espíritus"),'Shops quick-jump destination configured');
});

test('Afterlife shops boulevard has zero coplanar floor overlaps and updates sky-tram smoothly',async()=>{
  const {createPalette}=await import(await sourceURL(path.join(root,'src/world/materials.ts')));
  const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));
  const scene=new THREE.Scene();
  const wotd=createWorldOfTheDead(scene,createPalette());
  assert.equal(wotd.expandedPlaces.length,7,'Preserves 7 expandedPlaces contract');
  assert.equal(wotd.cityPlaces.length,8,'Exposes 8 cityPlaces including Calle de los Espíritus shops');
  assert.ok(wotd.cityPlaces.some(p=>p.id==='shops'),'cityPlaces contains shops waypoint');

  wotd.setVisible(true);
  wotd.update(2.5,true,1,1,0,1,new THREE.Vector3(58,150,-158));
  const skyTram=wotd.root.getObjectByName('Monorriel de las Ánimas Sky-Tram');
  assert.ok(skyTram,'Elevated Sky-Tram mesh group built');
  const boxA=new THREE.Box3();
  const floorBands=new Map();
  wotd.root.traverse(o=>{
    if(o instanceof THREE.Mesh&&o.geometry){
      o.updateMatrixWorld(true);
      boxA.setFromObject(o);
      if(boxA.max.y>=147.99&&boxA.max.y<=148.18&&boxA.max.y-boxA.min.y<0.25){
        const k=boxA.max.y.toFixed(4);
        if(!floorBands.has(k))floorBands.set(k,[]);
        floorBands.get(k).push(boxA.clone());
      }
    }
  });
  let coplanarCount=0;
  for(const list of floorBands.values()){
    for(let i=0;i<list.length;i++){
      for(let j=i+1;j<list.length;j++){
        const a=list[i],b=list[j];
        const ix=Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x);
        const iz=Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z);
        if(ix>.02&&iz>.02)coplanarCount++;
      }
    }
  }
  assert.equal(coplanarCount,0,`Zero coplanar Afterlife floor overlaps (got ${coplanarCount})`);
});
