/**
 * Adaptive pixel ratio driven by an actual frame-time monitor.
 *
 * Round 20's `createFrameBudget` changes the *preset tier* (0/1/2) after multi-
 * second windows, which is right for "the device is too slow" but far too coarse
 * for the thing that actually hurts: the resolution being slightly too high for
 * the current view. A 20% overshoot costs frame rate immediately and a tier step
 * is a visible quality cliff.
 *
 * This monitor is the fine control underneath the tier: it watches a rolling
 * median of render times and nudges the pixel ratio by small steps, fast on the
 * way down and slow on the way up (recovery costs a reallocation, so it should be
 * rare and barely noticeable).
 *
 * Design choices that matter on a school machine:
 * - Median, not mean: one shader compile or a GC pause must not drop resolution.
 * - Ignore the first frames: startup is not representative.
 * - Asymmetric hysteresis: drop at 1.0x the target, recover only under 0.72x.
 * - Bounded steps and a floor, so it can never converge to a blurry mess or to 0.
 */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/**
 * @param {object} options
 * @param {number} [options.targetFps] the frame rate this preset aims for
 * @param {number} [options.min] smallest pixel ratio the monitor may choose
 * @param {number} [options.max] largest pixel ratio the monitor may choose
 * @param {number} [options.window] samples in the rolling window
 */
export function createPixelMonitor(options={}){
 const {targetFps=60,min=.5,max=Math.max(.5,Math.min(1.5,options.max??1.5)),window=45,warmup=20}=options;
 const samples=[];
 let ratio=1,settled=0,frames=0,dropped=0,raised=0,lastTarget=0;
 let activeTargetFps=targetFps;
 let target=1/Math.max(15,Math.min(144,activeTargetFps));
 const reset=(next=ratio)=>{samples.length=0;ratio=clamp(next,min,max);settled=0;frames=0;};
 return {
  get ratio(){return ratio;},
  get samples(){return samples.length;},
  get dropped(){return dropped;},
  get raised(){return raised;},
  reset,
  /**
   * Sample one frame. Returns `{ratio,changed}`; callers apply the ratio only
   * when `changed` is true, because `setPixelRatio` reallocates the drawing
   * buffer and must not run every frame.
   * @param {number} dt frame delta in seconds
   * @param {{active?:boolean,fps?:number,targetFps?:number}} [options]
   */
  sample(dt,options={}){
   if(min===max)return {ratio:min,changed:false};
   const {active=true}=options;
   const nextTarget=options.targetFps??options.fps;
   if(Number.isFinite(nextTarget)&&nextTarget!==lastTarget){lastTarget=nextTarget;activeTargetFps=nextTarget;target=1/Math.max(15,Math.min(144,activeTargetFps));reset();}
   if(!active||!Number.isFinite(dt)||dt<=0)return {ratio,changed:false};
   frames++;
   if(frames<=warmup)return {ratio,changed:false};
   // Clamp a pathological frame (tab restored, debugger paused) out of the window.
   samples.push(Math.min(dt,target*4));
   if(samples.length>window)samples.shift();
   if(samples.length<window)return {ratio,changed:false};
   const sorted=[...samples].sort((a,b)=>a-b);
   const median=sorted[Math.floor(sorted.length/2)];
   const previous=ratio;
   if(median>target*1.02){
    // Too slow: step down proportionally to the overshoot, at most 12% a window.
    const overshoot=median/target;
    ratio=clamp(ratio*(1-clamp((overshoot-1)*.5,.04,.12)),min,max);
    if(ratio<previous)dropped++;
   }else if(median<target*.72){
    // Comfortably fast: creep back up, at most 4% a window, and only when stable.
    settled++;
    if(settled>=2){ratio=clamp(ratio*1.04,min,max);settled=0;if(ratio>previous)raised++;}
   }else settled=0;
   const changed=Math.abs(ratio-previous)>1e-3;
   if(changed)samples.length=0;
   return {ratio,changed,target:activeTargetFps};
  },
 };
}
