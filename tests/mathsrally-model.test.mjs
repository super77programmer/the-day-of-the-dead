import test from 'node:test';
import assert from 'node:assert/strict';
import {graphSegments} from '../src/learning-trail.mjs';
import {GATE_POSITIONS,JOIN_XS,RALLY_PIECES,answerQuestion,beginCrosscheck,createRallyState,observeDrive,pieceAt,questionFor,taskFor} from '../src/mathsrally/model.mjs';

const answer=(state,value)=>answerQuestion(state,String(value));
function reachQuestion(state){
  const task=taskFor(state);
  if(task.type==='gate')observeDrive(state,{x:task.x,speed:1});
  if(taskFor(state).type==='station'){const s=taskFor(state);observeDrive(state,{x:s.x,speed:0});}
  return questionFor(state);
}

test('rally path is the exact six ordered Task Sheet functions and domains',()=>{
 assert.equal(RALLY_PIECES.length,6);assert.deepEqual(RALLY_PIECES.map(p=>[p.equation,p.lo,p.hi]),graphSegments.map(p=>[p.equation,p.lo,p.hi]));
 assert.deepEqual(RALLY_PIECES.map(p=>p.equation),['y = 0.5x','y = −0.5(x − 6)² + 4','y = −0.25x + 4','y = −0.5(x − 14)² + 3','y = 0.25x − 3','y = −0.5(x − 22)² + 4']);
 assert.deepEqual(RALLY_PIECES.map(p=>p.domain),[[0,4],[4,8],[8,12],[12,16],[16,20],[20,24]]);
 assert.deepEqual(GATE_POSITIONS,[0,4,8,12,16,20,24]);
 assert.deepEqual(RALLY_PIECES.map(p=>p.keyY),[1,4,1.5,3,1.5,4]);
});

test('the five joins are continuous and every endpoint has matching values',()=>{
 assert.deepEqual(JOIN_XS,[4,8,12,16,20]);
 assert.deepEqual(JOIN_XS.map(x=>[graphSegments.find(p=>p.hi===x).at(x),graphSegments.find(p=>p.lo===x).at(x)]),[[2,2],[2,2],[1,1],[1,1],[2,2]]);
});

test('each domain gate and key-value parking checkpoint must be driven to',()=>{
 const s=createRallyState();assert.deepEqual(taskFor(s),{type:'gate',x:0,label:'Start gate 0'});
 assert.equal(observeDrive(s,{x:0,speed:0}).event,'gate');
 const spot=taskFor(s);assert.equal(spot.type,'station');assert.equal(spot.x,2);
 assert.equal(observeDrive(s,{x:2,speed:.6}).triggered,false,'must be stopped, not merely pass the point');
 assert.equal(observeDrive(s,{x:2.3,speed:0}).triggered,false,'must park within the marked zone');
 assert.equal(observeDrive(s,{x:2.1,speed:0}).event,'parked');
 assert.equal(questionFor(s).answer,'1');
 assert.equal(answer(s,'1').correct,true);assert.equal(taskFor(s).type,'gate');assert.equal(taskFor(s).x,4);
});

test('wrong answers hint and retry without advancing; correct function values and domains unlock',()=>{
 const s=createRallyState();reachQuestion(s);let r=answer(s,'3');assert.equal(r.correct,false);assert.match(r.hint,/Substitute x = 2/);assert.equal(taskFor(s).type,'value');
 assert.equal(answer(s,'1').correct,true);observeDrive(s,{x:4,speed:1});assert.equal(taskFor(s).type,'domain');
 const q=questionFor(s);assert.equal(q.answer,'0 ≤ x ≤ 4');assert.equal(answer(s,'4 ≤ x ≤ 8').correct,false);assert.equal(taskFor(s).type,'domain');assert.equal(answer(s,q.answer).correct,true);assert.equal(taskFor(s).type,'join');
});

test('end-to-end state machine checks six values, six domains, five joins, then a full final lap',()=>{
 const state=createRallyState();
 for(let i=0;i<6;i++){
   const piece=RALLY_PIECES[i];
   if(i===0||state.phase==='start-gate')observeDrive(state,{x:piece.lo,speed:1});
   assert.equal(taskFor(state).type,'station');
   assert.equal(observeDrive(state,{x:piece.keyX,speed:0}).event,'parked');
   const v=questionFor(state);assert.equal(answer(state,v.answer).correct,true);
   assert.equal(observeDrive(state,{x:piece.hi,speed:1}).event,'gate');
   const d=questionFor(state);assert.equal(d.type,'domain');assert.equal(answer(state,d.answer).correct,true);
   if(i<5){const j=questionFor(state);assert.equal(j.type,'join');assert.equal(answer(state,'no').correct,false);assert.equal(answer(state,'yes').correct,true);}
 }
 assert.equal(taskFor(state).type,'final-lap');assert.equal(state.completedPieces.length,5);assert.equal(state.answers.filter(a=>a.type==='join').length,5);
 assert.equal(beginCrosscheck(state),true);assert.equal(observeDrive(state,{x:23.99,speed:1}).triggered,false);assert.equal(observeDrive(state,{x:24,speed:1}).event,'finish');assert.equal(state.won,true);
});

test('piece lookup clamps route endpoints to the first and last formula',()=>{assert.equal(pieceAt(-2).id,1);assert.equal(pieceAt(24).id,6);assert.equal(pieceAt(16).id,4);});
