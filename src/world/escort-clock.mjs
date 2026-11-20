import {createCrossingClock} from '../crossing-clock.mjs';
import { operaSeatRevealDuration } from './afterlife-layout.mjs';

/** The walk and seated reveal share an active clock that pauses with the visit. */
export function createEscortClock(startProgress,now,running=true){
 const start=Math.max(0,Math.min(1,startProgress));
 const walkingSeconds=24*(1-start);
 const clock=createCrossingClock(walkingSeconds+operaSeatRevealDuration,now,running);
 return {
  sample:at=>Math.min(1,start+clock.sample(at)/24),
  seatedSeconds:at=>Math.max(0,clock.sample(at)-walkingSeconds),
  setRunning:clock.setRunning,
 };
}
