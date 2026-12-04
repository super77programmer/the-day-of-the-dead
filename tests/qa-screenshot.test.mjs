import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {captureProductionStop, inspectProductionFrame, resolveRoom, ROOM_STOPS} from '../src/qa-screenshot.mjs';
import {journeyPose, stops} from '../src/world/journey.mjs';

const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const runtime=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
const info={factoryId:'living-neighborhood',rootActive:true,realmMeshCount:10,lightingReady:true,drawCalls:12,triangles:204,meshCount:10,meshBreakdown:[{name:'wall',count:4}],frameTimeMs:28};

test('room ids resolve by production route index and name',()=>{
  for(const [index,{id}] of stops.entries()){
    assert.equal(resolveRoom(String(index)),id);
    assert.equal(resolveRoom(id),id);
  }
  assert.equal(resolveRoom(null),'street');
  assert.equal(resolveRoom('opera'),'opera');
  assert.equal(resolveRoom('24'),undefined);
  assert.equal(resolveRoom('unknown'),undefined);
});

test('the capture roster is the complete 24-stop production route in order',()=>{
  assert.equal(ROOM_STOPS.length,24);
  assert.deepEqual(ROOM_STOPS,stops.map(stop=>stop.id));
});

test('every checkpoint must reach its authored camera before becoming ready',()=>{
  for(const stop of stops){
    const pose=journeyPose(stop.progress);
    const state={realm:'living',chapter:stop.id};
    assert.equal(inspectProductionFrame(stop.id,state,{...info,...pose},.22,pose),undefined);
    assert.match(inspectProductionFrame(stop.id,state,{...info,...pose,target:[999,999,999]},.22,pose),/camera/);
  }
});

test('non-default QA cameras cannot bypass the production route',async()=>{
  for(const camera of ['corner','door','topdown']){
    globalThis.window={};
    await assert.rejects(captureProductionStop(new URLSearchParams({cam:camera}),{
      open(){assert.fail('A custom camera must never open the production world');},
    }),/default production camera/);
    assert.equal(window.__qaReady,false);
  }
});

test('readiness refuses a missing checkpoint, empty draw, or nearly flat obstruction',()=>{
  const living={realm:'living',chapter:'market'};
  assert.match(inspectProductionFrame('workshop',living,info,.1),/did not mount/);
  assert.match(inspectProductionFrame('opera',living,info,.1),/did not mount/);
  assert.match(inspectProductionFrame('opera',{realm:'afterlife',destination:'court'},info,.1),/did not mount/);
  assert.match(inspectProductionFrame('market',living,{...info,factoryId:'proxy'},.1),/factory root/);
  assert.match(inspectProductionFrame('market',living,{...info,rootActive:false},.1),/factory root/);
  assert.match(inspectProductionFrame('market',living,{...info,realmMeshCount:0},.1),/factory root/);
  assert.match(inspectProductionFrame('market',living,{...info,lightingReady:false},.1),/lighting/);
  assert.match(inspectProductionFrame('market',living,{...info,triangles:0},.1),/empty/);
  assert.match(inspectProductionFrame('market',living,{...info,meshCount:0},.1),/empty/);
  assert.match(inspectProductionFrame('market',living,{...info,drawCalls:0},.1),/empty/);
  assert.match(inspectProductionFrame('market',living,info,.94),/flat surface/);
});

test('normal route preparation and navigation back the screenshot hook',()=>{
  assert.match(main,/await prepareWorld\(\)/);
  assert.match(main,/if\(id==='opera'\)return enterOtherWorld\('concert'\)/);
  assert.match(main,/return jumpTo\(id,false\)/);
  assert.match(main,/frame:\(\)=>world!\.qa\.captureFrame\(\)/);
  assert.match(runtime,/renderLists.get\(activeScene,0\)/);
  assert.match(runtime,/drawImage\(renderer\.domElement,0,0\)/);
});

test('capture attaches the production canvas and emits frame telemetry only after navigation',async()=>{
  globalThis.window={};
  const rendered={
    width:960,height:540,style:{},
    toDataURL:function(type){assert.equal(type,'image/png');return 'data:image/png;base64,fixture';},
  };
  let appended,route;
  globalThis.document={
    body:{append(node){appended=node;}},
    createElement(tag){
      assert.equal(tag,'canvas');
      return {getContext:()=>({
        drawImage(source){assert.equal(source,rendered);},
        getImageData:()=>({data:Uint8Array.from([55,110,60,255,10,0,222,255])}),
      })};
    },
  };
  const pose=journeyPose(stops.find(stop=>stop.id==='street').progress);
  const calls=[];
  await captureProductionStop(new URLSearchParams('room=street'),{
    async open(){calls.push('open');return true;},
    visit(id){calls.push('visit');route=id;},
    state:()=>({chapter:route,realm:'living'}),
    async frame(){calls.push('frame');return {...info,...pose,canvas:rendered};},
  });
  assert.deepEqual(calls,['open','visit','frame']);
  assert.equal(window.__qaReady,true);
  assert.equal(appended.id,'qa-screenshot-canvas');
  assert.equal(window.__qaInfo.room,'street');
  assert.deepEqual(window.__qaInfo.cameraPos,pose.position);
  assert.deepEqual(window.__qaInfo.target,pose.target);
  assert.ok(window.__qaInfo.triangles>0);
  assert.ok(window.__qaInfo.drawCalls>0);
  assert.ok(window.__qaInfo.meshCount>0);
  assert.ok(Number.isFinite(window.__qaInfo.frameTimeMs));
  assert.deepEqual(window.__qaInfo.meshBreakdown,info.meshBreakdown);
  assert.match(window.__qaInfo.dataUrl,/^data:image\/png;base64,/);
});
