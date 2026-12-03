// Traffic horns: short procedural two-tone honks on the shared AudioContext.
// The context is only touched when a horn actually fires, so the traffic lane
// stays silent (and crash-free) in tests, before the first user gesture, and
// whenever the site audio is not running. Honks are globally throttled.
import {getSharedAudioContext,getSharedMasterDestination} from '../audio-manager.ts';

const MIN_GAP=3.2; // seconds between any two horns
const HORN_SECONDS=.34;

let lastHornAt=-Infinity;
let bus:GainNode|null=null;
let busContext:AudioContext|null=null;

function hornBus(ctx:AudioContext):GainNode|null{
  if(bus&&busContext===ctx)return bus;
  try{
    bus=ctx.createGain();
    bus.gain.value=.5;
    bus.connect(getSharedMasterDestination()??ctx.destination);
    busContext=ctx;
  }catch{
    bus=null;busContext=null;
  }
  return bus;
}

function honk(ctx:AudioContext,when:number,level:number){
  const out=hornBus(ctx);
  if(!out)return;
  // Two detuned sawtooth voices through a lowpass: a small Mexican car horn.
  for(const [freq,gain] of [[392,.5],[494,.42]] as const){
    const osc=ctx.createOscillator(),filter=ctx.createBiquadFilter(),gainNode=ctx.createGain();
    osc.type='sawtooth';
    osc.frequency.value=freq;
    filter.type='lowpass';
    filter.frequency.value=1400;
    filter.Q.value=.8;
    gainNode.gain.setValueAtTime(0,when);
    gainNode.gain.linearRampToValueAtTime(level*gain,when+.03);
    gainNode.gain.setValueAtTime(level*gain,when+HORN_SECONDS-.08);
    gainNode.gain.linearRampToValueAtTime(0,when+HORN_SECONDS);
    osc.connect(filter).connect(gainNode).connect(out);
    osc.start(when);
    osc.stop(when+HORN_SECONDS+.05);
  }
}

/**
 * Honk if the shared audio is running and the throttle allows it.
 * `level` is 0..1 (distance falloff handled by the caller).
 * Returns true when a horn was scheduled.
 */
export function trafficHorn(now:number,level:number):boolean{
  if(!Number.isFinite(now)||!Number.isFinite(level)||level<=0)return false;
  if(now-lastHornAt<MIN_GAP)return false;
  const ctx=getSharedAudioContext();
  if(!ctx||ctx.state!=='running')return false;
  try{
    honk(ctx,ctx.currentTime+.02,Math.min(1,level));
    lastHornAt=now;
    return true;
  }catch{
    return false;
  }
}

/** Test hook: reset the throttle clock. */
export function resetTrafficHornThrottle(){
  lastHornAt=-Infinity;
}
