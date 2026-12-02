// Place-reactive ambient layers: market murmur, distant church bells at dusk, distant fireworks thumps,
// and footstep surfaces. They live inside the city-audio engine: the engine creates this module only after
// a user-enabled session starts, calls update() from its mix() (so the level follows the music gain: ducking,
// quiet stages, mute, and pause all apply), and disposes it on stop(). Output goes to the shared master
// destination, which is the app's compressor limiter.
//
// Low CPU by design: one looping noise bed with an LFO, and short one-shot nodes that release themselves.
// Events are scheduled from the update clock (about every 120 ms), never per frame.
import {ambientPresence,createStepMeter,nextInterval} from './ambient-soundscape-model.mjs';

export type AmbientInput={
  position:number[];
  progress:number;
  chapter:string;
  underworld:boolean;
  /** Paused means the page is hidden, a modal is open, or the user muted. */
  paused:boolean;
  /** The music gain already mixed by the engine (volume, stage, ducking, quiet). Ambient follows it. */
  musicGain:number;
};
export interface AmbientSoundscape{
  update(input:AmbientInput):void;
  dispose():void;
  readonly voices:number;
}

/** Ambient bus sits this far under the music at the same gain. */
const UNDER_MUSIC=.5;
/** Layer levels are relative to the bus (1 = the bus level). */
const MURMUR_LEVEL=.5;
const BELL_LEVEL=.6;
const THUMP_LEVEL=.6;
const CHATTER_LEVEL=.25;
const STEP_LEVEL:Record<string,number>={stone:.6,cobble:.7,wood:.6,tile:.4,grass:.3};
/** Hard cap on one-shot voices alive at once, so busy frames cannot pile up nodes. */
const MAX_VOICES=10;
const BELL_NOTES=[587.33,440,587.33];
const BELL_OFFSETS=[0,2.4,4.8];
const BELL_PARTIALS=[[1,.45],[2.0,.4],[2.76,.22],[4.07,.1]] as const;
const BELL_DECAY=[6,3.5,2.2,1.4];

const SURFACE_FILTER:Record<string,{type:BiquadFilterType;frequency:number;Q:number;decay:number}>={
  stone:{type:'bandpass',frequency:1400,Q:1.2,decay:.05},
  cobble:{type:'bandpass',frequency:700,Q:1.8,decay:.09},
  wood:{type:'bandpass',frequency:260,Q:2.5,decay:.07},
  tile:{type:'highpass',frequency:2400,Q:.7,decay:.035},
  grass:{type:'lowpass',frequency:900,Q:.6,decay:.14},
};

export function createAmbientSoundscape(ctx:AudioContext,destination:AudioNode,random:()=>number=Math.random):AmbientSoundscape{
  let bus:GainNode|null=null;
  let layers:{noise:AudioBuffer;murmurLevel:GainNode;murmur:AudioBufferSourceNode;lfo:OscillatorNode}|null=null;
  let running=false;
  let voices=0;
  let nextBellAt=0,nextThumpAt=0,nextChatterAt=0;
  let lastPosition:number[]|null=null;
  const stepMeter=createStepMeter();

  function ensureBus(){
    if(bus)return bus;
    bus=ctx.createGain();
    bus.gain.value=0;
    bus.connect(destination);
    return bus;
  }

  /** The noise bed is built once, on the first unpaused update, and never before the engine has started. */
  function ensureLayers(){
    if(layers)return layers;
    const out=ensureBus();
    const sr=ctx.sampleRate;
    const noise=ctx.createBuffer(1,Math.round(sr*2),sr),data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=random()*2-1;
    // Murmur: a band of talk that breathes slowly under a 0.17 Hz LFO.
    const murmur=ctx.createBufferSource();murmur.buffer=noise;murmur.loop=true;
    const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=520;filter.Q.value=.8;
    const murmurLevel=ctx.createGain();murmurLevel.gain.value=0;
    const breath=ctx.createGain();breath.gain.value=1;
    const lfo=ctx.createOscillator();lfo.frequency.value=.17;
    const lfoDepth=ctx.createGain();lfoDepth.gain.value=.3;
    lfo.connect(lfoDepth).connect(breath.gain);
    murmur.connect(filter).connect(murmurLevel).connect(breath).connect(out);
    murmur.start();lfo.start();
    layers={noise,murmurLevel,murmur,lfo};
    return layers;
  }

  /** Tracks a one-shot voice: it counts toward the cap, and its own nodes (and any shared release) go on end. */
  function track(node:AudioScheduledSourceNode,own:AudioNode[],onEnd?:()=>void){
    voices++;
    node.onended=()=>{
      voices=Math.max(0,voices-1);
      try{node.disconnect();for(const n of own)n.disconnect();}catch{}
      onEnd?.();
    };
  }

  /** Disconnects nodes shared by several voices once all `count` of them have ended. */
  function sharedRelease(count:number,nodes:AudioNode[]){
    let left=count;
    return ()=>{
      if(--left>0)return;
      for(const n of nodes){try{n.disconnect();}catch{}}
    };
  }

  function noiseSource(when:number,offset=0){
    const source=ctx.createBufferSource();
    source.buffer=layers!.noise;
    source.playbackRate.value=.9+random()*.2;
    source.start(when,Math.min(offset,1.5));
    return source;
  }

  function envelope(gain:GainNode,when:number,level:number,decay:number){
    gain.gain.setValueAtTime(0,when);
    gain.gain.linearRampToValueAtTime(level,when+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,when+decay);
  }

  function toll(when:number,frequency:number,level:number){
    const out=ensureBus();
    const lowpass=ctx.createBiquadFilter();lowpass.type='lowpass';lowpass.frequency.value=2600;
    lowpass.connect(out);
    // Partials are created in order until the cap is reached, so the count is known up front for the shared release.
    const partials=Math.min(BELL_PARTIALS.length,Math.max(0,MAX_VOICES-voices));
    const release=sharedRelease(partials,[lowpass]);
    for(let i=0;i<partials;i++){
      const [ratio,amp]=BELL_PARTIALS[i];
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type='sine';osc.frequency.value=frequency*ratio;
      envelope(gain,when,level*amp,BELL_DECAY[i]);
      osc.connect(gain).connect(lowpass);
      osc.start(when);osc.stop(when+BELL_DECAY[i]+.05);
      track(osc,[gain],release);
    }
  }

  function peal(when:number,presence:number){
    BELL_NOTES.forEach((note,i)=>toll(when+BELL_OFFSETS[i],note,BELL_LEVEL*presence));
  }

  function thump(when:number,presence:number,pan:number){
    if(voices>MAX_VOICES-2)return;
    const out=ensureBus();
    const lowpass=ctx.createBiquadFilter();lowpass.type='lowpass';lowpass.frequency.value=900;
    const shared:AudioNode[]=[lowpass];
    if(typeof ctx.createStereoPanner==='function'){const panner=ctx.createStereoPanner();panner.pan.value=pan;lowpass.connect(panner).connect(out);shared.push(panner);}
    else lowpass.connect(out);
    // The body and the crack share the lowpass (and panner); release them once both have ended.
    const release=sharedRelease(2,shared);
    const body=ctx.createOscillator(),bodyGain=ctx.createGain();
    body.type='sine';
    body.frequency.setValueAtTime(74,when);body.frequency.exponentialRampToValueAtTime(34,when+.45);
    envelope(bodyGain,when,THUMP_LEVEL*presence,1.4);
    body.connect(bodyGain).connect(lowpass);
    body.start(when);body.stop(when+1.5);
    track(body,[bodyGain],release);
    const crack=noiseSource(when,random()*1.2),crackFilter=ctx.createBiquadFilter(),crackGain=ctx.createGain();
    crackFilter.type='lowpass';crackFilter.frequency.value=380;
    envelope(crackGain,when,THUMP_LEVEL*.6*presence,.3);
    crack.connect(crackFilter).connect(crackGain).connect(lowpass);
    crack.stop(when+.35);
    track(crack,[crackFilter,crackGain],release);
  }

  function chatter(when:number,presence:number){
    if(voices>=MAX_VOICES)return;
    const out=ensureBus();
    const source=noiseSource(when,random()*1.5),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    filter.type='bandpass';filter.frequency.value=1100;filter.Q.value=2.2;
    envelope(gain,when,CHATTER_LEVEL*presence,.18);
    source.connect(filter).connect(gain).connect(out);
    source.stop(when+.2);
    track(source,[filter,gain]);
  }

  function step(when:number,surface:string,pan:number){
    if(voices>=MAX_VOICES)return;
    const out=ensureBus();
    const spec=SURFACE_FILTER[surface]??SURFACE_FILTER.stone;
    const source=noiseSource(when,random()*1.5),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    filter.type=spec.type;filter.frequency.value=spec.frequency;filter.Q.value=spec.Q;
    envelope(gain,when,STEP_LEVEL[surface]??STEP_LEVEL.stone,spec.decay);
    source.connect(filter).connect(gain);
    if(typeof ctx.createStereoPanner==='function'){
      const panner=ctx.createStereoPanner();panner.pan.value=pan;
      gain.connect(panner).connect(out);track(source,[filter,gain,panner]);
    }else{gain.connect(out);track(source,[filter,gain]);}
    source.stop(when+spec.decay+.05);
  }

  function silence(now:number){
    running=false;
    lastPosition=null;
    stepMeter.reset();
    if(bus)bus.gain.setTargetAtTime(0,now,.08);
    layers?.murmurLevel.gain.setTargetAtTime(0,now,.08);
  }

  return {
    get voices(){return voices;},
    update(input){
      const now=ctx.currentTime;
      if(input.paused||input.underworld||!(input.musicGain>.0005)){silence(now);return;}
      const moved=lastPosition?Math.hypot(input.position[0]-lastPosition[0],input.position[2]-lastPosition[2]):0;
      lastPosition=input.position.slice();
      ensureLayers();
      if(!running){
        // Restart the schedule on each (re)start so nothing bursts out of the silence.
        running=true;
        nextBellAt=now+nextInterval(3,8,random);nextThumpAt=now+nextInterval(4,10,random);nextChatterAt=now+1;
        stepMeter.reset();
      }
      const p=ambientPresence({position:input.position,progress:input.progress,chapter:input.chapter,underworld:false});
      bus!.gain.setTargetAtTime(input.musicGain*UNDER_MUSIC,now,.25);
      layers!.murmurLevel.gain.setTargetAtTime(p.murmur*MURMUR_LEVEL,now,.6);

      if(now>=nextBellAt){
        if(p.bells>.2){peal(now+.05,p.bells);nextBellAt=now+nextInterval(40,70,random);}
        else nextBellAt=now+5;
      }
      if(now>=nextThumpAt){
        if(p.fireworks>.4){thump(now+.05,p.fireworks,random()*.6-.3);nextThumpAt=now+nextInterval(9,20,random);}
        else nextThumpAt=now+3;
      }
      if(now>=nextChatterAt){
        if(p.murmur>.3){chatter(now+.02,p.murmur);nextChatterAt=now+nextInterval(.9,2.6,random);}
        else nextChatterAt=now+1;
      }
      // Footsteps follow the camera's ground movement (teleports are excluded by the step meter).
      const steps=stepMeter.feed(moved);
      for(let i=0;i<steps;i++)step(now+.02+i*.3,p.surface,i%2===0?-.2:.2);
    },
    dispose(){
      if(layers){
        try{layers.murmur.stop();layers.lfo.stop();}catch{}
        try{layers.murmur.disconnect();layers.lfo.disconnect();}catch{}
        layers=null;
      }
      if(bus){try{bus.disconnect();}catch{}bus=null;}
      running=false;voices=0;lastPosition=null;
    },
  };
}
