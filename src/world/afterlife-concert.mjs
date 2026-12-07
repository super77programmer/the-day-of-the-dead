// Seated eye position in the 10x Grand Opera House tiered parterre stalls (row 20, y = 0.98 + 1.27 = 84.25), beside the reserved companion seat.
export const concertPosition = [58, 84.25, -188.0];
export const concertLook = [58, 86.2, -234.0];

export const processionPosition = [22.4,83.75,-130.25];
export const processionLook = [38.6,83.95,-126];

export const cascadesPosition = [29.1,83.805,-146.7];
export const cascadesLook = [16.6,87.2,-146.65];
export const clerestoryPosition = [58,121.55,-169.92];
export const clerestoryLook = [58,93.1,-232];

export function afterlifeStopFov(id,width,height){
 if(id==='sky-crown')return skyCrownFov;
 if(id==='waterfalls')return 68;
 if(id==='upper-galleries')return 58;
 if(id==='court'&&height>width*1.15)return 74;
 return id==='sky-overlook'?58:62;
}

export const skyCrownPosition = [42.8,124.25,-155.65];
export const skyCrownLook = [18,135,-174];
export const skyCrownFov = 72;

// The Spirit Tour cuts to this exterior tableau after clearing the roof vent.
// The ordinary Sky Crown stop stays on the walkable belvedere.
export const skyCrownFinale = {
 position:[58,117,12],
 target:[58,107,-184],
 fov:48,
};
export function skyCrownFinaleFov(aspect){
 // Preserve a 40° horizontal field on narrow portrait screens.
 return Math.max(skyCrownFinale.fov,2*Math.atan(Math.tan(Math.PI/9)/Math.max(.32,aspect))*180/Math.PI);
}
export function isSkyCrownFinaleView(cameraPosition){
 return !!cameraPosition&&cameraPosition.distanceToSquared(skyCrownFinaleEye)<.01;
}
const skyCrownFinaleEye={x:skyCrownFinale.position[0],y:skyCrownFinale.position[1],z:skyCrownFinale.position[2]};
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
