import {graphSegments} from '../learning-trail.mjs';

export const JOIN_XS=Object.freeze([4,8,12,16,20]);
export const RALLY_PIECES=Object.freeze(graphSegments.map((piece,index)=>Object.freeze({
  ...piece, index, domain:[piece.lo,piece.hi],
  keyX:piece.kind==='parabola'?(piece.lo+piece.hi)/2:(piece.lo+piece.hi)/2,
  keyY:piece.at((piece.lo+piece.hi)/2),
})));
export const GATE_POSITIONS=Object.freeze([0,4,8,12,16,20,24]);
const round=(n,d=2)=>Number(n.toFixed(d));

/** @typedef {{piece:number,phase:string,completedPieces:number[],answers:Array<{type:string,piece:number,answer:string}>,wrong:number,won:boolean,crosscheckStart:number|null}} RallyState */
/** @typedef {{type:'gate',x:number,label:string}|{type:'station',x:number,y:number,piece:number}|{type:'value',piece:number,x:number,y:number}|{type:'domain',piece:number,lo:number,hi:number}|{type:'join',x:number,y:number,left:number,right:number}|{type:'final-lap',from:number,to:number}|{type:'complete'}} RallyTask */
/** @returns {RallyState} */
export function createRallyState(){
  return {piece:0,phase:'start-gate',completedPieces:[],answers:[],wrong:0,won:false,crosscheckStart:null};
}
/** @param {RallyState} state @returns {RallyTask} */
export function taskFor(state){
  if(state.won)return {type:'complete'};
  if(state.phase==='start-gate')return {type:'gate',x:RALLY_PIECES[state.piece].lo,label:`Start gate ${RALLY_PIECES[state.piece].lo}`};
  if(state.phase==='station')return {type:'station',x:RALLY_PIECES[state.piece].keyX,y:RALLY_PIECES[state.piece].keyY,piece:state.piece+1};
  if(state.phase==='value')return {type:'value',piece:state.piece+1,x:RALLY_PIECES[state.piece].keyX,y:RALLY_PIECES[state.piece].keyY};
  if(state.phase==='end-gate')return {type:'gate',x:RALLY_PIECES[state.piece].hi,label:`Finish gate ${RALLY_PIECES[state.piece].hi}`};
  if(state.phase==='domain')return {type:'domain',piece:state.piece+1,lo:RALLY_PIECES[state.piece].lo,hi:RALLY_PIECES[state.piece].hi};
  if(state.phase==='join')return {type:'join',x:JOIN_XS[state.piece],y:RALLY_PIECES[state.piece].at(JOIN_XS[state.piece]),left:state.piece+1,right:state.piece+2};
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
  if(task.type==='final-lap'&&x>=24){state.won=true;return {triggered:true,event:'finish',task,state};}
  return {triggered:false,state};
}
export function questionFor(state){
  const task=taskFor(state);
  if(task.type==='value')return {type:'value',prompt:`You parked at x = ${task.x}. What is f${task.piece}(x)?`,answer:String(round(task.y)),choices:[round(task.y),round(task.y+1),round(task.y-1)].sort((a,b)=>a-b).map(String),hint:`Substitute x = ${task.x} into ${RALLY_PIECES[state.piece].equation}.`};
  if(task.type==='domain')return {type:'domain',prompt:`Which domain did the gates mark for piece ${task.piece}?`,answer:`${task.lo} ≤ x ≤ ${task.hi}`,choices:[`${task.lo} ≤ x ≤ ${task.hi}`,`${task.lo-4} ≤ x ≤ ${task.hi}`,`${task.lo} ≤ x ≤ ${task.hi+4}`],hint:`Read the numbered gates you just drove through: the first is x = ${task.lo}, the second x = ${task.hi}.`};
  if(task.type==='join')return {type:'join',prompt:`At x = ${task.x}, both neighbouring road pieces meet at y = ${round(task.y)}. Is the path continuous here?`,answer:'yes',choices:['yes','no'],hint:`Evaluate both neighbours at x = ${task.x}. They give ${round(RALLY_PIECES[state.piece].at(task.x))} and ${round(RALLY_PIECES[state.piece+1].at(task.x))}; equal heights mean no gap.`};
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
    else if(q.type==='domain')state.phase=state.piece<5?'join':'final-lap';
    else if(q.type==='join'){state.completedPieces.push(state.piece+1);state.piece++;state.phase='start-gate';}
    return {correct:true,state,next:taskFor(state)};
  }
  state.wrong++;
  return {correct:false,state,hint:q.hint,attempt:state.wrong};
}
export function beginCrosscheck(state){
  if(state.phase!=='final-lap')return false;
  state.crosscheckStart=0;
  return true;
}
export function pieceAt(x){
  const safe=Math.max(0,Math.min(24,x));
  return RALLY_PIECES.find((p,i)=>safe<=p.hi||i===5)??RALLY_PIECES[5];
}
