import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {livingParadePose,plazaAudience,plazaDancers} from '../src/world/living-plaza.mjs';
import {blockedAt,journeyPose,stops} from '../src/world/journey.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const load=f=>sourceURL(new URL('../'+f,import.meta.url).pathname).then(u=>import(u));
const {createNeighborhood}=await load('src/world/neighborhood.ts');

test('the complete Living parade arc preserves stage clearance and leaves the camera entry open',()=>{
 const scene=new T.Scene(),w=createNeighborhood(scene),camera=new T.Vector3(...journeyPose(stops.find(s=>s.id==='plaza').progress).position),parade=[];
 scene.traverse(o=>{if(/^Living town (marigold parade float|mojiganga Catrina|mojiganga Catrín|parade marcher)$/.test(o.name))parade.push(o);});
 assert.equal(parade.length,7);
 let closest=Infinity;
 const performanceMarks=[...plazaAudience,...plazaDancers].map(({x,z})=>new T.Vector3(x,1.2,z));
 const index=stops.findIndex(s=>s.id==='plaza'),routeCameras=Array.from({length:65},(_,i)=>new T.Vector3(...journeyPose(stops[index].start+(stops[index+1].start-stops[index].start)*i/64).position));
 for(const v of routeCameras)assert.equal(blockedAt(v.x,v.z,w.colliders,.25,v.y),false,'outer viewing path stays walkable');
 for(let i=0;i<=96;i++){
  const time=i/96*Math.PI*2/.22,p=livingParadePose(time*.22);
  assert.equal(blockedAt(p.x,p.z,w.colliders,.25),false);
  w.update(time,.915,true,false,camera,undefined,time);
  scene.updateMatrixWorld(true);
  for(const actor of parade){
   const bounds=new T.Box3().setFromObject(actor);
   closest=Math.min(closest,bounds.distanceToPoint(camera));
   for(const v of routeCameras)assert.ok(bounds.distanceToPoint(v)>.6,'a parade figure enters the guided viewing corridor');
   for(const v of performanceMarks)assert.ok(bounds.distanceToPoint(v)>.26,'a parade figure enters an audience or dancer position: '+v.toArray());
  }
 }
 assert.ok(closest>2,'the Plaza checkpoint keeps two metres clear of actual parade bodies and held props: '+closest);
});
