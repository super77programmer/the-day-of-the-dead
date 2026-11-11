/** Phase-locked frame admission: dirty/media updates cannot bypass the cap. */
export function createFrameGate(){
 let next=0,lastFps=0;
 return {due(now,fps){
  if(!Number.isFinite(now))return false;
  const target=Math.max(1,Math.min(120,fps||60)),interval=1000/target;
  if(target!==lastFps){next=now;lastFps=target;}
  if(now+.25<next)return false;
  // Keep fractional cadence on 90/120/144 Hz screens; discard missed slots.
  const late=Math.max(0,now-next);
  next=late>=interval?now+interval:next+interval;
  return true;
 }};
}
