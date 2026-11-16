import {operaFloorWorld,operaCourtWorld,operaWallSolids,operaStage,operaWorldRect,operaSupportWorld} from '../../src/world/opera-layout.mjs';
// The exact static walkability predicate runtime.ts applies to a candidate step in the Afterlife.
//
// runtime.ts (~line 205) decides a step like this: if the point is inside a district room the step is
// allowed only when `districtBlocked` says no; otherwise it is allowed on the avenue link, the south
// overlook, the terrace disc, the promenade or the plaza disc; anything else is clamped back onto the
// nearest region boundary rather than walked. Two `pushOutAABB` boxes (the terrace altar and the
// concert stage) are subtracted first. NPC personal space is dynamic and is *not* modelled here.
//
// Tools and tests share this so a geometry change that seals off a room fails the same way everywhere.
import {inAfterlifeDistrict,districtBlocked,afterlifeRooms,afterlifeDistricts} from '../../src/world/afterlife-layout.mjs';

// world-of-the-dead.ts:589-590
export const TERRACE_BOUNDS={x:58,z:-104,radius:9.8,floorY:83.75};
export const PLAZA_BOUNDS={x:58,z:-126,radius:11.2,floorY:83.75};
const PLAZA_RADIUS=PLAZA_BOUNDS.radius-0.55;
// runtime.ts pushOutAABB(60.97,64.23,-107.6,-105.6) and pushOutAABB(53.4,62.6,-136.2,-131.2)
// The last rectangle is galleryStairFootprint from src/world/afterlife-theatre.ts, which this helper
// cannot import: [-8.75,-2.94,9.95,11.05] in the theatre's local frame. tests/afterlife-theatre.test.mjs
// asserts the two stay in step, so editing one without the other fails.
// Local to the theatre, like every other rectangle in this list: operaWorldRect below maps it to world.
const GALLERY_STAIR_FOOTPRINT=[-8.75,-2.94,9.95,11.05];
export const AFTERLIFE_STATIC_SOLIDS=[[60.97,64.23,-107.6,-105.6],...[...operaWallSolids,operaStage,[-35,-10,-7.92,-7.68],[-35,-10,7.68,7.92],[-34.92,-34.68,-8,8],GALLERY_STAIR_FOOTPRINT].map(operaWorldRect).map(([x0,x1,z0,z1])=>[x0-.3,x1+.3,z0-.3,z1+.3])];

export function inAfterlifeStaticSolid(x,z){
 return AFTERLIFE_STATIC_SOLIDS.some(([x0,x1,z0,z1])=>x>x0&&x<x1&&z>z0&&z<z1);
}

/** True when runtime.ts would accept a step to (x,z) at eye height, ignoring moving actors. */
export function afterlifeWalkable(x,z){
 if(inAfterlifeStaticSolid(x,z))return false;
 if(inAfterlifeDistrict(x,z))return !districtBlocked(x,z);
 const onAvenue=x>=64&&x<=70&&z>=-108&&z<=-103;
 const onSouthOverlook=Math.abs(x-58)<=8.5&&z>=-99&&z<=-93.5;
 const onPromenade=Math.abs(x-58)<=3.2&&z<=-110&&z>=-117.5;
 const terrace=Math.hypot(x-TERRACE_BOUNDS.x,z-TERRACE_BOUNDS.z)<=TERRACE_BOUNDS.radius;
 const plaza=Math.hypot(x-PLAZA_BOUNDS.x,z-PLAZA_BOUNDS.z)<=PLAZA_RADIUS;
 return operaSupportWorld.some(([x0,x1,z0,z1])=>x>=x0+.3&&x<=x1-.3&&z>=z0+.3&&z<=z1-.3)||onAvenue||onSouthOverlook||terrace||onPromenade||plaza;
}

/** Which named region a point belongs to, for reporting why somewhere is or is not standable. */
export function afterlifeRegion(x,z){
 if(inAfterlifeStaticSolid(x,z))return 'solid prop';
 if(operaFloorWorld[0]<=x&&x<=operaFloorWorld[1]&&operaFloorWorld[2]<=z&&z<=operaFloorWorld[3])return 'opera house';
 if(operaCourtWorld[0]<=x&&x<=operaCourtWorld[1]&&operaCourtWorld[2]<=z&&z<=operaCourtWorld[3])return 'outdoor procession court';
 if(inAfterlifeDistrict(x,z)){
  if(districtBlocked(x,z))return 'district furniture';
  // afterlifeRooms[0] is the terrace->avenue link, [1] the open avenue, [2..] the ten shop interiors.
  const room=afterlifeRooms.findIndex(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]);
  if(room===0)return 'terrace link';if(room===1)return 'avenue';
  return (afterlifeDistricts[room-2]?.id??'district')+' interior';
 }
 if(x>=64&&x<=70&&z>=-108&&z<=-103)return 'avenue link';
 if(Math.abs(x-58)<=8.5&&z>=-99&&z<=-93.5)return 'south overlook';
 if(Math.abs(x-58)<=3.2&&z<=-110&&z>=-117.5)return 'promenade';
 if(Math.hypot(x-TERRACE_BOUNDS.x,z-TERRACE_BOUNDS.z)<=TERRACE_BOUNDS.radius)return 'terrace';
 if(Math.hypot(x-PLAZA_BOUNDS.x,z-PLAZA_BOUNDS.z)<=PLAZA_RADIUS)return 'plaza';
 return 'outside';
}
