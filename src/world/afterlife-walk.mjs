import {UNDERWORLD_EYE_Y,UNDERWORLD_Y} from './celebration-motion.mjs';
import {operaLocalFloorAt,operaParterreFloorAt,operaUpperWalkable} from './opera-layout.mjs';
import {walkSubsteps} from './walk-motion.mjs';
import {editionFloor} from './world-editions.mjs';

const eyeHeight=UNDERWORLD_EYE_Y-UNDERWORLD_Y;
const radius=.28;
const stepHeight=.28;

function supportAt(x,z,eye,city){
 const extension=editionFloor(x,z,city.editionSurfaces??[]);
 if(extension!==null)return UNDERWORLD_EYE_Y+.055+extension;
 const local=eye-UNDERWORLD_EYE_Y;
 if(operaUpperWalkable(x,z,local)){
  const floor=operaLocalFloorAt(x,z,local);
  if(floor!==null&&Math.abs(floor-local)<=stepHeight)return UNDERWORLD_EYE_Y+floor;
 }
 if(city.theatreSupport.some(([x0,x1,z0,z1])=>x>=x0&&x<=x1&&z>=z0&&z<=z1))
  return UNDERWORLD_EYE_Y+operaParterreFloorAt(x,z);
 if(city.districtFloors.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1))
  return UNDERWORLD_EYE_Y+.055;
 const {terraceBounds:terrace,plazaBounds:plaza}=city;
 if(Math.hypot(x-terrace.x,z-terrace.z)<=terrace.radius)return terrace.floorY;
 if(Math.abs(x-58)<=3.2&&z<=-109.5&&z>=-117.5)return terrace.floorY;
 if(Math.hypot(x-plaza.x,z-plaza.z)<=plaza.radius-.55)return plaza.floorY;
 return null;
}

function overlapsSolid(x,eye,z,solid){
 if(eye+.13<=solid.minY||eye-eyeHeight+.07>=solid.maxY)return false;
 const dx=Math.max(solid.minX-x,0,x-solid.maxX);
 const dz=Math.max(solid.minZ-z,0,z-solid.maxZ);
 return dx*dx+dz*dz<radius*radius;
}

/** Resolve walking on drawn floors. Blocked steps may slide, but cannot become flight. */
export function resolveAfterlifeWalk(previous,dx,dz,city,people){
 const pieces=walkSubsteps(Math.hypot(dx,dz));
 const strideX=dx/pieces,strideZ=dz/pieces;
 let [x,eye,z]=previous;
 // The concert opens at seated eye height. Walking stands on the same tier.
 const sourceFloor=supportAt(x,z,eye,city);
 const startingEye=sourceFloor!==null&&Math.abs(sourceFloor-eye)<=.5?sourceFloor:eye;
 function tryStep(nx,nz){
  if(nx===x&&nz===z)return false;
  const referenceEye=x===previous[0]&&z===previous[2]?startingEye:eye;
  const nextEye=supportAt(nx,nz,referenceEye,city);
  if(nextEye===null||Math.abs(nextEye-referenceEye)>stepHeight)return false;
  if(city.walkingSolids.some(solid=>overlapsSolid(nx,nextEye,nz,solid)))return false;
  for(const person of people){
   if(nextEye+.13<=person.y||nextEye-eyeHeight+.07>=person.y+1.85)continue;
   const gap=Math.hypot(nx-person.x,nz-person.z);
   // A moving resident may step near an idle visitor. Allow movement away during overlap.
   if(gap<person.radius+radius&&gap<Math.hypot(x-person.x,z-person.z)+1e-6)return false;
  }
  x=nx;eye=nextEye;z=nz;
  return true;
 }
 for(let piece=0;piece<pieces;piece++){
  if(tryStep(x+strideX,z+strideZ))continue;
  if(Math.abs(strideX)>=Math.abs(strideZ)){
   if(!tryStep(x+strideX,z))tryStep(x,z+strideZ);
  }else if(!tryStep(x,z+strideZ))tryStep(x+strideX,z);
 }
 return [x,eye,z];
}
