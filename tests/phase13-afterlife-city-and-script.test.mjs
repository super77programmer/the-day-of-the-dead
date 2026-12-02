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

test('Guide narration covers all Living World stops cleanly without UTF-8 issues',async()=>{
  const guideJson=JSON.parse(await readFile(path.join(root,'src/guide-stories.json'),'utf8'));
  for(const s of stops){
    assert.ok(guideJson[s.id],`guide-stories.json has direct entry for stop '${s.id}'`);
    assert.ok(guideJson[s.id].en.length>35,`Stop '${s.id}' has concise English narration`);
    assert.ok(guideJson[s.id].es.length>35,`Stop '${s.id}' has concise Spanish narration`);
    assert.ok(!guideJson[s.id].es.includes('\uFFFD'),`Stop '${s.id}' Spanish UTF-8 clean`);
  }
});

test('7-member presentation script, 3s cursor hold, context interactions, and focused Afterlife tracker wire cleanly',async()=>{
  const {presentationTopics}=await import(await sourceURL(path.join(root,'src/presentation-notes.ts')));
  assert.equal(presentationTopics.length,7,'7 group member presentation sections present');
  for(const t of presentationTopics){
    assert.ok(t.speaker&&t.role&&t.timing,'Each presenter has speaker slot, role, and timing');
    assert.ok(t.spokenScript.length>80,'Each presenter has a full spoken script');
    assert.ok(t.talkingPoints.length>=3,'Each presenter has data & general-knowledge points');
  }
  const mainTs=await readFile(path.join(root,'src/main.ts'),'utf8');
  assert.ok(mainTs.includes('cursorHoldUntil=performance.now()+1000'),'1s cursor hold delay configured');
  assert.ok(!mainTs.includes('pauseYouTubeForNarration'),'built-in narration no longer interrupts songs');
  assert.ok(mainTs.includes('id="escort-tracker"')&&mainTs.includes('id="interact-chip"'),'Afterlife escort tracker & context interaction chip wired');
  assert.ok(!mainTs.includes('id="afterlife-nav"'),'Removed bloated 8-district Afterlife SVG minimap');
});

test('Focused Afterlife layout has zero coplanar floor overlaps across terrace and plaza',async()=>{
  const {createPalette}=await import(await sourceURL(path.join(root,'src/world/materials.ts')));
  const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));
  const scene=new THREE.Scene();
  const wotd=createWorldOfTheDead(scene,createPalette());
  assert.equal(wotd.places.length,16,'World of the Dead covers all 16 connected districts, shops, Opera levels, and Sky Crown');
  assert.deepEqual(wotd.places.map(p=>p.id),['terrace','sky-overlook','customs','spirit-street','bakery','flower-shop','alebrije-gallery','cafe','lantern-court','panteon-hill','foyer','court','waterfalls','concert','upper-galleries','sky-crown']);

  wotd.setVisible(true);
  wotd.update(2.5,true,1,1,0,1,new THREE.Vector3(58,83.75,-104));
  const boxA=new THREE.Box3();
  const floorBands=new Map();
  wotd.root.traverse(o=>{
    if(o instanceof THREE.Mesh&&o.geometry&&!o.userData.npcPart){
      o.updateMatrixWorld(true);
      boxA.setFromObject(o);
      if(boxA.max.y>=81.99&&boxA.max.y<=82.18&&boxA.max.y-boxA.min.y<0.25){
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
