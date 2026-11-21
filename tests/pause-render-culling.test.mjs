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
 const events=[],camera={},worldCull={frustum:{},far:30,inRoom:true,detail:1};
 const fixture={
  host:{dataset:{}},paused:false,freeze:{hidden:true,getContext:()=>({drawImage(){}})},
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
});
