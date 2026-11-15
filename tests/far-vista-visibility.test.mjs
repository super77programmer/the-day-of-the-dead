import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

test('the Living World skyline keeps village lights without the distant gold staircase',async()=>{
 const oldDocument=globalThis.document;
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
 try{
  const {createFarVista}=await import(await sourceURL(new URL('../src/world/far-vista.ts',import.meta.url).pathname));
  const scene=new T.Scene(),vista=createFarVista(scene);
  assert.equal(scene.getObjectByName('Distant marigold bridge'),undefined);
  assert.equal(scene.getObjectByName('Afterlife distant city and bridge'),undefined);
  const meshes=[];vista.root.traverse(o=>{if(o.isMesh)meshes.push(o);});
  assert.equal(meshes.length,0,'the landscape cannot draw a gold ribbon or its repeating arches');
  assert.ok(scene.getObjectByName('Distant candle-lit windows').parent===vista.root,'ordinary village lights remain separate');
  vista.update(45,720);assert.equal(scene.getObjectByName('Distant candle-lit windows').material.uniforms.time.value,45);
  vista.dispose();assert.equal(scene.children.length,0);
 }finally{globalThis.document=oldDocument;}
});
