// Supported ground exploration envelopes; solid furniture and architecture are
// excluded at runtime by the separate actual-height collision system.
import {HOME_LAYOUT} from './home-layout.mjs';
import {eveningGroundRooms} from './night-locations.mjs';
export const baselineGroundRooms=[[-3.1,3.1,-47,0],[-4.1,-3.1,-23.1,-18.9],[-12,-4.1,-24.7,-18],[-12.7,-11.7,-19.2,-17.4],[-20.4,-12.7,-23.1,-17.3],[-7.5,-4.1,-16.8,-9.2],[-11.7,-9,-18.3,-15.8],[-12.7,-8.3,-16.4,-8.3],[-14.2,-12.5,-15.8,-13.6],[-17.55,-13,-16.4,-14.2],[-15.15,-13.3,-14.3,-8.1],[-10.5,-7.2,-35,-30.5],[-21.3,-8.1,-32.1,-24.1],[-8.5,8.5,-50,-34],[3,13.7,-59,-48],[13,28.5,-52.7,-50.3],[27.5,48,-63,-37]];
export const cityGroundRooms=[...baselineGroundRooms,[29.2,30.8,-40,-33],[27.5,65.5,-37,-3.3],[48,62.6,-57.2,-37.5],[57.5,64.5,-44.4,-38.5],[62.6,68.5,-55.1,-47.1],[51.1,59.1,-63.1,-57.2]];
export const groundRooms=[
  ...cityGroundRooms,
  ...eveningGroundRooms,
  [-24.5,-20.4,-23.1,-17.3],
  [-12.7,-8.3,-8.3,-5.0],
  [-54,-21.3,-50,-17],
  [-7.1,-4.6,-18.5,-16.6],
  [59.0,61.8,-45.2,-43.8],
  [62.0,63.2,-52.2,-50.0],
  [53.8,56.4,-57.8,-56.6],
  ...HOME_LAYOUT.centers.map(z=>[HOME_LAYOUT.innerWest,HOME_LAYOUT.innerEast,z-HOME_LAYOUT.innerHalfDepth,z+HOME_LAYOUT.innerHalfDepth]),
];
/** Exact rectangle union area, counting overlapping doorways only once. */
export function footprintArea(rectangles){
  const xs=[...new Set(rectangles.flatMap(r=>r.slice(0,2)))].sort((a,b)=>a-b);
  const zs=[...new Set(rectangles.flatMap(r=>r.slice(2)))].sort((a,b)=>a-b);
  let area=0;
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const x=(xs[i]+xs[i-1])/2,z=(zs[j]+zs[j-1])/2;
    if(rectangles.some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]))area+=(xs[i]-xs[i-1])*(zs[j]-zs[j-1]);
  }
  return area;
}
