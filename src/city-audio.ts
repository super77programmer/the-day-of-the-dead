import {createSoundSession,cityMusicMix,AMBIENT_ZONES,ambientZoneMix,plazaBandDuck,pausedScoreOffset,resumedScoreOrigin} from './city-audio-model.mjs';
import {getSharedAudioContext,getSharedMasterDestination} from './audio-manager.ts';
import {siteMusicClock} from './site-music-clock.ts';
import {getPlazaBandSettings} from './world/plaza-band-settings.ts';
import {worldNightMix} from './world/audio-cycle.mjs';
import {AUDIO_MIX_KEY,getAudioMixSettings,setAudioMixSettings,subscribeAudioMixSettings} from './audio-mix-settings.mjs';
import {playOfrendaChime} from './audio-cues.ts';

type Mix={position:number[];paused?:boolean;ducked?:boolean;quiet?:boolean};
type Assets={notes:{midi:number;buffer:AudioBuffer}[]};
import {buildMusicScore,musicTracks,scheduleScoreWindow} from './music-scores.mjs';
import {publishSiteMusicClock} from './site-music-clock.ts';
type Event={time:number;duration:number;note:number;kind:'violin'|'guitar'|'strings'|'bell'|'choir'|'horn';level:number};

/** Read-only beat clock for visual music sync (hero glow breathing). The audio engine
 *  updates bpm/origin when a score starts or resumes; visual code only reads numbers,
 *  never touches the audio graph. origin is the AudioContext time of score t=0. */
export const musicBeatClock:{bpm:number;playing:boolean;origin:number;audioNow():number}={
  bpm:92,playing:false,origin:0,audioNow:()=>0,
};

export function createCityAudio(options:{onState?:(state:string)=>void}={}){
 let enableRevision=0,disposed=false;
 // Persisted volume: free, license-clean WebAudio; no external audio.
 const STORAGE_VOLUME='dia-city-volume', STORAGE_MUTED='dia-city-muted';
 let volume=.8,lastState:Mix={position:[0,1.75,0]},selected='courtyard',changeTrack:(()=>void)|undefined,hasSavedMix=false;
 try{
  const storedVolume=localStorage.getItem(STORAGE_VOLUME);
  const saved=storedVolume===null?NaN:Number(storedVolume);
  if(Number.isFinite(saved)) volume=Math.max(0,Math.min(1,saved));
  const storedMix=localStorage.getItem(AUDIO_MIX_KEY);
  if(storedMix){volume=getAudioMixSettings().music;hasSavedMix=true;}
  // If user previously muted, start muted; actual AudioContext stays suspended until gesture.
  const muted=localStorage.getItem(STORAGE_MUTED);
  if(muted==='1') lastState={position:[0,1.75,0],paused:true};
 }catch{}
 if(!hasSavedMix)setAudioMixSettings({music:volume});
 const plucks=new Map<number,AudioBuffer>();
 const getContext=()=>getSharedAudioContext()!;
 function pluck(note:number){
  if(plucks.has(note))return plucks.get(note)!;const ctx=getContext(),frequency=440*2**((note-69)/12),length=Math.max(2,Math.round(ctx.sampleRate/frequency));
  const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*2.1),ctx.sampleRate),data=buffer.getChannelData(0),ring=new Float32Array(length);let seed=note*12345;
  for(let i=0;i<length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;ring[i]=((seed>>>0)/2147483648-1)*.8;}
  for(let i=0;i<data.length;i++){const a=i%length,b=(i+1)%length;ring[a]=(ring[a]+ring[b])*.497;data[i]=ring[a]*(1-i/data.length);}
  plucks.set(note,buffer);return buffer;
 }
 function engine(assets:Assets){
  let {score,period}=buildMusicScore(selected) as {score:Event[];period:number};
  const ctx=getContext(),dest=getSharedMasterDestination()??ctx.destination;
  musicBeatClock.audioNow=()=>ctx.currentTime;
  const bus=ctx.createGain(),pan=ctx.createStereoPanner(),master=ctx.createGain(),reverb=ctx.createConvolver(),wet=ctx.createGain();
  const ambientBus=ctx.createGain(),noiseBuffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*2),ctx.sampleRate),noise=noiseBuffer.getChannelData(0);
  let noiseSeed=48173,noiseState=0;
  for(let i=0;i<noise.length;i++){noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)|0;noiseState=noiseState*.965+(((noiseSeed>>>0)/2147483648)-1)*.035;noise[i]=noiseState*3.2;}
  const ambience=AMBIENT_ZONES.map((zone,index)=>{
   const filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner(),gain=ctx.createGain();filter.type='bandpass';filter.frequency.value=[760,420,260,980,210][index];filter.Q.value=.55;gain.gain.value=0;filter.connect(pan).connect(gain).connect(ambientBus);return {id:zone.id,x:zone.x,filter,pan,gain};
  });
  const noiseSource=ctx.createBufferSource();noiseSource.buffer=noiseBuffer;noiseSource.loop=true;noiseSource.connect(ambience[0].filter);
  // One shared procedural noise voice fans through five low-cost filters; only nearby zones are raised.
  for(let i=1;i<ambience.length;i++)noiseSource.connect(ambience[i].filter);
  const cricket=ctx.createOscillator(),cricketGain=ctx.createGain();cricket.type='sine';cricket.frequency.value=4650;cricketGain.gain.value=0;cricket.connect(cricketGain).connect(ambientBus);
  const impulse=ctx.createBuffer(2,Math.round(ctx.sampleRate*1.45),ctx.sampleRate);let seed=76521;
  for(let c=0;c<2;c++){const d=impulse.getChannelData(c);for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;d[i]=((seed>>>0)/2147483648-1)*Math.exp(-i/d.length*6)*.28;}}
  reverb.buffer=impulse;wet.gain.value=.17;master.gain.value=0;ambientBus.gain.value=1;bus.connect(pan).connect(master);master.connect(dest);master.connect(reverb).connect(wet).connect(dest);ambientBus.connect(dest);
  noiseSource.start();cricket.start();
  let nextCricketAt=0,lastBellAt=-Infinity;
  const updateSoundscape=(state:Mix)=>{
   const now=ctx.currentTime,night=worldNightMix(),mix=getAudioMixSettings(),active=!state.paused&&!mix.muted&&mix.ambience>.001;
   ambientBus.gain.setTargetAtTime(mix.muted?0:1,now,.025);
   const weights=ambientZoneMix(state.position);
   ambience.forEach((voice,index)=>{
    voice.gain.gain.setTargetAtTime(active?weights[index].weight*.018*mix.ambience:0,now,.55);
    const pan=Math.max(-.7,Math.min(.7,(voice.x-(Number(state.position[0])||0))/32));
    if(Math.abs(voice.pan.pan.value-pan)>.025)voice.pan.pan.setTargetAtTime(pan,now,.4);
   });
   if(active&&night>.57&&now>=nextCricketAt){
    nextCricketAt=now+2.45;const peak=.014*mix.ambience*Math.min(1,(night-.52)/.42);
    for(let chirp=0;chirp<3;chirp++){
     const at=now+.025+chirp*.14,param=cricketGain.gain;param.cancelScheduledValues(at);param.setValueAtTime(.0001,at);param.linearRampToValueAtTime(peak,at+.009);param.setValueAtTime(peak*.62,at+.045);param.exponentialRampToValueAtTime(.0001,at+.078);
    }
   }
   // Sparse synthesized church-bell tones sit in the warm dusk window, then yield to crickets.
   if(active&&night>.08&&night<.57&&now-lastBellAt>28){
    lastBellAt=now;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=523.25;gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.018*mix.ambience,now+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+2.15);osc.connect(gain).connect(ambientBus);osc.onended=()=>{try{osc.disconnect();gain.disconnect();}catch{}};osc.start(now);osc.stop(now+2.2);
   }
  };
  const musicTarget=(state:Mix)=>{
   const audioMix=getAudioMixSettings(),mix=cityMusicMix({...state,ducked:false}),settings=getPlazaBandSettings();
   const duck=plazaBandDuck(state.position,siteMusicClock().playing,!settings.muted&&settings.volume>0);
   return audioMix.muted?0:mix.gain*(state.ducked ? .22 : duck)*volume;
  };
  // Publish the beat grid so visuals and the plaza band can lock to the score (see site-music-clock.ts).
  const publishTiming=(origin:number,playing:boolean)=>{const track=(musicTracks as {id:string;bpm:number;chords:number[][];harmony:number[]}[]).find(t=>t.id===selected)??musicTracks[0] as {id:string;bpm:number;chords:number[][];harmony:number[]};publishSiteMusicClock({playing,origin,bpm:track.bpm,trackId:track.id,chords:track.chords,harmony:track.harmony,clockTime:()=>ctx.currentTime});};
  const sources=new Set<AudioScheduledSourceNode>();let timer:ReturnType<typeof setTimeout>|undefined,index=0,cycle=0,start=0,pausedOffset=0,transportRevision=0,paused=true,stopped=false,lastGain=-1,lastPan=-2;
  function register(source:AudioScheduledSourceNode,gain:GainNode){sources.add(source);source.onended=()=>{sources.delete(source);source.disconnect();gain.disconnect();};}
  function note(event:Event,when:number){
   if(event.kind==='bell'||event.kind==='choir'||event.kind==='horn'){
    const bell=event.kind==='bell',frequency=440*2**((event.note-69)/12),length=Math.max(.3,event.duration),attack=bell?.008:event.kind==='horn'?.18:.45;
    for(let partial=0;partial<(bell?2:1);partial++){
     const oscillator=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
     oscillator.type=bell?'sine':event.kind==='horn'?'sawtooth':'triangle';oscillator.frequency.value=frequency*(partial===1?2.76:1);
     filter.type='lowpass';filter.frequency.value=bell?7000:event.kind==='horn'?850:1350;filter.Q.value=event.kind==='choir'?1.3:.6;
     const level=event.level/(partial===1?5:1);gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(level,when+attack);
     if(bell)gain.gain.exponentialRampToValueAtTime(.0001,when+length+1);else{gain.gain.setValueAtTime(level*.75,when+Math.max(attack,length*.7));gain.gain.linearRampToValueAtTime(0,when+length+.55);}
     oscillator.connect(filter).connect(gain).connect(bus);sources.add(oscillator);oscillator.onended=()=>{sources.delete(oscillator);oscillator.disconnect();filter.disconnect();gain.disconnect();};oscillator.start(when);oscillator.stop(when+length+(bell?1.02:.57));
    }return;
   }
   if(event.kind==='strings'){
    const oscillator=ctx.createOscillator(),gain=ctx.createGain();oscillator.type='triangle';oscillator.frequency.value=440*2**((event.note-69)/12);
    gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(event.level,when+.35);gain.gain.setValueAtTime(event.level,when+event.duration*.65);gain.gain.linearRampToValueAtTime(0,when+event.duration+.4);
    oscillator.connect(gain).connect(bus);register(oscillator,gain);oscillator.start(when);oscillator.stop(when+event.duration+.42);return;
   }
   const source=ctx.createBufferSource(),gain=ctx.createGain();let duration=event.duration;
   if(event.kind==='violin'){const nearest=assets.notes.reduce((a,b)=>Math.abs(a.midi-event.note)<Math.abs(b.midi-event.note)?a:b);source.buffer=nearest.buffer;source.playbackRate.value=2**((event.note-nearest.midi)/12);duration=Math.min(duration,nearest.buffer.duration/source.playbackRate.value-.07);}
   else source.buffer=pluck(event.note);
   gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(event.level,when+(event.kind==='violin'?.055:.008));gain.gain.setValueAtTime(event.level,when+Math.max(.07,duration-.14));gain.gain.linearRampToValueAtTime(0,when+duration+.04);
   source.connect(gain).connect(bus);register(source,gain);source.start(when);source.stop(when+duration+.06);
  }
  function schedule(){if(stopped||paused)return;({index,cycle}=scheduleScoreWindow({score,period,start,index,cycle,now:ctx.currentTime},note));timer=setTimeout(schedule,60);}
  function clearSources(){if(timer)clearTimeout(timer);timer=undefined;for(const source of sources){try{source.stop(ctx.currentTime+.04);}catch{}}}
  const change=()=>{
   // Smooth crossfade when entering/leaving World of the Dead or switching tracks:
   // dip gain briefly, swap score, then restore target gain smoothly so stationary listeners don't stay muted.
   const now=ctx.currentTime;
   try{ master.gain.setTargetAtTime(0, now, 0.06); }catch{}
   transportRevision++;clearSources();
   ({score,period}=buildMusicScore(selected) as {score:Event[];period:number});index=cycle=0;pausedOffset=0;start=now+.22;
   lastGain=-1;
   musicBeatClock.bpm=musicTracks.find(t=>t.id===selected)?.bpm??92;musicBeatClock.origin=start;musicBeatClock.playing=!paused&&!stopped;publishTiming(start,!paused&&!stopped);
   if(!paused&&!stopped){
    const target=musicTarget(lastState);
    try{ master.gain.setTargetAtTime(target, now+.18, .22); lastGain=target; }catch{}
    schedule();
   }
  };changeTrack=change;
  return {mix(state:Mix){
    if(stopped)return;const nextPaused=!!state.paused,mix=cityMusicMix({...state,ducked:false}),target=musicTarget(state);
    updateSoundscape(state);
    publishSiteMusicClock({level:nextPaused||getAudioMixSettings().muted?0:mix.gain*volume});
    if(Math.abs(lastGain-target)>.001){master.gain.setTargetAtTime(target,ctx.currentTime,.18);lastGain=target;}if(Math.abs(lastPan-mix.pan)>.005){pan.pan.setTargetAtTime(mix.pan,ctx.currentTime,.3);lastPan=mix.pan;}
    if(paused!==nextPaused){paused=nextPaused;const transport=++transportRevision;if(paused){pausedOffset=pausedScoreOffset(ctx.currentTime,start);publishSiteMusicClock({playing:false});clearSources();musicBeatClock.playing=false;publishTiming(start,false);}else{void ctx.resume().then(()=>{if(stopped||paused||transport!==transportRevision)return;start=resumedScoreOrigin(ctx.currentTime,pausedOffset);index=cycle=0;musicBeatClock.bpm=musicTracks.find(t=>t.id===selected)?.bpm??92;musicBeatClock.origin=start;musicBeatClock.playing=true;publishTiming(start,true);schedule();}).catch(()=>{});}}
   },stop(){if(stopped)return;stopped=true;transportRevision++;publishSiteMusicClock({playing:false,level:0,clockTime:null});if(changeTrack===change)changeTrack=undefined;musicBeatClock.playing=false;publishTiming(start,false);master.gain.setTargetAtTime(0,ctx.currentTime,.04);ambientBus.gain.setTargetAtTime(0,ctx.currentTime,.05);clearSources();try{noiseSource.stop(ctx.currentTime+.06);cricket.stop(ctx.currentTime+.06);}catch{}setTimeout(()=>{try{bus.disconnect();pan.disconnect();master.disconnect();reverb.disconnect();wet.disconnect();ambientBus.disconnect();for(const voice of ambience){voice.filter.disconnect();voice.pan.disconnect();voice.gain.disconnect();}}catch{}},220);}};
 }
 const session=createSoundSession({onState:options.onState,load:async()=>{
  const ctx=getContext(),specs=[['a4',69],['c5',72],['e5',76]] as const;
  const notes=await Promise.all(specs.map(async([name,midi])=>{const response=await fetch('/audio/instruments/violin-'+name+'.wav');if(!response.ok)throw new Error('Instrument unavailable');return {midi,buffer:await ctx.decodeAudioData(await response.arrayBuffer())};}));return {notes};
 },start:(assets:Assets)=>engine(assets)});
 const unsubscribeMix=subscribeAudioMixSettings((settings:{music:number;effects:number;ambience:number;muted:boolean})=>{volume=settings.music;session.update(lastState);});
 return {setVolume(value:number){
   volume=Math.max(0,Math.min(1,value));
   try{ localStorage.setItem(STORAGE_VOLUME, String(volume)); }catch{}
   setAudioMixSettings({music:volume});session.update(lastState);
  },get volume(){return volume;},selectTrack(id:string){if(!musicTracks.some(t=>t.id===id)||id===selected)return;selected=id;changeTrack?.();},get selected(){return selected;},async enable(){
   // Respect prefers-reduced-motion and user gesture: do not autoplay if reduced motion is requested unless user explicitly enabled.
   try{
    if(typeof window!=='undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches){
     // Still allow enable if user explicitly clicked sound toggle (which calls enable); the check in main.ts prevents auto-start.
    }
   }catch{}
   if(disposed)return false;const token=++enableRevision;try{await getContext().resume();if(disposed||token!==enableRevision)return false;try{ localStorage.setItem(STORAGE_MUTED,'0'); }catch{};return await session.enable();}catch{if(token===enableRevision&&!disposed)options.onState?.('unavailable');return false;}},
  setEnabled(value:boolean,{remember=true}={}){
   try{
    if(remember){if(!value) localStorage.setItem(STORAGE_MUTED,'1'); else localStorage.setItem(STORAGE_MUTED,'0');}
   }catch{}
   if(value)return this.enable();enableRevision++;return session.setEnabled(false);},
  playInteractionChime(kind:'candle'|'hearth'|'wheel'|'music'|'shop'){
   const audioMix=getAudioMixSettings();if(disposed||lastState.paused||audioMix.muted||audioMix.effects<=.001)return;
   if(kind==='candle'){playOfrendaChime();return;}
   try{
    const ctx=getContext();
    if(!ctx)return;
    const play=()=>{
     if(disposed||lastState.paused||ctx.state!=='running')return;
     const dest=getSharedMasterDestination()??ctx.destination;
     const peak=Math.max(.0001,.065*audioMix.effects);
     const freqs=kind==='music'?[392,493.88,587.33]:kind==='shop'?[440,554.37,659.25]:kind==='wheel'?[329.63,440,523.25]:[523.25,659.25,783.99];
     freqs.forEach((f,i)=>{
      const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.065;
      osc.type=kind==='wheel'?'triangle':'sine';osc.frequency.value=f;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.52);
      osc.connect(g).connect(dest);osc.onended=()=>{try{osc.disconnect();g.disconnect();}catch{}};osc.start(t);osc.stop(t+.55);
     });
    };
    if(ctx.state==='running')play();
    else void ctx.resume().then(play).catch(()=>{});
   }catch{}
  },
  update(state:Mix){lastState=state;session.update(state);},dispose(){disposed=true;enableRevision++;unsubscribeMix();session.dispose();plucks.clear();}};
}
