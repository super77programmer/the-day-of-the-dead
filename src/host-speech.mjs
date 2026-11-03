/** Prefer a local matching-language voice; never read Spanish with an English voice. */
export function chooseVoice(voices,language){
 const target=language.toLowerCase(),base=target.split('-')[0];
 return voices.filter(v=>v.lang.toLowerCase().split('-')[0]===base)
  .sort((a,b)=>(Number(b.localService)-Number(a.localService))*4+Number(b.lang.toLowerCase()===target)-Number(a.lang.toLowerCase()===target))[0];
}

/** The browser owns audio. Revision tokens prevent cancelled events affecting a new story.
 * @param {{synth?:{getVoices:()=>Array<{lang:string,localService?:boolean}>,cancel:()=>void,speak:(utterance:any)=>void},createUtterance?:(text:string)=>any,onState?:(state:string)=>void,schedule?:(fn:()=>void,ms:number)=>any,unschedule?:(id:any)=>void}} [options]
 */
export function createSpeechPlayer({synth,createUtterance,onState=(_state)=>{},schedule=setTimeout,unschedule=clearTimeout}={}){
 let revision=0,current,timer;
 const clear=()=>{if(timer!==undefined){unschedule(timer);timer=undefined;}};
 function stop(){revision++;clear();current=undefined;synth?.cancel();onState('stopped');}
 function play(text,language){
  stop();const token=revision;
  if(!synth||!createUtterance){onState('unavailable');return false;}
  const voices=synth.getVoices(),voice=chooseVoice(voices,language);
  if(voices.length&&!voice){onState('unavailable');return false;}
  const utterance=createUtterance(text);current=utterance;utterance.lang=language;utterance.rate=.93;utterance.pitch=1;
  if(voice)utterance.voice=voice;
  const live=()=>token===revision&&current===utterance;
  const finish=state=>{if(!live())return;clear();current=undefined;onState(state);};
  utterance.onstart=()=>{if(live()){clear();onState('speaking');}};
  utterance.onend=()=>finish('ended');utterance.onerror=()=>finish('unavailable');
  onState('loading');
  timer=schedule(()=>{if(live()){revision++;current=undefined;clear();synth.cancel();onState('unavailable');}},3500);
  try{synth.speak(utterance);}catch{finish('unavailable');}
  return true;
 }
 return {play,stop};
}
