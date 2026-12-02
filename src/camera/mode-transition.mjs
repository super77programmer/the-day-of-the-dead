/**
 * Mode transitions: the deliberate camera move used when the visitor changes how
 * they are looking at the town — chooser → world, world → tour and back.
 *
 * It is a *glide* between two authored poses, not a new camera owner. Callers set the
 * start pose, ask for a blend to a destination pose, and then let the world update
 * normally: `blend()` gives back the pose part-way there, and the world applies it
 * instead of its own pose for those few frames. Because the destination pose is the
 * exact pose the world would have used anyway, the final frame of a glide is
 * bit-identical to an ordinary arrival — nothing snaps when the blend ends.
 *
 * Every glide is skippable: `skip()` ends it on the next frame, any player input
 * should call `interrupt()`, and reduced motion turns `begin()` into a no-op so the
 * visitor simply arrives.
 */

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;
const mix=(a,b,t)=>a+(b-a)*t;

/** Pose keys carry no timestamps or units: position/target are world metres, fov is degrees. */
const isPose=pose=>!!pose&&Array.isArray(pose.position)&&pose.position.length===3&&Array.isArray(pose.target)&&pose.target.length===3;
const copyPose=pose=>({position:[...pose.position],target:[...pose.target],fov:finite(pose.fov,53)});

/**
 * The mode-change vocabulary the world uses. Keeping it here means a new caller
 * cannot invent a fourth incompatible idea of "switching mode".
 */
export const MODE_TRANSITIONS={
  /** Chooser → world: the visitor steps from the menu into the town itself. */
  enterWorld:{seconds:.9,fromMode:'chooser',toMode:'world'},
  /** World → guided tour: the camera lifts back onto the authored rail. */
  toTour:{seconds:.8,fromMode:'world',toMode:'tour'},
  /** Tour → free roam: the camera settles from the rail to the visitor's feet. */
  toFreeRoam:{seconds:.7,fromMode:'tour',toMode:'world'},
};

export const TRANSITION={
  /** A mode change is a slow, readable move: the visitor must never feel thrown. */
  seconds:.9,
  /** Reduced motion still needs the state change to be legible, just instantly. */
  reducedSeconds:0,
  /** The first and last half of the move ease; the middle travels at a steady speed. */
  ease:.5,
};

export function createModeTransition(){
  let active=false,elapsed=0,duration=TRANSITION.seconds,from=undefined,to=undefined,interrupted=false,finished=0;
  // Reused every frame: a glide allocates nothing while it plays.
  const sample={position:[0,0,0],target:[0,0,0],fov:53,progress:0,active:false,from:'',to:''};
  let fromLabel='',toLabel='';
  const stop=()=>{active=false;elapsed=0;from=undefined;to=undefined;sample.active=false;};

  return {
    get active(){return active;},
    /** How many glides have landed on their destination (diagnostics only). */
    get finished(){return finished;},
    get from(){return fromLabel;},
    get to(){return toLabel;},
    /**
     * Start a glide. `from` is where the camera is right now, `to` is the exact pose
     * the world is about to author. Returns whether the glide will actually play.
     */
    begin(startPose,endPose,{reducedMotion=false,durationSeconds,fromMode='',toMode='',mode=''}={}){
      if(!isPose(startPose)||!isPose(endPose))return false;
      if(reducedMotion)return false;
      // A named move in MODE_TRANSITIONS owns its own length unless the caller
      // has a specific reason to pass one.
      const preset=MODE_TRANSITIONS[mode]??DEFAULT_MOVE;
      const seconds=Math.max(TRANSITION.reducedSeconds,finite(durationSeconds??preset.seconds,TRANSITION.seconds));
      if(seconds<=0)return false;
      from=copyPose(startPose);to=copyPose(endPose);
      duration=seconds;elapsed=0;active=true;interrupted=false;
      fromLabel=fromMode||preset.fromMode;toLabel=toMode||preset.toMode;
      return true;
    },
    /** Player input or a competing camera move wins: the glide ends on the next frame. */
    interrupt(){if(active)interrupted=true;},
    /** Drop the glide without landing on it; the world's own pose takes over at once. */
    cancel(){stop();sample.active=false;},
    /** End early on the destination pose — used when the visitor skips an animated move. */
    skip(){if(active)elapsed=duration;},
    /**
     * Advance one frame. Returns the reused sample while gliding, or null when the
     * world should use its own pose. Reading the return value is optional.
     */
    blend(dt){
      if(!active)return null;
      const step=clamp(finite(dt),0,.05);
      elapsed=Math.min(duration,elapsed+step);
      if(interrupted){active=false;sample.active=false;return null;}
      const p=clamp(elapsed/Math.max(.001,duration),0,1);
      // Smooth ends, even travel in the middle: no tug-of-war with the visitor.
      const ease=TRANSITION.ease;
      const t=p<ease?.5*(p/ease)*(p/ease):p>1-ease?1-.5*((1-p)/ease)*((1-p)/ease):(p-.5*ease)/(1-ease);
      for(let i=0;i<3;i++){
        sample.position[i]=mix(from.position[i],to.position[i],t);
        sample.target[i]=mix(from.target[i],to.target[i],t);
      }
      sample.fov=mix(from.fov,to.fov,t);
      sample.progress=p;sample.from=fromLabel;sample.to=toLabel;
      if(p>=1){
        // Land exactly on the authored pose, then hand ownership back.
        sample.position=[...to.position];sample.target=[...to.target];sample.fov=to.fov;
        active=false;sample.active=false;finished++;
        const landed={position:[...to.position],target:[...to.target],fov:to.fov,progress:1,active:false,from:fromLabel,to:toLabel};
        from=undefined;to=undefined;
        return landed;
      }
      sample.active=true;
      return sample;
    },
  };
}

const DEFAULT_MOVE={seconds:TRANSITION.seconds,fromMode:'',toMode:''};
