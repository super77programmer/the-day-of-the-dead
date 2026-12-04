/**
 * Camera lane: a small, honest "feel" rig that never owns the view.
 *
 * The rig returns an *offset* from whatever pose the world already chose — a short
 * dolly-and-orbit when the tour arrives at a district, a breathing drift while the
 * visitor stands still in free roam, and a speed lean while driving the rally.
 * Callers apply it at render time and discard it afterwards, so nothing the visitor
 * controls (yaw, pitch, walking, collision) ever reads the offset back.
 *
 * Every move is finite, bounded and interruptible: `interrupt()` fades the whole
 * rig to zero in about a tenth of a second, and reduced motion returns zeros.
 */

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=t=>{const p=clamp(t,0,1);return p*p*(3-2*p);};
const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;

export const CINEMATIC={
  /** A district arrival: dolly in, sweep around the subject, settle back onto the rail. */
  arrivalSeconds:2.8,
  arrivalAttack:.24,
  arrivalRelease:.32,
  /** Free-roam drift begins only after the visitor has genuinely stood still. */
  idleDelay:2.4,
  idleRamp:1.7,
  /** Interruption fades to zero in ~0.1 s; it can never snap the camera. */
  interruptSeconds:.12,
  /** Arrivals are skipped on the poorest automatic tier; idle drift only runs on tier 0. */
  arrivalTier:1,
  idleTier:0,
  maxPosition:.62,
  maxYaw:.034,
  maxPitch:.014,
  maxRoll:.009,
};

const IDLE={x1:.032,x2:.015,y:.020,z:.014,yaw1:.0038,yaw2:.0016,pitch:.0026,roll:.0022,fov:.32};

const blankSample=()=>({x:0,y:0,z:0,yaw:0,pitch:0,roll:0,fov:0,weight:0,phase:'off',active:false});

export function createCinematicRig(){
  let phase='off',arrivalTime=0,side=1,idleTime=0,fade=0,arrivals=0,fading=false;
  // How much of the arrival move this place allows. A parlour gets a fraction of
  // the exterior swing: the same dolly that reads as a slow push on a street puts
  // the lens through plaster in a three-metre room.
  let amplitude=1;
  // The launch of the game page reuses the same module; keep the reset honest.
  const sample=blankSample();
  const begin=()=>{phase='off';arrivalTime=0;idleTime=0;fade=0;fading=false;amplitude=1;Object.assign(sample,blankSample());};
  return {
    get phase(){return phase;},
    get arrivals(){return arrivals;},
    /** The amplitude the current arrival is allowed to use. */
    get amplitude(){return amplitude;},
    /**
     * Begin a district arrival. `direction` picks which way the camera sweeps and
     * `scale` (0..1) trims the move for tighter rooms.
     */
    arrive(direction=1,{motion=true,tier=0,scale=1}={}){
      if(!motion||!Number.isFinite(tier)||tier>CINEMATIC.arrivalTier)return false;
      phase='arrival';arrivalTime=0;side=direction<0?-1:1;fade=0;fading=false;arrivals++;
      amplitude=Math.min(1,Math.max(0,Number.isFinite(scale)?scale:1));
      return true;
    },
    /** Player input always wins: fade out quickly instead of jumping. */
    interrupt(){
      idleTime=0;
      fading=true;
    },
    reset(){begin();return sample;},
    /** Advance one frame and return the cached offset (read-only, reused each frame). */
    update(dt,{still=false,freeRoam=false,motion=true,tier=0}={}){
      const step=clamp(finite(dt),0,.05);
      // A real 120 ms ramp in both directions: an interruption eases the move out
      // and a resumed arrival eases back in, so the view never jumps.
      const fadeStep=step/Math.max(.001,CINEMATIC.interruptSeconds);
      fade=clamp(fade+(fading?fadeStep:-fadeStep),0,1);
      // With no arrival to ease back into, the fade is re-armed the moment a
      // visitor resumes stillness or a new district begins.
      if(phase!=='arrival'&&!fading&&!still)fade=1;
      const gain=1-smooth(fade);
      if(fade>=1&&phase!=='off'){phase='off';arrivalTime=0;}
      let weight=0,x=0,y=0,z=0,yaw=0,pitch=0,roll=0,fov=0;
      if(phase==='arrival'){
        arrivalTime+=step;
        const p=clamp(arrivalTime/CINEMATIC.arrivalSeconds,0,1);
        const envelope=smooth(p/CINEMATIC.arrivalAttack)*(1-smooth((p-(1-CINEMATIC.arrivalRelease))/CINEMATIC.arrivalRelease));
        const arc=Math.sin(Math.PI*p);
        // The camera eases forward while it sweeps around the subject, then settles
        // back onto the exact rail pose. Envelope and arc both reach zero at the end.
        x=side*.42*arc*amplitude;
        y=.09*arc*amplitude;
        z=-.52*arc*amplitude;
        yaw=side*.030*arc*amplitude;
        pitch=.006*Math.sin(2*Math.PI*p)*amplitude;
        roll=side*.007*arc*amplitude;
        fov=-2.1*arc*amplitude;
        weight=envelope;
        if(p>=1){phase='off';arrivalTime=0;}
      }
      if(weight===0&&phase!=='idle-fading'){
        if(still&&freeRoam&&motion&&fade===0&&finite(tier,9)<=CINEMATIC.idleTier)idleTime+=step;
        else idleTime=Math.max(0,idleTime-step*6);
        const idleWeight=smooth((idleTime-CINEMATIC.idleDelay)/CINEMATIC.idleRamp);
        if(idleWeight>0){
          const t=idleTime;
          // Layered slow sines read as a hand-held breath rather than a loop.
          x=IDLE.x1*Math.sin(t*.31)+IDLE.x2*Math.sin(t*.173+1.7);
          y=IDLE.y*Math.sin(t*.235+.8);
          z=IDLE.z*Math.sin(t*.19+2.2);
          yaw=IDLE.yaw1*Math.sin(t*.27+1.1)+IDLE.yaw2*Math.sin(t*.11+2.9);
          pitch=IDLE.pitch*Math.sin(t*.21+.4);
          roll=IDLE.roll*Math.sin(t*.17+2.6);
          fov=IDLE.fov*Math.sin(t*.13+1.9);
          weight=idleWeight;
        }
      }
      weight*=gain;
      sample.x=clamp(x*gain,-CINEMATIC.maxPosition,CINEMATIC.maxPosition);
      sample.y=clamp(y*gain,-CINEMATIC.maxPosition,CINEMATIC.maxPosition);
      sample.z=clamp(z*gain,-CINEMATIC.maxPosition,CINEMATIC.maxPosition);
      sample.yaw=clamp(yaw*gain,-CINEMATIC.maxYaw,CINEMATIC.maxYaw);
      sample.pitch=clamp(pitch*gain,-CINEMATIC.maxPitch,CINEMATIC.maxPitch);
      sample.roll=clamp(roll*gain,-CINEMATIC.maxRoll,CINEMATIC.maxRoll);
      sample.fov=clamp(fov*gain,-4,4);
      sample.weight=clamp(weight,0,1);
      // Round-off scale offsets are treated as exact zero so a settled rig can
      // stop requesting redraws, and the rail pose is bit-for-bit the authored one.
      if(Math.abs(sample.x)<1e-4)sample.x=0;
      if(Math.abs(sample.y)<1e-4)sample.y=0;
      if(Math.abs(sample.z)<1e-4)sample.z=0;
      if(Math.abs(sample.yaw)<1e-5)sample.yaw=0;
      if(Math.abs(sample.pitch)<1e-5)sample.pitch=0;
      if(Math.abs(sample.roll)<1e-5)sample.roll=0;
      if(Math.abs(sample.fov)<.005)sample.fov=0;
      sample.active=sample.weight>1e-4;
      sample.phase=sample.active?(phase==='arrival'?'arrival':'idle'):'off';
      return sample;
    },
  };
}

/**
 * Rally speed feel. Returns a camera-local push, a lean and a touch of extra FOV.
 * Zero speed returns exact zeros, so a parked car's camera is untouched.
 */
export function driveFeel({speed=0,steer=0,time=0}={}){
  const s=clamp(Math.abs(finite(speed)),0,1);
  const t=finite(time),turn=clamp(finite(steer),-1,1);
  if(s<=.001)return {x:0,y:0,z:0,roll:0,fov:0,active:false};
  const x=.016*s*Math.sin(t*7.7+1.2);
  const y=.020*s*Math.sin(t*11.3);
  const z=.030*s; // tiny push toward the road sells the speed without moving the frame
  const roll=-turn*.0035+ .0022*s*Math.sin(t*9.1);
  const fov=1.1*s;
  return {x,y,z,roll,fov,active:true};
}
