// Seated eye position in the 10x Grand Opera House tiered parterre stalls (row 20, y = 0.98 + 1.27 = 84.25), beside the reserved companion seat.
export const concertPosition = [58, 84.25, -188.0];
export const concertLook = [58, 86.2, -234.0];

export const processionPosition = [31.5,83.75,-132.25];
export const processionLook = [36.2,84.25,-124.4];

export const skyCrownPosition = [42.8,124.25,-155.65];
export const skyCrownLook = [18,135,-174];
export const skyCrownFov = 72;
export const guardianFlightStart = 5*Math.PI/3;
export const galleryPendant = [101.65,85.65,-145];

/** Two animated side lanes keep parade figures outside the opera's stage sightline from the concert spawn.
 * Time is continuous, including at the 2π wrap; the parade stays on its outdoor procession court. */
export function concertParadePose(time,index,count){
 const side=index%2===0?1:-1;
 const laneCount=side===1?Math.ceil(count/2):Math.floor(count/2);
 const angle=time*.24+Math.floor(index/2)*Math.PI*2/laneCount;
 const x=-26.5+side*(7+1.8*Math.cos(angle)),z=3.5*Math.sin(angle);
 const dx=-side*1.8*Math.sin(angle),dz=3.5*Math.cos(angle);
 return {x,z,rotation:Math.atan2(dx,dz)};
}
