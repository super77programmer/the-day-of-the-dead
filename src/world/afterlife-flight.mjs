import {skyCrownFinale,skyCrownFinaleFov} from './afterlife-concert.mjs';

// The optional Opera flight is a still exterior tableau for its full running time.
export const afterlifeFlightDuration=70;
export function afterlifeFlightPose(seconds,aspect=1.6){
 const progress=Math.max(0,Math.min(1,Number.isFinite(seconds)?seconds/afterlifeFlightDuration:0));
 return {position:skyCrownFinale.position,look:skyCrownFinale.target,fov:skyCrownFinaleFov(aspect),progress};
}
