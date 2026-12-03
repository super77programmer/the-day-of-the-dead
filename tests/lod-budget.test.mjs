import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document)globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const {createNeighborhood}=await import(await sourceURL(new URL('../src/world/neighborhood.ts',import.meta.url).pathname));

test('Wave-1 helper budget: new emissive/crowd/particle batches stay one draw call each',async()=>{
 // The helpers exist for the incoming additions. This checks the shape they
 // impose: one InstancedMesh per material, no shadow casting, no per-item draws.
 const {instancedBatch}=await import('../src/world/lod-budget.mjs');
 const geometry=new T.SphereGeometry(.05,6,4),material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const positions=Array.from({length:120},(_,i)=>({position:new T.Vector3((i%12)*.4,1,Math.floor(i/12)*.4)}));
 const batch=instancedBatch(geometry,material,positions,{name:'Wave 1 emissive string',sphere:new T.Sphere(new T.Vector3(2.2,1,1.6),9)});
 const scene=new T.Scene();scene.add(batch);
 let meshes=0;scene.traverse(o=>{if(o instanceof T.Mesh)meshes++;});
 assert.equal(meshes,1,'120 emissives cost one submission, not 120');
 assert.equal(batch.count,120);
 assert.equal(batch.castShadow,false);
 scene.remove(batch);batch.dispose();geometry.dispose();material.dispose();
});

test('the living town still passes its corridor and cull invariants after the density change',async()=>{
 const scene=new T.Scene(),world=createNeighborhood(scene);
 const camera=new T.Vector3(0,1.75,-9.5);
 const frustum={intersectsSphere:()=>true};
 const update=(cull)=>world.update(12,.27,true,false,camera,cull);
 update({frustum,far:950,inRoom:false,detail:1});
 update({frustum,far:950,inRoom:false,detail:1.75,crowd:1.4,particles:1.6});
 update({frustum,far:950,inRoom:false,detail:1.75,crowd:1.4*.88,particles:1.6});
 assert.ok(scene.children.length>0);
 assert.ok(world.hotspots.length>10);
 // The whole world is culled away and back without throwing or leaving the cull flag stuck.
 const hidden={intersectsSphere:()=>false};
 update({frustum:hidden,far:950,inRoom:false,detail:1.75,crowd:1.4});
 update({frustum,far:950,inRoom:false,detail:1.75,crowd:1.4});
 world.setPrewarm(false);
});

test('the same probe that classifies the backend also supplies the GPU name for ?quality=detect',async()=>{
 const {probeGraphicsInfo,detectRendererName,detectGraphicsBackend}=await import('../src/world/graphics-capability.mjs');
 assert.deepEqual(probeGraphicsInfo(undefined),{name:'',backend:'unknown'});
 let lost=0;
 const gl={getExtension:n=>n==='WEBGL_debug_renderer_info'?{UNMASKED_RENDERER_WEBGL:1}:n==='WEBGL_lose_context'?{loseContext(){lost++;}}:null,getParameter:()=>'ANGLE (NVIDIA, NVIDIA GeForce RTX 5050 Laptop GPU)'};
 assert.equal(detectRendererName(()=>gl),'ANGLE (NVIDIA, NVIDIA GeForce RTX 5050 Laptop GPU)');
 assert.equal(lost,1,'the temporary context is still released');
 const doc={createElement:()=>({width:0,height:0,getContext:()=>({getExtension:n=>n==='WEBGL_debug_renderer_info'?{UNMASKED_RENDERER_WEBGL:1}:null,getParameter:()=>'SwiftShader'})})};
 assert.deepEqual(probeGraphicsInfo(doc),{name:'SwiftShader',backend:'software'});
 assert.equal(detectGraphicsBackend(()=>{throw new Error('blocked');}),'unknown');
});
