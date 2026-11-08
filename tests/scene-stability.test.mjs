import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';
import {nightPlaces} from '../src/world/night-locations.mjs';
import {blockedAt,resolveWalk} from '../src/world/journey.mjs';
import {journeyPose} from '../src/world/journey.mjs';
import {paradeWalkers,marigoldRoute,marigoldWidth} from '../src/world/marigold-path.mjs';
import {sampleStreetWalker} from '../src/world/street-neighbor-motion.mjs';
import {stops} from '../src/world/journey.mjs';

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
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
const scene=new T.Scene(),world=createNeighborhood(scene),architecture=scene.children[0];
const {createTourGuide}=await import(await sourceURL(path.join(root,'src/world/tour-guide.ts')));
const {createPalette}=await import(await sourceURL(path.join(root,'src/world/materials.ts')));
const locations=[[0,1.75,-21],[-4.3,1.75,-21],[-9,1.75,-21],[-14.4,1.75,-15],[-14.4,3.5,-11],[-20,5.05,-12],[28,1.75,-8],[100,10,100]];

test('world-only mode hides questions and disables both proximity and invisible plaque clicks',async()=>{
 const {createLearningObjects}=await import(await sourceURL(path.join(root,'src/world/learning-objects.ts')));
 globalThis.window={addEventListener(){},removeEventListener(){}};
 const handlers=new Map(),canvas={addEventListener:(name,fn)=>handlers.set(name,fn),removeEventListener(){},getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})};
 const local=new T.Scene(),host={dataset:{},clientWidth:1280,clientHeight:720};let requests=0;
 const learning=createLearningObjects(local,host,canvas,{activityAnswer(){},request(){requests++;},change(){},piece(){},answer(){return 'inactive';}});
 const at=journeyPose(stops.find(s=>s.id==='home').progress),camera=new T.PerspectiveCamera(58,1280/720,.045,950);camera.position.fromArray(at.position);
 const collection=local.getObjectByName('Town learning collection');assert.equal(collection.visible,false);assert.equal(learning.nearby(camera),null);
 learning.setQuestionsEnabled(true);learning.update(camera,0);local.updateMatrixWorld(true);
 const board=collection.children.find(object=>object.name==='The story room');const face=board.children[0];camera.lookAt(face.getWorldPosition(new T.Vector3()));camera.updateMatrixWorld(true);
 const click=()=>{handlers.get('pointerdown')({clientX:640,clientY:360});handlers.get('pointerup')({clientX:640,clientY:360});};
 assert.equal(learning.nearby(camera).id,'story');click();assert.equal(requests,1);
 learning.setQuestionsEnabled(false);assert.equal(collection.visible,false);assert.equal(learning.nearby(camera),null);click();assert.equal(requests,1,'invisible plaques never open questions in world-only mode');
 learning.dispose();
});

test('the new garden-district tour clears real houses, fences, trees and furnishings',()=>{
 const collisions=[];
 for(let i=8120;i<=10000;i++){
  const position=journeyPose(i/10000).position;
  for(const c of world.colliders)if(blockedAt(position[0],position[2],[c],.24,position[1])&&!collisions.some(hit=>hit.name===c.name)&&collisions.length<8)collisions.push({progress:i/10000,name:c.name,position});
 }
 assert.deepEqual(collisions,[]);
});

test('the enlarged parade stays on paving, outside furniture and the guided camera route',()=>{
  assert.equal(paradeWalkers.length,60);
  const intrusions=[];
  for(const walker of paradeWalkers)for(let time=0;time<walker.period;time+=.25){
    const at=sampleStreetWalker(walker,time);
    for(const collider of world.colliders)if(blockedAt(at.x,at.z,[collider],.30,1.2)&&!intrusions.some(hit=>hit.id===walker.id&&hit.name===collider.name))intrusions.push({id:walker.id,name:collider.name,x:at.x,z:at.z});
  }
  assert.deepEqual(intrusions,[]);
  const nearRoute=[];
  for(let i=215;i<=1000;i++){
    const camera=journeyPose(i/1000).position;
    if(camera[1]>2.1)continue;
    for(const walker of paradeWalkers){
      const dx=Math.max(0,Math.abs(camera[0]-walker.x)-(walker.axis==='x'?walker.reach:0));
      const dz=Math.max(0,Math.abs(camera[2]-walker.z)-(walker.axis==='z'?walker.reach:0));
      if(Math.hypot(dx,dz)<.55&&nearRoute.length<10)nearRoute.push({id:walker.id,progress:i/1000});
    }
  }
  assert.deepEqual(nearRoute,[]);
});

test('the mystical path stays on the ground, leads to the skull and freezes without motion',()=>{
  const root=scene.getObjectByName('Ground light path to the skull');assert.ok(root);
  assert.equal(root.children.length,3,'one ribbon, one bounded particle draw and one instanced petal carpet');
  assert.ok(marigoldRoute[0][2]>7.9,'light reaches beneath the arriving visitor');
  assert.ok(marigoldRoute.every(p=>p[1]===.065&&p[2]>.4));
  assert.equal(marigoldRoute.at(-1)[0],0);assert.ok(marigoldRoute.at(-1)[2]<.7);
  assert.ok(marigoldWidth(1)>1,'light forms a ground path rather than an eye ribbon');
  const ribbon=root.children[0],time=ribbon.material.uniforms.time;
  world.update(12,.1,true,false,new T.Vector3(0,2.65,7.9));
  const frozen=time.value;
  world.update(22,.1,false,false,new T.Vector3(0,2.65,7.9));assert.equal(time.value,frozen);
  root.traverse(object=>assert.ok(!(object instanceof T.Light),'the effect adds no real lights'));
  const position=ribbon.geometry.getAttribute('position');
  for(let i=0;i<position.count;i++){for(let k=0;k<3;k++)assert.ok(Number.isFinite(position.array[i*3+k]));assert.ok(position.getY(i)<.08,'light never rises into the skull eye');}
});

test('evening interiors have clear spawns and physically connected open doorways',()=>{
 for(const place of nightPlaces)assert.ok(!blockedAt(place.position[0],place.position[2],world.colliders,.24,place.position[1]),place.id+' spawn intersects furniture');
 for(const [a,b] of [[[-46,1.75,-18],[-46,1.75,28]],[[-46,1.75,11],[-58,1.75,11]],[[-46,1.75,11],[-34,1.75,11]]]){
  let at=a;for(let i=1;i<=600;i++){const target=a.map((v,j)=>v+(b[j]-v)*i/600);at=resolveWalk(target,at,world.colliders);}
  assert.ok(Math.hypot(at[0]-b[0],at[2]-b[2])<.15,'Blocked doorway: '+JSON.stringify({a,b,at}));
 }
});

test('entrances and stairs never hide whole architecture batches',context=>{
  for(const location of locations){
    world.update(20,.6,false,false,new T.Vector3(...location));
    assert.ok(architecture.children.every(object=>object.visible),`architecture disappears at ${location}: ${architecture.children.filter(object=>!object.visible).slice(0,5).map(object=>object.name).join(', ')}`);
  }
  assert.ok(architecture.children.length<3000,'material batching keeps static draw calls bounded');
  context.diagnostic(`${architecture.children.length} bounded material/instance batches retain native frustum culling.`);
  assert.ok(architecture.children.every(object=>object.frustumCulled),'Three.js still culls bounded static geometry outside the camera');
});

test('households and residents remain present across former distance and storey boundaries',()=>{
  const names=['Family at dinner','Children playing upstairs','Neighbors welcoming the procession','Family square residents','Community quarter neighbors','Cemetery families','Lantern Quarter residents','The opening home doors','Residents of the surrounding town'];
  const residents=names.map(name=>{const object=scene.getObjectByName(name);assert.ok(object,`missing ${name}`);return object;});
  scene.traverse(object=>{if(/^(Educational host:|Home preparations|Old street preparations|Street preparations)/.test(object.name))residents.push(object);});
  for(const location of locations){
    world.update(25,.6,false,false,new T.Vector3(...location));
    for(const object of residents){let current=object;while(current!==scene){assert.ok(current.visible,`${object.name} disappears at ${location}`);current=current.parent;}}
  }
});

test('home and market walking floors each own a single exposed surface',()=>{
  scene.updateMatrixWorld(true);
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
  for(const [x,z] of [[-8.6,-20.5],[-12.8,-11.7],[-16.1,-15.2],[-21.8,-13],[30.2,-39.2],[30.2,-36.7]]){
    ray.set(new T.Vector3(x,.16,z),down);
    const heights=ray.intersectObjects(architecture.children,false).map(hit=>hit.point.y).filter(y=>y>-.05&&y<.12);
    const surfaces=new Set(heights.map(y=>Math.round(y*100000)));
    assert.equal(surfaces.size,1,`overlapping floor tops at ${x},${z}: ${[...surfaces].map(y=>y/100000)}`);
  }
});
test('the welcoming guide never teleports into the house or appears at a distance boundary',()=>{
 const guideScene=new T.Scene(),guide=createTourGuide(guideScene,createPalette(),[...world.colliders]);guide.setEnabled(true);
 guide.update(0,false,'street',new T.Vector3(0,1.75,-9.5));const resident=guideScene.getObjectByName('Your neighborhood guide');assert.ok(resident.visible);const origin=resident.position.clone();
 for(const id of ['home','family','playroom','overlook','cemetery','street']){guide.update(20,true,id,new T.Vector3(-13.65,5.05,-14.7));assert.deepEqual(resident.position.toArray(),origin.toArray());assert.ok(resident.visible);}
 guide.setEnabled(false);assert.equal(resident.visible,false);
});
