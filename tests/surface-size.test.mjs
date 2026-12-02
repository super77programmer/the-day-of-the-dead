import test from 'node:test';
import assert from 'node:assert/strict';
import {planSurfaceResize,applySurfaceResize} from '../src/world/surface-size.mjs';
import {createSurfaceSizer} from '../src/world/surface-size.mjs';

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
  setPixelRatio(){intermediate++;},setSize(){intermediate++;}};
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

/** Minimal stand-in that counts drawing-buffer reallocations the way a canvas does. */
function fakeRenderer(width=300,height=150,ratio=1){
 const calls={setPixelRatio:0,setSize:0,reallocations:0};
 return {calls,
  getSize(target){return target.set(width,height);},
  getPixelRatio(){return ratio;},
  setPixelRatio(value){calls.setPixelRatio++;ratio=value;calls.setSize++;calls.reallocations++;},
  setSize(w,h){calls.setSize++;calls.reallocations++;width=w;height=h;},
  get width(){return width;},get height(){return height;}};
}
function fakeComposer(){const calls={setPixelRatio:0,setSize:0};return {calls,setPixelRatio(){calls.setPixelRatio++;},setSize(){calls.setSize++;}};}

test('an unchanged surface is not reallocated after the first sizing',()=>{
 const sizer=createSurfaceSizer(),renderer=fakeRenderer(1280,720,0.85);
 const first=sizer.sync(renderer,undefined,1280,720,0.85);
 assert.deepEqual(first,{ratioChanged:false,sizeChanged:false,composerSynced:false});
 assert.equal(renderer.calls.reallocations,1,'the first sync must establish the canvas CSS size');
 // A spurious ResizeObserver callback at the same size must still cost nothing.
 for(let i=0;i<5;i++)sizer.sync(renderer,undefined,1280,720,0.85);
 assert.equal(renderer.calls.reallocations,1);assert.equal(renderer.calls.setSize,1);
});

test('a host matching the default canvas size is still styled once',()=>{
 const sizer=createSurfaceSizer(),renderer=fakeRenderer(300,150,1);
 sizer.sync(renderer,undefined,300,150,0.85);
 assert.equal(renderer.calls.setPixelRatio,1);
 assert.equal(renderer.calls.setSize,2,'ratio change plus the one-time CSS sizing');
 sizer.sync(renderer,undefined,300,150,0.85);
 assert.equal(renderer.calls.setSize,2,'and nothing further on a repeat');
});

test('a pixel-ratio-only change reallocates once, not twice',()=>{
 const sizer=createSurfaceSizer(),renderer=fakeRenderer(1280,720,1);
 sizer.sync(renderer,undefined,1280,720,1);
 const baseline=renderer.calls.reallocations;
 const applied=sizer.sync(renderer,undefined,1280,720,0.72);
 assert.deepEqual(applied,{ratioChanged:true,sizeChanged:false,composerSynced:false});
 assert.equal(renderer.calls.setPixelRatio,1);
 assert.equal(renderer.calls.reallocations-baseline,1,'setPixelRatio already resizes; no second setSize');
 assert.equal(renderer.width,1280);assert.equal(renderer.height,720);
});

test('a size-only change reallocates once and keeps the pixel ratio',()=>{
 const sizer=createSurfaceSizer(),renderer=fakeRenderer(1280,720,0.85);
 sizer.sync(renderer,undefined,1280,720,0.85);
 const baseline=renderer.calls.reallocations;
 const applied=sizer.sync(renderer,undefined,390,844,0.85);
 assert.deepEqual(applied,{ratioChanged:false,sizeChanged:true,composerSynced:false});
 assert.equal(renderer.calls.setPixelRatio,0);assert.equal(renderer.calls.reallocations-baseline,1);
 assert.equal(renderer.width,390);assert.equal(renderer.height,844);
});

test('the first sync establishes the surface',()=>{
 const sizer=createSurfaceSizer(),renderer=fakeRenderer();
 const applied=sizer.sync(renderer,undefined,1280,720,0.85);
 assert.equal(applied.ratioChanged,true);assert.equal(applied.sizeChanged,true);
 assert.equal(renderer.width,1280);assert.equal(renderer.height,720);
});

test('a new composer is sized once and then left alone',()=>{
 const sizer=createSurfaceSizer(),renderer=fakeRenderer(1280,720,0.85),composer=fakeComposer();
 assert.equal(sizer.sync(renderer,composer,1280,720,0.85).composerSynced,true);
 assert.deepEqual(composer.calls,{setPixelRatio:1,setSize:1});
 sizer.sync(renderer,composer,1280,720,0.85);
 assert.deepEqual(composer.calls,{setPixelRatio:1,setSize:1},'unchanged composer is not resized again');
 sizer.sync(renderer,composer,1280,720,0.72);
 assert.deepEqual(composer.calls,{setPixelRatio:2,setSize:2});
});

test('a composer recreated after disposal is sized again',()=>{
 const sizer=createSurfaceSizer(),renderer=fakeRenderer(1280,720,0.85);
 const first=fakeComposer(),second=fakeComposer();
 sizer.sync(renderer,first,1280,720,0.85);
 sizer.sync(renderer,undefined,1280,720,0.85);
 assert.equal(sizer.sync(renderer,second,1280,720,0.85).composerSynced,true);
 assert.deepEqual(second.calls,{setPixelRatio:1,setSize:1});
});

test('resizing the host also resizes the composer',()=>{
 const sizer=createSurfaceSizer(),renderer=fakeRenderer(1280,720,1),composer=fakeComposer();
 sizer.sync(renderer,composer,1280,720,1);
 const applied=sizer.sync(renderer,composer,640,480,1);
 assert.equal(applied.sizeChanged,true);assert.equal(applied.composerSynced,true);
 assert.deepEqual(composer.calls,{setPixelRatio:1,setSize:2},'ratio unchanged, so only setSize is needed');
});
