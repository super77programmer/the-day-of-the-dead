/** Persisted master mix for the original score, UI/world effects and spatial ambience. */
export const AUDIO_MIX_KEY='dia-audio-mix-v1';
const defaults={music:.8,effects:.7,ambience:.45,muted:false};
const listeners=new Set();
const storage=()=>{try{return globalThis.localStorage??null;}catch{return null;}};
const clamp=value=>Number.isFinite(Number(value))?Math.max(0,Math.min(1,Number(value))):0;
function read(){
 try{
  const saved=JSON.parse(storage()?.getItem(AUDIO_MIX_KEY)||'null');
  if(saved&&typeof saved==='object')return {music:clamp(saved.music??defaults.music),effects:clamp(saved.effects??defaults.effects),ambience:clamp(saved.ambience??defaults.ambience),muted:!!saved.muted};
 }catch{}
 return {...defaults};
}
let current=read();
export function getAudioMixSettings(){return {...current};}
export function setAudioMixSettings(patch={}){
 const next={music:patch.music===undefined?current.music:clamp(patch.music),effects:patch.effects===undefined?current.effects:clamp(patch.effects),ambience:patch.ambience===undefined?current.ambience:clamp(patch.ambience),muted:patch.muted===undefined?current.muted:!!patch.muted};
 if(next.music===current.music&&next.effects===current.effects&&next.ambience===current.ambience&&next.muted===current.muted)return;
 current=next;
 try{storage()?.setItem(AUDIO_MIX_KEY,JSON.stringify(current));}catch{}
 for(const listener of listeners)listener(getAudioMixSettings());
}
export function subscribeAudioMixSettings(listener){listeners.add(listener);return()=>listeners.delete(listener);}
