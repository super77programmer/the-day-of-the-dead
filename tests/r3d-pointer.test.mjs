import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';

function open(initialMode='running') {
  const source = readFileSync(new URL('../src/scene.js', import.meta.url), 'utf8');
  const start = source.indexOf('  // One pointer stream');
  const end = source.indexOf('  hud.button.addEventListener', start);
  assert.ok(start >= 0 && end > start, 'loads the production handler block');
  assert.doesNotMatch(source, /addEventListener\(['"]touch(?:start|end)['"]/);
  const listeners = new Map();
  const canvas = {style:{}, setPointerCapture(){}, addEventListener(type, fn){listeners.set(type, fn);}};
  const state = vm.createContext({renderer:{domElement:canvas}, mode:initialMode, pending:0,
    activated:0, activate(){state.activated++;}, touchId:-1, touchX:0, touchY:0,
    LEFT:1, RIGHT:2, JUMP:4, SLIDE:8});
  vm.runInContext(source.slice(start,end),state);
  assert.equal(canvas.style.touchAction,'none');
  const fire=(type,x,y,id=1,isPrimary=true) => listeners.get(type)?.({pointerId:id,pointerType:'touch',isPrimary,clientX:x,clientY:y});
  return {fire,state};
}
test('one horizontal swipe queues one action even if a legacy touchend arrives next tick',()=>{
  const {fire,state}=open();
  fire('pointerdown',100,100); fire('pointerup',40,102);
  assert.equal(state.pending,1);
  state.pending=0;
  fire('touchend',40,102); fire('pointerup',40,102);
  assert.equal(state.pending,0);
});
test('up jumps, down slides, and a running tap does neither',()=>{
  const {fire,state}=open();
  for(const [y,expected] of [[55,4],[150,8],[108,0]]) {
    state.pending=0;
    fire('pointerdown',100,100); fire('pointerup',102,y);
    assert.equal(state.pending,expected);
  }
});
test('ignores secondary touches and drops cancelled gestures',()=>{
  const {fire,state}=open();
  fire('pointerdown',100,100); fire('pointerdown',150,100,2,false);
  fire('pointercancel',150,100,2,false); fire('pointerup',150,100);
  assert.equal(state.pending,2);
  state.pending=0;
  for(const cancel of ['pointercancel','lostpointercapture']) {
    fire('pointerdown',100,100); fire(cancel,100,100); fire('pointerup',150,100);
    assert.equal(state.pending,0);
  }
});
test('a tap starts the idle game but a swipe does not',()=>{
  const {fire,state}=open('ready');
  fire('pointerdown',100,100); fire('pointerup',40,100);
  assert.equal(state.activated,0);
  fire('pointerdown',100,100); fire('pointerup',103,102);
  assert.equal(state.activated,1);
});
