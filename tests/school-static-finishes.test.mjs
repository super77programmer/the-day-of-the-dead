import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const {combineStaticFinishes}=await import(await sourceURL(new URL('../src/world/static-finish-batches.ts',import.meta.url).pathname));
const names=['street-north:spine','plaza:-1:-2','street-north:other'];
function fixture(){
 const list=new Map();
 for(const name of names)for(const color of ['#fe764a','#556ad4']){
  const material=new T.MeshStandardMaterial({color,roughness:color==='#fe764a'?.61:.79});
  list.set(name+material.uuid,{material,geos:[new T.BoxGeometry(1,1,1)]});
 }
 return list;
}

test('School finish batching keeps cells separate and retains authored shading values',()=>{
 const hardware=fixture();combineStaticFinishes(hardware,()=>true);
 assert.equal(hardware.size,6);
 const school=fixture();combineStaticFinishes(school,()=>true,true);
 assert.equal(school.size,3);
 assert.deepEqual([...school.values()].map(x=>x.name),names);
 for(const {material,geos,shadow} of school.values()){
  assert.equal(shadow,true);
  assert.equal(geos.reduce((n,g)=>n+g.index.count,0),72);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'vec3 totalEmissiveRadiance = emissive;\n#include <color_fragment>'};
  material.onBeforeCompile(shader);
  assert.deepEqual(shader.uniforms.uFinishColor.value.map(c=>c.getHexString()),['fe764a','556ad4']);
  assert.deepEqual(shader.uniforms.uFinishSurface.value.map(v=>v.x),[.61,.79]);
 }
});
