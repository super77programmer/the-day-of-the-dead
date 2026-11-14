import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),
 createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));

test('concert canopy retains all flags with independent motion and freezes when motion is disabled',()=>{
 const world=createWorldOfTheDead(new T.Scene(),createPalette());world.setVisible(true);
 const canopy=world.root.getObjectByName('Afterlife plaza papel picado');
 const batches=canopy.children.filter(o=>o instanceof T.InstancedMesh);
 assert.equal(batches.length,4);assert.equal(batches.reduce((n,b)=>n+b.count,0),44);
 assert.deepEqual(batches.map(b=>b.material.color.getHexString()),['ff5fa8','ffab35','3fe0d2','b06cff']);
 const matrix=new T.Matrix4(),read=()=>batches.flatMap(b=>Array.from({length:b.count},(_,i)=>{b.getMatrixAt(i,matrix);return [...matrix.elements];}));
 const before=read();world.update(1,true,1,1,0,1,new T.Vector3(58,83.75,-115.5),0);const after=read();
 assert.ok(after.filter((m,i)=>m.some((v,j)=>Math.abs(v-before[i][j])>1e-5)).length>40);
 const rotations=new Set(after.map(m=>m[1].toFixed(4)));assert.ok(rotations.size>8,'flags do not sway as one rigid sheet');
 world.update(5,false,1,1,0,1,new T.Vector3(58,83.75,-115.5),0);assert.deepEqual(read(),after);
 world.dispose();
});
