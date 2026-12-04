import {graphSegments} from '../learning-trail.mjs';

export const JOIN_XS=Object.freeze([4,8,12,16,20]);
export const RALLY_PIECES=Object.freeze(graphSegments.map((piece,index)=>Object.freeze({
  ...piece, index, domain:[piece.lo,piece.hi],
  keyX:piece.kind==='parabola'?(piece.lo+piece.hi)/2:(piece.lo+piece.hi)/2,
  keyY:piece.at((piece.lo+piece.hi)/2),
})));
export const GATE_POSITIONS=Object.freeze([0,4,8,12,16,20,24]);
export const ROAD_HAZARDS=Object.freeze([3.25,7.15,11.1,15.05,19.1,22.8].map(x=>Object.freeze({x,lane:0})));
export const COLLISION_TIME_PENALTY=1.5;
export const PRACTICE_JOIN_INDICES=Object.freeze([0,2,4]);
export const PRACTICE_SHIFTS=Object.freeze([1,-1,2]);
const round=(n,d=2)=>Number(n.toFixed(d));
/** Deterministic option order keeps questions stable while avoiding a fixed correct-answer position. */
function shuffled(items,seed){
  const result=[...items];let value=(seed+1)*2654435761>>>0;
  for(let i=result.length-1;i>0;i--){value=(value*1664525+1013904223)>>>0;const j=value%(i+1);[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
/**
 * Fixed integration step for the rally car. The frame delta is consumed in whole
 * 1/120 s slices and the leftover is carried on the car, so the same elapsed time
 * always produces the same distance and steering at 30, 60, 144 or 240 FPS.
 */
export const RALLY_STEP = 1 / 120;

/** One fixed slice of rally physics. */
function stepRallyCarOnce(car,throttle,brake,steer,step){
  if(throttle)car.speed=Math.min(5.4,car.speed+3.1*step);
  else car.speed*=Math.exp(-.55*step);
  if(brake)car.speed=car.speed>0?Math.max(0,car.speed-8.2*step):Math.max(-1.4,car.speed-2.4*step);
  if(!throttle&&!brake&&Math.abs(car.speed)<.015)car.speed=0;
  car.x=Math.max(0,Math.min(24,car.x+car.speed*step));
  car.lateralSpeed+=steer*11*step;
  car.lateralSpeed*=Math.exp(-3.8*step);
  car.lateral=Math.max(-3.25,Math.min(3.25,car.lateral+car.lateralSpeed*step));
  return car;
}

/**
 * Small, forgiving rally handling model: brake/reverse can always recover from
 * overshooting a marker. The frame delta is integrated in fixed RALLY_STEP slices
 * so a slow machine and a fast one drive identically.
 */
export function stepRallyCar(car,{throttle=0,brake=false,steer=0},dt){
  const frame=Math.max(0,Math.min(.05,dt));
  const remaining=frame+(car.remainder??0);
  // The epsilon keeps floating-point drift from losing a whole step: without it a
  // run that should consume 240 steps can end up consuming 239, and the same
  // elapsed time would no longer mean the same thing at every frame rate.
  const steps=Math.floor(remaining/RALLY_STEP+1e-9);
  car.remainder=Math.max(0,remaining-steps*RALLY_STEP);
  for(let i=0;i<steps;i++)stepRallyCarOnce(car,throttle,brake,steer,RALLY_STEP);
  return car;
}

/** A fresh rally car, optionally starting from a resting position. */
export function createRallyCar(){return {x:0,speed:0,lateral:0,lateralSpeed:0,remainder:0};}
/** A clipped cone slows a moving car and nudges it away, but never immobilizes forward progress. */
export function applyRallyCollision(car,obstacleLane=0){
  car.speed=car.speed>0?Math.max(.45,car.speed*.52):car.speed*.52;
  car.lateralSpeed+=car.lateral>=obstacleLane?1.25:-1.25;
  return car;
}

/** @typedef {{piece:number,phase:string,completedPieces:number[],answers:Array<{type:string,piece:number,answer:string}>,wrong:number,won:boolean,crosscheckStart:number|null,practiceIndex:number}} RallyState */
/** @typedef {{type:'gate',x:number,label:string}|{type:'station',x:number,y:number,piece:number}|{type:'value',piece:number,x:number,y:number}|{type:'domain',piece:number,lo:number,hi:number}|{type:'join',x:number,left:number,right:number}|{type:'practice-join',practiceIndex:number,joinIndex:number,x:number,left:number,right:number,shift:number}|{type:'final-lap',from:number,to:number}|{type:'complete'}} RallyTask */
/** @returns {RallyState} */
export function createRallyState(){
  return {piece:0,phase:'start-gate',completedPieces:[],answers:[],wrong:0,won:false,crosscheckStart:null,practiceIndex:0};
}
/** Reset a rally run in place (restart loop). Keeps the same objects so callers can hold references. */
export function resetRallyState(state){
  state.piece=0;state.phase='start-gate';state.completedPieces.length=0;state.answers.length=0;state.wrong=0;state.won=false;state.crosscheckStart=null;state.practiceIndex=0;
  return state;
}
/** @param {RallyState} state @returns {RallyTask} */
export function taskFor(state){
  if(state.won)return {type:'complete'};
  if(state.phase==='start-gate')return {type:'gate',x:RALLY_PIECES[state.piece].lo,label:`Start gate ${RALLY_PIECES[state.piece].lo}`};
  if(state.phase==='station')return {type:'station',x:RALLY_PIECES[state.piece].keyX,y:RALLY_PIECES[state.piece].keyY,piece:state.piece+1};
  if(state.phase==='value')return {type:'value',piece:state.piece+1,x:RALLY_PIECES[state.piece].keyX,y:RALLY_PIECES[state.piece].keyY};
  if(state.phase==='end-gate')return {type:'gate',x:RALLY_PIECES[state.piece].hi,label:`Finish gate ${RALLY_PIECES[state.piece].hi}`};
  if(state.phase==='domain')return {type:'domain',piece:state.piece+1,lo:RALLY_PIECES[state.piece].lo,hi:RALLY_PIECES[state.piece].hi};
  if(state.phase==='join')return {type:'join',x:JOIN_XS[state.piece],left:state.piece+1,right:state.piece+2};
  if(state.phase==='practice'){
    const joinIndex=PRACTICE_JOIN_INDICES[state.practiceIndex];
    return {type:'practice-join',practiceIndex:state.practiceIndex,joinIndex,x:JOIN_XS[joinIndex],left:joinIndex+1,right:joinIndex+2,shift:PRACTICE_SHIFTS[state.practiceIndex]};
  }
  if(state.phase==='final-lap')return {type:'final-lap',from:0,to:24};
  return {type:'complete'};
}
/** @param {RallyState} state @param {{x:number,speed?:number}} drive @returns {{triggered:boolean,event?:'gate'|'parked'|'finish',task?:RallyTask,state:RallyState}} */
export function observeDrive(state,{x,speed=0}){
  if(state.won||!Number.isFinite(x))return {triggered:false,state};
  const task=taskFor(state);
  if(task.type==='gate'&&x>=task.x-0.015){
    state.phase=state.phase==='start-gate'?'station':'domain';
    return {triggered:true,event:'gate',task,state};
  }
  if(task.type==='station'&&Math.abs(x-task.x)<=0.22&&Math.abs(speed)<=0.28){
    state.phase='value';
    return {triggered:true,event:'parked',task,state};
  }
  if(task.type==='final-lap'&&x>=24&&hasCompletedAllPieces(state)){state.won=true;return {triggered:true,event:'finish',task,state};}
  return {triggered:false,state};
}
export function questionFor(state){
  const task=taskFor(state),index=state.piece;
  if(task.type==='value'){
    const value=round(task.y);
    return {type:'value',prompt:`You parked at x = ${task.x}. Evaluate the current road function, f${task.piece}(x).`,answer:String(value),choices:shuffled([String(value),String(round(value+1)),String(round(value-1))],index+11),hint:`Substitute x = ${task.x} into ${RALLY_PIECES[index].equation}, then simplify.`};
  }
  if(task.type==='domain'){
    const answer=`${task.lo} ≤ x ≤ ${task.hi}`;
    return {type:'domain',prompt:`Use the start and finish gates you crossed. What is the domain of piece ${task.piece}?`,answer,choices:shuffled([answer,`${task.lo-1} ≤ x ≤ ${task.hi}`,`${task.lo} ≤ x ≤ ${task.hi+1}`],index+23),hint:'The domain includes the x-coordinates of both endpoint gates. Include each endpoint.'};
  }
  if(task.type==='join'){
    const x=task.x,leftId=task.left,rightId=task.right;
    const left=round(RALLY_PIECES[index].at(x)),right=round(RALLY_PIECES[index+1].at(x));
    const answer=`f${leftId}(${x}) = ${left}; f${rightId}(${x}) = ${right}; gap ${round(right-left)} — continuous`;
    const wrongA=`f${leftId}(${x}) = ${left}; f${rightId}(${x}) = ${round(right+1)}; gap +1 — not continuous`;
    const wrongB=`f${leftId}(${x}) = ${round(left-1)}; f${rightId}(${x}) = ${right}; gap +1 — not continuous`;
    const wrongC=`f${leftId}(${x}) = ${left}; f${rightId}(${x}) = ${round(right-1)}; gap −1 — not continuous`;
    return {type:'join',prompt:`At x = ${x}, evaluate f${leftId} and f${rightId}. Compute the signed gap (right output − left output). Which result is correct?`,answer,choices:shuffled([answer,wrongA,wrongB,wrongC],index+37),hint:`Substitute x = ${x} into both displayed formulas, then subtract the left output from the right output.`};
  }
  if(task.type==='practice-join'){
    const {x,left:leftId,right:rightId,shift,practiceIndex}=task;
    const left=round(RALLY_PIECES[leftId-1].at(x)),originalRight=round(RALLY_PIECES[rightId-1].at(x));
    const right=round(originalRight+shift),signed=value=>value>0?`+${value}`:String(value),direction=shift>0?`upward by ${shift}`:`downward by ${Math.abs(shift)}`;
    // Every choice states its gap and its verdict from the heights it displays, so no distractor can contradict itself.
    const describe=(leftValue,rightValue,shifted)=>{const gap=round(rightValue-leftValue);return `f${leftId}(${x}) = ${leftValue}; ${shifted?'shifted ':''}f${rightId}(${x}) = ${rightValue}; gap ${signed(gap)} — ${gap===0?'continuous':'not continuous'}`;};
    const answer=describe(left,right,true);
    // Shift the left height by one in whichever direction still leaves a non-zero gap.
    const wrongLeft=[round(left+1),round(left-1)].find(value=>round(right-value)!==0);
    const wrongA=describe(left,originalRight,false);
    const wrongB=describe(wrongLeft,right,true);
    const wrongC=describe(left,round(originalRight-shift),true);
    return {type:'practice',prompt:`Practice blueprint at x = ${x}: the right-hand span ${rightId} is shifted ${direction}. Compute both heights and the signed gap (right − left). Is this version continuous?`,answer,choices:shuffled([answer,wrongA,wrongB,wrongC],practiceIndex+59),hint:`Evaluate the unshifted left function. Apply the stated vertical shift to the right function, then subtract left from right.`};
  }
  return null;
}
/** @param {RallyState} state @param {string} answer */
export function answerQuestion(state,answer){
  const q=questionFor(state);
  if(!q)return {correct:false,state,hint:'Drive to the marked checkpoint first.'};
  if(String(answer)===q.answer){
    state.answers.push({type:q.type,piece:state.piece+1,answer:q.answer});
    state.wrong=0;
    if(q.type==='value')state.phase='end-gate';
    else if(q.type==='domain'){
      const completed=state.piece+1;
      if(!state.completedPieces.includes(completed))state.completedPieces.push(completed);
      state.phase=state.piece<5?'join':'practice';
      if(state.piece===5)state.practiceIndex=0;
    }
    else if(q.type==='join'){state.piece++;state.phase='start-gate';}
    else if(q.type==='practice'){state.practiceIndex++;if(state.practiceIndex>=PRACTICE_JOIN_INDICES.length)state.phase='final-lap';}
    return {correct:true,state,next:taskFor(state),questionType:q.type};
  }
  state.wrong++;
  return {correct:false,state,hint:q.hint,attempt:state.wrong,questionType:q.type};
}
export function hasCompletedAllPieces(state){
  return Array.from({length:6},(_,index)=>index+1).every(piece=>state.completedPieces.includes(piece));
}
export function beginCrosscheck(state){
  if(state.phase!=='final-lap'||!hasCompletedAllPieces(state))return false;
  state.crosscheckStart=0;
  return true;
}
export function pieceAt(x){
  const safe=Math.max(0,Math.min(24,x));
  return RALLY_PIECES.find((p,i)=>safe<=p.hi||i===5)??RALLY_PIECES[5];
}
