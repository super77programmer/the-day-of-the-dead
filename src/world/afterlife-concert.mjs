// Seated eye position in the opera stalls, beside the reserved companion seat.
export const concertPosition = [58, 83.35, -119.4];
export const concertLook = [58, 84.5, -133.5];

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
