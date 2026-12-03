import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {sourceURL} from './helpers/source-loader.mjs';
const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(_url,_load,_progress,error){error?.(new Error('image unavailable'));return new T.Texture();};
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createTownMaterials}=await import(await sourceURL(new URL('../src/world/town-materials.ts',import.meta.url).pathname));
test('home plaster keeps the warm procedural surface even if town image textures fail',()=>{
 const plaster=createTownMaterials(createPalette()).plaster;
 assert.equal(plaster.color.getHexString(),'f0e8d7');assert.equal(plaster.map?.isCanvasTexture,true);
 assert.equal(plaster.normalMap,null);assert.ok(plaster.roughnessMap===null||plaster.roughnessMap.isCanvasTexture===true,'roughness, if present, is procedural (R3), never an image');
});
