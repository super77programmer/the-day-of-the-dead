import {createCrossingClock} from '../crossing-clock.mjs';
import { operaSeatRevealDuration } from './afterlife-layout.mjs';
import {PROCESSION_SECONDS} from './afterlife-procession.mjs';

/** The walk lasts as long as the procession route at its declared pace, not a hardcoded 24 s. */
export const ESCORT_SECONDS=PROCESSION_SECONDS;

/** The walk and seated reveal share an active clock that pauses with the visit. */
export function createEscortClock(startProgress,now,running=true){
 const start=Math.max(0,Math.min(1,startProgress));
 const walkingSeconds=ESCORT_SECONDS*(1-start);
 const clock=createCrossingClock(walkingSeconds+operaSeatRevealDuration,now,running);
 return {
  sample:at=>{const p=start+clock.sample(at)/ESCORT_SECONDS;return p>=1-1e-9?1:Math.min(1,p);},
  seatedSeconds:at=>Math.max(0,clock.sample(at)-walkingSeconds),
  setRunning:clock.setRunning,
 };
}
