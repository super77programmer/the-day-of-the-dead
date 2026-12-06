import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

function shape(group){
 const triangles=new Map();
 let draws=0;
 group.traverse(obj=>{
  if(!obj.isMesh||!obj.visible)return;
  draws++;
  const m=obj.material,p=obj.geometry;
  const key=[m.type,m.color.getHex(),m.map?.uuid,m.toneMapped,obj.castShadow,obj.receiveShadow].join('/');
  triangles.set(key,(triangles.get(key)??0)+(p.index?.count??p.attributes.position.count)/3);
 });
 return {draws, triangles};
}

test('real Playroom props retain artwork, grip attachment and motion with 18 fewer draws',async()=>{
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},
  {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const prior=documentDescriptor();
 const paletteLoad=T.TextureLoader.prototype.load;
 globalThis.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_){}})};
 T.TextureLoader.prototype.load=function(){return new T.Texture();};
 try{
  const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
  const buildURL=await sourceURL(new URL('../src/world/upper-home.ts',import.meta.url).pathname);
  const baseline=Buffer.from(buildURL.split(',')[1],'base64').toString();
  const paintedOff=baseline.replace('mergePlayroomPropPaint(controller);','');
  assert.notEqual(paintedOff,baseline);
  const {buildUpperHome:before}=await import('data:text/javascript;base64,'+Buffer.from(paintedOff).toString('base64'));
  const {buildUpperHome:after}=await import(buildURL);
  const palette=createPalette(),original=new T.Group(),candidate=new T.Group();
  const oldHome=before(new T.Group(),original,palette),newHome=after(new T.Group(),candidate,palette);
  for(const [time,camera] of [[0,new T.Vector3(-21,5.05,-12)],[8.3,new T.Vector3(-22,5.05,-10)]]){
   oldHome.update(time,true,camera);newHome.update(time,true,camera);
   original.updateMatrixWorld(true);candidate.updateMatrixWorld(true);
   for(const index of [1,2]){
    const name='Child '+index+' held game controller';
    const initial=original.getObjectByName(name),optimized=candidate.getObjectByName(name);
    assert.deepEqual(initial.matrixWorld.elements,optimized.matrixWorld.elements);
    const a=shape(initial),b=shape(optimized);
    assert.deepEqual([a.draws,b.draws],[17,8]);
    assert.deepEqual(a.triangles,b.triangles);
    for(const side of ['Left','Right']){
     const grip=side+' controller grip contact';
     assert.deepEqual(initial.getObjectByName(grip).matrixWorld.elements,optimized.getObjectByName(grip).matrixWorld.elements);
    }
   }
  }
 }finally{
  if(prior)Object.defineProperty(globalThis,'document',prior);else delete globalThis.document;
  T.TextureLoader.prototype.load=paletteLoad;
 }
});
function documentDescriptor(){return Object.getOwnPropertyDescriptor(globalThis,'document');}
