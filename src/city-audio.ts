import {createSoundSession,cityMusicMix} from './city-audio-model.mjs';

type Mix={position:number[];paused?:boolean;ducked?:boolean;quiet?:boolean};
type Assets={notes:{midi:number;buffer:AudioBuffer}[]};
// Original 16-bar A-minor waltz. No film melody or recording is used.
const bars:[number,number][][]=[[[76,.75],[74,.25],[72,1],[71,1]],[[69,1.5],[72,.5],[76,1]],[[77,1],[76,1],[74,1]],[[76,2],[-1,1]],[[74,1],[72,1],[69,1]],[[67,1],[71,.5],[72,.5],[74,1]],[[71,1.5],[68,.5],[71,1]],[[69,2.5],[-1,.5]],[[72,1],[76,1],[79,1]],[[77,1.5],[76,.5],[74,1]],[[76,.5],[74,.5],[72,1],[69,1]],[[72,2],[-1,1]],[[74,1],[77,1],[76,1]],[[74,1.5],[72,.5],[71,1]],[[68,1],[71,1],[74,1]],[[69,2.5],[-1,.5]]];
const chords=[[45,57,60,64],[50,57,62,65],[43,55,59,62],[40,56,59,62]],harmony=[0,0,1,0,1,2,3,0,0,1,0,0,1,2,3,0],beat=60/92,period=bars.length*3*beat;
type Event={time:number;duration:number;note:number;kind:'violin'|'guitar'|'strings';level:number};
const score:Event[]=[];
bars.forEach((notes,i)=>{let t=i*3;for(const [note,duration]of notes){if(note>=0)score.push({time:t*beat,duration:duration*beat*.96,note,kind:'violin',level:.33});t+=duration;}
 const chord=chords[harmony[i]];score.push({time:i*3*beat,duration:2.6*beat,note:chord[0],kind:'guitar',level:.23});
 for(const offset of [1,2])chord.slice(1).forEach((note,j)=>score.push({time:(i*3+offset)*beat+j*.022,duration:.9*beat,note,kind:'guitar',level:.10}));
 chord.slice(1).forEach(note=>score.push({time:i*3*beat,duration:3*beat,note,kind:'strings',level:.011}));
});score.sort((a,b)=>a.time-b.time);

export function createCityAudio(options:{onState?:(state:string)=>void}={}){
 let context:AudioContext|undefined,suspendTimer:ReturnType<typeof setTimeout>|undefined,enableRevision=0,disposed=false;
 const plucks=new Map<number,AudioBuffer>();
 const getContext=()=>context??=new AudioContext();
 function pluck(note:number){
  if(plucks.has(note))return plucks.get(note)!;const ctx=getContext(),frequency=440*2**((note-69)/12),length=Math.max(2,Math.round(ctx.sampleRate/frequency));
  const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*2.1),ctx.sampleRate),data=buffer.getChannelData(0),ring=new Float32Array(length);let seed=note*12345;
  for(let i=0;i<length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;ring[i]=((seed>>>0)/2147483648-1)*.8;}
  for(let i=0;i<data.length;i++){const a=i%length,b=(i+1)%length;ring[a]=(ring[a]+ring[b])*.497;data[i]=ring[a]*(1-i/data.length);}
  plucks.set(note,buffer);return buffer;
 }
 function engine(assets:Assets){
  const ctx=getContext(),bus=ctx.createGain(),pan=ctx.createStereoPanner(),master=ctx.createGain(),reverb=ctx.createConvolver(),wet=ctx.createGain();
  const impulse=ctx.createBuffer(2,Math.round(ctx.sampleRate*1.45),ctx.sampleRate);let seed=76521;
  for(let c=0;c<2;c++){const d=impulse.getChannelData(c);for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;d[i]=((seed>>>0)/2147483648-1)*Math.exp(-i/d.length*6)*.28;}}
  reverb.buffer=impulse;wet.gain.value=.17;master.gain.value=0;bus.connect(pan).connect(master);master.connect(ctx.destination);master.connect(reverb).connect(wet).connect(ctx.destination);
  const sources=new Set<AudioScheduledSourceNode>();let timer:ReturnType<typeof setTimeout>|undefined,index=0,cycle=0,start=0,paused=true,stopped=false,lastGain=-1,lastPan=-2;
  function register(source:AudioScheduledSourceNode,gain:GainNode){sources.add(source);source.onended=()=>{sources.delete(source);source.disconnect();gain.disconnect();};}
  function note(event:Event,when:number){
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
  function schedule(){if(stopped||paused)return;while(start+cycle*period+score[index].time<ctx.currentTime+.17){note(score[index],Math.max(ctx.currentTime+.006,start+cycle*period+score[index].time));if(++index===score.length){index=0;cycle++;}}timer=setTimeout(schedule,60);}
  function clearSources(){if(timer)clearTimeout(timer);timer=undefined;for(const source of sources){try{source.stop(ctx.currentTime+.16);}catch{}}}
  return {mix(state:Mix){
    if(stopped)return;const nextPaused=!!state.paused,mix=cityMusicMix(state);
    if(Math.abs(lastGain-mix.gain)>.001){master.gain.setTargetAtTime(mix.gain,ctx.currentTime,.18);lastGain=mix.gain;}if(Math.abs(lastPan-mix.pan)>.005){pan.pan.setTargetAtTime(mix.pan,ctx.currentTime,.3);lastPan=mix.pan;}
    if(paused!==nextPaused){paused=nextPaused;if(paused){clearSources();suspendTimer=setTimeout(()=>{void ctx.suspend().catch(()=>{});},300);}else{if(suspendTimer)clearTimeout(suspendTimer);void ctx.resume().then(()=>{if(stopped||paused)return;start=ctx.currentTime+.035;index=cycle=0;schedule();}).catch(()=>{});}}
   },stop(){if(stopped)return;stopped=true;master.gain.setTargetAtTime(0,ctx.currentTime,.04);clearSources();setTimeout(()=>{bus.disconnect();pan.disconnect();master.disconnect();reverb.disconnect();wet.disconnect();},220);suspendTimer=setTimeout(()=>{void ctx.suspend().catch(()=>{});},300);}};
 }
 const session=createSoundSession({onState:options.onState,load:async()=>{
  const ctx=getContext(),specs=[['a4',69],['c5',72],['e5',76]] as const;
  const notes=await Promise.all(specs.map(async([name,midi])=>{const response=await fetch('/audio/instruments/violin-'+name+'.wav');if(!response.ok)throw new Error('Instrument unavailable');return {midi,buffer:await ctx.decodeAudioData(await response.arrayBuffer())};}));return {notes};
 },start:(assets:Assets)=>engine(assets)});
 return {async enable(){if(disposed)return false;const token=++enableRevision;try{if(suspendTimer)clearTimeout(suspendTimer);await getContext().resume();if(disposed||token!==enableRevision)return false;return await session.enable();}catch{if(token===enableRevision&&!disposed)options.onState?.('unavailable');return false;}},
  setEnabled(value:boolean){if(value)return this.enable();enableRevision++;return session.setEnabled(false);},update(state:Mix){session.update(state);},dispose(){disposed=true;enableRevision++;session.dispose();if(suspendTimer)clearTimeout(suspendTimer);void context?.close();plucks.clear();}};
}
