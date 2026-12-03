import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';
import {nightPlaces} from '../src/world/night-locations.mjs';
import {blockedAt,resolveWalk} from '../src/world/journey.mjs';
import {scratchModuleURL} from './helpers/source-loader.mjs';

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
  const url=scratchModuleURL(code);urls.set(file,url);return url;
}
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
const scene=new T.Scene(),world=createNeighborhood(scene),architecture=scene.children[0];
const {createTourGuide}=await import(await sourceURL(path.join(root,'src/world/tour-guide.ts')));
const {createPalette}=await import(await sourceURL(path.join(root,'src/world/materials.ts')));
const locations=[[0,1.75,-21],[-4.3,1.75,-21],[-9,1.75,-21],[-14.4,1.75,-15],[-14.4,3.5,-11],[-20,5.05,-12],[28,1.75,-8],[100,10,100]];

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
