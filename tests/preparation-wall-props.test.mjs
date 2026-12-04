import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {HOME_LAYOUT} from '../src/world/home-layout.mjs';
import {measureScene} from '../src/world/scene-budget.mjs';

const load=async name=>import(await sourceURL(fileURLToPath(new URL(`../src/world/${name}.ts`,import.meta.url))));
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context})};
const {buildLivingHomes}=await load('living-homes');
const {createPalette}=await load('materials');
const {createEverydayResident}=await load('everyday-resident');
const root=new T.Group(),dynamic=new T.Group(),p=createPalette();
buildLivingHomes(root,dynamic,p,(color,variant)=>createEverydayResident(p,color,variant));
const displays=[
  ['Paper-folding sample board','living-home-paper',-1],
  ['Bread tools rack','living-home-kitchen',1],
  ['Garland winding rack','living-home-portrait',1],
];

test('the three wall displays stay between windows and outside each doorway and walking lane',()=>{
  root.updateMatrixWorld(true);
  for(const [index,[name,zone,side]] of displays.entries()){
    const centerZ=HOME_LAYOUT.centers[index];
    for(const suffix of ['woodwork','relief']){
      const mesh=root.getObjectByName(`${name} ${suffix}`);
      assert.ok(mesh instanceof T.InstancedMesh,`${name} ${suffix}`);
      assert.equal(mesh.userData.cityZone,zone);
      assert.equal(mesh.userData.solid,undefined);
      const bounds=new T.Box3().setFromObject(mesh);
      assert.ok(bounds.min.x>23 && bounds.max.x<26.2,name);
      assert.ok(bounds.min.y>1.4 && bounds.max.y<2.23,name);
      const edgeA=(bounds.min.z-centerZ)*side,edgeB=(bounds.max.z-centerZ)*side;
      assert.ok(Math.min(edgeA,edgeB)>2.19 && Math.max(edgeA,edgeB)<2.36,name);
    }
  }
});

test('production-style batch hoisting preserves transforms and attributes two small draws per room',()=>{
  const batches=new T.Group();
  for(const [name] of displays){
    for(const suffix of ['woodwork','relief']){
      const mesh=root.getObjectByName(`${name} ${suffix}`);
      const before=new T.Box3().setFromObject(mesh);
      batches.add(mesh);
      assert.ok(before.equals(new T.Box3().setFromObject(mesh)),name);
    }
  }
  const {rows,totals}=measureScene(batches,{visibleOnly:false});
  assert.equal(rows.length,3);
  for(const [,zone] of displays){
    const row=rows.find(row=>row.key===zone);
    assert.equal(row?.draws,2);
    assert.ok(row.instances>0 && row.instances<=24);
    assert.ok(row.geometryBytes<4*1024);
  }
  assert.equal(totals.draws,6);
  assert.equal(totals.pointLights,0);
  assert.equal(totals.textures,0);
});
