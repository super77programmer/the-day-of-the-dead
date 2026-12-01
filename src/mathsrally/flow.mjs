import {answerQuestion,beginCrosscheck,observeDrive,taskFor} from './model.mjs';

/** Shared page/test controller: maps the model transitions to the dialogs the game must render. */
export function presentRallyDialog(dialog,{state,question,story,finalLap,victory}){
 if(dialog==='value'||dialog==='domain'||dialog==='join'||dialog==='practice'){question();return true;}
 if(dialog==='story'){story(state.piece-1);return true;}
 if(dialog==='final-story'){story(5);return true;}
 if(dialog==='final-lap-intro'){finalLap();return true;}
 if(dialog==='victory'){victory();return true;}
 return false;
}

export function createRallyController(state){
 return {
  state,
  handleDrive(position){
   const result=observeDrive(state,position);
   if(!result.triggered)return {...result,dialog:null};
   let dialog=null;
   if(result.event==='parked')dialog='value';
   else if(result.event==='gate'&&taskFor(state).type==='domain')dialog='domain';
   else if(result.event==='finish')dialog='victory';
   return {...result,dialog};
  },
  answer(value){
   const result=answerQuestion(state,String(value));
   if(!result.correct)return {...result,dialog:null};
   if(result.next?.type==='join')result.dialog='join';
   else if(result.questionType==='domain'&&result.next?.type==='practice-join')result.dialog='final-story';
   else if(result.next?.type==='practice-join')result.dialog='practice';
   else if(result.next?.type==='final-lap')result.dialog='final-lap-intro';
   else if(result.next?.type==='gate'&&state.phase==='start-gate')result.dialog='story';
   else result.dialog=null;
   return result;
  },
  beginCrosscheck(){return beginCrosscheck(state);},
  task(){return taskFor(state);},
 };
}
