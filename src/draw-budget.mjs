/**
 * Draw-call guard.
 *
 * Pixel budgets bound fill cost, and the frame budget bounds sustained slow
 * frames, but neither sees submission cost. Distant crowds and small props are
 * where that cost lives, and it rises fast when quality raises the distance at
 * which full articulation survives. This guard watches the composed frame's
 * draw count and, when it stays high, quietly brings the crowd-distance scale
 * back toward the middle. It never touches the pixel ratio or the shadow map,
 * so it cannot undo the frame budget's own work.
 *
 * The guard is paced by elapsed simulated time, not by renderer frames. The
 * world only draws when the camera or scene changed, so a visitor standing still
 * produces barely any frames; measuring per frame would then decide on a
 * handful of samples. Instead the frame loop feeds every animation step, busy
 * or idle, and the guard reacts to sustained load in simulated seconds.
 *
 * Pure and deterministic: `sample` is driven by explicit dt, so tests can
 * simulate minutes without a GPU.
 */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

export function createDrawGuard({limit=1400,floor=.6,warmup=6,sustain=2,recover=12,cooldown=6}={}){
 let scale=1,elapsed=0,sum=0,hot=0,cool=0,wait=warmup;
 const settle=()=>{elapsed=0;sum=0;};
 return {
  get scale(){return scale;},
  get meanDrawCalls(){return elapsed>0?sum/elapsed:0;},
  get engaged(){return scale<1-1e-9;},
  reset(){scale=1;settle();hot=0;cool=0;wait=warmup;},
  /**
   * Feed one animation step. `drawCalls` is the composed frame's draw count when
   * the frame was actually rendered, and 0 when nothing had to be drawn.
   * Returns true when `scale` changed, so the caller can re-apply it.
   */
  sample(dt,drawCalls,{active=true}={}){
   if(!active||!Number.isFinite(dt)||dt<=0)return false;
   const step=Math.min(.5,dt);
   if(wait>0){wait-=step;return false;}
   if(!Number.isFinite(drawCalls)||drawCalls<=0){
    // An idle stretch draws nothing: it neither proves nor disproves load.
    hot=Math.max(0,hot-step);cool=Math.max(0,cool-step);settle();return false;
   }
   elapsed+=step;sum+=drawCalls*step;
   if(elapsed<1)return false;
   const window=elapsed,mean=sum/window;
   settle();
   if(mean>limit){
    hot+=window;cool=Math.max(0,cool-window);
    if(hot>=sustain&&cool<=0&&scale>floor){scale=clamp(scale*.88,floor,1);hot=0;cool=cooldown;return true;}
    return false;
   }
   hot=Math.max(0,hot-window);
   if(mean<limit*.6&&scale<1-1e-9){
    cool+=window;
    if(cool>=recover){scale=clamp(scale+.06,floor,1);cool=0;return true;}
   }else cool=Math.max(0,cool-window);
   return false;
  },
 };
}
