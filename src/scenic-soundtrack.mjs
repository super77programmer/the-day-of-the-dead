/** One mounted local media element, unlocked directly by the Scenic tour click. */
export const scenicRecordings=[
 '/media/soundtrack/01-quiereme-mucho.mp3',
 '/media/soundtrack/02-la-bruja.mp3',
];
export function createScenicSoundtrack({create=()=>new Audio(),mount=(_media)=>{},status=(_state)=>{},blocked=(_error,_source)=>{}}={}){
 let player,paused=false,track=0,wantsAudio=false,revision=0,fallback=false;
 const source=()=>fallback?scenicRecordings[track].replace(/\.mp3$/,'.m4a'):scenicRecordings[track];
 function fail(attempt,error){
  if(attempt!==revision||paused||!wantsAudio)return;
  if(!fallback&&([2,3,4].includes(error?.code)||['NotSupportedError','NetworkError','EncodingError'].includes(error?.name))){
   fallback=true;player.src=source();play();return;
  }
  const failedSource=player?.currentSrc||player?.src||source();
  stop();
  status('unavailable');
  blocked(error,failedSource);
 }
 function play(){
  if(!player||paused||!wantsAudio)return;
  const attempt=++revision;
  status('loading');
  try{Promise.resolve(player.play()).then(()=>{
   if(attempt===revision&&!paused&&wantsAudio)status('playing');
  },error=>fail(attempt,error));}
  catch(error){fail(attempt,error);}
 }
 function stop(){
  revision++;wantsAudio=false;paused=false;
  const previous=player;player=undefined;
  if(previous){
   previous.pause();previous.removeAttribute('src');previous.load();previous.remove?.();
   status('off');
  }
 }
 return {
  get active(){return wantsAudio;},
  start(on=true){
   stop();
   if(!on)return;
   wantsAudio=true;track=0;fallback=false;
   const media=player=create();
   media.preload='auto';media.loop=true;media.volume=.68;
   media.addEventListener?.('error',()=>{if(player===media&&media.error)fail(revision,media.error);});
   mount(media);
   media.src=source();play();
  },
  setRealm(afterlife){const index=afterlife?1:0;if(!player||index===track)return;track=index;fallback=false;player.src=source();play();},
  setPaused(value){
   if(value===paused)return;
   paused=value;
   if(value){revision++;player?.pause();if(player)status('paused');}else play();
  },
  stop,
 };
}
