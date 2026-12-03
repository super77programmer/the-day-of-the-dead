// Player settings for the Procession Plaza band plus the shared Sound menu mixer. The existing
// menu host already receives `plazaBandSound`, so the audio channels can be exposed without
// changing the entry-flow integrator.
import {getAudioMixSettings,setAudioMixSettings} from '../audio-mix-settings.mjs';
export type PlazaBandSettings={volume:number;muted:boolean};

const KEY_VOLUME='dia-plaza-band-volume';
const KEY_MUTED='dia-plaza-band-muted';

const listeners=new Set<()=>void>();

function storage():Storage|null{
  try{return globalThis.localStorage??null;}catch{return null;}
}

function clamp01(value:number){return Math.max(0,Math.min(1,value));}

function read():PlazaBandSettings{
  const s=storage();
  let volume=1,muted=false;
  try{
    const raw=s?.getItem(KEY_VOLUME);
    if(raw!==null&&raw!==undefined&&Number.isFinite(Number(raw)))volume=clamp01(Number(raw));
    muted=s?.getItem(KEY_MUTED)==='1';
  }catch{/* private browsing or blocked storage: keep defaults */}
  return {volume,muted};
}

let current=read();

export function getPlazaBandSettings():PlazaBandSettings{
  return {...current};
}

export function setPlazaBandSettings(patch:Partial<PlazaBandSettings>):void{
  const next={
    volume:patch.volume===undefined?current.volume:clamp01(patch.volume),
    muted:patch.muted===undefined?current.muted:!!patch.muted,
  };
  if(next.volume===current.volume&&next.muted===current.muted)return;
  current=next;
  try{
    const s=storage();
    s?.setItem(KEY_VOLUME,String(next.volume));
    s?.setItem(KEY_MUTED,next.muted?'1':'0');
  }catch{/* ignore */}
  listeners.forEach(fn=>fn());
}

export function subscribePlazaBandSettings(fn:()=>void):()=>void{
  listeners.add(fn);
  return ()=>{listeners.delete(fn);};
}

/** Shape expected by the site menu's Sound section. */
export const plazaBandSound={
  label:'Plaza band',
  get:getPlazaBandSettings,
  set:setPlazaBandSettings,
  mix:{get:getAudioMixSettings,set:setAudioMixSettings},
};
