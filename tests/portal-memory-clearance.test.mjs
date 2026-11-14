import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {underworldArrivalFrame,underworldBridgePoint} from '../src/world/celebration-motion.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import {memoryWindowPosition} from '../src/world/memory-window-layout.mjs';

const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
const scene=new T.Scene(),dead=createWorldOfTheDead(scene,createPalette());dead.setVisible(true);scene.updateMatrixWorld(true);
const window=scene.getObjectByName('El Mirador · memories of the Living World');

test('the memory exhibit and its support stay beside the full incoming bridge envelope',()=>{
 const box=new T.Box3().setFromObject(window);
 for(let i=0;i<=100;i++){
  const p=underworldBridgePoint(i/100);
  if(p.z<box.min.z-.5||p.z>box.max.z+.5)continue;
  assert.ok(box.max.x+.3<p.x-2.4,'memory exhibit intrudes into the 4.8 m bridge or its clearance');
 }
 const supportTop=memoryWindowPosition[1];
 assert.ok(Math.abs(box.min.y-(supportTop-.32))<1e-5,'the exhibit has a supporting slab below its plinth');
});

test('the memory exhibit never hides the carried lantern along the approach',()=>{
 const ray=new T.Raycaster(),camera=new T.Vector3(),lantern=new T.Vector3();
 for(let i=0;i<=140;i++){
  const frame=underworldArrivalFrame(9.5+i*.1);camera.fromArray(frame.camera);lantern.fromArray(frame.lantern);
  const distance=camera.distanceTo(lantern);ray.set(camera,lantern.sub(camera).normalize());ray.near=.08;ray.far=distance;
  assert.equal(ray.intersectObject(window,true).length,0,`window hides lantern at ${frame.seconds}s`);
 }
});

test('the overlook pose remains walkable and its activity props follow the relocated exhibit',()=>{
 const place=afterlifePlaces.find(p=>p.id==='overlook'),[x,y,z]=place.position;
 assert.ok(Math.abs(x-58)<=8.5&&z>=-99&&z<=-93.5,'viewpoint leaves the supported walking overlook');
 assert.equal(y,83.75);
 assert.equal(place.look[0],memoryWindowPosition[0]);
 assert.equal(place.look[2],memoryWindowPosition[2]);
 const props=scene.getObjectByName('Memory window · found signs of care');
 assert.deepEqual(props.position.toArray(),memoryWindowPosition);
 assert.ok(new T.Vector3(...place.position).distanceTo(window.position)<4.5,'activity leaves its interaction range');
});

test('the crossing camera and its view stay above the rising deck and inside gate apertures',()=>{
 const meshes=[];dead.root.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)&&!o.material.transparent&&!o.material.alphaTest)meshes.push(o);});
 const boxes=new Map(meshes.map(o=>[o,new T.Box3().setFromObject(o)])),hitPoint=new T.Vector3();
 const ray=new T.Raycaster(),camera=new T.Vector3(),target=new T.Vector3();
 // The approach ends before the terrace colonnade, which is tested with the arrival scene.
 for(let i=0;i<=910;i++){
  const frame=underworldArrivalFrame(9.5+i*.01);camera.fromArray(frame.camera);
  for(const [label,point] of [['lantern',frame.lantern],['view',frame.look]]){
   target.fromArray(point);const distance=camera.distanceTo(target);ray.set(camera,target.sub(camera).normalize());ray.near=.08;ray.far=distance;
   const candidates=meshes.filter(o=>ray.ray.intersectBox(boxes.get(o),hitPoint)&&camera.distanceTo(hitPoint)<=distance);
   assert.equal(ray.intersectObjects(candidates,false).length,0,`${label} obscured at ${frame.seconds.toFixed(2)}s`);
  }
 }
});

test('the revised crossing keeps the lantern framed on desktop and mobile and blends continuously',()=>{
 for(const aspect of [16/9,390/844]){
  const camera=new T.PerspectiveCamera(60,aspect,.08,950);let previous;
  for(let i=950;i<=2800;i++){
   const frame=underworldArrivalFrame(i*.01);camera.fov=55+5*frame.worldReveal;camera.position.fromArray(frame.camera);camera.lookAt(...frame.look);camera.updateMatrixWorld();camera.updateProjectionMatrix();
   const lantern=new T.Vector3(...frame.lantern).project(camera);
   assert.ok(Math.abs(lantern.x)<.85&&Math.abs(lantern.y)<.85&&lantern.z<1,`lantern outside frame at ${frame.seconds}s, aspect ${aspect}`);
   if(previous){assert.ok(camera.position.distanceTo(new T.Vector3(...previous.camera))<.2,'camera position jumps');assert.ok(new T.Vector3(...frame.look).distanceTo(new T.Vector3(...previous.look))<.5,'look target jumps');}
   previous=frame;
  }
 }
});
