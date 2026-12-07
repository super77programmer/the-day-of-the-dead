import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {journeyPose,stops} from '../src/world/journey.mjs';
import {interactionVisible} from '../src/world/interaction-sight.mjs';
import {findVisitCast} from '../src/visit-cast.mjs';

const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const source=file=>new URL('../src/world/'+file+'.ts',import.meta.url).pathname;
const {createNeighborhood}=await import(await sourceURL(source('neighborhood')));
const {buildVisitCast}=await import(await sourceURL(source('visit-cast')));

test('Sara is grounded beside the route and her cemetery station is in sight on phone and desktop',()=>{
 const sara=findVisitCast('visit-cast:sara'),omar=findVisitCast('visit-cast:omar');
 assert.equal(omar.chapter,'cemetery');
 assert.equal(sara.prop,'microphone');
 const scene=new T.Scene(),world=createNeighborhood(scene);
 const cast=buildVisitCast(scene,world.p,'living'),actor=scene.getObjectByName(sara.name);
 const hotspot=cast.find(h=>h.id==='visit-cast:sara');
 assert.equal(hotspot.chapter,'cemetery');
 assert.deepEqual(actor.position.toArray(),[53.45,0,-21.68]);
 const station=stops.find(s=>s.id===hotspot.chapter),view=journeyPose(station.progress);
 const stand=actor.position, eye=new T.Vector3(...view.position);
 world.prepareNavigation(eye);
 const castSpace=.30;
 assert.equal(world.colliders.some(c=>c.minX<stand.x+castSpace&&c.maxX>stand.x-castSpace&&c.minZ<stand.z+castSpace&&c.maxZ>stand.z-castSpace&&c.maxY>.15&&c.minY<1.8),false,'no solid can overlap Sara’s figure');
 assert.ok(eye.distanceTo(hotspot.position)<6&&interactionVisible(eye,hotspot.position,world.colliders));
 assert.ok(eye.distanceTo(stand)>2.5);
 const route=stops.findIndex(x=>x.id===station.id),next=stops[route+1];
 for(let i=0;i<=64;i++){
  const [x,,z]=journeyPose(station.progress+(next.progress-station.progress)*i/64).position;
  assert.ok(Math.hypot(x-stand.x,z-stand.z)>.5,'Sara stays outside the onward travel center line');
 }
 for(const [w,h] of [[390,844],[1366,768]]){
  const camera=new T.PerspectiveCamera(view.fov,w/h,.1,200);
  camera.position.copy(eye);camera.lookAt(...view.target);camera.updateMatrixWorld();
  for(const y of [1.91,1.02,.30]){
   const p=stand.clone().add(new T.Vector3(0,y,0)).project(camera);
   assert.ok(Math.abs(p.x)<1-64/w&&Math.abs(p.y)<.85,`figure inside the ${w}×${h} camera margins`);
  }
 }
});
