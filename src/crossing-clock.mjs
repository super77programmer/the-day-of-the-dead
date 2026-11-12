/** Visible, unpaused elapsed time for the cinematic, independent of rendering speed. */
export function createCrossingClock(duration, now, running=true) {
 let last=now,seconds=0,active=running;
 function sample(at){
  const next=Math.max(last,at);
  if(active)seconds=Math.min(duration,seconds+(next-last)/1000);
  last=next;
  return seconds;
 }
 return {sample,setRunning(value,at){sample(at);active=value;}};
}
