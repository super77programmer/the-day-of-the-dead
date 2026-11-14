import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {sourceURL} from './helpers/source-loader.mjs';
import {createNpcCrowd,npcTouchesSolid} from '../src/world/npc-behavior.mjs';import {streetWalkers} from '../src/world/street-neighbor-motion.mjs';import {eveningWalkers} from '../src/world/evening-walkers.mjs';
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createNeighborhood}=await import(await sourceURL(new URL('../src/world/neighborhood.ts',import.meta.url).pathname));
test('all living pedestrians remain clear of the complete town geometry and one another throughout ten minutes',()=>{
 const world=createNeighborhood(new T.Scene()),walkers=[...streetWalkers,...eveningWalkers],crowd=createNpcCrowd(walkers);const obstacles=[...world.colliders,...world.npcColliders.filter(o=>!o.name.startsWith('moving resident '))];crowd.setObstacles(obstacles);
 const relevant=crowd.agents.map(a=>obstacles.filter(o=>o.minX<a.x+8&&o.maxX>a.x-8&&o.minZ<a.z+8&&o.maxZ>a.z-8));
 for(let tick=0;tick<12000;tick++){
  const time=tick*.05,index=Math.floor(time/15)%walkers.length,w=walkers[index];
  const camera=tick%600<200?{x:w.x+1.2,y:1.75,z:w.z+Math.sin(time*.1)}:tick%600<400?{x:w.x,y:5.05,z:w.z}:{x:1000,y:1.75,z:1000};
  crowd.step(.05,camera);
  if(tick%5===0)for(let i=0;i<crowd.agents.length;i++){
   const a=crowd.agents[i];assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.z));
   const hit=relevant[i].find(o=>npcTouchesSolid(a.x,a.z,a.radius,a.height,o));assert.equal(hit,undefined,`${a.id} intersects ${hit?.name} at ${a.x},${a.z}, t=${time}`);
   for(let j=i+1;j<crowd.agents.length;j++){const b=crowd.agents[j];assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=a.radius+b.radius+.075,`${a.id} overlaps ${b.id} at ${time}`);}
  }
 }
 const stuck=crowd.agents.filter(a=>a.distance<3);assert.deepEqual(stuck.map(a=>({id:a.id,distance:a.distance})),[],'every route must support meaningful errands');
 assert.equal(world.npcAgents.length,30);world.dispose?.();
});
test('ordinary pedestrians keep moving when the performance clock is paused',()=>{const world=createNeighborhood(new T.Scene()),a=world.npcAgents.find(a=>a.id==='west-1'),camera=new T.Vector3(-40,1.75,-30);for(let tick=1;tick<=80;tick++)world.update(30,.9,true,false,camera,undefined,tick*.05);assert.ok(a.distance>1,'resident simulation must advance independently of a held music timestamp');});
