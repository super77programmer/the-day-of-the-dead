import assert from 'node:assert/strict';
import test from 'node:test';
import path from 'node:path';
import {sourceURL} from './helpers/source-loader.mjs';
import * as T from 'three';

test('remembrance maps are yielded individually and shared only between materials of one realm',async()=>{
  const {buildRemembranceTextureSteps,createRemembranceSkin}=await import(await sourceURL(path.resolve('src/world/remembrance-skin.ts')));
  let canvasCount=0;
  const oldDocument=globalThis.document;
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  globalThis.document={createElement:()=>{canvasCount++;return {width:0,height:0,getContext:()=>ctx};}};
  try{
    const textures=buildRemembranceTextureSteps();assert.equal(canvasCount,0);
    const marks=[];
    let complete;
    for(;;){const step=textures.next();if(step.done){complete=step.value;break;}marks.push(step.value.name);}
    assert.equal(marks.length,14);
    assert.equal(new Set(marks).size,14);
    assert.equal(canvasCount,14);
    const garden=createRemembranceSkin(complete),cemetery=createRemembranceSkin(complete);
    assert.equal(canvasCount,14,'the two skins do not redraw the maps');
    for(const name of ['tileFloor','tileWall','plaster','paving','cloth','timber','shadow']){
      assert.notEqual(garden[name],cemetery[name],'region materials stay independent: '+name);
      assert.equal(garden[name].map,cemetery[name].map,'the deterministic source maps share one texture: '+name);
    }
    const otherWorld=createRemembranceSkin();
    assert.equal(canvasCount,28);
    assert.notEqual(garden.tileFloor.map,otherWorld.tileFloor.map,'textures are not cached across separately disposed worlds');
    const node=new T.Group(),a=garden.under(node,1,2,3,.5,.6,.7),b=cemetery.under(node,2,3,4,.5,.6,.7);
    assert.notEqual(a.material,b.material,'shadow material opacity remains independently owned');
    assert.equal(a.material.map,b.material.map);
  }finally{globalThis.document=oldDocument;}
});

test('household foundry yields one family at a time and the normal caller reuses the palette',async()=>{
 const {buildFoundrySurfaceSteps,createFoundrySurfaces}=await import(await sourceURL(path.resolve('src/world/surface-foundry.ts')));
 const p={};
 const iter=buildFoundrySurfaceSteps(p);
 assert.deepEqual(iter.next().value,{name:'Household texture: plaster'});
 const names=[];let done;
 for(;;){const step=iter.next();if(step.done){done=step.value;break;}names.push(step.value.name);}
 assert.deepEqual(names,['timber','ceramic','stone','fabric','metal','wax','clay'].map(k=>'Household texture: '+k));
 assert.equal(createFoundrySurfaces(p),done);
 assert.equal(createFoundrySurfaces(p).tint('timber','#654321'),done.tint('timber','#654321'));
 assert.notEqual(createFoundrySurfaces({}),done);
});
