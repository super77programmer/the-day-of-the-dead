import {operaFloorWorld,operaCourtWorld,operaWallSolids,operaCourtSolids,operaStage,operaWorldRect,operaSupportWorld} from '../../src/world/opera-layout.mjs';

export const TERRACE_BOUNDS={x:58,z:-104,radius:9.8,floorY:83.75};
export const PLAZA_BOUNDS={x:58,z:-126,radius:11.2,floorY:83.75};
const PLAZA_RADIUS=PLAZA_BOUNDS.radius-0.55;
export const AFTERLIFE_STATIC_SOLIDS=[[60.97,64.23,-107.6,-105.6],...[...operaWallSolids,operaStage,...operaCourtSolids].map(operaWorldRect).map(([x0,x1,z0,z1])=>[x0-.3,x1+.3,z0-.3,z1+.3])];

export function inAfterlifeStaticSolid(x,z){
 return AFTERLIFE_STATIC_SOLIDS.some(([x0,x1,z0,z1])=>x>x0&&x<x1&&z>z0&&z<z1);
}

/** True when runtime.ts would accept a step to (x,z) at eye height, ignoring moving actors. */
export function afterlifeWalkable(x,z){
 if(inAfterlifeStaticSolid(x,z))return false;
 const onPromenade=Math.abs(x-58)<=3.2&&z<=-110&&z>=-117.5;
 const terrace=Math.hypot(x-TERRACE_BOUNDS.x,z-TERRACE_BOUNDS.z)<=TERRACE_BOUNDS.radius;
 const plaza=Math.hypot(x-PLAZA_BOUNDS.x,z-PLAZA_BOUNDS.z)<=PLAZA_RADIUS;
 return operaSupportWorld.some(([x0,x1,z0,z1])=>x>=x0+.3&&x<=x1-.3&&z>=z0+.3&&z<=z1-.3)||terrace||onPromenade||plaza;
}

/** Which named region a point belongs to, for reporting why somewhere is or is not standable. */
export function afterlifeRegion(x,z){
 if(inAfterlifeStaticSolid(x,z))return 'solid prop';
 if(operaFloorWorld[0]<=x&&x<=operaFloorWorld[1]&&operaFloorWorld[2]<=z&&z<=operaFloorWorld[3])return 'opera house';
 if(operaCourtWorld[0]<=x&&x<=operaCourtWorld[1]&&operaCourtWorld[2]<=z&&z<=operaCourtWorld[3])return 'outdoor procession court';
 if(Math.abs(x-58)<=3.2&&z<=-110&&z>=-117.5)return 'promenade';
 if(Math.hypot(x-TERRACE_BOUNDS.x,z-TERRACE_BOUNDS.z)<=TERRACE_BOUNDS.radius)return 'terrace';
 if(Math.hypot(x-PLAZA_BOUNDS.x,z-PLAZA_BOUNDS.z)<=PLAZA_RADIUS)return 'plaza';
 return 'outside';
}
