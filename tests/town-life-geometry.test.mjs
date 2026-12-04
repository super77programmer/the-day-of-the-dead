import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';
import {journeyPose,blockedAt} from '../src/world/journey.mjs';
import {terrainHeight} from '../src/world/terrain.mjs';
const workspace=fileURLToPath(new URL('../',import.meta.url)),urls=new Map();
async function sourceURL(file){
 if(urls.has(file))return urls.get(file);
 let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 for(const specifier of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match=>match[1]))){
  const resolved=path.resolve(path.dirname(file),specifier);
  const target=specifier.startsWith('.')?(path.extname(resolved)==='.mjs'?pathToFileURL(resolved).href:await sourceURL(path.extname(resolved)?resolved:resolved+'.ts')):import.meta.resolve(specifier);
  code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
 }
 const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');urls.set(file,url);return url;
}
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
const palette=Object.fromEntries(['cream','ochre','rose','teal','blue','terra','wall','stone','floor','dark','wood','woodLight','gold','iron','green','leaf','orange','yellow','pink','purple','paperTeal','white','bread','icing','cloth','wax','flame','window','water'].map(name=>[name,new T.MeshStandardMaterial()]));
const {buildPlazuela}=await import(await sourceURL(path.join(workspace,'src/world/plazuela.ts')));
const {buildCityEnvelope}=await import(await sourceURL(path.join(workspace,'src/world/city-envelope.ts')));
const {buildEverydayStreet}=await import(await sourceURL(path.join(workspace,'src/world/everyday-street.ts')));
const fixed=new T.Group(),dynamic=new T.Group(),quarter=buildPlazuela(fixed,dynamic,palette);
buildCityEnvelope(fixed,palette);buildEverydayStreet(fixed,palette);fixed.updateMatrixWorld(true);
const bounds=object=>new T.Box3().setFromObject(object);
const solids=[];fixed.traverse(o=>{if(o.userData.solid){const b=bounds(o);solids.push({minX:b.min.x,maxX:b.max.x,minY:b.min.y,maxY:b.max.y,minZ:b.min.z,maxZ:b.max.z,name:o.userData.solid});}});

test('the everyday-street view contains a grounded shared preparation table and a performing acoustic duo',()=>{
 const table=fixed.getObjectByName('Street neighbors flower preparation table');
 assert.ok(table,'the car street needs an actual human activity');
 assert.ok(Math.abs(bounds(table).min.y-.02)<.025,'the worktable is grounded');
 assert.ok(dynamic.getObjectByName('Community violinist'));
 assert.ok(dynamic.getObjectByName('Community guitarist'));
 for(const role of ['violinist','guitarist','arranger','ribbon'])assert.ok(Math.abs(bounds(dynamic.getObjectByName('Community '+role)).min.y-.02)<.004,'standing neighbors have soles on the real paving');
 assert.ok(fixed.getObjectByName('Street preparation flower crates'));
});

test('the perimeter is continuous at each side and leaves actual road gates clear',()=>{
 const fence=fixed.getObjectByName('Town perimeter fence');assert.ok(fence);
 const ray=new T.Raycaster();
 const fenceMeshes=[];fence.traverse(o=>{if(o instanceof T.Mesh)fenceMeshes.push(o);assert.ok(!(o instanceof T.Light));});
 for(const z of [-112,51])for(let x=-90.5;x<108;x+=.5){
  if(Math.abs(x+72)<3.5)continue;
  ray.set(new T.Vector3(x,.15,z-2),new T.Vector3(0,0,1));ray.far=4;
  assert.ok(ray.intersectObjects(fenceMeshes,false).length,`perimeter gap at ${x},${z}`);
 }
 for(const x of [-91,108])for(let z=-111.5;z<51;z+=.5){
  if((x===-91&&Math.abs(z-3.5)<3.5)||(x===108&&Math.abs(z+16)<3.5))continue;
  ray.set(new T.Vector3(x-2,.15,z),new T.Vector3(1,0,0));ray.far=4;
  assert.ok(ray.intersectObjects(fenceMeshes,false).length,`perimeter gap at ${x},${z}`);
 }
 const fenceSolids=solids.filter(c=>/perimeter|boundary/.test(c.name));
 for(const [x,z] of [[-91,3.5],[108,-16],[-72,-112],[-72,51]])assert.ok(!blockedAt(x,z,fenceSolids,.7,1.75),`gate is obstructed at ${x},${z}`);
});

test('community additions keep the entire guided route clear and moving errands freeze with motion disabled',()=>{
 const intrusions=[];
 for(let i=0;i<=10000;i++){
  const p=journeyPose(i/10000).position;
  if(p[0]<-23)for(const c of solids)if(blockedAt(p[0],p[2],[c],.24,p[1])&&intrusions.length<6)intrusions.push({position:p,name:c.name});
 }
 assert.deepEqual(intrusions,[]);
 const runner=dynamic.getObjectByName('Community delivery');assert.ok(runner);
 quarter.update(1,true,new T.Vector3(-36,2,-44));const first=runner.position.clone();
 quarter.update(15,true,new T.Vector3(-36,2,-44));assert.ok(runner.position.distanceTo(first)>.5,'delivery neighbors travel between their destinations');
 const snapshot=runner.matrix.clone(),position=runner.position.clone();
 quarter.update(35,false,new T.Vector3(-36,2,-44));assert.deepEqual(runner.position,position);assert.deepEqual(runner.matrix,snapshot);
});

test('town junctions keep a single road surface and retire kerbs from crossing traffic',()=>{
 const road=[],kerbs=[];
 fixed.traverse(o=>{
  if(o.name==='Connected roadway')road.push(bounds(o));
  if(o.name==='Connected kerb')kerbs.push(bounds(o));
 });
 const covers=(b,x,z)=>x>b.min.x+1e-6&&x<b.max.x-1e-6&&z>b.min.z+1e-6&&z<b.max.z-1e-6;
 for(const x of [-2.6,-1.5,0,1.5,2.6])for(const z of [1.6,2.5,3.5,4.5,5.4]){
  assert.equal(road.filter(b=>covers(b,x,z)).length,1,`road seam at ${x},${z}`);
  assert.ok(!kerbs.some(b=>covers(b,x,z)),`kerb crosses the junction at ${x},${z}`);
 }
});

test('hillside houses reach the drawn land at their foundation corners',()=>{
 const skyline=fixed.getObjectByName('Far horizon city skyline');
 const ground=fixed.getObjectByName('Continuous land and surrounding Michoacán-inspired hills');
 const matrix=new T.Matrix4(),corner=new T.Vector3(),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 let checked=0;
 for(const batch of skyline.children.slice(0,3))for(let i=0;i<batch.count;i++){
  batch.getMatrixAt(i,matrix);
  if(new T.Vector3().setFromMatrixScale(matrix).y<5)continue;
  for(const x of [-.5,.5])for(const z of [-.5,.5]){
   corner.set(x,-.5,z).applyMatrix4(matrix).applyMatrix4(batch.matrixWorld);
   ray.set(new T.Vector3(corner.x,150,corner.z),down);
   const hit=ray.intersectObject(ground,false)[0];
   assert.ok(hit&&hit.point.y>=corner.y-.02,`floating foundation at ${corner.toArray()}`);
   checked++;
  }
 }
 assert.equal(checked,960);
});

test('the basin stays level while two surrounding hill ranges produce a varied mountain silhouette',()=>{
 for(let x=-95;x<=110;x+=5)for(let z=-115;z<=55;z+=5)assert.ok(Math.abs(terrainHeight(x,z)+.22)<1e-6,`inhabited basin buckles at ${x},${z}`);
 const heights=Array.from({length:40},(_,i)=>{const a=i*Math.PI/20;return terrainHeight(12+Math.cos(a)*360,-34+Math.sin(a)*360);});
 assert.ok(Math.max(...heights)>65,'distant peaks need real relief');assert.ok(Math.max(...heights)-Math.min(...heights)>30,'the horizon should have ridges and valleys');
});

test('family shoe workshop has grounded fitting furniture, an animated maker and a customer',()=>{
 const shop=fixed.getObjectByName('Family shoe workshop'),stool=fixed.getObjectByName('Shoe fitting stool');
 assert.ok(shop);assert.ok(stool);assert.ok(Math.abs(bounds(stool).min.y)<.02);
 const maker=dynamic.getObjectByName('Community shoemaker'),customer=dynamic.getObjectByName('Community shoe-customer');
 assert.ok(maker);assert.ok(customer);
 for(const person of [maker,customer])assert.ok(Math.abs(bounds(person).min.y-.02)<.004,'shop visitors stand on the paving');
 quarter.update(37,true,new T.Vector3(-48,1.75,-22));const before=maker.children[0].rotation.clone();
 quarter.update(39,true,new T.Vector3(-48,1.75,-22));assert.notDeepEqual(maker.children[0].rotation,before,'maker animates at the bench');
});
