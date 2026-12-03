import test from 'node:test';
import assert from 'node:assert/strict';
import {graphSegments} from '../src/learning-trail.mjs';
import {COLLISION_TIME_PENALTY,GATE_POSITIONS,JOIN_XS,RALLY_PIECES,PRACTICE_SHIFTS,ROAD_HAZARDS,answerQuestion,applyRallyCollision,createRallyState,hasCompletedAllPieces,observeDrive,pieceAt,questionFor,stepRallyCar,taskFor} from '../src/mathsrally/model.mjs';
import {createRallyController,presentRallyDialog} from '../src/mathsrally/flow.mjs';

const answer=(state,value)=>answerQuestion(state,String(value));
function reachQuestion(state){
 const task=taskFor(state);
 if(task.type==='gate')observeDrive(state,{x:task.x,speed:1});
 if(taskFor(state).type==='station'){const s=taskFor(state);observeDrive(state,{x:s.x,speed:0});}
 return questionFor(state);
}
const newCar=()=>({x:0,speed:0,lateral:0,lateralSpeed:0});
function simulateUntil(car,condition,control,{timeout=20}={}){
 const dt=.02,steps=Math.ceil(timeout/dt);
 for(let i=0;i<steps;i++){if(condition())return true;stepRallyCar(car,control(car),dt);}
 return condition();
}
function driveToGate(car,x){
 return simulateUntil(car,()=>car.x>=x-0.015,()=>({throttle:1,brake:false,steer:0}));
}
function stopAt(car,x){
 return simulateUntil(car,()=>Math.abs(car.x-x)<=.22&&Math.abs(car.speed)<=.28,c=>{
   const remaining=x-c.x,stopping=(c.speed*c.speed)/(2*8.2)+.10;
   if(c.speed>0.03&&(remaining<=stopping||c.speed>2.1))return {throttle:0,brake:true,steer:0};
   if(c.speed<-.03)return {throttle:1,brake:false,steer:0};
   if(remaining>.055)return {throttle:1,brake:false,steer:0};
   return {throttle:0,brake:false,steer:0};
 },{timeout:15});
}

test('rally path is the exact six ordered Task Sheet functions and domains',()=>{
 assert.equal(RALLY_PIECES.length,6);
 assert.deepEqual(RALLY_PIECES.map(p=>[p.equation,p.lo,p.hi]),graphSegments.map(p=>[p.equation,p.lo,p.hi]));
 assert.deepEqual(RALLY_PIECES.map(p=>p.equation),['y = 0.5x','y = −0.5(x − 6)² + 4','y = −0.25x + 4','y = −0.5(x − 14)² + 3','y = 0.25x − 3','y = −0.5(x − 22)² + 4']);
 assert.deepEqual(RALLY_PIECES.map(p=>p.domain),[[0,4],[4,8],[8,12],[12,16],[16,20],[20,24]]);
 assert.deepEqual(GATE_POSITIONS,[0,4,8,12,16,20,24]);
});

test('the five real-road joins are continuous with heights 2, 2, 1, 1, 2',()=>{
 assert.deepEqual(JOIN_XS,[4,8,12,16,20]);
 assert.deepEqual(JOIN_XS.map(x=>[graphSegments.find(p=>p.hi===x).at(x),graphSegments.find(p=>p.lo===x).at(x)]),[[2,2],[2,2],[1,1],[1,1],[2,2]]);
});

test('each gate and key-value checkpoint requires driving and a full stop',()=>{
 const s=createRallyState();assert.deepEqual(taskFor(s),{type:'gate',x:0,label:'Start gate 0'});
 assert.equal(observeDrive(s,{x:0,speed:0}).event,'gate');
 const spot=taskFor(s);assert.equal(spot.type,'station');assert.equal(spot.x,2);
 assert.equal(observeDrive(s,{x:2,speed:.6}).triggered,false,'must stop, not merely pass the point');
 assert.equal(observeDrive(s,{x:2.3,speed:0}).triggered,false,'must park within the marked zone');
 assert.equal(observeDrive(s,{x:2.1,speed:0}).event,'parked');
 assert.equal(questionFor(s).answer,'1');assert.equal(answer(s,'1').correct,true);
 assert.equal(taskFor(s).type,'gate');assert.equal(taskFor(s).x,4);
});

test('wrong value, domain and join answers each give a non-spoiling hint and allow retry',()=>{
 const s=createRallyState();reachQuestion(s);let q=questionFor(s);
 assert.equal(q.type,'value');let result=answer(s,q.choices.find(v=>v!==q.answer));assert.equal(result.correct,false);assert.ok(result.hint);assert.ok(!result.hint.includes(q.answer));assert.equal(taskFor(s).type,'value');assert.equal(answer(s,q.answer).correct,true);
 observeDrive(s,{x:4,speed:1});q=questionFor(s);assert.equal(q.type,'domain');result=answer(s,q.choices.find(v=>v!==q.answer));assert.equal(result.correct,false);assert.ok(result.hint);assert.ok(!result.hint.includes(q.answer));assert.equal(answer(s,q.answer).correct,true);
 q=questionFor(s);assert.equal(q.type,'join');assert.ok(!q.prompt.includes(q.answer),'join prompt must not telegraph its answer');assert.equal(new Set(q.choices).size,4);result=answer(s,q.choices.find(v=>v!==q.answer));assert.equal(result.correct,false);assert.ok(result.hint);assert.ok(!result.hint.includes(q.answer));assert.equal(taskFor(s).type,'join');assert.equal(answer(s,q.answer).correct,true);
});

test('answer choices rotate positions and include plausible gap distractors without styling the correct choice',()=>{
 const positions=[];
 for(let i=0;i<6;i++){
   const s=createRallyState();s.piece=i;s.phase='value';let q=questionFor(s);positions.push(q.choices.indexOf(q.answer));
   s.phase='join';if(i<5){q=questionFor(s);assert.equal(q.choices.length,4);assert.ok(q.choices.some(c=>c.includes('gap +1')));assert.ok(q.choices.includes(q.answer));}
 }
 assert.ok(new Set(positions).size>1,'correct answer position should be shuffled across pieces');
});

test('the browser controller opens each required dialog and completes six spans, five joins, practice checks and final lap',()=>{
 const state=createRallyState(),controller=createRallyController(state),car=newCar(),openedDialogs=[];
 const present=dialog=>presentRallyDialog(dialog,{state,question:()=>openedDialogs.push(`question:${taskFor(state).type}`),story:index=>openedDialogs.push(`story:${index}`),finalLap:()=>openedDialogs.push('final-lap'),victory:()=>openedDialogs.push('victory')});
 assert.deepEqual(GATE_POSITIONS,[0,4,8,12,16,20,24]);
 for(let i=0;i<6;i++){
   const piece=RALLY_PIECES[i];
   assert.ok(driveToGate(car,piece.lo),`drive start gate for piece ${i+1}`);
   const startGate=controller.handleDrive({x:car.x,speed:car.speed});
   assert.equal(startGate.event,'gate');assert.equal(startGate.dialog,null,'start gate proceeds without a question');assert.equal(present(startGate.dialog),false);
   assert.ok(stopAt(car,piece.keyX),`brake and park on piece ${i+1} marker`);
   const parked=controller.handleDrive({x:car.x,speed:car.speed});assert.equal(parked.event,'parked');assert.equal(parked.dialog,'value','parking opens the function-value dialog');assert.equal(present(parked.dialog),true);assert.equal(openedDialogs.at(-1),'question:value');
   let q=questionFor(state);assert.equal(q.type,'value');
   let wrong=controller.answer(q.choices.find(c=>c!==q.answer));assert.equal(wrong.correct,false);assert.ok(wrong.hint);assert.equal(wrong.dialog,null);
   assert.equal(controller.answer(q.answer).correct,true);
   assert.ok(driveToGate(car,piece.hi),`drive finish gate for piece ${i+1}`);
   const endGate=controller.handleDrive({x:car.x,speed:car.speed});
   assert.equal(endGate.event,'gate');assert.equal(endGate.dialog,'domain','end gate must open the domain dialog');assert.equal(present(endGate.dialog),true);assert.equal(openedDialogs.at(-1),'question:domain');
   q=questionFor(state);assert.equal(q.type,'domain');
   wrong=controller.answer(q.choices.find(c=>c!==q.answer));assert.equal(wrong.correct,false);assert.ok(wrong.hint);assert.equal(controller.task().type,'domain','wrong answer keeps the dialog checkpoint active');
   const domainAnswer=controller.answer(q.answer);assert.equal(domainAnswer.correct,true);
   assert.equal(present(domainAnswer.dialog),true);
   if(i<5){assert.equal(openedDialogs.at(-1),'question:join');
     assert.equal(domainAnswer.dialog,'join','solved domain opens the join checkpoint');
     q=questionFor(state);assert.equal(q.type,'join');assert.equal(q.prompt.includes(q.answer),false);
     const joinX=JOIN_XS[i],joinY=RALLY_PIECES[i].at(joinX);
     assert.equal(q.answer,`f${i+1}(${joinX}) = ${joinY}; f${i+2}(${joinX}) = ${joinY}; gap 0 — continuous`);
     wrong=controller.answer(q.choices.find(c=>c!==q.answer));assert.equal(wrong.correct,false);assert.ok(wrong.hint);assert.equal(controller.task().type,'join');
     const joinAnswer=controller.answer(q.answer);assert.equal(joinAnswer.correct,true);assert.equal(joinAnswer.dialog,'story');assert.equal(present(joinAnswer.dialog),true);assert.equal(openedDialogs.at(-1),`story:${state.piece-1}`);
     assert.equal(controller.task().type,'gate');assert.equal(controller.task().x,piece.hi,'story continue advances to the next piece start gate');
   }else{
     assert.equal(openedDialogs.at(-1),'story:5');
     assert.equal(domainAnswer.dialog,'final-story','sixth domain opens the final story beat before the practice round');
     assert.deepEqual(state.completedPieces,[1,2,3,4,5,6]);
     for(let practice=0;practice<3;practice++){
       q=questionFor(state);assert.equal(q.type,'practice');assert.match(q.prompt,/shifted (upward|downward) by/);assert.equal(new Set(q.choices).size,4);
       const gap=PRACTICE_SHIFTS[practice],signedGap=gap>0?`+${gap}`:String(gap);assert.ok(q.answer.includes(`gap ${signedGap} — not continuous`));assert.equal(q.prompt.includes(q.answer),false);
       wrong=controller.answer(q.choices.find(c=>c!==q.answer));assert.equal(wrong.correct,false);assert.ok(wrong.hint);assert.equal(controller.task().type,'practice-join');
       const practiceAnswer=controller.answer(q.answer);assert.equal(practiceAnswer.correct,true);
       assert.equal(practiceAnswer.dialog,practice<2?'practice':'final-lap-intro');assert.equal(present(practiceAnswer.dialog),true);
       assert.equal(openedDialogs.at(-1),practice<2?'question:practice-join':'final-lap');
     }
   }
 }
 assert.equal(controller.task().type,'final-lap');assert.deepEqual(state.completedPieces,[1,2,3,4,5,6],'all six domains are recorded before the lap');
 assert.equal(hasCompletedAllPieces(state),true);
 assert.equal(state.answers.filter(a=>a.type==='value').length,6);assert.equal(state.answers.filter(a=>a.type==='domain').length,6);assert.equal(state.answers.filter(a=>a.type==='join').length,5);assert.equal(state.answers.filter(a=>a.type==='practice').length,3);
 assert.equal(controller.beginCrosscheck(),true);car.x=0;car.speed=0;
 assert.ok(driveToGate(car,24),'complete final cross-check lap using forward throttle');
 const finish=controller.handleDrive({x:car.x,speed:car.speed});assert.equal(finish.event,'finish');assert.equal(finish.dialog,'victory');assert.equal(present(finish.dialog),true);assert.equal(openedDialogs.at(-1),'victory');assert.equal(state.won,true);
});

test('piece 6 cannot be skipped by entering the final lap without all completed spans',()=>{
 const state=createRallyState();state.phase='final-lap';state.completedPieces=[1,2,3,4,5];
 const controller=createRallyController(state);assert.equal(hasCompletedAllPieces(state),false);assert.equal(controller.beginCrosscheck(),false);
 const finish=controller.handleDrive({x:24,speed:1});assert.equal(finish.triggered,false);assert.equal(state.won,false);
});

test('steering has gradual weight and the brake can reverse to recover from an overshot marker',()=>{
 const car=newCar();stepRallyCar(car,{throttle:1,steer:1},.05);assert.ok(car.lateral>0&&car.lateral<.1);assert.ok(car.lateralSpeed>0);
 car.x=2.3;car.speed=0;assert.ok(simulateUntil(car,()=>car.x<=2.12,c=>({throttle:0,brake:true,steer:0}),{timeout:2}));
});

test('cones are placed on the centreline with lateral room to steer around them',()=>{
 assert.equal(ROAD_HAZARDS.length,6);assert.equal(COLLISION_TIME_PENALTY,1.5);assert.ok(ROAD_HAZARDS.every(hazard=>hazard.lane===0));assert.ok(ROAD_HAZARDS.every(hazard=>hazard.x>0&&hazard.x<24));
});

test('a cone collision gives a light recoverable penalty, not a stop or soft-lock',()=>{
 const car={x:3,speed:4,lateral:0,lateralSpeed:0};applyRallyCollision(car,2);assert.equal(car.speed,2.08);assert.equal(car.lateralSpeed,-1.25);
 for(let i=0;i<30;i++)stepRallyCar(car,{throttle:1,brake:false,steer:0},.04);
 assert.ok(car.x>3);assert.ok(car.speed>0);
});

test('piece lookup clamps route endpoints to the first and last formula',()=>{assert.equal(pieceAt(-2).id,1);assert.equal(pieceAt(24).id,6);assert.equal(pieceAt(16).id,4);});

// Regression: a practice-check distractor used to show gap 0 beside the words "not continuous" (f1(4)=3, shifted f2(4)=3).
test('every join and practice choice states a gap that matches its displayed heights and its continuity verdict',()=>{
  const parseChoice=text=>{
    const match=text.match(/^f(\d)\((-?[\d.]+)\) = (-?[\d.]+); (?:shifted )?f(\d)\((-?[\d.]+)\) = (-?[\d.]+); gap ([+\-−]?\d+(?:\.\d+)?) — (not continuous|continuous)$/);
    assert.ok(match,`choice is well formed: ${text}`);
    const left=Number(match[3]),right=Number(match[6]),gap=Number(match[7].replace('−','-'));
    assert.equal(Math.round((right-left)*100)/100,gap,`gap matches the displayed heights: ${text}`);
    assert.equal(gap===0?'continuous':'not continuous',match[8],`verdict matches the gap: ${text}`);
    return match[8];
  };
  const state=createRallyState();
  for(const piece of [0,1,2,3,4]){
    state.piece=piece;state.phase='join';
    const q=questionFor(state);
    assert.equal(new Set(q.choices).size,4,'join choices are distinct');
    const verdicts=q.choices.map(parseChoice);
    assert.equal(verdicts.filter(v=>v==='continuous').length,1,`join ${piece+1}: exactly one choice is continuous`);
    assert.equal(parseChoice(q.answer),'continuous',`join ${piece+1}: the answer is the continuous one`);
  }
  state.piece=5;state.phase='practice';
  for(const practiceIndex of [0,1,2]){
    state.practiceIndex=practiceIndex;
    const q=questionFor(state);
    assert.equal(new Set(q.choices).size,4,'practice choices are distinct');
    assert.equal(parseChoice(q.answer),'not continuous',`practice ${practiceIndex+1}: the shifted answer is not continuous`);
    for(const choice of q.choices) parseChoice(choice);
    assert.equal(q.choices.filter(c=>c===q.answer).length,1);
  }
});
