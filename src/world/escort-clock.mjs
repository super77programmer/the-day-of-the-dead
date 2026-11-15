import {createCrossingClock} from '../crossing-clock.mjs';
import {processionSeconds} from './opera-procession.mjs';
/** The companion's walk takes as long as its route does at walking pace (opera-procession.mjs),
 * and uses active elapsed time, not capped frame deltas. */
export const escortSeconds=processionSeconds;
export function createEscortClock(startProgress,now,running=true){
 const start=Math.max(0,Math.min(1,startProgress));
 const clock=createCrossingClock(escortSeconds*(1-start),now,running);
 return {sample:at=>Math.min(1,start+clock.sample(at)/escortSeconds),setRunning:clock.setRunning};
}
