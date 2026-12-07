import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {worldEdition,worldEditions,editionFloor} from '../src/world/world-editions.mjs';
import {createEditionScenicWalk} from '../src/world/edition-scenic.mjs';
import {groundRooms,footprintArea} from '../src/world/walkable-area.mjs';
import {resolveWalk} from '../src/world/journey.mjs';
import {resolveAfterlifeWalk} from '../src/world/afterlife-walk.mjs';
import {sourceURL} from './helpers/source-loader.mjs';

const ctx=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=()=>new T.Texture();
const load=async name=>import(await sourceURL(new URL('../src/world/'+name+'.ts',import.meta.url).pathname));
const [{createNeighborhood},{createWorldOfTheDead},{buildEditionDistrict}]=await Promise.all([load('neighborhood'),load('world-of-the-dead'),load('edition-district')]);

function walkRoute(district,eye,step){
 let prev=[district.walk[0][0],eye,district.walk[0][1]];
 for(const [x,z] of district.walk.slice(1)){
  const start=prev,steps=Math.ceil(Math.hypot(x-start[0],z-start[2])/.13);
  for(let i=1;i<=steps;i++){
   const target=[start[0]+(x-start[0])*i/steps,start[2]+(z-start[2])*i/steps];
   prev=step(prev,...target);
   assert.ok(Math.hypot(prev[0]-target[0],prev[2]-target[1])<.02,`${district.name} cannot walk to ${target} from ${start}: reached ${prev}`);
  }
 }
 return prev;
}

test('both optional city editions retain the original destinations and add supported districts',()=>{
 assert.equal(worldEdition('random').id,'original');
 assert.equal(worldEdition(null).living,null);
 assert.equal(worldEdition(null).afterlife,null);
 const living=createNeighborhood(new T.Group());
 for(const edition of worldEditions.slice(1)){
  const livingPlan=edition.living;
  const deadPlan=edition.afterlife;
  const surfaces=livingPlan.surfaces.map(s=>[s.x0,s.x1,s.z0,s.z1]);
  assert.ok(footprintArea([...groundRooms,...surfaces])-footprintArea(groundRooms)>500);
  assert.ok(footprintArea(deadPlan.surfaces.map(s=>[s.x0,s.x1,s.z0,s.z1]))>800);
  const livingDraw=buildEditionDistrict(new T.Group(),livingPlan,0);
  const city=createWorldOfTheDead(new T.Scene(),living.p,edition);
  const deadDraw=city.root.getObjectByName(deadPlan.name);
  assert.equal(city.places.length,15);
  for(const place of ['terrace','waterfalls','concert','sky-crown'])assert.ok(city.places.some(p=>p.id===place));
  assert.equal(livingDraw.group.children.length,3);
  assert.equal(deadDraw.children.length,3);
  for(const group of [livingDraw.group,deadDraw]){
   const triangles=group.children.reduce((total,mesh)=>total+mesh.geometry.index.count/3*mesh.count,0);
   assert.ok(triangles<4600,`${group.name} district budget: ${triangles}`);
  }
  livingDraw.update(new T.Vector3(1000,0,1000),1);
  assert.equal(livingDraw.group.visible,false);
  livingDraw.update(new T.Vector3(...livingPlan.position),.54);
  assert.equal(livingDraw.group.visible,true);
  assert.notEqual(editionFloor(livingPlan.position[0],livingPlan.position[2],livingPlan.surfaces),null);
  assert.notEqual(editionFloor(deadPlan.position[0],deadPlan.position[2],deadPlan.surfaces),null);
  const solids=[...living.colliders,...livingDraw.solid];
  const livingEnd=walkRoute(livingPlan,1.75,(p,x,z)=>resolveWalk([x,p[1],z],p,solids,livingPlan.surfaces));
  const deadEnd=walkRoute(deadPlan,83.805,(p,x,z)=>resolveAfterlifeWalk(p,x-p[0],z-p[2],city,[]));
  for(const [plan,eye,end] of [[livingPlan,1.75,livingEnd],[deadPlan,83.805,deadEnd]]){
   const scenic=createEditionScenicWalk(plan,eye);
   assert.ok(scenic.duration>16);
   let last=scenic.pose(0).position;
   for(let time=.025;time<=scenic.duration;time+=.025){
    const frame=scenic.pose(time);
    assert.ok([...frame.position,...frame.look].every(Number.isFinite));
    assert.ok(Math.hypot(...frame.position.map((value,axis)=>value-last[axis]))<.15);
    last=frame.position;
   }
   assert.ok(Math.hypot(...scenic.pose(scenic.duration).position.map((value,axis)=>value-end[axis]))<.02);
  }
  if(edition.id==='heights'){
   assert.ok(Math.abs(livingEnd[1]-4.15)<.001);
   assert.ok(Math.abs(deadEnd[1]-87.805)<.001);
  }
  livingDraw.dispose();city.dispose();
 }
});
