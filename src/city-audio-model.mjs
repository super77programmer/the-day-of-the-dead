/** Owns one explicitly enabled music engine, including late asynchronous loads. */
export function createSoundSession({load,start,onState=(_state)=>{}}){
 let enabled=false,disposed=false,revision=0,engine,loaded,loading,pending,state={position:[0,1.75,0],paused:false,ducked:false};
 function off(){enabled=false;revision++;engine?.stop();engine=undefined;onState('off');}
 function enable(){
  if(disposed)return Promise.resolve(false);if(enabled&&pending)return pending;if(enabled&&engine)return Promise.resolve(true);
  enabled=true;const token=++revision;onState('loading');
  if(!loaded&&!loading)loading=Promise.resolve().then(load).then(value=>(loaded=value,value)).catch(error=>{loading=undefined;throw error;});
  const task=Promise.resolve(loaded??loading).then(resources=>{if(disposed||!enabled||revision!==token)return false;engine=start(resources);engine.mix(state);onState('playing');return true;}).catch(()=>{if(revision===token&&!disposed){enabled=false;onState('unavailable');}return false;}).finally(()=>{if(pending===task)pending=undefined;});
  pending=task;return task;
 }
 return {enable,setEnabled(value){if(value)return enable();off();return Promise.resolve(false);},update(value){state={...state,...value};engine?.mix(state);},dispose(){if(disposed)return;off();disposed=true;}};
}
export function cityMusicMix({position=[0,1.75,0],paused=false,ducked=false,quiet=false}={}){
 const distance=Math.hypot(position[0]+19.5,position[2]+31.2),t=Math.max(0,Math.min(1,(distance-3)/23)),presence=(1-t)*(1-t);
 return {gain:paused?0:(quiet?.010:.027)+presence*.145,pan:Math.max(-.55,Math.min(.55,(-19.5-position[0])/15)),distance,...(ducked?{gain:paused?0:((quiet?.010:.027)+presence*.145)*.22}:{})};
}
