import {soundtrackEnergy} from './soundtrack-energy.mjs';
import {createLocalAudioResponse} from './local-audio-response';
import {concertSongs} from './music-scores.mjs';
import {createLocalMediaLibrary,type LocalMediaLibrary} from './local-media';
export type ConcertClock={index:number;time:number;duration:number;state:number;rate?:number;receivedAt:number};
type Options={mount:HTMLElement;track:(index:number)=>void;clock:(value:ConcertClock)=>void;status:(message:string)=>void;ended:()=>void;library?:LocalMediaLibrary;energy?:(value:number)=>void;next?:(index:number)=>number|null};
/** Native media is the only soundtrack clock. No iframe, external script or YouTube request. */
export function createConcertPlayer(options:Options){
 const library=options.library??createLocalMediaLibrary();let media:HTMLMediaElement|undefined,index=0,revision=0,poll:number|undefined,objectURL:string|undefined,pendingPlay=false,ready=false,disposed=false,resumeOnVisible=false,endedOnce=false;let response:ReturnType<typeof createLocalAudioResponse>|undefined,volume=.85,muted=false,rate=1;let envelope:{step:number;levels:number[]}|undefined;
 let latest:ConcertClock={index:0,time:0,duration:0,state:-1,rate:1,receivedAt:0};
 function clock(state?:number){if(!media||(!ready&&state===undefined))return;const duration=Number.isFinite(media.duration)?media.duration:0;const next=state??(media.error?-1:media.seeking?3:media.ended?0:media.paused?2:media.readyState<3?3:1);latest={index,time:Math.max(0,media.currentTime||0),duration,state:next,rate:media.playbackRate||1,receivedAt:performance.now()};options.clock(latest);if(envelope)options.energy?.(soundtrackEnergy(envelope,latest.time,latest.state===1));}
 function release(){ready=false;envelope=undefined;options.energy?.(0);response?.stop();response=undefined;if(poll)clearInterval(poll);poll=undefined;if(media){media.pause();media.removeAttribute('src');media.load();media.remove();media=undefined;}if(objectURL){URL.revokeObjectURL(objectURL);objectURL=undefined;}}
 async function attemptPlay(token:number){if(!media||!ready||token!==revision||!pendingPlay)return;try{await media.play();if(token===revision)clock();}catch{if(token===revision){pendingPlay=false;clock(2);options.status('Press Play soundtrack to allow audio. The music tour waits here.');}}}
 async function load(restart:boolean){const token=++revision;release();endedOnce=false;latest={index,time:0,duration:0,state:3,rate:1,receivedAt:performance.now()};options.clock(latest);let record;try{record=await library.read(index);}catch{if(token===revision&&!disposed){latest={...latest,state:-1};options.clock(latest);options.status('The local recording could not be opened. Choose it again in Soundtrack files.');}return;}if(disposed||token!==revision)return;if(!record){latest={...latest,state:-1};options.clock(latest);options.status('Add local recording '+(index+1)+' in Soundtrack files. You can explore while the soundtrack is being prepared.');return;}
  const audio=record.blob?.type.startsWith('audio/')||/\.(mp3|m4a|ogg|oga|wav)$/i.test(record.url||record.name);const element=document.createElement(audio?'audio':'video');media=element;element.id=audio?'concert-audio':'concert-video';element.controls=true;if(element.tagName==='VIDEO')(element as HTMLVideoElement).playsInline=true;element.preload='metadata';element.volume=volume;element.muted=muted;element.playbackRate=rate;element.setAttribute('aria-label',concertSongs[index].title);if(record.blob){objectURL=URL.createObjectURL(record.blob);element.src=objectURL;}else element.src=record.url!;
  options.mount.replaceChildren(element);envelope=record.energy;if(!envelope)response=createLocalAudioResponse(element,value=>options.energy?.(value));
  const active=()=>!disposed&&token===revision&&media===element;
  element.addEventListener('loadedmetadata',()=>{if(!active())return;ready=true;if(restart)element.currentTime=0;clock();options.status('Local recording '+(index+1)+' ready.');void attemptPlay(token);});
  element.addEventListener('volumechange',()=>{volume=element.volume;muted=element.muted;});element.addEventListener('ratechange',()=>{rate=element.playbackRate;});
  for(const event of ['timeupdate','durationchange','ratechange','volumechange','seeked'])element.addEventListener(event,()=>{if(active())clock();});
  element.addEventListener('playing',()=>{if(active()){response?.start();clock(1);options.status('Song '+(index+1)+' playing locally · the tour follows its clock.');}});
  element.addEventListener('pause',()=>{if(active()){clock(2);options.status('Soundtrack paused · the music tour holds its place.');}});
  for(const event of ['waiting','stalled','seeking'])element.addEventListener(event,()=>{if(active()){clock(3);options.status('Preparing local playback · the music tour waits here.');}});
  element.addEventListener('ended',()=>{if(!active()||endedOnce||!element.ended)return;endedOnce=true;clock(0);const next=options.next?options.next(index):(index===0?1:null);if(next!==null){play(next,true);}else{pendingPlay=false;options.ended();}});
  element.addEventListener('error',()=>{if(!active())return;pendingPlay=false;clock(-1);options.status('This recording could not play. Choose a supported MP4 (H.264/AAC), WebM or audio file in Soundtrack files.');});
  poll=window.setInterval(()=>{if(active()){clock();response?.sample();}},100);element.load();
 }
 function play(wanted=index,restart=false){if(disposed)return;const next=wanted===1?1:0,changed=next!==index;index=next;pendingPlay=true;options.track(index);if(media&&!changed&&!media.error){if(restart){endedOnce=false;media.currentTime=0;clock();}void attemptPlay(revision);}else void load(restart);}
 function pause(){pendingPlay=false;media?.pause();clock(2);}
 const unsubscribe=library.onChange(changed=>{if(changed===index&&(media||pendingPlay))void load(true);});
 const visibility=()=>{if(document.hidden){resumeOnVisible=!!media&&!media.paused;if(resumeOnVisible)pause();}else if(resumeOnVisible){resumeOnVisible=false;play(index);}};
 document.addEventListener('visibilitychange',visibility);
 return{play,pause,resume(){play(index);},seek(time:number){if(media&&ready&&Number.isFinite(time)){media.currentTime=Math.max(0,Math.min(media.duration||0,time));clock();}},get clock(){return latest;},get mounted(){return !!media;},library,stop(){revision++;pendingPlay=false;resumeOnVisible=false;release();options.mount.replaceChildren();latest={index:0,time:0,duration:0,state:-1,rate:1,receivedAt:0};},dispose(){disposed=true;document.removeEventListener('visibilitychange',visibility);unsubscribe();this.stop();if(!options.library)library.dispose();}};
}
