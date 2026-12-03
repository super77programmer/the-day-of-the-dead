import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const load=file=>sourceURL(new URL('../'+file,import.meta.url).pathname).then(u=>import(u));
const {createTour2Guide}=await load('src/tour2/guide.ts');
const {createPalette}=await load('src/world/materials.ts');
const {createNeighborhood}=await load('src/world/neighborhood.ts');

const scene=new T.Scene(),world=createNeighborhood(scene);
const palette=createPalette();
const guide=createTour2Guide(scene,palette);
const colliders=world.colliders;

test('the guide is one resident rig with a farolito lantern, mounted where the host puts her',()=>{
  assert.equal(guide.group.name,'Tour2 town guide');
  assert.equal(guide.group.parent,scene,'added to the requested parent');
  assert.ok(guide.group.children.length>=3,'rig built (torso root with head and limbs)');
  let flame=0,cage=0;
  guide.group.traverse(o=>{
    if(o instanceof T.Mesh&&o.material===palette.flame)flame++;
    if(o instanceof T.Mesh&&o.material===palette.iron)cage++;
  });
  assert.ok(flame>=1,'lantern flame uses the shared palette flame material');
  assert.ok(cage>=1,'iron lantern cage present');
  guide.show(false);
  assert.equal(guide.group.visible,false,'hidden before her first spot');
});

test('place sets her position and turns her to face the visitor',()=>{
  guide.place(2.03,-1.4,.58,-9);
  assert.ok(Math.abs(guide.group.position.x-2.03)<1e-6,'placed at the authored gate spot');
  assert.ok(Math.abs(guide.group.position.z+1.4)<1e-6);
  assert.ok(guide.group.position.y>=0&&guide.group.position.y<=.06,'stands on the ground');
  const expectedYaw=Math.atan2(.58-2.03,-9+1.4);
  assert.ok(Math.abs(guide.group.rotation.y-expectedYaw)<1e-6,'faces the stop pose');
  guide.show(true);
  assert.equal(guide.visible,true);
});

test('her idle animation stays finite and keeps moving',()=>{
  guide.place(1.45,-9.5,0,-23);
  guide.show(true);
  const headYaw=[];
  for(let t=0;t<=8;t+=.25){
    guide.update(t,new T.Vector3(0,1.75,-9.5));
    for(const v of [guide.group.position.x,guide.group.position.y,guide.group.position.z,guide.group.rotation.y,guide.head.rotation.y])assert.ok(Number.isFinite(v),'finite transform at t='+t);
    headYaw.push(guide.head.rotation.y);
  }
  assert.ok(Math.max(...headYaw)-Math.min(...headYaw)>.01,'the idle animates');
});

test('placeNear refines spots with real colliders and never lands inside one',()=>{
  const cases=[
    {origin:[0,1.75,-9.5],heading:0,name:'street'},
    {origin:[.58,2.78,-1.4],heading:0,name:'gate'},
    {origin:[54.5,1.75,-8.1],heading:.5,name:'garden'},
  ];
  for(const {origin,heading,name} of cases){
    const spot=guide.placeNear(origin,heading,colliders);
    assert.ok(spot,'a clear spot exists near the '+name+' stop');
    assert.equal(Number.isFinite(spot[0])&&Number.isFinite(spot[1]),true);
    const blocked=colliders.some(c=>(c.minY??-Infinity)<1.9&&(c.maxY??Infinity)>.2&&spot[0]>c.minX-.34&&spot[0]<c.maxX+.34&&spot[1]>c.minZ-.34&&spot[1]<c.maxZ+.34);
    assert.equal(blocked,false,'placeNear spot is clear at '+name);
  }
  // With no colliders the ladder is deterministic: 1.45 m to the right of the heading.
  const plain=guide.placeNear([0,1.75,-9.5],0,[]);
  assert.deepEqual(plain.map(v=>+v.toFixed(4)),[1.45,-9.5]);
});
