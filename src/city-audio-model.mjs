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
export const MUSIC_STAGES=[
 {id:'courtyard',x:-19.5,z:-31.2,range:23,inner:3},
 {id:'plaza',x:0,z:-46.8,range:21,inner:3},
 {id:'plazuela',x:-43.8,z:-29.2,range:17,inner:2.5},
 {id:'market',x:35.0,z:-55.8,range:18,inner:3},
 {id:'afterlife',x:58.0,z:-124.0,range:26,inner:4},
];

export function cityMusicMix({position=[0,1.75,0],paused=false,ducked=false,quiet=false}={}){
 let best=MUSIC_STAGES[0],distance=Infinity;
 for(const stage of MUSIC_STAGES){
  const d=Math.hypot(position[0]-stage.x,position[2]-stage.z);
  if(d<distance){distance=d;best=stage;}
 }
 const t=Math.max(0,Math.min(1,(distance-best.inner)/best.range)),presence=(1-t)*(1-t);
 const base=paused?0:(quiet?.010:.027)+presence*.145;
 return {gain:ducked?base*.22:base,pan:Math.max(-.55,Math.min(.55,(best.x-position[0])/15)),distance,stage:best.id};
}
