import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=()=>new T.Texture();
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));

test('portal additive layers stay restrained throughout the reveal, including out-of-range pulse inputs',()=>{
 const world=createWorldOfTheDead(new T.Scene(),createPalette());world.setVisible(true);
 try{
  const materials=new Map();world.root.traverse(object=>{if(object.isMesh&&!Array.isArray(object.material)&&object.material.name)materials.set(object.material.name,object.material);});
  const shimmer=materials.get('Crossing portal shimmer'),aura=materials.get('Crossing portal aura');assert.ok(shimmer&&aura);
  for(const pulse of [-1,0,.5,1,3]){
   world.update(0,false,1,1,pulse,1,new T.Vector3(58,83.75,-99.6),0);
   assert.ok(shimmer.opacity>=0&&shimmer.opacity<=.18+1e-9);
   assert.ok(aura.opacity>=0&&aura.opacity<=.13+1e-9);
  }
  const backlight=world.root.getObjectByName('Crossing portal backlight'),motes=world.root.getObjectByName('Crossing portal motes');
  assert.ok(backlight.material.opacity<=.24);assert.ok(backlight.scale.x<=6.6);
  assert.ok(motes.material.size<=.3&&motes.material.opacity<=.7);
 }finally{world.dispose();}
});

test('the arrival petal path has a matte backing and the seated companion rests instead of continuously swaying',()=>{
 const p=createPalette(),world=createWorldOfTheDead(new T.Scene(),p);world.setVisible(true);
 try{
  world.update(0,false,1,1,0,1,new T.Vector3(58,83.75,-99.6),0);world.root.updateMatrixWorld(true);
  const wood=[];world.root.traverse(o=>{if(o.isMesh&&o.material===p.wood)wood.push(o);});
  const ray=new T.Raycaster(new T.Vector3(58,83,-106.6),new T.Vector3(0,-1,0),0,2);
  const hit=ray.intersectObjects(wood,false)[0];assert.ok(hit,'the arrival path keeps its supported backing');assert.ok(Math.abs(hit.point.y-82.095)<.005);
  assert.equal(p.wood.emissive.getHex(),0,'a broad emissive slab must not compete with the lantern');
  world.setEscortProgress(1);world.update(2,true,1,1,0,1,new T.Vector3(58,84.25,-188),1);
  const companion=world.root.getObjectByName('Remembered loved one receiving the lantern'),torso=companion.children[0];
  assert.equal(torso.rotation.z,0);
  world.update(120,true,1,1,0,1,new T.Vector3(58,84.25,-188),1);assert.equal(torso.rotation.z,0);
 }finally{world.dispose();}
});

test('walking blocks the real opera front wall and leaves its entrance open',async()=>{
 const {resolveAfterlifeWalk}=await import('../src/world/afterlife-walk.mjs');
 const world=createWorldOfTheDead(new T.Scene(),createPalette());
 try{
  const doorway=resolveAfterlifeWalk([58,83.75,-111.6],0,-4,world,[]);
  assert.ok(doorway[2]<-115,'the promenade leads into the actual door');
  // Start inside the foyer. Try to exit through the solid facade beside the doorway.
  const wall=resolveAfterlifeWalk([55.25,83.75,-116],0,4,world,[]);
  assert.ok(wall[2]<=-115.09,'one long frame cannot cross the front wall');
  const resident=resolveAfterlifeWalk([58,83.75,-108],0,-4,world,[{x:58,y:82,z:-110,radius:.42}]);
  assert.ok(resident[2]>=-109.31,'a resident blocks the player without pushing the camera away');
  const differentFloor=resolveAfterlifeWalk([58,83.75,-108],0,-4,world,[{x:58,y:89,z:-110,radius:.42}]);
  assert.ok(differentFloor[2]<-111.9,'another floor does not block the walk');
  for(const place of world.places){
   const movements=[[.36,0],[-.36,0],[0,.36],[0,-.36],[.25,.25],[-.25,-.25]];
   assert.ok(movements.some(([dx,dz])=>{
    const point=resolveAfterlifeWalk(place.position,dx,dz,world,[]);
    return Math.hypot(point[0]-place.position[0],point[2]-place.position[2])>.1;
   }),`${place.id} permits movement from its authored arrival`);
  }
  const topFlight=resolveAfterlifeWalk([58,121.60,-162.37],0,6.5,world,[]);
  assert.ok(topFlight[1]>123.9,'the sixth flight passes through a real opening in the partition');
  const [x,eye,z]=world.places.find(place=>place.id==='sky-crown').position;
  const rim=resolveAfterlifeWalk([x,eye,z],-50,0,world,[]);
  assert.ok(Math.abs(rim[1]-eye)<.3 && rim[0]>x-50,'the belvedere edge cannot turn walking into flight');
 }finally{world.dispose();}
});

test('Afterlife interaction sight matches the actual opera entrance and stage',async()=>{
 const {interactionVisible}=await import('../src/world/interaction-sight.mjs');
 const world=createWorldOfTheDead(new T.Scene(),createPalette());
 try{
  assert.equal(interactionVisible(new T.Vector3(55.25,83.75,-116),new T.Vector3(55.25,83.75,-112),world.walkingSolids),false);
  assert.equal(interactionVisible(new T.Vector3(58,83.75,-116),new T.Vector3(58,83.75,-112),world.walkingSolids),true);
  assert.equal(interactionVisible(new T.Vector3(58,84.25,-188),new T.Vector3(58,84.8,-234),world.walkingSolids),true);
 }finally{world.dispose();}
});
