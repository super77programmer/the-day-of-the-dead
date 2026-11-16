import {underworldEscortFrame,underworldRecipientWalk} from './celebration-motion.mjs';
import {concertPosition,concertLook} from './afterlife-concert.mjs';
import {processionAtDistance,processionAtProgress,processionProgressAtWaypoint} from './afterlife-procession.mjs';
export const afterlifeDistricts=[
 {id:'customs',name:'Pabellón de los Recuerdos',x:76,z:-99,color:'terra'},
 {id:'bakery',name:'Panadería del Más Allá',x:96,z:-113,color:'ochre'},
 // Front-to-front spacing matters: each shop's portico column bases stand 0.5 m proud of its facade,
 // so a row pitched at 10 m leaves a 2 m alley and a walkable doorstep, while 9 m left the Florería a
 // 0.8 m slot that its own columns sealed. tests/afterlife-wayfinding.test.mjs asserts the spacing.
 {id:'flower-shop',name:'Florería Cempasúchil',x:76,z:-123,color:'rose'},
 {id:'alebrije-gallery',name:'Galería de Alebrijes',x:96,z:-130,color:'teal'},
 {id:'cafe',name:'Café & Canto Nocturno',x:76,z:-136,color:'terra'},
 // Coco-inspired additions: market, cantina, workshop, music hall, candle maker
 {id:'market',name:'Mercado de las Ofrendas',x:96,z:-99,color:'ochre'},
 // The Cantina stands 4 m south of where it used to (z -109), and the Florería moved with it. At -109
 // its side wall stood 1.5 m behind the entrance arch and filled 60% of the opening; now the arch
 // opens onto `crossStreet`, a clear 5.2 m way that runs to the bell tower on the east side.
 {id:'cantina',name:'Cantina de los Sueños',x:76,z:-113,color:'purple'},
 {id:'workshop',name:'Taller de Máscaras',x:96,z:-142,color:'teal'},
 {id:'music-hall',name:'Sala de los Acordes',x:76,z:-148,color:'rose'},
 {id:'candle-maker',name:'Fábrica de Velas',x:96,z:-154,color:'ochre'},
];
export const afterlifeExtraPlaces=[
 {id:'spirit-street',name:'Calle de los Espíritus',position:[86,83.75,-117],look:[86,85,-138]},
 // Stand just inside each doorway: the host, the counter and what the visitor makes there are all in view.
 ...afterlifeDistricts.map(d=>({id:d.id,name:d.name,position:[d.x-.3,83.75,d.z+.6],look:[d.x-1.1,83.1,d.z-2.6]})),
];
/**
 * Paseo de las Campanas: the cross street that the entrance arch opens onto, as [x0,x1,z0,z1].
 * It runs from the arch (x 70.45) past the avenue centreline (x 86) to the bell tower that closes the
 * view on the east side. Nothing may be built in it; tests/afterlife-remaster.test.mjs walks it.
 */
export const crossStreet=[70.8,100.6,-108.2,-103.4];
/** Torre de las Campanas: the landmark at the east end of the cross street. `front` is its west face. */
export const bellTower={x:102.3,z:-105.5,front:100.9,width:3,height:13};
/**
 * Gran Mercado de las Ofrendas: the market hall that closes the north end of the avenue.
 * It is a 24 x 16 m hall (384 m2) behind a 3 m forecourt, drawn in a group at (x,z) turned to face
 * south down the avenue, so local +z is the facade and local +x is world -x. `door` is the half-width
 * of the entrance. Everything a visitor cannot walk through is listed in `granMercadoFixtures` in the
 * hall's local frame [x0,x1,z0,z1]; afterlife-mercado.ts draws each fixture from the same numbers.
 */
export const granMercado={x:86,z:-81.5,halfWidth:12,halfDepth:8,door:3,forecourt:3,wallHeight:6.4};
export const granMercadoFixtures={
 flowerFront:[-9.6,-4.2,4.8,5.6],flowerBack:[-9.6,-4.2,1.4,2.2],
 keepsakeFront:[4.2,9.6,4.8,5.6],keepsakeBack:[4.2,9.6,1.4,2.2],
 shelvesWest:[-11.8,-11.2,-2.2,7.2],shelvesEast:[11.2,11.8,-2.2,7.2],
 bakery:[-8.6,-5.4,-2.4,-.9],candles:[6.7,8.3,-1.4,.2],
 checkout:[2.2,4.4,-1.6,.8],queueRail:[.85,1.05,-5.2,-1.8],
 printStudio:[-10.4,-4.6,-7.8,-4.7],
 altar:[4.2,10.6,-7.8,-6.4],prepTable:[5,9.4,-4.5,-3.5],
};
/** Where the people of the hall stand, in its local frame: [x,z,facing,role]. Each is a 0.3 m solid. */
export const granMercadoPeople=[
 [3.7,-.4,-Math.PI/2,'cashier'],[1.45,-2.5,0,'queue'],[1.45,-3.5,0,'queue'],[1.45,-4.5,0,'queue'],
 [-7.5,-6.3,0,'printer'],[7.2,-5.45,Math.PI,'preparer'],[-10.4,3.5,Math.PI/2,'florist'],
 [-6.6,2.65,Math.PI,'browser'],[6.4,4.35,0,'browser'],
];
/** A rectangle of the hall's local frame as world [x0,x1,z0,z1]. */
export function granMercadoWorldRect([x0,x1,z0,z1]){return [granMercado.x-x1,granMercado.x-x0,granMercado.z-z1,granMercado.z-z0];}
const gm=granMercado,gmW=gm.halfWidth,gmD=gm.halfDepth;
/** Forecourt and hall floor, as world rectangles. */
export const granMercadoRooms=[[-gmW,gmW,gmD,gmD+gm.forecourt],[-gmW,gmW,-gmD,gmD]].map(granMercadoWorldRect);
export const granMercadoSolids=[
 // Facade either side of the door, the two side walls, the back wall and the forecourt's end parapets.
 [-gmW-.2,-gm.door,gmD-.2,gmD+.2],[gm.door,gmW+.2,gmD-.2,gmD+.2],[-gmW-.2,-gmW+.2,-gmD,gmD],[gmW-.2,gmW+.2,-gmD,gmD],[-gmW,gmW,-gmD-.2,-gmD+.2],
 [-gmW-.2,-gmW+.2,gmD,gmD+gm.forecourt],[gmW-.2,gmW+.2,gmD,gmD+gm.forecourt],
 ...Object.values(granMercadoFixtures),...granMercadoPeople.map(([x,z])=>[x-.3,x+.3,z-.3,z+.3]),
].map(granMercadoWorldRect);
export const afterlifeRooms=[[67,70,-108,-103],[70,103,-160,-92.5],...afterlifeDistricts.map(d=>[d.x-4,d.x+4,d.z-3.8,d.z+4]),...granMercadoRooms];
/** Benches with planters along the lamp lines of the avenue: [x,z] of each bench centre. */
export const streetBenches=[[81.3,-110.25],[81.3,-128.25],[90.7,-119.25],[90.7,-137.25]];
/** Ground-level marigold planters along the street edge: [x,z] of each planter centre. */
export const afterlifePlanters=[[82,-109],[91,-109],[82,-115],[91,-115],[82,-121],[91,-121],[82,-127],[91,-127],[82,-133],[91,-133],[82,-139],[91,-139]];
/**
 * Tall bougainvillea planters at the two outer corners of the avenue: [x,z] of each pot centre.
 * These are separate from `afterlifePlanters`, which are knee-high marigold pots along the lamp
 * lines. Both stand in open paving beyond the south end of a row of houses (the rows stop at
 * z -142.7), outside the shop rows that occupy x 72..80 and 92..100. They used to stand further
 * north, where the east one was inside a house front and the west one filled the 0.6 m walkway
 * between a house front and the Cantina. Each pot is a collider over its own
 * 0.5 m radius; otherwise a visitor walks straight through the trunk. The colliders are deliberately
 * the pot only, not the 2 m blossom canopy overhead, so the walkway stays passable either side.
 */
export const afterlifeCourtyardPlanters=[[71.2,-156.2],[101.9,-147.6]];
/**
 * What closes the avenue on its long sides, as [x0,x1,z0,z1]. The avenue room is a plain rectangle
 * (x 70..103), but the row houses stand inside it: their street fronts are at x 70.6 on the west and
 * x 101.4 on the east. Without these a visitor walked 0.6 m into the west houses and 1.6 m into the
 * east ones, where the walls are seen from behind and vanish. The entrance arch is 0.7 m of masonry
 * either side of a 4.2 m opening. afterlife-districts.ts draws all of these from the same numbers.
 * The north balustrade and the bell tower's projecting base are solid too; the doorway trails were
 * re-baked with them in place.
 */
export const avenueFacades={westFront:70.6,eastFront:101.4,westRows:[[-142.7,-108.8],[-102.2,-92.5]],eastRow:[-142.7,-92.5],gate:{x:70.45,z:-105.5,width:6.6,opening:4.2,depth:.7}};
/** Low stage of the street band, against the back wall of the Mercado on the north side of the cross
 * street: [x0,x1,z0,z1]. It is solid, and stops short of the sightline from the arch to the tower. */
export const streetBandStage=[93.5,97.5,-104.1,-103.42];
/**
 * Marigold roundel in the cross-street paving, at the head of the street east of the procession's
 * turnaround: a gold disc ringed with marigold heads, flush with the paving.
 *
 * Its position is derived from the 49f procession, not inherited from the d40 route it was drawn for.
 * d40 placed it at (84.5,-105.65) for its own walk; this route runs east along z=-105.5, so that spot
 * is 0.15 m from the centreline and the recipient would have walked straight over it. The turn this
 * route makes at (90.2,-105.5) is a 1.7 m hairpin, too tight to enclose a 0.62 m roundel at the
 * required 1.23 m of body clearance, so the medallion stands in the open paving just beyond it - the
 * marker she reaches before turning back, with the street band and the bell tower past it. At
 * (92.2,-105.5) the nearest route centreline is 2.0 m away, leaving 0.77 m between her body and the
 * flower ring, and it stays 0.62 m clear of the band stage.
 */
export const crossStreetRoundel={x:92.2,z:-105.5,radius:.62};
/** North balustrades of the avenue (z -92.75), either side of the market hall's forecourt. Drawn 0.4 m deep, solid.
 * `northBalustrade` is the east one; before the market hall was built it ran the whole way from x 82. */
export const northBalustrade=[98.2,101.1,-92.95,-92.55];
export const northBalustradeWest=[70.8,73.8,-92.95,-92.55];
export const avenueEdgeSolids=[
 northBalustrade,northBalustradeWest,...granMercadoSolids,streetBandStage,
 [bellTower.front,avenueFacades.eastFront,bellTower.z-bellTower.width/2,bellTower.z+bellTower.width/2],
 ...avenueFacades.westRows.map(([from,to])=>[avenueFacades.westFront-2.2,avenueFacades.westFront,from,to]),
 [avenueFacades.eastFront,avenueFacades.eastFront+4.6,...avenueFacades.eastRow],
 ...[-1,1].map(side=>{const g=avenueFacades.gate,inner=g.z+side*g.opening/2,outer=g.z+side*g.width/2;return [g.x-g.depth/2,g.x+g.depth/2,Math.min(inner,outer),Math.max(inner,outer)];}),
];
// The avenue is open for walking: house fronts no longer enclose it.
// Each district keeps solid side and back walls, but the front doorway is open.
const streetSolids=streetBenches.map(([x,z])=>[x-.42,x+.42,z-1.75,z+1.75]);
const roomSolids=afterlifeDistricts.flatMap(d=>[[d.x-4.2,d.x-3.8,d.z-4,d.z+4],[d.x+3.8,d.x+4.2,d.z-4,d.z+4],[d.x-4,d.x+4,d.z-4.2,d.z-3.8],[d.x-2.5,d.x+2.5,d.z-2.35,d.z-1.25],[d.x-3.35,d.x-2.55,d.z-3.25,d.z-2.45]]);
export const districtSolids=[...streetSolids,...roomSolids,...avenueEdgeSolids,...afterlifePlanters.map(([x,z])=>[x-.34,x+.34,z-.28,z+.28]),...afterlifeCourtyardPlanters.map(([x,z])=>[x-.5,x+.5,z-.5,z+.5]),...[-1.8,1.8].flatMap(x=>[[76+x-.7,76+x+.7,-135.5,-134.1],...[.1,2.3].map(z=>[76+x-.325,76+x+.325,-136+z-.325,-136+z+.325])])];
export function inAfterlifeDistrict(x,z){return afterlifeRooms.some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]);}
export function districtBlocked(x,z){return districtSolids.some(r=>x>r[0]-.28&&x<r[1]+.28&&z>r[2]-.28&&z<r[3]+.28);}
const arrivalFrame=underworldEscortFrame(46);
const afterlifeTourFrames=[
 [0,arrivalFrame.camera,arrivalFrame.look],
 [.18,arrivalFrame.camera,arrivalFrame.look],
 [.24,concertPosition,concertLook],
 [.30,[58,83.75,-105],[76,86,-99]],
 [.37,[86,83.75,-105],[76,84.5,-99]],
 [.44,[86,83.75,-112],[96,84,-113]],
 [.51,[86,83.75,-122],[76,84,-123]],
 [.60,[86,83.75,-129],[96,84,-130]],
 [.68,[86,83.75,-136],[76,84,-136]],
 [.78,[86,83.75,-105],[58,85,-104]],
 [.85,[58,83.75,-105],[56,2,-5]],
 [.91,[58,83.75,-94.4],[56,2,-5]],
 [1,concertPosition,concertLook],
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

/**
 * Where the visitor is carried while following the lantern recipient.
 *
 * The camera stands on the procession route itself, a fixed distance behind her, rather than behind
 * her along her instantaneous heading or along a chord. Every alternative measured worse:
 *
 * A camera pinned to her heading swings out through a 2xFOLLOW_BACK circle wherever she turns. At the
 * cross-street turnaround she reverses 180 degrees and that put the camera inside the market's
 * district furniture for 32 of 1001 sampled progress steps.
 *
 * Aiming it at a chord of the last few metres of route fixed the furniture, but it still overshot at
 * corners, and blending toward the fixed reserved-seat position while she was walking toward it made
 * the camera overtake her and pass through her body - measured 0.032 m apart at p=0.9603.
 *
 * Standing on the route behind her removes all three problems at once. The camera's path is her path
 * traversed a few seconds later, so it is continuous by construction and moves at her own walking
 * speed instead of swinging; because every point of that path is on ground the runtime accepts, the
 * camera cannot be carried off the floor or into a building; and it cannot overtake her, since the
 * offset is measured along the route she has not yet walked. The distance tapers from FOLLOW_BACK on
 * the open street to AISLE_BACK inside the opera, where 3.2 m behind her would still be outside the
 * north door looking at a wall, and the camera settles into the reserved-seat view only once she has
 * reached the end of the aisle and turned into her seat.
 */
const FOLLOW_BACK=3.2;
const AISLE_BACK=1.2;
const FOLLOW_EYE=83.75;
export function escortFollowPose(progress){
 const walk=underworldRecipientWalk(progress);
 const at=processionAtProgress(progress);
 const smoothstep=u=>u*u*(3-2*u);
 const taperStart=processionProgressAtWaypoint(17);   // the promenade mouth
 const seatStart=processionProgressAtWaypoint(19);    // the end of the central aisle
 const taper=smoothstep(Math.max(0,Math.min(1,(progress-taperStart)/(seatStart-taperStart))));
 const back=FOLLOW_BACK+(AISLE_BACK-FOLLOW_BACK)*taper;
 const seat=smoothstep(Math.max(0,Math.min(1,(progress-seatStart)/(1-seatStart))));
 // Before she has walked FOLLOW_BACK metres the lag runs off the start of the route, so the camera is
 // placed that much further back along the reverse of the route's opening heading. Clamping to the
 // route start instead put the camera exactly on top of her at p=0.
 const behind=at.distance>=back?processionAtDistance(at.distance-back):(d=>{
  const yaw=processionAtDistance(0).yaw;
  return {x:d.x-Math.sin(yaw)*(back-at.distance),z:d.z-Math.cos(yaw)*(back-at.distance)};
 })(processionAtDistance(0));
 const fx=Math.sin(walk.yaw),fz=Math.cos(walk.yaw);
 const follow=[behind.x,FOLLOW_EYE+(concertPosition[1]-FOLLOW_EYE)*seat,behind.z];
 const ahead=[walk.x+fx*2.2,84.5,walk.z+fz*2.2];
 return {position:follow.map((v,i)=>v+(concertPosition[i]-v)*seat),look:ahead.map((v,i)=>v+(concertLook[i]-v)*seat)};
}
