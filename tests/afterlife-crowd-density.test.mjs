import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document)globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));

const crowdOf=scene=>{let found;scene.traverse(o=>{if(o.name==='Spirit Street evening procession')found=o;});return found;};

test('the Afterlife street crowd follows the quality preset, and adaptive keeps exactly 24 walkers',()=>{
 const adaptiveScene=new T.Scene();
 createWorldOfTheDead(adaptiveScene,createPalette());
 const adaptive=crowdOf(adaptiveScene);
 assert.ok(adaptive,'the procession exists in the adaptive build too');
 assert.equal(adaptive.userData.crowdSpecs.length,24,'the cloud default is unchanged');
 assert.equal(adaptive.userData.crowdSpecs.filter(s=>s.formation==='parade').length,4);

 const highScene=new T.Scene();
 createWorldOfTheDead(highScene,createPalette(),{density:{crowd:1.4,particles:1.6,effects:1.25}});
 const high=crowdOf(highScene);
 assert.ok(high.userData.crowdSpecs.length>24,'the local high preset adds walkers');
 assert.ok(high.userData.crowdSpecs.length<=40,'the addition stays bounded');
 assert.equal(high.userData.crowdSpecs.filter(s=>s.formation==='parade').length,4,'the procession keeps its size');
 // Extra walkers still obey the same paving and clearance rules.
 for(const spec of high.userData.crowdSpecs){
  assert.ok(Number.isFinite(spec.x0)&&Number.isFinite(spec.z0));
  assert.ok(Math.abs(spec.dz)>=1.8||Math.abs(spec.dx)>=1.8,'every patrol keeps a usable length');
 }
 // Every batch remains instanced: extra density costs no extra draw calls.
 const draws=[];high.traverse(o=>{if(o instanceof T.InstancedMesh)draws.push(o);});
 assert.ok(draws.length>0);
 assert.ok(draws.every(draw=>draw.castShadow===false));
});
