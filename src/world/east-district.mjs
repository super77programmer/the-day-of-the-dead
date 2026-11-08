/** Measured expansion of the playable city; all coordinates remain human-scale metres. */
export const previousWorldArea=4360.035;
export const previousTourLength=500.4450734518917;
export const expandedGroundRooms=[[62,103,-109,-37],[64,75,-23,-19],[71,75,-39,-19]];
const stop=(id,name,x,z,lx,lz,description)=>({id,name,position:[x,1.75,z],look:[lx,2.2,lz],description});
export const eastDestinations=[
 stop('east-gate','The eastern lantern gate',73,-29,77,-36,'A new open gate connects the cemetery avenue with the garden district. Follow the paved lane past warm windows.'),
 stop('garden-boulevard','The garden boulevard',73,-43,86,-45,'Flower beds and low houses frame a broad walking boulevard in this imagined neighborhood.'),
 stop('craft-court','The makers’ court',94,-46,98,-52,'A sheltered craft court brings colorful house fronts, planted corners and community gathering space together.'),
 stop('tile-lane','The tile-makers’ lane',97,-62,92,-70,'Clay roofs and painted facades line a quieter street. Look closely at the shutters and small details.'),
 stop('music-patio','The music patio',95,-80,85,-84,'Neighbors gather beneath strings of lanterns in a new outdoor patio. Music and company share the evening.'),
 stop('orchard-walk','The orchard walk',84,-95,75,-100,'Trees and flower-lined paths create a quieter stretch of the expanded town.'),
 stop('sunset-terrace','The sunset garden',67,-103,70,-109,'At the southern edge, gardens open toward the mountains. The town remains grounded beneath the dusk sky.'),
 stop('flower-promenade','The flower promenade',65,-85,66,-78,'Marigolds edge the promenade. In many families, real petal paths are part of a personal welcome for loved ones.'),
 stop('water-garden','The water garden',80,-80,88,-78,'A planted court offers a pause beside a small decorative basin. This neighborhood is an original interpretation.'),
 stop('community-pavilion','The community pavilion',88,-67,82,-63,'An open pavilion makes room to meet and rest. Streets, gardens and everyday homes continue around it.'),
 stop('lantern-avenue','The lantern avenue',74,-58,66,-50,'Lanterns and warm windows guide the return through the larger city, without rushing your exploration.'),
 stop('return-courtyard','The return courtyard',65,-45,73,-41,'A final planted court joins the loop back to the cemetery avenue and the original remembrance walk.'),
];
export const eastTourPoints=[
 {position:[60,1.75,-21],look:[73,2,-21]},
 {position:[73,1.75,-21],look:[73,2,-32]},
 ...eastDestinations.flatMap(place=>place.id==='community-pavilion'?[place,
   {position:[94,1.75,-67],look:[94,2,-57]},
   {position:[94,1.75,-57],look:[84,2,-57]},
   {position:[84,1.75,-57],look:[74,2,-58]},
 ]:[place]),
 {position:[73,1.75,-40],look:[73,2,-28]},
 {position:[73,1.75,-25],look:[66,2,-21]},
 {position:[70,1.75,-21],look:[60,2,-21]},
 {position:[60,1.75,-21],look:[54,2,-21]},
];
export function distanceToEastRoute(x,z){
 let distance=Infinity;const points=[[49,1.75,-21],...eastTourPoints.map(p=>p.position),[54,1.75,-21]];
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1)));distance=Math.min(distance,Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz));}
 return distance;
}
