import {underworldEscortFrame,underworldRecipientWalk,UNDERWORLD_EYE_Y,UNDERWORLD_Y} from './celebration-motion.mjs';
import {concertPosition,concertLook} from './afterlife-concert.mjs';
import {operaLocalFloorAt,operaParterreFloorAt} from './opera-layout.mjs';

export const afterlifeDistricts=[
 {id:'terrace',name:'Arrival Terrace'},
 {id:'sky-overlook',name:'El Mirador'},
 {id:'spirit-street',name:'Calle de los Espíritus'},
 {id:'foyer',name:'Teatro de los Recuerdos · Foyer'},
 {id:'court',name:'Procession Court'},
 {id:'waterfalls',name:'Mirador de las Cascadas'},
 {id:'concert',name:'Teatro de los Recuerdos · Parterre'},
 {id:'upper-galleries',name:'Grand Opera · Highest Clerestory Gallery'},
 {id:'sky-crown',name:'Grand Opera · Sky Crown Belvedere'},
];
export const afterlifeExtraPlaces=[];
export const afterlifeRooms=[];
export const streetBenches=[];
export const afterlifePlanters=[];
export const afterlifeCourtyardPlanters=[];
export const districtSolids=[];
export function inAfterlifeDistrict(){return false;}
export function districtBlocked(){return false;}

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/**
 * Computes distance-proportional normalized progress [0..1] along a sequence of [position, look, fov] frames,
 * plus unwrapped [yaw, pitch] angles for smooth shortest-arc camera rotation.
 */
function compileCameraPath(rawFrames,stopIndices){
 const totalDists=[0];
 const dirOf=f=>{const v=f[1].map((x,j)=>x-f[0][j]),n=Math.hypot(...v)||1;return v.map(x=>x/n);};
 for(let i=1;i<rawFrames.length;i++){
  const a=dirOf(rawFrames[i-1]),b=dirOf(rawFrames[i]);
  const turn=Math.acos(clamp(a.reduce((s,v,j)=>s+v*b[j],0),-1,1));
  const step=Math.hypot(...rawFrames[i][0].map((v,j)=>v-rawFrames[i-1][0][j]));
  totalDists.push(totalDists[i-1]+Math.max(1.2,step)+turn*3.4);
 }
 const total=totalDists[totalDists.length-1]||1;
 const frames=rawFrames.map((f,i)=>[totalDists[i]/total,f[0],f[1],f[2]??58]);
 const angles=frames.map(f=>{
  const d=f[2].map((v,j)=>v-f[1][j]);
  return [Math.atan2(d[0],-d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2]))];
 });
 for(let i=1;i<angles.length;i++){
  while(angles[i][0]-angles[i-1][0]>Math.PI)angles[i][0]-=Math.PI*2;
  while(angles[i][0]-angles[i-1][0]<-Math.PI)angles[i][0]+=Math.PI*2;
 }
 const stops=stopIndices?stopIndices.map((s,idx)=>{
  const prog=frames[s.frameIndex][0];
  const prevProg=idx===0?0:frames[stopIndices[idx-1].frameIndex][0];
  const start=idx===0?0:prevProg+(prog-prevProg)*0.32;
  return {id:s.id,name:s.name,progress:prog,start,dwellMs:s.dwellMs??6500,checkpointId:s.checkpointId??s.id};
 }):[];
 return {frames,angles,stops};
}

function samplePath(compiled,progress,snapStairs=true){
 const {frames,angles}=compiled;
 const p=clamp(Number.isFinite(progress)?progress:0,0,1);
 let i=frames.findIndex((f,j)=>j<frames.length-1&&p>=f[0]&&p<=frames[j+1][0]);
 if(i<0)i=frames.length-2;
 const a=frames[i],b=frames[i+1],span=Math.max(1e-8,b[0]-a[0]),u=(p-a[0])/span;
 const position=a[1].map((_,axis)=>{
  const p0=frames[Math.max(0,i-1)][1][axis],p1=a[1][axis],p2=b[1][axis],p3=frames[Math.min(frames.length-1,i+2)][1][axis];
  const d0=p1-p0,d1=p2-p1,d2=p3-p2;
  const m1=d0*d1<=0?0:2*d0*d1/(d0+d1),m2=d1*d2<=0?0:2*d1*d2/(d1+d2);
  return (2*u*u*u-3*u*u+1)*p1+(u*u*u-2*u*u+u)*m1+(-2*u*u*u+3*u*u)*p2+(u*u*u-u*u)*m2;
 });
 if(snapStairs&&Math.abs(a[1][1]-b[1][1])>1.2){
  const approxLocal=(a[1][1]+(b[1][1]-a[1][1])*u)-UNDERWORLD_Y-1.75;
  const exactLocal=operaLocalFloorAt(position[0],position[2],approxLocal);
  if(exactLocal!==null&&Math.abs(exactLocal-approxLocal)<=2.2)position[1]=UNDERWORLD_Y+exactLocal+1.75;
 }
 const [yaw,pitch]=[0,1].map(axis=>{
  const p0=angles[Math.max(0,i-1)][axis],p1=angles[i][axis],p2=angles[i+1][axis],p3=angles[Math.min(frames.length-1,i+2)][axis];
  return .5*(2*p1+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u);
 });
 const target=[
  position[0]+Math.sin(yaw)*Math.cos(pitch)*8,
  position[1]+Math.sin(pitch)*8,
  position[2]-Math.cos(yaw)*Math.cos(pitch)*8,
 ];
 return {position,target,look:target,fov:a[3]+(b[3]-a[3])*(u*u*(3-2*u))};
}

// ── 1. FULL 14-STOP WALKABLE MULTI-DISTRICT & EXTERIOR-STAIR-WING TOUR (afterlifePose) ──
const operaAscentFrames=[
 // Exit concert seats along central aisle -> Royal Foyer -> West Foyer Archway -> West Staircase Tower -> Flight 1 (0 -> 8 m)
 [[58.0,84.00,-177.0],[58.0,84.5,-166.0],58],
 [[58.0,83.75,-149.8],[44.0,84.5,-149.8],58],
 [[44.0,83.75,-149.8],[36.8,84.5,-149.8],58],
 [[36.8,83.75,-144.0],[36.8,87.5,-160.2],58],
 [[36.8,87.75,-152.1],[36.8,91.5,-160.2],58],
 [[36.8,91.75,-160.2],[36.8,91.5,-164.8],58],
 // Tier 1 Rear Promenade (y = 8 m) -> West Foyer Stair Bay -> Flight 2 (8 -> 16 m)
 [[36.8,91.75,-164.8],[58.0,88.0,-210.0],58],
 [[46.4,91.75,-164.8],[46.4,91.5,-160.2],58],
 [[46.4,91.75,-160.2],[46.4,95.5,-144.0],58],
 [[46.4,95.75,-152.1],[46.4,99.5,-144.0],58],
 [[46.4,99.75,-144.0],[41.6,99.5,-142.8],58],
 // Flight 3 (16 -> 24 m) -> Tier 3 Rear Promenade (y = 24 m)
 [[41.6,99.75,-142.8],[41.6,99.5,-144.0],58],
 [[41.6,99.75,-144.0],[41.6,103.5,-160.2],58],
 [[41.6,103.75,-152.1],[41.6,107.5,-160.2],58],
 [[41.6,107.75,-160.2],[41.6,107.5,-164.8],58],
 [[41.6,107.75,-164.8],[58.0,94.0,-226.0],60],
 [[58.0,107.75,-164.8],[58.0,94.0,-234.0],60],
 [[65.5,107.75,-164.8],[65.5,107.5,-160.2],58],
 // Flight 4 (24 -> 32 m) -> Flight 5 (32 -> 37.8 m Clerestory)
 [[65.5,107.75,-160.2],[65.5,111.5,-144.0],58],
 [[65.5,111.75,-152.1],[65.5,115.5,-144.0],58],
 [[65.5,115.75,-144.0],[60.4,115.5,-142.8],58],
 [[60.4,115.75,-142.8],[60.4,115.5,-144.0],58],
 [[60.4,115.75,-144.0],[60.4,118.5,-160.2],58],
 [[60.4,118.65,-152.1],[60.4,121.5,-160.2],58],
 [[60.4,121.55,-160.2],[60.4,121.5,-164.4],58],
 // 5th Highest Clerestory Sky Gallery (y = 37.8 m)
 [[60.4,121.55,-164.4],[58.0,108.0,-226.0],62],
 [[58.0,121.55,-164.4],[58.0,104.0,-226.0],62], // stop: upper-galleries
 // Flight 6 (37.8 -> 40.5 m) -> Sky Crown Belvedere (z = -170..-154)
 [[58.0,121.55,-162.5],[58.0,124.2,-155.5],58],
 [[58.0,122.90,-159.0],[58.0,124.4,-154.5],58],
 [[58.0,124.25,-155.0],[53.0,124.4,-155.0],58],
 [[53.0,124.25,-155.0],[53.0,124.5,-166.5],58],
 [[53.0,124.25,-166.5],[58.0,124.5,-210.0],62],
 [[58.0,124.25,-166.5],[58.0,124.5,-215.0],62], // stop: sky-crown
];

const walkRawFrames=[
 // 0: terrace
 [[58.0,83.75,-99.6],[58.0,83.4,-103.2],56],
 // 1..4: Arrival Terrace -> El Mirador (sky-overlook)
 [[54.5,83.75,-103.8],[42.0,83.8,-104.0],58],
 [[48.5,83.805,-104.0],[39.0,83.8,-104.0],58],
 [[40.5,83.805,-104.0],[39.0,83.8,-96.0],58],
 [[39.0,83.805,-98.8],[39.0,82.9,-93.0],58], // stop 4: sky-overlook
 // 5..12: El Mirador -> Royal Foyer -> East Archway -> Calle de los Espíritus -> customs
 [[39.0,83.805,-104.0],[54.0,83.8,-104.0],58],
 [[48.5,83.805,-104.0],[58.0,83.8,-104.0],58],
 [[58.0,83.75,-105.5],[58.0,85.0,-118.0],58],
 [[58.0,83.75,-113.5],[58.0,85.2,-124.0],58],
 [[58.0,83.75,-119.4],[68.2,84.5,-119.4],58],
 [[68.2,83.75,-119.4],[77.0,84.5,-119.4],58],
 [[76.0,83.805,-115.0],[81.5,84.2,-104.0],58],
 [[81.5,83.805,-105.0],[81.5,84.4,-99.0],56], // stop 12: customs
 // 13..14: customs -> spirit-street
 [[78.5,83.805,-114.0],[78.5,84.5,-125.0],58],
 [[78.5,83.805,-119.4],[86.0,85.2,-132.0],58], // stop 14: spirit-street
 // 15..16: bakery (enlarged 2-storey hall at x=100, z=-115)
 [[88.0,83.805,-115.0],[95.5,84.2,-115.0],58],
 [[95.5,83.805,-115.0],[101.5,84.5,-115.0],56], // stop 16: bakery
 // 17..19: flower-shop (enlarged 2-storey hall at x=100, z=-130)
 [[88.0,83.805,-115.0],[88.0,84.4,-130.0],58],
 [[88.0,83.805,-130.0],[95.5,84.2,-130.0],58],
 [[95.5,83.805,-130.0],[101.5,84.5,-130.0],56], // stop 19: flower-shop
 // 20..22: alebrije-gallery (enlarged 2-storey hall at x=100, z=-145)
 [[88.0,83.805,-130.0],[88.0,84.4,-145.0],58],
 [[88.0,83.805,-145.0],[95.5,84.2,-145.0],58],
 [[95.5,83.805,-145.0],[101.5,84.5,-145.0],56], // stop 22: alebrije-gallery
 // 23..25: cafe (enlarged 2-storey hall at x=79.5, z=-158)
 [[88.0,83.805,-145.0],[79.5,84.2,-150.0],58],
 [[79.5,83.805,-150.5],[79.5,84.2,-156.5],58],
 [[79.5,83.805,-155.5],[79.5,84.5,-161.0],56], // stop 25: cafe
 // 26..30: cafe -> foyer
 [[79.5,83.805,-149.0],[76.0,84.2,-124.0],58],
 [[76.0,83.805,-124.0],[72.0,84.2,-119.4],58],
 [[72.0,83.805,-119.4],[66.0,84.5,-119.4],58],
 [[68.2,83.75,-119.4],[58.0,84.5,-119.4],58],
 [[58.0,83.75,-119.4],[58.0,86.2,-162.0],60], // stop 30: foyer
 // 31..33: foyer -> court
 [[50.0,83.75,-119.4],[42.0,84.2,-119.4],58],
 [[44.0,83.75,-119.4],[31.5,84.5,-124.0],58],
 [[31.5,83.75,-126.0],[52.0,92.0,-196.0],60], // stop 33: court
 // 34..35: court -> waterfalls
 [[27.0,83.75,-133.5],[26.5,84.5,-146.5],58],
 [[26.5,83.805,-146.5],[12.0,86.5,-154.0],60], // stop 35: waterfalls
 // 36..42: waterfalls -> foyer -> central aisle -> concert
 [[27.0,83.75,-133.5],[31.5,84.0,-124.0],58],
 [[32.0,83.75,-121.0],[44.0,84.2,-119.4],58],
 [[44.0,83.75,-119.4],[58.0,84.2,-124.0],58],
 [[58.0,83.75,-121.0],[58.0,86.2,-172.0],58],
 [[58.0,83.75,-162.0],[58.0,86.2,-234.0],58],
 [[58.0,84.10,-173.0],[58.0,86.2,-234.0],58],
 [concertPosition,concertLook,58], // stop 42: concert
 ...operaAscentFrames,
];

const walkCompiled=compileCameraPath(walkRawFrames,[
 {id:'terrace',name:'Arrival Terrace · Loved One Reception',frameIndex:0,dwellMs:6500},
 {id:'sky-overlook',name:'El Mirador · Memory Window',frameIndex:4,dwellMs:6500},
 {id:'customs',name:'Pabellón de los Recuerdos',frameIndex:12,dwellMs:6500},
 {id:'spirit-street',name:'Calle de los Espíritus',frameIndex:14,dwellMs:6000},
 {id:'bakery',name:'Panadería de los Recuerdos',frameIndex:16,dwellMs:6500},
 {id:'flower-shop',name:'Florería del Cempasúchil',frameIndex:19,dwellMs:6500},
 {id:'alebrije-gallery',name:'Galería de Alebrijes',frameIndex:22,dwellMs:6500},
 {id:'cafe',name:'Café del Reencuentro',frameIndex:25,dwellMs:6500},
 {id:'foyer',name:'Grand Opera · Royal Marble Foyer',frameIndex:30,dwellMs:6000},
 {id:'court',name:'Grand Opera · Procession Court & Parade',frameIndex:33,dwellMs:7000},
 {id:'waterfalls',name:'Cascadas de Cempasúchil Overlook',frameIndex:35,dwellMs:7000},
 {id:'concert',name:'Teatro de los Recuerdos · Parterre',frameIndex:42,dwellMs:9500},
 {id:'upper-galleries',name:'Grand Opera · Highest Clerestory Gallery',frameIndex:69,dwellMs:8000},
 {id:'sky-crown',name:'Teatro de los Recuerdos · Sky Crown Belvedere',frameIndex:75,dwellMs:10000},
]);

export const afterlifeStops=walkCompiled.stops;

export function afterlifePose(progress){
 return samplePath(walkCompiled,progress);
}

export function afterlifeChapterAt(progress){
 return [...afterlifeStops].reverse().find(s=>progress>=s.start)??afterlifeStops[0];
}

export function afterlifeAdjacentStop(progress,direction=1){
 return direction>0
  ?(afterlifeStops.find(s=>s.progress>progress+.000001)??afterlifeStops[afterlifeStops.length-1])
  :([...afterlifeStops].reverse().find(s=>s.progress<progress-.000001)??afterlifeStops[0]);
}

// ── 2. SPIRIT-FLIGHT GRAND OPERA -> PERFORMER ZOOM -> ROOF VENT EXIT -> CITY & WORKSHOPS TOUR ──
// Automatic weightless spirit tour: flies straight into the Opera (no stairs!), zooms onto the live performers,
// rises through the gilded auditorium Roof Vent (world x=58, z=-176, y=122) out into the starry sky,
// then swoops down to genuinely explore the parade crowds, waterfalls, El Mirador, and enlarged 2-storey workshops.
const spiritRawFrames=[
 // 0..2: Arrival Terrace -> glide cleanly through south Opera marquee doorway (y=84.2 < 85.5 arch) -> rise inside Foyer
 [[58.0,84.6,-99.6],[58.0,83.8,-103.5],58],
 [[58.0,84.2,-114.2],[58.0,85.4,-148.0],58],
 [[58.0,86.2,-140.0],[58.0,87.4,-182.0],58],
 // 3..5: Soar through 18 m Triumphal Arch into Grand Auditorium above realistic audience -> glide toward stage
 [[58.0,88.6,-164.0],[58.0,86.5,-228.0],58], // checkpoint: foyer
 [[58.0,87.4,-198.0],[58.0,85.8,-233.0],54], // checkpoint: concert
 [[58.0,86.2,-216.0],[58.0,85.5,-233.8],48],
 // 6..8: Close-up Zoom on Performers (Lead Guitarist, Mariachi, Diva Singer, Dancers, Concert Grand Pianist)
 [[55.4,85.8,-224.2],[58.4,85.4,-233.8],40],
 [[58.0,85.7,-223.4],[58.0,85.4,-234.0],38], // performer close-up dwell
 [[62.0,85.9,-224.8],[64.0,85.3,-234.2],42],
 // 9..13: Ascend past Chandelier & Balconies -> Exit straight UP through the Auditorium Roof Vent (world 58, 122, -176)!
 [[58.0,91.2,-204.0],[58.0,86.2,-232.0],56],
 [[58.0,104.0,-182.0],[58.0,118.0,-176.0],60],
 [[58.0,118.0,-176.0],[58.0,126.5,-175.8],60],
 [[58.0,125.8,-176.0],[62.0,98.0,-152.0],62], // exiting roof vent!
 [[58.0,134.0,-171.0],[64.0,86.0,-130.0],62], // checkpoint: sky-crown (panoramic city reveal)
 // 14..18: Swoop down to tour Procession Court crowds beside Opera, Waterfalls & El Mirador
 [[42.0,96.0,-142.0],[32.0,84.5,-126.0],60],
 [[34.5,86.2,-131.0],[31.5,84.2,-124.5],58], // checkpoint: court
 [[26.5,85.8,-145.5],[12.0,85.5,-151.0],60], // checkpoint: waterfalls
 [[39.5,86.2,-101.5],[39.5,83.2,-93.5],58], // checkpoint: sky-overlook
 [[58.0,87.4,-106.0],[78.0,84.8,-118.0],58],
 // 19..25: Genuinely tour Calle de los Espíritus, Plaza crowds & all 6 Recreated Big 2-Storey Workshops!
 [[77.5,85.4,-112.0],[81.5,84.8,-102.5],58], // checkpoint: customs
 [[87.5,85.2,-115.0],[100.0,85.2,-115.0],58], // checkpoint: bakery
 [[84.0,85.6,-126.0],[81.5,84.6,-130.0],58], // checkpoint: spirit-street (plaza musicians & dancers)
 [[87.5,85.2,-130.0],[100.0,85.2,-130.0],58], // checkpoint: flower-shop
 [[87.5,85.2,-145.0],[100.0,85.2,-145.0],58], // checkpoint: alebrije-gallery
 [[87.5,85.2,-157.8],[100.0,85.2,-157.8],58], // workshop (Taller de Máscaras y Velas)
 [[80.0,85.4,-150.0],[79.5,85.0,-158.0],58], // checkpoint: cafe
 // 26..27: Graceful finish overlooking Grand Plaza & Opera entrance
 [[74.0,87.2,-128.0],[58.0,86.0,-124.0],58],
 [[58.0,85.2,-116.0],[58.0,86.2,-162.0],58],
];

const spiritCompiled=compileCameraPath(spiritRawFrames,[
 {id:'terrace',name:'Arrival Terrace · Spirit Departure',frameIndex:0,dwellMs:1200,checkpointId:'terrace'},
 {id:'foyer',name:'Grand Opera · Spirit Flight',frameIndex:3,dwellMs:800,checkpointId:'foyer'},
 {id:'concert',name:'Teatro de los Recuerdos · Performers',frameIndex:7,dwellMs:3200,checkpointId:'concert'},
 {id:'sky-crown',name:'Opera Roof Vent · World of the Dead Reveal',frameIndex:13,dwellMs:1800,checkpointId:'sky-crown'},
 {id:'court',name:'Procession Court · Parade Crowds',frameIndex:15,dwellMs:1800,checkpointId:'court'},
 {id:'waterfalls',name:'Cascadas de Cempasúchil',frameIndex:16,dwellMs:1500,checkpointId:'waterfalls'},
 {id:'sky-overlook',name:'El Mirador · Memory Window',frameIndex:17,dwellMs:1500,checkpointId:'sky-overlook'},
 {id:'customs',name:'Pabellón de los Recuerdos',frameIndex:19,dwellMs:1400,checkpointId:'customs'},
 {id:'bakery',name:'Panadería de los Recuerdos',frameIndex:20,dwellMs:1600,checkpointId:'bakery'},
 {id:'spirit-street',name:'Calle de los Espíritus & Plaza',frameIndex:21,dwellMs:1400,checkpointId:'spirit-street'},
 {id:'flower-shop',name:'Florería del Cempasúchil',frameIndex:22,dwellMs:1500,checkpointId:'flower-shop'},
 {id:'alebrije-gallery',name:'Galería de Alebrijes',frameIndex:23,dwellMs:1600,checkpointId:'alebrije-gallery'},
 {id:'cafe',name:'Talleres y Café del Reencuentro',frameIndex:25,dwellMs:1800,checkpointId:'cafe'},
]);

export const afterlifeSpiritStops=spiritCompiled.stops;

export function afterlifeSpiritPose(progress){
 return samplePath(spiritCompiled,progress,false);
}

export function afterlifeSpiritChapterAt(progress){
 return [...afterlifeSpiritStops].reverse().find(s=>progress>=s.start)??afterlifeSpiritStops[0];
}

// ── 3. MUSIC-TOUR FINALE PATH (afterlifeTourPose): starts at underworldEscortFrame(46).camera, flies out Roof Vent, tours city & workshops, returns to concert seat ──
const musicTourRawFrames=[
 [underworldEscortFrame(46).camera,underworldEscortFrame(46).look,58],
 [[58.0,86.2,-204.0],[58.0,85.6,-233.5],54],
 ...spiritRawFrames.slice(5),
 [[58.0,84.2,-154.0],[58.0,86.2,-234.0],58],
 [concertPosition,concertLook,58],
];
const musicTourCompiled=compileCameraPath(musicTourRawFrames);
export const afterlifeTourFrames=musicTourCompiled.frames;

export function afterlifeTourPose(progress){
 const p=clamp(Number.isFinite(progress)?progress:0,0,1);
 return samplePath(musicTourCompiled,p,false);
}

/** Stay behind the loved one on the walkable terrace, promenade, foyer, and sloped opera aisle. */
export function escortFollowPose(progress){
 const walk=underworldRecipientWalk(progress),t=Math.max(0,Math.min(1,(progress-.78)/.22)),seat=t*t*(3-2*t);
 const followZ=Math.min(-97,walk.z+3.2);
 const follow=[58,UNDERWORLD_EYE_Y+operaParterreFloorAt(58,followZ),followZ];
 const floorLift=operaParterreFloorAt(walk.x,walk.z);
 return {position:follow.map((v,i)=>v+(concertPosition[i]-v)*seat),look:[58,84.5+floorLift+2.1*seat,walk.z-2.2+(-234.0-(walk.z-2.2))*seat]};
}
