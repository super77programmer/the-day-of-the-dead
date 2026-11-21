import test from 'node:test';
import assert from 'node:assert/strict';
import {planSurfaceResize,applySurfaceResize} from '../src/world/surface-size.mjs';

test('skips redundant setSize and setPixelRatio when width, height, and ratio are unchanged',()=>{
 const first=planSurfaceResize(undefined,{width:1280,height:720,ratio:1.5});
 assert.equal(first.changed,true);
 assert.equal(first.setSize,true);
 assert.equal(first.setPixelRatio,true);

 const second=planSurfaceResize(first.state,{width:1280,height:720,ratio:1.5});
 assert.equal(second.changed,false);
 assert.equal(second.setSize,false);
 assert.equal(second.setPixelRatio,false);

 let rendererCalls=0,composerCalls=0;
 const renderer={getPixelRatio:()=>1.5,setPixelRatio(){rendererCalls++;},setSize(){rendererCalls++;}};
 const composer={setPixelRatio(){composerCalls++;},setSize(){composerCalls++;}};
 applySurfaceResize(first.state,{width:1280,height:720,ratio:1.5},{renderer,composer});
 assert.equal(rendererCalls,0);
 assert.equal(composerCalls,0);
});

test('ratio-only updates adjust pixel ratio without calling setSize',()=>{
 const prev={width:1440,height:900,ratio:1};
 const calls=[];
 const renderer={getPixelRatio:()=>1,setPixelRatio(r){calls.push(['r.ratio',r]);},setSize(w,h){calls.push(['r.size',w,h]);}};
 const composer={setPixelRatio(r){calls.push(['c.ratio',r]);},setSize(w,h){calls.push(['c.size',w,h]);}};
 const plan=applySurfaceResize(prev,{width:1440,height:900,ratio:1.5},{renderer,composer});
 assert.equal(plan.changed,true);
 assert.equal(plan.sizeChanged,false);
 assert.equal(plan.ratioChanged,true);
 assert.deepEqual(calls,[['r.ratio',1.5],['c.ratio',1.5]]);
});

test('size-only updates resize surfaces without redundant setPixelRatio calls',()=>{
 const prev={width:1280,height:720,ratio:2};
 const calls=[];
 const renderer={getPixelRatio:()=>2,setPixelRatio(r){calls.push(['r.ratio',r]);},setSize(w,h){calls.push(['r.size',w,h]);}};
 const composer={setPixelRatio(r){calls.push(['c.ratio',r]);},setSize(w,h){calls.push(['c.size',w,h]);}};
 const plan=applySurfaceResize(prev,{width:1024,height:640,ratio:2},{renderer,composer});
 assert.equal(plan.changed,true);
 assert.equal(plan.sizeChanged,true);
 assert.equal(plan.ratioChanged,false);
 assert.deepEqual(calls,[['r.size',1024,640],['c.size',1024,640]]);
});

test('rotation and quality changes resize the drawing buffer at most once per change',()=>{
 const sizes=[[390,844,1],[844,390,1.25],[1280,800,.85],[1150,680,1.2]];
 let previous,allocations=0,intermediate=0;
 const renderer={
  domElement:{style:{}},setDrawingBufferSize(){allocations++;},
  setPixelRatio(){intermediate++;},setSize(){intermediate++;}
 };
 for(let change=0;change<1000;change++){
  const [width,height,ratio]=sizes[change%sizes.length];
  const next={width,height,ratio};
  previous=applySurfaceResize(previous,next,{renderer}).state;
  assert.equal(renderer.domElement.style.width,width+'px');
  assert.equal(renderer.domElement.style.height,height+'px');
  for(let event=0;event<5;event++)assert.equal(applySurfaceResize(previous,next,{renderer}).changed,false);
 }
 assert.equal(allocations,1000);
 assert.equal(intermediate,0,'no allocation at a mixed old and new size');
});
