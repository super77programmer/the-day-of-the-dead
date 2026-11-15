import {createCrossingClock} from '../crossing-clock.mjs';
import {PROCESSION_SECONDS} from './afterlife-procession.mjs';
/**
 * The companion's walk uses active elapsed time, not capped frame deltas, so pausing, hiding the tab
 * or disabling Motion excludes those intervals from her progress.
 *
 * The duration is the route length divided by the procession's declared pace, not a constant. It used
 * to be a hardcoded 24 s, which was correct for the old 16.2 m straight walk (0.68 m/s) but would have
 * made the 76.5 m procession through the arch and cross street run at 3.2 m/s - faster than the app's
 * own free-explore walk, so the recipient would have jogged past everything the route was built to
 * show. Deriving it means lengthening the route lengthens the walk instead of silently speeding it up.
 */
export const ESCORT_SECONDS=PROCESSION_SECONDS;
export function createEscortClock(startProgress,now,running=true){
 const start=Math.max(0,Math.min(1,startProgress));
 const clock=createCrossingClock(ESCORT_SECONDS*(1-start),now,running);
 // Snap to exactly 1 when the inner clock has run out. Dividing a derived duration by itself does not
 // always land on 1 in floating point: with start=.02 (which is what runtime.ts always passes) the
 // clamped inner clock gives .02 + (ESCORT_SECONDS*.98)/ESCORT_SECONDS, which came out as
 // 0.9999999999999999 for the 58.9 s procession where it had been exactly 1 for the old 24 s walk.
 // runtime.ts stops the escort only on `escortProgress>=1`, so without this snap the escort never ends
 // and the camera stays locked to escortFollowPose - the visitor could never take back control.
 // 1e-9 of progress is 7.6e-8 m of the route, so nothing observable is given up by rounding it away.
 return {sample:at=>{const p=start+clock.sample(at)/ESCORT_SECONDS;return p>=1-1e-9?1:Math.min(1,p);},setRunning:clock.setRunning};
}
