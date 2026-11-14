import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

test('the distant bridge appears only during the crossing without a floating city',async()=>{
 const oldDocument=globalThis.document;
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
 try{
  const {createFarVista}=await import(await sourceURL(new URL('../src/world/far-vista.ts',import.meta.url).pathname));
  const scene=new T.Scene(),vista=createFarVista(scene),sky=scene.getObjectByName('Afterlife distant city and bridge');
  assert.ok(sky);assert.equal(sky.visible,false);assert.ok(sky.getObjectByName('Distant marigold bridge'));assert.ok(sky.getObjectByName('Afterlife distant lights'));
  assert.ok(scene.getObjectByName('Distant candle-lit windows').parent===vista.root,'ordinary village lights remain separate');
  vista.setCrossing(true);assert.equal(sky.visible,true);assert.equal(sky.children.filter(o=>o.isInstancedMesh&&o.geometry.type!=='TorusGeometry').length,0,'no floating city towers');vista.setCrossing(false);assert.equal(sky.visible,false);vista.dispose();assert.equal(scene.children.length,0);
 }finally{globalThis.document=oldDocument;}
});
