// Plaza mariachi band voices. They ride the site music's beat grid (see site-music-clock.ts) and
// route through the shared AudioContext and master bus, so they follow the site's mute, pause and
// spatial level without owning a second context.
import {siteMusicClock} from '../site-music-clock.ts';
import {getSharedAudioContext,getSharedMasterDestination} from '../audio-manager.ts';
import {getPlazaBandSettings,subscribePlazaBandSettings} from './plaza-band-settings.ts';
import {getAudioMixSettings,subscribeAudioMixSettings} from '../audio-mix-settings.mjs';

/** Band level relative to the site master target. Kept below the score so the band colours it. */
const BAND_MIX=.85;
/** Ceiling for the band bus so the band never overtakes the site score. */
const BAND_MAX=.42;
const LOOKAHEAD=.16;

type Voice='pluck'|'brass'|'strum'|'bow';

function midiHz(note:number){return 440*2**((note-69)/12);}

export type PlazaBandAudio={
  /** Call once per frame. `audible` is false when the band is far, hidden, or motion is reduced. */
  update(audible:boolean):void;
  dispose():void;
};

export function createPlazaBandAudio():PlazaBandAudio{
  let ctx:AudioContext|null=null;
  let bus:GainNode|null=null;
  let epoch=-1;
  let nextBeat=0;
  let wasOn=false;
  let lastLevel=0;
  const live=new Set<AudioScheduledSourceNode>();

  /** Target for the band bus: site level x band mix, capped, scaled by the player's volume (0 when muted). */
  function targetGain(level:number){
    const {volume,muted}=getPlazaBandSettings();
    return muted||getAudioMixSettings().muted?0:Math.min(BAND_MAX,level*BAND_MIX)*volume;
  }

  // Mute and volume changes from the menu take effect immediately, even while the world is paused.
  const refreshMute=()=>{
    if(!ctx||!bus)return;
    const now=ctx.currentTime;
    bus.gain.setTargetAtTime(targetGain(lastLevel),now,.05);
    if(getPlazaBandSettings().muted||getAudioMixSettings().muted){stopAll(now+.05);live.clear();wasOn=false;}
  };
  const unsubscribe=subscribePlazaBandSettings(refreshMute);
  const unsubscribeAudioMix=subscribeAudioMixSettings(refreshMute);

  function bind(){
    const next=getSharedAudioContext();
    if(!next)return false;
    if(next!==ctx){
      stopAll(0);
      ctx=next;
      const out=getSharedMasterDestination()??next.destination;
      bus=next.createGain();
      bus.gain.value=0;
      bus.connect(out);
      epoch=-1;
    }
    return true;
  }

  function stopAll(at:number){
    for(const node of live){try{node.stop(at);}catch{}}
  }

  function voice(c:AudioContext,kind:Voice,note:number,when:number,duration:number,level:number){
    const out=bus!;
    const osc=c.createOscillator(),gain=c.createGain(),filter=c.createBiquadFilter();
    const hz=midiHz(note);
    osc.frequency.value=hz;
    filter.type='lowpass';
    if(kind==='brass'){osc.type='sawtooth';filter.frequency.value=1500;filter.Q.value=.7;}
    else if(kind==='bow'){osc.type='triangle';filter.frequency.value=1100;filter.Q.value=.5;}
    else{osc.type='triangle';filter.frequency.value=2200;filter.Q.value=.4;}
    const attack=kind==='bow'?.16:kind==='brass'?.03:.006;
    const release=kind==='bow'?.3:.12;
    gain.gain.setValueAtTime(0,when);
    gain.gain.linearRampToValueAtTime(level,when+attack);
    gain.gain.setValueAtTime(level*.8,when+Math.max(attack,duration-release));
    gain.gain.linearRampToValueAtTime(0,when+duration+release*.5);
    osc.connect(filter).connect(gain).connect(out);
    live.add(osc);
    osc.onended=()=>{live.delete(osc);try{osc.disconnect();filter.disconnect();gain.disconnect();}catch{}};
    osc.start(when);
    osc.stop(when+duration+release+.05);
  }

  /** One beat of the band: guitarrón on the downbeat, trumpet stabs on even bars, vihuela strums on 2 and 3, violin swells every four bars. */
  function scheduleBeat(c:AudioContext,when:number,index:number,clock:ReturnType<typeof siteMusicClock>){
    const beat=60/clock.bpm;
    const bar=Math.floor(index/3),within=((index%3)+3)%3;
    const chord=clock.chords[clock.harmony[bar%clock.harmony.length]]??clock.chords[0];
    if(!chord)return;
    if(within===0){
      voice(c,'pluck',chord[0]-12,when,beat*2.2,.16);
      if(bar%2===0)voice(c,'brass',chord[1]+12,when,beat*.9,.05);
      if(bar%4===0)voice(c,'bow',chord[2]+12,when,beat*2.8,.035);
    }else{
      chord.slice(1).forEach((note,j)=>voice(c,'strum',note+12,when+j*.018,beat*.6,.04));
    }
  }

  function update(audible:boolean){
    const clock=siteMusicClock();
    const settings=getPlazaBandSettings();
    const on=audible&&!settings.muted&&settings.volume>0&&!getAudioMixSettings().muted&&clock.playing&&clock.clockTime!==null&&clock.level>.0005;
    if(!on){
      if(wasOn&&ctx&&bus){
        const now=ctx.currentTime;
        bus.gain.setTargetAtTime(0,now,.08);
        stopAll(now+.12);
        live.clear();
      }
      wasOn=false;
      return;
    }
    if(!bind()||!ctx||!bus)return;
    if(ctx.state!=='running')return;
    const c=ctx,now=c.currentTime;
    const beat=60/clock.bpm;
    if(!wasOn||clock.epoch!==epoch){
      epoch=clock.epoch;
      nextBeat=Math.ceil((now+.03-clock.origin)/beat);
    }
    wasOn=true;
    // Fell behind (tab hidden, long frame): skip ahead rather than replaying a backlog.
    nextBeat=Math.max(nextBeat,Math.ceil((now-clock.origin)/beat));
    lastLevel=clock.level;
    bus.gain.setTargetAtTime(targetGain(clock.level),now,.25);
    const horizon=now+LOOKAHEAD;
    while(clock.origin+nextBeat*beat<horizon){
      scheduleBeat(c,clock.origin+nextBeat*beat,nextBeat,clock);
      nextBeat++;
    }
  }

  return {
    update,
    dispose(){
      unsubscribe();unsubscribeAudioMix();
      if(ctx)stopAll(ctx.currentTime);
      live.clear();
      try{bus?.disconnect();}catch{}
      bus=null;ctx=null;wasOn=false;
    },
  };
}
