import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document)globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v){}})};

const root=fileURLToPath(new URL('../',import.meta.url));
const moduleURL=await sourceURL(path.join(root,'src/interiors/home/index.ts'));
const detailURL=await sourceURL(path.join(root,'src/interiors/home/details.ts'));
const {createHomeInteriorLoader,HOME_INTERIOR_SITES}=await import(moduleURL);

test('home interior bundles stay unloaded until proximity entry, then cache a complete room detail',async()=>{
  const parent=new T.Group();let imports=0;
  const loader=createHomeInteriorLoader(parent,async()=>{imports++;return import(detailURL);});
  loader.update(new T.Vector3(0,0,0),0,true);
  assert.equal(imports,0,'no home module is loaded away from visited houses');
  const site=HOME_INTERIOR_SITES.kitchen;
  loader.update(new T.Vector3(site.x,site.y,site.z),.5,true);
  await loader.whenPending('kitchen');
  assert.equal(imports,1);
  assert.ok(loader.has('kitchen'));
  const room=loader.getGroup('kitchen');
  assert.equal(room?.name,'Loaded home interior detail: kitchen');
  assert.ok((room?.children.length??0)>=7,'kitchen includes instanced furniture, generic photo silhouettes, candles, food and the window light');
  loader.update(new T.Vector3(site.x,site.y,site.z),1,true);
  assert.equal(imports,1,'re-entering reuses cached room geometry');
  loader.update(new T.Vector3(100,10,100),2,true);
  assert.equal(room?.visible,false,'loaded detail hides outside its own interior');
});

test('the five visitable home interiors have distinct reachable door-side anchors',()=>{
  const sites=Object.entries(HOME_INTERIOR_SITES);
  assert.deepEqual(sites.map(([key])=>key),['family-house','kitchen','ofrenda-room','bedroom','courtyard']);
  for(const [,site] of sites){assert.ok(Number.isFinite(site.x)&&Number.isFinite(site.y)&&Number.isFinite(site.z));assert.ok(site.radius>=4&&site.radius<=7);}
  const distinct=new Set(sites.map(([,s])=>`${s.x}:${s.y}:${s.z}`));assert.equal(distinct.size,5);
});
