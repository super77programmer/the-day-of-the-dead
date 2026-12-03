import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';

test('pausing and resuming prepares the current view before the synchronous render',async()=>{
 const text=await readFile(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 const source=ts.createSourceFile('runtime.ts',text,ts.ScriptTarget.Latest,true);
 let method;
 function visit(node){if(ts.isMethodDeclaration(node)&&node.name.getText(source)==='setPaused')method=node;else ts.forEachChild(node,visit);}
 visit(source);assert.ok(method,'runtime exposes pause control');
 // Execute the production method with renderer-free fixtures. Full scene
 // posing here used to bypass the distance/LOD culling used by normal frames.
 const events=[];let allocations=0;let width=0,height=0;const camera={},worldCull={frustum:{},far:30,inRoom:true,detail:1};
 const fixture={
  host:{dataset:{}},paused:false,padHostSetPaused(){},freeze:{hidden:true,get width(){return width;},set width(n){width=n;allocations++;},get height(){return height;},set height(n){height=n;allocations++;},getContext:()=>({drawImage(){},clearRect(){}})},
  skyFlight:undefined,escortClock:undefined,crossingClock:undefined,
  dirty:false,visible:true,motion:true,scoreControlled:false,lantern:undefined,
  lanternFinale:false,underworldExplore:false,mode:'guided',
  studies:{active:false},camera,worldCull,scoreTime:null,elapsed:0,progress:.42,memory:false,
  resize(){events.push('resize');},releaseControls(){},applyPose(){events.push('pose');},
  levels:{update(){}},updateFrustum(){events.push('frustum');},
  world:{update(...args){assert.equal(args[4],camera.position);assert.equal(args[5],worldCull);events.push('world');}},
  updateLettering(){},renderFrame(){events.push('render');},
  renderer:{domElement:{width:960,height:540}},cancelTick(){},scheduleTick(){},
 };
 const code=ts.transpileModule(`({${method.getText(source)}})`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText.trim().replace(/;$/,'');
 const setPaused=new Function(...Object.keys(fixture),`return (${code}).setPaused;`)(...Object.values(fixture));
 setPaused(true);assert.deepEqual(events,['pose','frustum','world','render']);
 events.length=0;setPaused(true);assert.deepEqual(events,[],'repeated pause avoids another synchronous frame');
 setPaused(false);assert.deepEqual(events,['resize','pose','frustum','world','render']);
 assert.equal(fixture.freeze.hidden,true);
 for(let i=0;i<100;i++){setPaused(true);setPaused(false);}
 assert.equal(allocations,2,'a hundred menu cycles reuse the same snapshot buffer');
});

test('turning motion off mid-crossing finishes it once and leaves the destination usable',async()=>{
 const source=await readFile(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 const start=source.indexOf('    setMotion(value:boolean)');
 const end=source.indexOf('    /** Saved activity state',start);
 const code=ts.transpileModule('const api={'+source.slice(start,end)+'skipFinale};',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 let arrivals=0;
 const noop=()=>{};
 const env={visible:true,paused:false,stopSkyFlight:noop,scheduleTick:noop};
 const run=new Function(...Object.keys(env),`
  let dirty=false,motion=true,escortClock,crossingClock,scoreControlled=false,lanternFinale=true,lantern,finaleNotified=false;
  function skipFinale(){finaleNotified=true;}
  ${code}
  let transitions=0;
  for(let i=0;i<100;i++){
   const before=finaleNotified;
   api.setMotion(false);api.setMotion(true);
   if(!before&&finaleNotified)transitions++;
  }
  return transitions;
 `);
 arrivals=run(...Object.values(env));
 assert.equal(arrivals,1);
});
