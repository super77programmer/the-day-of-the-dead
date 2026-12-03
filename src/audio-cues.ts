import {getSharedAudioContext,getSharedMasterDestination} from './audio-manager.ts';
import {getAudioMixSettings} from './audio-mix-settings.mjs';

export type FootstepSurface='cobble'|'grass'|'carpet';

/** Resolve the ground under the listener without reading or changing any rendered geometry. */
export function footstepSurfaceAt(position:{x:number;z:number},inRoom=false):FootstepSurface{
 if(inRoom)return 'carpet';
 const {x,z}=position;
 if((x>42&&z>-46&&z<-16)||(x<8&&z<-50))return 'grass';
 return 'cobble';
}

function withRunningContext(play:(ctx:AudioContext)=>void){
 const ctx=getSharedAudioContext();if(!ctx)return;
 if(ctx.state==='running'){play(ctx);return;}
 if(ctx.state==='suspended')void ctx.resume().then(()=>{if(ctx.state==='running')play(ctx);}).catch(()=>{});
}

/** A deliberately quiet, short synthetic tick for buttons, menu rows and slider controls. */
export function playUiClick(){
 const mix=getAudioMixSettings();if(mix.muted||mix.effects<=.001)return;
 withRunningContext(ctx=>{
  const now=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type='sine';osc.frequency.value=820;
  gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.012*mix.effects,now+.004);gain.gain.exponentialRampToValueAtTime(.0001,now+.055);
  osc.connect(gain).connect(getSharedMasterDestination()??ctx.destination);osc.onended=()=>{try{osc.disconnect();gain.disconnect();}catch{}};osc.start(now);osc.stop(now+.06);
 });
}

/** The candle interaction on the family's ofrenda gets a warm two-note bell cue. */
export function playOfrendaChime(){
 const mix=getAudioMixSettings();if(mix.muted||mix.effects<=.001)return;
 withRunningContext(ctx=>{
  const dest=getSharedMasterDestination()??ctx.destination,now=ctx.currentTime;
  [659.25,987.77].forEach((frequency,index)=>{
   const at=now+index*.115,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=frequency;
   gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime((index ? .026 : .034)*mix.effects,at+.012);gain.gain.exponentialRampToValueAtTime(.0001,at+.72);
   osc.connect(gain).connect(dest);osc.onended=()=>{try{osc.disconnect();gain.disconnect();}catch{}};osc.start(at);osc.stop(at+.74);
  });
 });
}

/** Distance-triggered procedural footfalls; no timer or audio work occurs while stationary. */
export function createFootstepAudio(){
 let distanceSinceStep=0,lastAt=-Infinity,alternate=0;
 function step(distance:number,surface:FootstepSurface){
  if(!Number.isFinite(distance)||distance<=0||distance>1)return;
  distanceSinceStep+=distance;
  const stride=surface==='grass'?1.78:surface==='carpet'?1.52:1.62;
  if(distanceSinceStep<stride)return;
  distanceSinceStep%=stride;
  const mix=getAudioMixSettings();if(mix.muted||mix.effects<=.001)return;
  withRunningContext(ctx=>{
   const now=ctx.currentTime;if(now-lastAt<.19)return;lastAt=now;alternate^=1;
   const osc=ctx.createOscillator(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),dest=getSharedMasterDestination()??ctx.destination;
   const profile=surface==='grass'?{frequency:225,type:'triangle' as OscillatorType,cutoff:560,level:.023,decay:.095}:surface==='carpet'?{frequency:112+alternate*9,type:'sine' as OscillatorType,cutoff:300,level:.031,decay:.13}:{frequency:168+alternate*24,type:'triangle' as OscillatorType,cutoff:920,level:.046,decay:.105};
   osc.type=profile.type;osc.frequency.value=profile.frequency;filter.type='lowpass';filter.frequency.value=profile.cutoff;filter.Q.value=.65;
   gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(profile.level*mix.effects,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+profile.decay);
   osc.connect(filter).connect(gain).connect(dest);osc.onended=()=>{try{osc.disconnect();filter.disconnect();gain.disconnect();}catch{}};osc.start(now);osc.stop(now+profile.decay+.012);
  });
 }
 return {step,reset(){distanceSinceStep=0;},dispose(){distanceSinceStep=0;}};
}
