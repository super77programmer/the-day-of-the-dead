import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

test('Afterlife scenery follows the view even while motion is disabled', async()=>{
 const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},
  {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
 const world=createWorldOfTheDead(new T.Scene(),createPalette());world.setVisible(true);
 const giant=world.root.getObjectByName('Gran Alebrije Guardián');
 const waterfalls=world.root.getObjectByName('Afterlife marigold waterfalls');
 const visible={intersectsSphere:()=>true,intersectsObject:()=>true};
 const hidden={intersectsSphere:()=>false,intersectsObject:()=>true};
 const eye=new T.Vector3(58,83.75,-115.5);
 world.update(2,true,1,1,0,1,eye,1,hidden);
 assert.equal(giant.visible,false);assert.equal(waterfalls.visible,false);
 const frozen=giant.position.clone();
 world.update(8,false,1,1,0,1,eye,1,visible);
 assert.equal(giant.visible,true);assert.equal(waterfalls.visible,true);
 assert.deepEqual(giant.position.toArray(),frozen.toArray());
 world.update(9,false,1,1,0,1,eye,1,hidden);
 assert.equal(giant.visible,false);assert.equal(waterfalls.visible,false);
 let firework;
 for(let time=0;time<20&&!firework;time+=.2){
  world.update(time,true,1,1,0,1,eye,1,visible);
  firework=world.root.getObjectByName('Afterlife firework 1').visible
   ?world.root.getObjectByName('Afterlife firework 1'):undefined;
 }
 assert.ok(firework,'a firework should become visible during its cycle');
 const opacity=firework.material.opacity;
 world.update(21,false,1,1,0,1,eye,1,hidden);assert.equal(firework.visible,false);
 world.update(22,false,1,1,0,1,eye,1,visible);
 assert.equal(firework.visible,true);assert.equal(firework.material.opacity,opacity);
 world.dispose();
});
