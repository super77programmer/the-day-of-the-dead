import {underworldEscortFrame,underworldRecipientWalk,UNDERWORLD_EYE_Y} from './celebration-motion.mjs';
import {concertPosition,concertLook} from './afterlife-concert.mjs';
import {operaParterreFloorAt} from './opera-layout.mjs';

export const afterlifeDistricts=[];
export const afterlifeExtraPlaces=[];
export const afterlifeRooms=[];
export const streetBenches=[];
export const afterlifePlanters=[];
export const afterlifeCourtyardPlanters=[];
export const districtSolids=[];
export function inAfterlifeDistrict(){return false;}
export function districtBlocked(){return false;}

const arrivalFrame=underworldEscortFrame(46);

/**
 * Brand-new World of the Dead tour showcasing only the Grand Opera (Teatro de los Recuerdos),
 * the Grand Opera Auditorium, and the Día de Muertos sky/skyline/alebrije/waterfall theme.
 */
export const afterlifeTourFrames=[
 [0.00,arrivalFrame.camera,arrivalFrame.look],
 // Leave the stalls via the central aisle. Look up into the dome before
 // turning towards the foyer. All exterior views are taken from the terrace or court.
 [0.06,[58,85.6,-183.6],[58,89,-234]],
 [0.12,[58,85.6,-178],[58,123,-204]],
 [0.18,[58,84.4,-165],[58,87,-148]],
 [0.28,[58,83.9,-141],[58,85.2,-118]],
 [0.36,[58,83.8,-121],[58,84,-100]],
 [0.42,[58,83.75,-112],[58,84,-99]],
 [0.48,[58,83.75,-99.6],[58,86.9,-118]],
 [0.54,[58,83.75,-110.5],[58,87,-126]],
 [0.60,[58,83.75,-119.4],[44,83.9,-119.4]],
 [0.66,[45,83.75,-119.4],[32,84,-120]],
 [0.70,[41,83.75,-119.4],[30,85,-127]],
 [0.75,[35,83.75,-120],[27,89,-135]],
 [0.80,[41,83.75,-119.4],[51,84,-119.4]],
 [0.84,[46,83.75,-119.4],[58,84,-119.4]],
 [0.88,[58,83.75,-119.4],[58,86,-160]],
 [0.95,[58,83.75,-159],[58,87,-234]],
 [1.00,concertPosition,concertLook],
];

// Keep the authored stops and turns. Give long aisle segments the time their
// distance needs, accounting for smoothstep's 1.5× peak speed.
const tourLegSeconds = afterlifeTourFrames.slice(1).map(([end, position], i) => {
 const [start, previous] = afterlifeTourFrames[i];
 const distance = Math.hypot(...position.map((value, axis) => value - previous[axis]));
 return Math.max((end - start) * 92, 1.5 * distance / 3.5);
});

export function advanceAfterlifeTour(progress, elapsedSeconds) {
 let remaining = elapsedSeconds;
 for (const [i, seconds] of tourLegSeconds.entries()) {
  const start = afterlifeTourFrames[i][0], end = afterlifeTourFrames[i+1][0];
  if (progress >= end) continue;
  const fractionLeft = (end - progress) / (end - start);
  const secondsLeft = fractionLeft * seconds;
  if (remaining <= secondsLeft) return Math.min(end, progress + remaining / seconds * (end - start));
  remaining -= secondsLeft;
  progress = end;
 }
 return 1;
}

export function afterlifeTourPose(progress){
 const p=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0;
 const i=afterlifeTourFrames.findIndex((a,j)=>j<afterlifeTourFrames.length-1&&p>=a[0]&&p<=afterlifeTourFrames[j+1][0]);
 const a=afterlifeTourFrames[Math.max(0,i)],b=afterlifeTourFrames[Math.min(afterlifeTourFrames.length-1,Math.max(0,i)+1)],t=(p-a[0])/(b[0]-a[0]),u=t*t*(3-2*t);
 const position=a[1].map((v,j)=>v+(b[1][j]-v)*u);
 const angles=frame=>{const d=frame[2].map((v,j)=>v-frame[1][j]);return[Math.atan2(d[0],-d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2]))];};
 const aa=angles(a),bb=angles(b);let turn=bb[0]-aa[0];while(turn>Math.PI)turn-=Math.PI*2;while(turn<-Math.PI)turn+=Math.PI*2;
 const yaw=aa[0]+turn*u,pitch=aa[1]+(bb[1]-aa[1])*u;
 return {position,look:[position[0]+8*Math.sin(yaw)*Math.cos(pitch),position[1]+8*Math.sin(pitch),position[2]-8*Math.cos(yaw)*Math.cos(pitch)]};
}

/** Return to the paused pose, or rejoin nearby after the visitor walks away. */
export function rejoinAfterlifeTour(position,preferred,fallback){
 const distance=progress=>{
  const point=afterlifeTourPose(progress).position;
  return Math.hypot(point[0]-position[0],point[1]-position[1],point[2]-position[2]);
 };
 if(distance(preferred)<=.25)return preferred;
 let best=fallback,cost=Infinity;
 for(let i=0;i<=400;i++){
  const progress=i/402,offset=distance(progress);
  if(offset>3)continue;
  // Parts of the return overlap the outbound aisle. Prefer the paused leg on ties.
  const score=offset+Math.abs(progress-preferred)*.6;
  if(score<cost){cost=score;best=progress;}
 }
 return best;
}

/** Stay behind the loved one on the walkable terrace, promenade, foyer, and sloped opera aisle. */
export function escortFollowPose(progress){
 const walk=underworldRecipientWalk(progress),t=Math.max(0,Math.min(1,(progress-.78)/.22)),seat=t*t*(3-2*t);
 const followZ=Math.min(-97,walk.z+3.2);
 const handSide=.55*Math.sin(Math.PI*Math.min(1,progress/.9));
 const follow=[58+handSide,UNDERWORLD_EYE_Y+operaParterreFloorAt(58,followZ),followZ];
 const floorLift=operaParterreFloorAt(walk.x,walk.z);
 return {position:follow.map((v,i)=>v+(concertPosition[i]-v)*seat),look:[58,84.5+floorLift+2.1*seat,walk.z-2.2+(-234.0-(walk.z-2.2))*seat]};
}

export const operaSeatRevealDuration=4.8;

/** Keep the camera in the aisle seat while acknowledging the companion, then the stage. */
export function operaSeatReveal(seconds){
 const entrance=Math.min(1,Math.max(0,seconds/1.55));
 const returnToStage=Math.min(1,Math.max(0,(seconds-2.4)/(operaSeatRevealDuration-2.4)));
 const smooth=t=>t*t*(3-2*t);
 const glance=smooth(entrance)*(1-smooth(returnToStage));
 const yaw=-Math.PI*.5*glance;
 const [x,y,z]=concertPosition;
 const pitch=(3.25/46)*(1-glance)+.06*glance;
 return {look:[x+Math.sin(yaw)*8,y+pitch*8,z-Math.cos(yaw)*8],fov:62-14*smooth(returnToStage)};
}
