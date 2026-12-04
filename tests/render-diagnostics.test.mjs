import test from 'node:test';
import assert from 'node:assert/strict';
import {createRenderDiagnostics} from '../src/world/render-diagnostics.mjs';

test('works headless with no read callback, reporting zeros',()=>{
 const d=createRenderDiagnostics();
 const s=d.sample(0.016);
 assert.equal(s.frameTimeMs.mean,16);
 assert.equal(s.fps.smoothed,62.5);
 assert.equal(s.drawCalls.mean,0);
 assert.equal(s.memory.geometries,0);
 assert.equal(s.ring.filled,1);
});

test('rolling min/max/mean and smoothed fps track samples',()=>{
 const d=createRenderDiagnostics();
 d.sample(0.02);d.sample(0.01);d.sample(0.04);
 const s=d.snapshot();
 assert.equal(s.frameTimeMs.min,10);
 assert.equal(s.frameTimeMs.max,40);
 assert.ok(s.frameTimeMs.mean>0);
 assert.ok(s.fps.smoothed>0);
});

test('draw calls track min/max/mean via read callback',()=>{
 const calls=[100,200,300];let i=0;
 const d=createRenderDiagnostics({read:()=>({calls:calls[i++]||0,triangles:0,geometries:0,textures:0,programs:0})});
 d.sample(0.016);d.sample(0.016);d.sample(0.016);
 const s=d.snapshot();
 assert.equal(s.drawCalls.min,100);
 assert.equal(s.drawCalls.max,300);
 assert.equal(s.drawCalls.mean,200);
});

test('peak memory counters are monotonically recorded',()=>{
 const d=createRenderDiagnostics({read:()=>({calls:0,triangles:0,geometries:5,textures:2,programs:1})});
 d.sample(0.016);
 d.sample(0.016);
 assert.equal(d.snapshot().memory.geometries,5);
 assert.equal(d.snapshot().memory.textures,2);
});

test('reset clears all rolling state',()=>{
 const d=createRenderDiagnostics({read:()=>({calls:1,triangles:2,geometries:3,textures:4,programs:5})});
 d.sample(0.016);d.reset();
 const s=d.snapshot();
 assert.equal(s.frameTimeMs.mean,0);
 assert.equal(s.fps.smoothed,0);
 assert.equal(s.drawCalls.mean,0);
 assert.equal(d.filled,0);
 assert.equal(d.overflow,0);
});
