import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {concertPosition} from '../src/world/afterlife-concert.mjs';

const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));

test('Afterlife parade figures keep clear of one another, the inner dancers and stage for a complete lap',async()=>{
 T.TextureLoader.prototype.load=function(){return new T.Texture();};
 const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
 const world=createWorldOfTheDead(new T.Scene(),createPalette()),parade=[],dancers=[];
 world.root.traverse(o=>{
  if(/^(Afterlife marigold parade float|Afterlife mojiganga|Afterlife parade marcher)/.test(o.name))parade.push(o);
  if(o.name==='Afterlife plaza dancer')dancers.push(o);
 });
 assert.equal(parade.length,7);assert.equal(dancers.length,4);
 world.setVisible(true);
 for(let frame=0;frame<180;frame++){
  world.update(frame*.17,true,1,1,0,1,new T.Vector3(58,83.75,-122),1);
  world.root.updateMatrixWorld(true);
  const boxes=parade.map(g=>new T.Box3().setFromObject(g)),danceBoxes=dancers.map(g=>new T.Box3().setFromObject(g));
  for(let i=0;i<boxes.length;i++){
   for(let j=i+1;j<boxes.length;j++)assert.equal(boxes[i].intersectsBox(boxes[j]),false,`${parade[i].name} overlaps ${parade[j].name} at ${frame}`);
   for(let j=0;j<danceBoxes.length;j++)assert.equal(boxes[i].intersectsBox(danceBoxes[j]),false,`${parade[i].name} overlaps dancer ${j} at ${frame}`);
   assert.ok(boxes[i].distanceToPoint(new T.Vector3(...concertPosition))>=2.5,`${parade[i].name} obscures the concert viewpoint at ${frame}`);
   assert.ok(boxes[i].min.z>-131.2,`${parade[i].name} enters the stage`);
  }
 }
 world.dispose();
});
