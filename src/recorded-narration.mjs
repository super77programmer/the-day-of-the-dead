/** One audio owner, with stale-event protection and no device-voice fallback.
 * @param {{createAudio?:(src:string)=>any,onState?:(state:string)=>void,schedule?:(fn:()=>void,ms:number)=>any,unschedule?:(id:any)=>void}} [options]
 */
export function createRecordedNarration({createAudio,onState=(_state)=>{},schedule=setTimeout,unschedule=clearTimeout}={}){
 let revision=0,current,timer;
 const clear=()=>{if(timer!==undefined){unschedule(timer);timer=undefined;}};
 const release=audio=>{if(!audio)return;audio.onplaying=audio.onended=audio.onerror=audio.onwaiting=null;audio.pause();audio.removeAttribute('src');audio.load();};
 function stop(){revision++;clear();const old=current;current=undefined;release(old);onState('stopped');}
 function play(src){
  stop();if(!src||!createAudio){onState('unavailable');return false;}
  const token=revision;let audio;
  try{audio=createAudio(src);}catch{onState('unavailable');return false;}
  current=audio;audio.preload='auto';audio.playbackRate=1;
  const live=()=>token===revision&&current===audio;
  const fail=()=>{if(!live())return;clear();current=undefined;release(audio);onState('unavailable');};
  audio.onplaying=()=>{if(live()){clear();onState('speaking');}};
  audio.onwaiting=()=>{if(live()){clear();onState('loading');timer=schedule(fail,12000);}};
  audio.onended=()=>{if(live()){clear();current=undefined;release(audio);onState('ended');}};
  audio.onerror=fail;onState('loading');timer=schedule(fail,12000);
  try{Promise.resolve(audio.play()).catch(fail);}catch{fail();}
  return true;
 }
 return {play,stop};
}
