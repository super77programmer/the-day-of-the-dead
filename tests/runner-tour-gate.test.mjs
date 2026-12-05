import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRunnerTourGate} from '../src/runner-tour-gate.mjs';
function fixture() {
  let t = 0;
  const wins = [], source = {};
  const gate = createRunnerTourGate({origin:'https://example.test', source, token:'nonce', now:()=>t,
    onComplete: result => wins.push(result)});
  const emit=(type,level,props={},data={})=>gate.receive({
    origin:'https://example.test',source,
    data:{channel:'path-runner/v1',token:'nonce',type,level,...data},
    ...props
  });
  return {gate, wins, emit, tick(ms){t+=ms;}};
}
test('requires launch by the active frame and all six levels in order', ()=>{
  const {emit,wins}=fixture();
  assert.equal(emit('level-finished',1),false);
  assert.equal(emit('started',1,{origin:'https://wrong.test'}),false);
  assert.equal(emit('started',1,{source:{}}),false);
  assert.equal(emit('started',1,{},{token:'stale'}),false);
  assert.equal(emit('started',1),true);
  assert.equal(emit('level-finished',6),false);
  for(let i=1;i<=6;i++) {
    assert.equal(emit('level-finished',i),true);
    assert.equal(emit('level-finished',i),false);
  }
  assert.deepEqual(wins,[{assisted:false}]);
});
test('after three distinct crashes, explicit watch and completion are needed', ()=>{
  const {emit,gate,wins}=fixture();
  emit('started',1);
  for(let i=1;i<=3;i++){
    assert.equal(emit('crashed',1,{},{attempt:i}),true);
    assert.equal(emit('crashed',1,{},{attempt:i}),false);
    assert.equal(gate.state().canWatch,i===3);
  }
  assert.equal(emit('watch-finished'),false);
  assert.equal(gate.beginWatch(),true);
  assert.equal(gate.beginWatch(),false);
  assert.equal(emit('level-finished',1),false);
  assert.equal(emit('watch-finished'),true);
  assert.deepEqual(wins,[{assisted:true}]);
});
test('timer only starts on play and never finishes automatically', ()=>{
  const {emit,gate,wins,tick}=fixture();
  tick(240000);
  assert.equal(gate.beginWatch(),false);
  emit('started',1);
  tick(239999);
  assert.equal(gate.beginWatch(),false);
  tick(1);
  assert.equal(gate.beginWatch(),true);
  assert.deepEqual(wins,[]);
});
test('disposing invalidates a stale frame without granting completion', ()=>{
  const {emit,gate,wins}=fixture();
  emit('started',1);
  gate.dispose();
  assert.equal(emit('level-finished',1),false);
  assert.equal(gate.beginWatch(),false);
  assert.deepEqual(wins,[]);
});

import {readRunnerSummary,resolveAcademicRunnerURL} from '../src/runner-tour-gate.mjs';

test('only the same-origin runner HTML can be configured',()=>{
  const base='https://tour.example/app/';
  assert.equal(resolveAcademicRunnerURL('/project/runner3d.html',base)?.href,'https://tour.example/project/runner3d.html');
  for(const invalid of ['',undefined,'https://bad.example/runner3d.html','canvas.html','data:text/html,runner3d.html','https://user:pass@tour.example/runner3d.html']){
    assert.equal(resolveAcademicRunnerURL(invalid,base),null);
  }
});

test('runner summary is display-only and checked against the active frame',()=>{
  const origin='https://tour.example',source={};
  const event={origin,source,data:{source:'path-of-remembrance-runner',type:'runner:complete',version:1,
    completed:true,stageCount:6,stagesCompleted:6,totalTimeSeconds:376.3,retries:2}};
  assert.equal(readRunnerSummary(event,{origin,source,done:false}),null);
  assert.equal(readRunnerSummary(event,{origin,source:{},done:true}),null);
  assert.equal(readRunnerSummary(event,{origin:'https://bad.example',source,done:true}),null);
  assert.deepEqual(readRunnerSummary(event,{origin,source,done:true}),{seconds:376.3,retries:2});
  assert.equal(readRunnerSummary({...event,data:{...event.data,stagesCompleted:5}},{origin,source,done:true}),null);
});
