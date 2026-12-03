import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeDistricts} from '../src/world/afterlife-layout.mjs';

test('Afterlife shop culling bounds contain their complete built geometry',async()=>{
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},
  {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createAfterlifeDistricts}=await import(await sourceURL(new URL('../src/world/afterlife-districts.ts',import.meta.url).pathname));
 const root=new T.Group(),world=createAfterlifeDistricts(root,createPalette(),x=>x),spheres=[];
 root.updateMatrixWorld(true);
 world.update(0,false,new T.Vector3(86,84,-125),{intersectsSphere:s=>{spheres.push(s.clone());return true;}});
 for(const d of afterlifeDistricts){
  const group=root.getObjectByName(d.name+' · open interior');
  const bounds=new T.Box3().setFromObject(group);
  const sphere=spheres.find(s=>s.center.x===d.x&&s.center.z===d.z);
  assert.ok(sphere,`missing culling sphere for ${d.id}`);
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])
   assert.ok(sphere.containsPoint(new T.Vector3(x,y,z)),`${d.id} geometry extends outside its culling sphere`);
 }
 world.dispose();
});
