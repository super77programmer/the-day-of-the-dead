import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeCourtyardPlanters,districtBlocked} from '../src/world/afterlife-layout.mjs';

test('courtyard planters have finite transforms and solid pots at their authored locations',async()=>{
 const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},
  {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createAfterlifeDistricts}=await import(await sourceURL(new URL('../src/world/afterlife-districts.ts',import.meta.url).pathname));
 const root=new T.Group(),world=createAfterlifeDistricts(root,createPalette());root.updateMatrixWorld(true);
 afterlifeCourtyardPlanters.forEach(([x,z],i)=>{
  const planter=root.getObjectByName('Afterlife courtyard bougainvillea '+(i+1));
  assert.ok(planter);assert.deepEqual(planter.position.toArray(),[x,82,z]);assert.ok(districtBlocked(x,z));
  planter.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),`${o.name} has an invalid world transform`));
 });
 world.dispose();
});
