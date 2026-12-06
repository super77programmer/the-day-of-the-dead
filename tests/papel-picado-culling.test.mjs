import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createNeighborhood}=await import(await sourceURL(new URL('../src/world/neighborhood.ts',import.meta.url).pathname));

test('every flag batch follows current visibility and only visible batches upload poses',()=>{
  const scene=new T.Scene(),world=createNeighborhood(scene),batches=[];
  scene.traverse(o=>{if(o instanceof T.InstancedMesh&&o.name.startsWith('Town papel picado '))batches.push(o);});
  assert.deepEqual(batches.map(o=>o.name).sort(),['Town papel picado H','Town papel picado N','Town papel picado S'],'all three culling zones remain, with one batch each');
  const camera=batches[0].boundingSphere.center.clone();camera.y=1.75;
  // A controlled visibility mask isolates batch visitation order from camera geometry.
  // The large living-world envelope remains visible so the normal update path runs.
  const selected=new Set([batches[0].boundingSphere]);
  const frustum={intersectsBox:()=>true,intersectsSphere:sphere=>sphere.radius>100||selected.has(sphere)};
  const cull={frustum,far:950,inRoom:false};
  const versions=()=>batches.map(b=>b.instanceMatrix.version);
  const update=(time)=>world.update(time,.27,true,false,camera,cull);
  const assertUploads=(before,visible)=>batches.forEach((batch,i)=>{
    assert.equal(batch.visible,visible.has(batch.boundingSphere),`batch ${i} visibility is current`);
    assert.equal(batch.instanceMatrix.version-before[i],batch.visible?1:0,`batch ${i} uploads only when visible`);
  });

  let before=versions();update(1);assertUploads(before,selected);
  // Change which batch is seen: a previously hidden zone must become visible,
  // while every previously visible/offscreen batch must be reconsidered.
  selected.clear();selected.add(batches[1].boundingSphere);
  before=versions();update(2);assertUploads(before,selected);
  selected.clear();before=versions();update(3);assertUploads(before,selected);
  world.update(4,.27,true,false,camera);
  assert.ok(batches.every(b=>b.visible),'unculled updates restore every flag batch');
});
