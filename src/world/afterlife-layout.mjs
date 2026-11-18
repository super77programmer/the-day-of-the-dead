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
 [0.07,[58.0,86.2,-196.0],[58.0,86.2,-234.0]],
 [0.14,[58.0,86.8,-214.0],[58.0,86.2,-234.0]],
 [0.22,[76.0,97.0,-206.0],[58.0,89.5,-224.0]],
 [0.30,[58.0,104.5,-172.0],[58.0,90.0,-228.0]],
 [0.38,[36.0,97.0,-206.0],[58.0,89.5,-224.0]],
 [0.45,[58.0,89.0,-162.0],[58.0,86.0,-126.0]],
 [0.52,[58.0,85.5,-108.5],[58.0,87.2,-120.0]],
 [0.59,[58.0,86.0,-96.5],[58.0,81.0,-68.0]],
 [0.67,[32.0,118.0,-124.0],[58.0,96.0,-196.0]],
 [0.75,[24.0,146.0,-196.0],[58.0,96.0,-226.0]],
 [0.81,[58.0,152.0,-268.0],[58.0,102.0,-205.0]],
 [0.85,[88.0,134.0,-174.0],[58.0,92.0,-152.0]],
 [0.89,[58.0,114.0,-108.0],[58.0,88.0,-138.0]],
 [0.93,[31.5,86.5,-126.0],[58.0,87.0,-126.0]],
 [0.96,[44.0,85.0,-120.0],[58.0,85.4,-120.0]],
 [0.98,[58.0,85.0,-152.0],[58.0,86.2,-234.0]],
 [1.00,concertPosition,concertLook],
];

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

/** Stay behind the loved one on the walkable terrace, promenade, foyer, and sloped opera aisle. */
export function escortFollowPose(progress){
 const walk=underworldRecipientWalk(progress),t=Math.max(0,Math.min(1,(progress-.78)/.22)),seat=t*t*(3-2*t);
 const followZ=Math.min(-97,walk.z+3.2);
 const follow=[58,UNDERWORLD_EYE_Y+operaParterreFloorAt(58,followZ),followZ];
 const floorLift=operaParterreFloorAt(walk.x,walk.z);
 return {position:follow.map((v,i)=>v+(concertPosition[i]-v)*seat),look:[58,84.5+floorLift+2.1*seat,walk.z-2.2+(-234.0-(walk.z-2.2))*seat]};
}
