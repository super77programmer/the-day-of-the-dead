/**
 * Tour camera arbitration — who owns the camera, and what counts as a reset.
 *
 * The town has several systems that can each decide where the camera should be:
 * the guided rail (`journeyPose`), the mode glide, the handheld lane, the scripted
 * arrival, the reading/study view, the vista fly-over, the escort and the finale.
 * Before this module each of them simply *wrote to the camera*, so a late writer
 * could undo an earlier one and the visitor saw a jump they never asked for.
 *
 * The arbiter makes ownership explicit:
 *
 *  - `claim(owner)` takes the camera for a named reason; `release(owner)` gives it
 *    back. A system may only take the camera from a system of *lower* standing, so a
 *    scripted shot can never be undone by the handheld lane, and the lane can never
 *    fight the rail.
 *  - `reset(reason)` records every time the camera is snapped back to an authored
 *    pose. Resets are only legitimate when they carry a reason the arbiter knows;
 *    anything else is counted as an *unintended* reset and can be asserted against
 *    in the recovery audit.
 *
 * The module is deliberately dependency-free (no Three.js, no DOM) so it can be
 * unit-tested and reused by the headless audit.
 */

/** The camera owners the town knows about, in the order they are declared. */
export const TOUR_CAMERA_OWNER={
  /** The authored guided route. The default owner of a town visit. */
  RAIL:'rail',
  /** A short glide between two authored poses (mode change). */
  GLIDE:'glide',
  /** The handheld / arrival-decorating lane. Never owns the pose itself. */
  LANE:'lane',
  /** The scripted cinematic arrival film. */
  ARRIVAL:'arrival',
  /** The reading / study view, which shows a captured backdrop. */
  STUDY:'study',
  /** The optional vista fly-over and landmark orbits. */
  VISTA:'vista',
  /** The remembered loved one walking with the visitor. */
  ESCORT:'escort',
  /** The lantern crossing and the World of the Dead finale. */
  FINALE:'finale',
  /** The visitor walking the town by hand. */
  FREE:'free',
};

/**
 * Standing. A higher number wins the camera. The rail is the floor: nothing is
 * allowed to push the camera below the authored pose except free roam, which the
 * visitor asked for explicitly.
 */
const OWNER_STANDING={
  [TOUR_CAMERA_OWNER.RAIL]:10,
  [TOUR_CAMERA_OWNER.LANE]:20,
  [TOUR_CAMERA_OWNER.GLIDE]:30,
  [TOUR_CAMERA_OWNER.VISTA]:40,
  [TOUR_CAMERA_OWNER.STUDY]:50,
  [TOUR_CAMERA_OWNER.ARRIVAL]:60,
  [TOUR_CAMERA_OWNER.ESCORT]:70,
  [TOUR_CAMERA_OWNER.FINALE]:80,
  [TOUR_CAMERA_OWNER.FREE]:90,
};

/**
 * The reasons a camera reset is legitimate. Anything else is counted as
 * unintended — that is the whole point of the ledger.
 */
export const CAMERA_RESET_REASONS={
  /** The visitor asked to go somewhere else (chapter, district, checkpoint). */
  NAVIGATE:'navigate',
  /** The visit mode changed (guided ⇄ free roam). */
  MODE:'mode',
  /** The visitor explicitly asked for the camera to be put back. */
  REQUESTED:'requested',
  /** The world was rebuilt after a recoverable render error. */
  RECOVER:'recover',
  /** The realm changed (living ⇄ World of the Dead). */
  REALM:'realm',
  /** The visitor opened the reading view and the world pose is restored on close. */
  RESTORE:'restore',
};

const RESET_REASON_SET=new Set(Object.values(CAMERA_RESET_REASONS));

/**
 * @param {{reducedMotion?:boolean,onChange?:((owner:string)=>void)|null}} [options]
 */
export function createTourCameraArbiter({reducedMotion=false,onChange=null}={}){
  // The claims in the order they were taken. The owner is the last claim that
  // outranks everything before it; releasing it falls back to the one beneath.
  const claims=[];
  const resets=[];
  let unintended=0;

  const top=()=>{
    let best=null;
    for(const claim of claims){
      if(!best||OWNER_STANDING[claim.owner]>=OWNER_STANDING[best.owner])best=claim;
    }
    return best;
  };
  const owner=()=>top()?.owner??TOUR_CAMERA_OWNER.RAIL;
  const publish=()=>{onChange?.(owner());};

  return {
    get owner(){return owner();},
    get ownerReason(){return top()?.reason??'';},
    get resets(){return resets.slice();},
    /** How many camera resets were not backed by a known reason. */
    get unintendedResets(){return unintended;},
    get reducedMotion(){return reducedMotion;},
    /**
     * Take the camera. Returns false when the current owner outranks the claimant,
     * which is how the handheld lane is kept off the camera during a scripted shot.
     */
    claim(nextOwner,reason=''){
      if(!(nextOwner in OWNER_STANDING))return false;
      const current=owner();
      if(OWNER_STANDING[nextOwner]<OWNER_STANDING[current])return false;
      const existing=claims.find(c=>c.owner===nextOwner);
      if(existing)existing.reason=reason||existing.reason;
      else claims.push({owner:nextOwner,reason});
      publish();
      return true;
    },
    /** Give the camera back. Ownership falls to the highest-standing remaining claim. */
    release(nextOwner){
      const index=claims.findIndex(c=>c.owner===nextOwner);
      if(index<0)return false;
      claims.splice(index,1);
      publish();
      return true;
    },
    /**
     * State the owner outright, ignoring the standing rules.
     *
     * Use this when the owner is *derived* from what the world is actually doing
     * (a study is open, a shot is playing) rather than requested by a caller.
     */
    force(nextOwner,reason=''){
      if(!(nextOwner in OWNER_STANDING))return false;
      claims.length=0;
      claims.push({owner:nextOwner,reason});
      publish();
      return true;
    },
    /** Does the named owner currently hold the camera? */
    holds(nextOwner){return owner()===nextOwner;},
    /**
     * Record a camera reset. `reason` must be one of CAMERA_RESET_REASONS; a reset
     * with no reason (or an unknown one) is counted as unintended.
     */
    reset(reason=''){
      const legitimate=RESET_REASON_SET.has(reason);
      if(!legitimate)unintended++;
      const entry={reason:legitimate?reason:'unintended',at:resets.length};
      resets.push(entry);
      return entry;
    },
    /** Forget the ledger (a new visit, or a deliberate re-arm). */
    clearLedger(){resets.length=0;unintended=0;},
  };
}

/**
 * Pointer intent — "is the visitor actually moving the pointer, or did the pointer
 * merely cross a control boundary?"
 *
 * The tour holds (and the music tour pauses) while the visitor is moving the
 * pointer. That check used to compare every pointer sample against the previous
 * one *except* while the pointer was over a tour control — so the sample taken
 * before the pointer entered the control stayed as the baseline, and the first
 * movement after leaving the control always looked like a large jump. Leaving the
 * "Continue tour" button therefore manufactured a one-second hold (an unwanted
 * pause) out of a one-pixel movement.
 *
 * The tracker below always records the sample, and only compares two samples that
 * are close together in time, so a baseline can never come from an unrelated
 * moment.
 */
export function createPointerIntent({minDistance=1.5,holdMs=1000,staleMs=400,now=()=>Date.now()}={}){
  let lastX=NaN,lastY=NaN,lastAt=NaN;
  let holdUntil=0;
  let down=false;
  let overControl=false;
  let holds=0;

  const clock=()=>now();

  return {
    /** Milliseconds until the current hold expires. */
    get holdUntil(){return holdUntil;},
    /** Is the pointer currently over a tour control? */
    get overControl(){return overControl;},
    /** Is the pointer held down? */
    get down(){return down;},
    /** How many holds this tracker has raised. */
    get holds(){return holds;},
    /** Is a hold active right now? */
    get active(){return down||clock()<holdUntil;},
    /**
     * Record a pointer sample. `control` says whether the pointer is over a tour
     * control (the tour button). Returns true when the sample raised a hold.
     */
    move(x,y,control=false){
      const time=clock();
      const known=Number.isFinite(lastX)&&Number.isFinite(lastY);
      const fresh=known&&(time-lastAt)<=staleMs;
      const distance=known?Math.hypot(x-lastX,y-lastY):Infinity;
      // The baseline is always the previous sample, control or not.
      lastX=x;lastY=y;lastAt=time;
      const crossed=control!==overControl;
      overControl=control;
      if(!fresh||distance<minDistance)return false;
      // Crossing a control boundary is not a gesture: the pointer did not move.
      if(crossed)return false;
      holdUntil=time+holdMs;
      holds++;
      return true;
    },
    /** The pointer button went down or up. */
    press(value){down=!!value;if(down)holdUntil=clock()+holdMs;},
    /** Forget the baseline (a new pointer device, a modal, a mode change). */
    reset(){lastX=NaN;lastY=NaN;lastAt=NaN;holdUntil=0;down=false;overControl=false;},
    /** Drop the hold without forgetting the baseline. */
    clearHold(){holdUntil=0;},
  };
}

/**
 * Frame-rate-independent exponential approach.
 *
 * `damp(current, target, lambda, dt)` moves `current` toward `target` so that the
 * *time constant* is the same at 20 fps and at 120 fps. The naive
 * `current += (target - current) * 0.1` form is frame-rate dependent: it arrives
 * twice as fast at 60 fps as at 30 fps.
 */
export function damp(current,target,lambda,dt){
  if(!Number.isFinite(current))return target;
  if(!Number.isFinite(target))return current;
  const step=clampDt(dt);
  if(lambda<=0)return current;
  if(step<=0)return current;
  return target+(current-target)*Math.exp(-lambda*step);
}

/** The same, for an angle in radians: it always takes the short way round. */
export function dampAngle(current,target,lambda,dt){
  let delta=(target-current)%(Math.PI*2);
  if(delta>Math.PI)delta-=Math.PI*2;
  if(delta<-Math.PI)delta+=Math.PI*2;
  const wrapped=current+delta;
  return damp(current,wrapped,lambda,dt);
}

/** Move `current` toward `target` at a fixed rate per second (metres or radians). */
export function approach(current,target,rate,dt){
  const step=clampDt(dt);
  const delta=target-current;
  const maxStep=Math.abs(rate)*step;
  if(Math.abs(delta)<=maxStep)return target;
  return current+Math.sign(delta)*maxStep;
}

const clampDt=(dt)=>Number.isFinite(dt)?Math.min(.25,Math.max(0,dt)):0;
