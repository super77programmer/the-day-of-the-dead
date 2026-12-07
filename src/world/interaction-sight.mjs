import {npcSightBlocked} from './npc-behavior.mjs';

/** Test the sight segment against registered scenery, with a small allowance
 * for labels attached directly to the surface of the object they describe. */
export function interactionVisible(from,to,solids,surfaceAllowance=.12){
 const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
 const distance=Math.hypot(dx,dy,dz);
 if(!(distance>0))return distance===0;
 const fraction=Math.max(0,1-surfaceAllowance/distance);
 const end={x:from.x+dx*fraction,y:from.y+dy*fraction,z:from.z+dz*fraction};
 const x0=Math.min(from.x,end.x),x1=Math.max(from.x,end.x);
 const y0=Math.min(from.y,end.y),y1=Math.max(from.y,end.y);
 const z0=Math.min(from.z,end.z),z1=Math.max(from.z,end.z);
 return !solids.some(s=>s.minX<=x1&&s.maxX>=x0&&s.minY<=y1&&s.maxY>=y0&&s.minZ<=z1&&s.maxZ>=z0&&npcSightBlocked(from,end,s,.001));
}

const playroomConsole={x:-22.1,y:4.9,z:-12.35};
export function canUsePlayroom(from,solids){
 return Math.abs(from.y-5.05)<.72&&
  Math.hypot(from.x-playroomConsole.x,from.y-playroomConsole.y,from.z-playroomConsole.z)<5&&
  interactionVisible(from,playroomConsole,solids);
}
