// Supported ground exploration envelopes; solid furniture and architecture are
// excluded at runtime by the separate actual-height collision system.
import {HOME_LAYOUT} from './home-layout.mjs';
import {eveningGroundRooms} from './night-locations.mjs';
export const baselineGroundRooms=[[-3.1,3.1,-47,0],[-4.1,-3.1,-23.1,-18.9],[-12,-4.1,-24.7,-18],[-12.7,-11.7,-19.2,-17.4],[-20.4,-12.7,-23.1,-17.3],[-7.5,-4.1,-16.8,-9.2],[-11.7,-9,-18.3,-15.8],[-12.7,-8.3,-16.4,-8.3],[-14.2,-12.5,-15.8,-13.6],[-17.55,-13,-16.4,-14.2],[-15.15,-13.3,-14.3,-8.1],[-10.5,-7.2,-35,-30.5],[-21.3,-8.1,-32.1,-24.1],[-8.5,8.5,-50,-34],[3,13.7,-59,-48],[13,28.5,-52.7,-50.3],[27.5,48,-63,-37]];
// Mercado de Recuerdos, the remembrance store east of the artisan quarter, and the lane
// that reaches it. The original site and its extension were measured separately.
// The original x 73.0..89.0 by z -58.0..-40.0 site sampled 100.0% clear at head height.
// Its north extension to z=-71 was separately checked against full-scene colliders and
// drawn triangle bounds at y 0.25..5; the extension was empty before construction.
// The footprint now contains 496 m2 of sales floor. The original approach remains:
// a corridor scan found x >= 69.5 clear at every
// z from -36 to -58. The lane stops at x=69.6 because x 68..69 is the east wall of the
// pottery workshop and of Casa de Alebrijes, and it stops at z=-35.6 because that is where
// the link below picks it up. Neither rectangle touches the Lantern Market band
// [27.5,48,-63,-37], which is baseline ground, so that market's circulation is unchanged.
// The two south-row storefronts extend just beyond the original Lantern Market slab.
// Keep these as floor-only walkable rooms so the audited city footprint stays unchanged.
export const marketShopGroundRooms=[[31.0,37.0,-64,-60.5],[37.2,43.0,-64,-60.5]];
export const cityGroundRooms=[...baselineGroundRooms,[29.2,30.8,-40,-33],[27.5,65.5,-37,-3.3],[48,62.6,-57.2,-37.5],[53.1,68.5,-44.4,-37.3],[62.6,68.7,-58.2,-47.1],[62.9,71.9,-83.9,-58.0],[45.5,61.5,-83.0,-57.2],[73.4,88.6,-70.6,-40.4],[69.6,74.4,-58.0,-35.6]];
export const catrinaCourtyardGroundRooms=[
  [73.0,88.6,-84.25,-71.75], // Patio de la Catrina flagstone court
  [71.7,73.5,-82.8,-80.0], // threshold linking the court through Casa de Alebrijes
];
export const groundRooms=[
  ...cityGroundRooms,
  ...marketShopGroundRooms,
  ...eveningGroundRooms,
  ...catrinaCourtyardGroundRooms,
  [-24.5,-20.4,-23.1,-17.3],
  [-12.7,-8.3,-8.3,-5.0],
  [-54,-21.3,-50,-17],
  [-47.5,-27.5,-56.7,-49.7], // paved supper court connected through the break in the Plazuela curb
  [-7.1,-4.6,-18.5,-16.6],
  [59.0,61.8,-45.2,-43.8],
  [62.0,63.2,-52.5,-49.7],
  [53.4,56.8,-57.8,-56.6],
  // Doorway-scale connector joining the northern circulation band to the store's east lane.
  // It sits with the other connectors rather than in cityGroundRooms for the same reason the
  // pottery workshop's 2.80 x 1.40 m doorstep does: it is a threshold, not a room. It is only
  // 1.0 m deep because a corridor scan found z -35.5..-36.0 clear across x 63..76 while
  // z -36.5 is blocked by the pottery workshop's south wall piers and window sills, and
  // z -35.0 is blocked west of x=66.
  [64.0,71.0,-36.45,-35.45],
  // Entrance court: covers the route from the threshold into the home (positive z).
  // The original ground parcels ended at z=-2, leaving the entry approach uncovered.
  [-3.5,3.5,-2,10],
  // Stair and upper-floor landing: covers the route from Calle de las Flores up to
  // the Playroom/West Study. The stairs rectangle alone is too narrow for the
  // transition frames where eye height is still interpolating.
  [-27,-12,-18,-7],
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
