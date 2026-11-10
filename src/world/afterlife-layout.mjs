import {underworldBridgePoint} from './celebration-motion.mjs';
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
export const districtSolids=afterlifeDistricts.flatMap(d=>[[d.x-4.2,d.x-3.8,d.z-4,d.z+4],[d.x+3.8,d.x+4.2,d.z-4,d.z+4],[d.x-4,d.x+4,d.z-4.2,d.z-3.8],[d.x-2.5,d.x+2.5,d.z-2.35,d.z-1.25]]);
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
