/** Interpolate the actual recording's measured loudness; never run a second music clock. */
export function soundtrackEnergy(envelope,time,playing=true){
 if(!playing||!envelope||!(envelope.step>0)||!envelope.levels?.length||!Number.isFinite(time))return 0;
 const at=Math.max(0,time)/envelope.step,i=Math.floor(at),a=envelope.levels[i]??0,b=envelope.levels[i+1]??a;
 return Math.max(0,Math.min(1,(a+(b-a)*(at-i))/100));
}
