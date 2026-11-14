import test from 'node:test';
import assert from 'node:assert/strict';
import {renderWithFrameCounters} from '../src/frame-counters.mjs';

function rendererInfo() {
  return {autoReset:true,render:{calls:99,triangles:999},reset(){this.render.calls=0;this.render.triangles=0;}};
}

test('frame counters include every composer pass and do not accumulate across frames',()=>{
  const info=rendererInfo();
  const pass=(calls,triangles)=>{if(info.autoReset)info.reset();info.render.calls+=calls;info.render.triangles+=triangles;};
  renderWithFrameCounters(info,()=>{pass(100,10000);pass(4,8);pass(1,2);});
  assert.deepEqual(info.render,{calls:105,triangles:10010});
  assert.equal(info.autoReset,true);
  renderWithFrameCounters(info,()=>pass(12,1200));
  assert.deepEqual(info.render,{calls:12,triangles:1200});
});

test('frame accounting restores renderer policy when rendering fails',()=>{
  const info=rendererInfo();
  assert.throws(()=>renderWithFrameCounters(info,()=>{throw new Error('context lost');}),/context lost/);
  assert.equal(info.autoReset,true);
  info.autoReset=false;
  renderWithFrameCounters(info,()=>{});
  assert.equal(info.autoReset,false);
});
