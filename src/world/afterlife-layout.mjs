import {underworldBridgePoint,underworldEscortFrame,underworldRecipientWalk} from './celebration-motion.mjs';
export const afterlifeDistricts=[
 {id:'customs',name:'Pabellón de los Recuerdos',x:76,z:-99,color:'terra'},
 {id:'bakery',name:'Panadería del Más Allá',x:96,z:-112,color:'ochre'},
 {id:'flower-shop',name:'Florería Cempasúchil',x:76,z:-118,color:'rose'},
 {id:'alebrije-gallery',name:'Galería de Alebrijes',x:96,z:-130,color:'teal'},
 {id:'cafe',name:'Café & Canto Nocturno',x:76,z:-136,color:'terra'},
];
export const afterlifeExtraPlaces=[
 {id:'spirit-street',name:'Calle de los Espíritus',position:[86,83.75,-117],look:[86,85,-138]},
 ...afterlifeDistricts.map(d=>({id:d.id,name:d.name,position:[d.x,83.75,d.z+2],look:[d.x,84.4,d.z-2]})),
];
export const afterlifeRooms=[[67,70,-108,-103],[70,103,-144,-95],...afterlifeDistricts.map(d=>[d.x-4,d.x+4,d.z-3.8,d.z+4])];
export const districtSolids=afterlifeDistricts.flatMap(d=>[[d.x-4.2,d.x-3.8,d.z-4,d.z+4],[d.x+3.8,d.x+4.2,d.z-4,d.z+4],[d.x-4,d.x+4,d.z-4.2,d.z-3.8],[d.x-2.5,d.x+2.5,d.z-2.35,d.z-1.25],[d.x-3.35,d.x-2.55,d.z-3.25,d.z-2.45]]);
/** A petal stair winds upward to the existing portal, then follows its exact bridge curve. */
export const skyWalkNodes=Array.from({length:221},(_,i)=>{const t=i/220,a=t*Math.PI*8,envelope=Math.sin(Math.PI*t);return [54.5+2.7*t+4.3*Math.sin(a)*envelope,1.75+36.6*t,-8.1-19.9*t+4.3*(Math.cos(a)-1)*envelope];}).concat(Array.from({length:140},(_,i)=>{const p=underworldBridgePoint((i+1)/140);return[p.x,p.y+.35,p.z];}));
export function resolveSkyWalk(next,current){
 let best=null,score=Infinity;
 for(let i=1;i<skyWalkNodes.length;i++){
  const a=skyWalkNodes[i-1],b=skyWalkNodes[i],dx=b[0]-a[0],dz=b[2]-a[2],length=dx*dx+dz*dz;
  const t=Math.max(0,Math.min(1,((next[0]-a[0])*dx+(next[2]-a[2])*dz)/(length||1))),x=a[0]+dx*t,z=a[2]+dz*t,y=a[1]+(b[1]-a[1])*t;
  const d=Math.hypot(next[0]-x,next[2]-z),dy=Math.abs(current[1]-y),s=d+dy*.02;
  if(d<1.36&&dy<1.0&&s<score){best=[next[0],y,next[2]];score=s;}
 }
 return best;
}
export function inAfterlifeDistrict(x,z){return afterlifeRooms.some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]);}
export function districtBlocked(x,z){return districtSolids.some(r=>x>r[0]-.28&&x<r[1]+.28&&z>r[2]-.28&&z<r[3]+.28);}
const arrivalFrame=underworldEscortFrame(46);
const afterlifeTourFrames=[
 [0,arrivalFrame.camera,arrivalFrame.look],
 [.18,arrivalFrame.camera,arrivalFrame.look],
 [.24,[58,83.75,-118],[58,85,-134]],
 [.30,[58,83.75,-105],[76,86,-99]],
 [.37,[86,83.75,-105],[76,84.5,-99]],
 [.44,[86,83.75,-111],[96,84,-112]],
 [.51,[86,83.75,-117],[76,84,-118]],
 [.60,[86,83.75,-129],[96,84,-130]],
 [.68,[86,83.75,-136],[76,84,-136]],
 [.78,[86,83.75,-105],[58,85,-104]],
 [.85,[58,83.75,-105],[56,2,-5]],
 [.91,[58,83.75,-94.4],[56,2,-5]],
 [1,[58,83.75,-117.5],[58,84.5,-133.5]],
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

/** Stay behind the loved one on the walkable terrace and promenade, clear of the stage. */
export function escortFollowPose(progress){const walk=underworldRecipientWalk(progress);return {position:[walk.x-1.6,83.75,Math.min(-97,walk.z+4.2)],look:[walk.x,83.6,walk.z-2.2]};}
