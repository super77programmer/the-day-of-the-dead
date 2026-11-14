import {createCrossingClock} from '../crossing-clock.mjs';
/** The companion's authored 24-second walk uses active elapsed time, not capped frame deltas. */
export function createEscortClock(startProgress,now,running=true){
 const start=Math.max(0,Math.min(1,startProgress));
 const clock=createCrossingClock(24*(1-start),now,running);
 return {sample:at=>Math.min(1,start+clock.sample(at)/24),setRunning:clock.setRunning};
}
