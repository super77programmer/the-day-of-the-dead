import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeDistricts} from '../src/world/afterlife-layout.mjs';
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createAfterlifeDistricts}=await import(await sourceURL(new URL('../src/world/afterlife-districts.ts',import.meta.url).pathname));
test('Afterlife petals reach the far street and all ten open entrances without extra colliders',()=>{
 const root=new T.Group(),world=createAfterlifeDistricts(root,createPalette());
 const street=root.getObjectByName('Calle de los Espíritus · walkable avenue');
 const trail=street.getObjectByName('Marigold trails to open doors');
 assert.equal(trail.children.length,1);const petals=trail.children[0];assert.ok(petals.isInstancedMesh);assert.equal(petals.count,120*afterlifeDistricts.length);
 const m=new T.Matrix4(),pos=new T.Vector3();
 for(let j=0;j<afterlifeDistricts.length;j++){
  const d=afterlifeDistricts[j],points=[];
  for(let i=j*120;i<(j+1)*120;i++){petals.getMatrixAt(i,m);pos.setFromMatrixPosition(m);points.push(pos.clone());}
  assert.ok(points.some(p=>Math.abs(p.x-86)<.5),`${d.id} joins street`);
  assert.ok(points.some(p=>Math.abs(p.x-d.x)<.5 && Math.abs(p.z-(d.z+4.35))<.7),`${d.id} reaches doorway`);
  assert.ok(points.every(p=>p.y>82.04&&p.y<82.07));
 }
 const carpets=street.children.filter(o=>o.isInstancedMesh&&o.name==='Marigold petal carpet');
 assert.equal(carpets.length,2);for(const carpet of carpets){let min=Infinity;for(let i=0;i<carpet.count;i++){carpet.getMatrixAt(i,m);pos.setFromMatrixPosition(m);min=Math.min(min,pos.z);}assert.ok(min < -155,'main trail reaches the far end');}
 assert.equal(petals.castShadow,false);assert.equal(petals.receiveShadow,false);world.dispose();
});
