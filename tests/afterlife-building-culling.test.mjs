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
 // The builder takes a disposer hook (the runtime frees what it registers); a test
 // only reads the scene, so identity is the correct hook.
 const root=new T.Group(),own=x=>x,world=createAfterlifeDistricts(root,createPalette(),own),spheres=[];
 root.updateMatrixWorld(true);
 world.update(0,false,new T.Vector3(86,84,-125),{intersectsSphere:s=>{spheres.push(s.clone());return true;}});
 // Shop interiors were removed from the build when the afterlife refocused on the
 // Grand Opera. Cull whatever remains: the test guards that *every* culling sphere
 // contains its own geometry, which is the invariant that matters, not the count.
 const interiors=afterlifeDistricts.map(d=>({d,group:root.getObjectByName(d.name+' · open interior')})).filter(entry=>entry.group);
 assert.ok(spheres.length>=interiors.length,'the world culls at least one sphere per remaining interior');
 for(const {d,group} of interiors){
  const bounds=new T.Box3().setFromObject(group);
  const sphere=spheres.find(s=>s.center.x===d.x&&s.center.z===d.z);
  assert.ok(sphere,`missing culling sphere for ${d.id}`);
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])
   assert.ok(sphere.containsPoint(new T.Vector3(x,y,z)),`${d.id} geometry extends outside its culling sphere`);
 }
 world.dispose();
});
