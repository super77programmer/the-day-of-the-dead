/** Phase-locked frame admission: dirty/media updates cannot bypass the cap. */
export function createFrameGate(){
 let next=0,lastFps=0;
 return {due(now,fps){
  if(!Number.isFinite(now))return false;
  const target=Math.max(1,Math.min(120,fps||60)),interval=1000/target;
  if(target!==lastFps){next=now;lastFps=target;}
  // Vsync delivery can arrive slightly before the target due to display and timer jitter.
  // Keep the phase locked while admitting the frame in that small window.
  if(now+Math.min(1.5,interval*.08)<next)return false;
  // Keep fractional cadence on 90/120/144 Hz screens; discard missed slots.
  const late=Math.max(0,now-next);
  next=late>=interval?now+interval:next+interval;
  return true;
 }};
}
