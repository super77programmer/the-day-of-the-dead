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
  return {id:s.id,name:s.name,progress:prog,start,dwellMs:s.dwellMs??6500};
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
 // Snap vertical eye height onto exact stair slope when ascending/descending Opera flights
 if(snapStairs&&Math.abs(a[1][1]-b[1][1])>1.2){
  const approxLocal=(a[1][1]+(b[1][1]-a[1][1])*u)-UNDERWORLD_Y-1.75;
  const exactLocal=operaLocalFloorAt(position[0],position[2],approxLocal);
  if(exactLocal!==null&&Math.abs(exactLocal-approxLocal)<=2.2)position[1]=UNDERWORLD_Y+exactLocal+1.75;
 }
 const [yaw,pitch]=[0,1].map(axis=>{
  const p0=angles[Math.max(0,i-1)][axis],p1=angles[i][axis],p2=angles[i+1][axis],p3=angles[Math.min(angles.length-1,i+2)][axis];
  return .5*(2*p1+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u);
 });
 const target=[
  position[0]+Math.sin(yaw)*Math.cos(pitch)*8,
  position[1]+Math.sin(pitch)*8,
  position[2]-Math.cos(yaw)*Math.cos(pitch)*8,
 ];
 return {position,target,look:target,fov:a[3]+(b[3]-a[3])*(u*u*(3-2*u))};
}

// ── 1. FULL 14-STOP WALKABLE MULTI-DISTRICT & UPPER-OPERA TOUR (afterlifePose) ──
const operaAscentFrames=[
 // Exit concert seats along central aisle -> rear parterre -> west wing -> Flight 1 (0 -> 8 m)
 [[58.0,84.00,-177.0],[58.0,84.5,-166.0],58],
 [[58.0,83.75,-174.0],[42.0,84.5,-174.0],58],
 [[31.2,83.75,-174.0],[31.2,85.0,-192.0],58],
 [[31.2,83.75,-192.0],[31.2,88.0,-174.0],58],
 [[31.2,87.75,-182.0],[31.2,91.5,-170.0],58],
 [[31.2,91.75,-172.0],[31.2,91.5,-164.0],58],
 // Tier 1 Rear Gallery sweep (y = 8 m) -> Flight 2 (8 -> 16 m)
 [[31.2,91.75,-164.4],[58.0,88.0,-210.0],58],
 [[58.0,91.75,-164.4],[58.0,88.0,-234.0],60],
 [[84.8,91.75,-164.4],[84.8,92.5,-174.0],58],
 [[84.8,91.75,-172.0],[84.8,96.5,-192.0],58],
 [[84.8,95.75,-182.0],[84.8,99.5,-192.0],58],
 [[84.8,99.75,-192.0],[91.6,99.5,-192.0],58],
 // Tier 2 East Gallery (y = 16 m) -> Flight 3 (16 -> 24 m)
 [[91.6,99.75,-192.0],[68.0,93.0,-218.0],58],
 [[91.6,99.75,-196.0],[84.8,99.5,-196.0],58],
 [[84.8,99.75,-196.0],[84.8,104.5,-216.0],58],
 [[84.8,103.75,-206.0],[84.8,107.5,-216.0],58],
 [[84.8,107.75,-216.0],[91.6,107.5,-216.0],58],
 // Tier 3 East & Rear Horseshoe Gallery (y = 24 m) -> Flight 4 (24 -> 32 m)
 [[91.6,107.75,-216.0],[58.0,96.0,-220.0],58],
 [[91.6,107.75,-164.4],[58.0,94.0,-226.0],58],
 [[58.0,107.75,-164.4],[58.0,94.0,-234.0],60],
 [[24.4,107.75,-164.4],[24.4,107.5,-196.0],58],
 [[24.4,107.75,-196.0],[31.2,107.5,-196.0],58],
 [[31.2,107.75,-196.0],[31.2,112.5,-216.0],58],
 [[31.2,111.75,-206.0],[31.2,115.5,-216.0],58],
 [[31.2,115.75,-216.0],[24.4,115.5,-216.0],58],
 // Tier 4 West Gallery (y = 32 m) -> Flight 5 (32 -> 37.8 m Clerestory)
 [[24.4,115.75,-216.0],[58.0,102.0,-224.0],58],
 [[24.4,115.75,-220.0],[31.2,115.5,-220.0],58],
 [[31.2,115.75,-220.0],[31.2,119.5,-234.5],58],
 [[31.2,118.65,-227.25],[31.2,121.5,-234.5],58],
 [[31.2,121.55,-234.5],[23.6,121.5,-234.5],58],
 // 5th Highest Clerestory Sky Gallery (y = 37.8 m)
 [[23.6,121.55,-234.5],[58.0,110.0,-224.0],60],
 [[23.6,121.55,-196.0],[58.0,112.0,-210.0],62],
 [[23.6,121.55,-164.4],[58.0,108.0,-226.0],62],
 [[58.0,121.55,-164.4],[58.0,104.0,-226.0],62], // stop: upper-galleries
 // Flight 6 (37.8 -> 40.5 m) -> Sky Crown Belvedere
 [[58.0,121.55,-165.0],[58.0,124.2,-172.0],58],
 [[58.0,122.90,-168.5],[58.0,124.4,-174.0],58],
 [[58.0,124.25,-172.0],[58.0,124.5,-210.0],62],
 [[58.0,124.25,-174.4],[58.0,124.5,-215.0],62], // stop: sky-crown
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
 [[74.8,83.805,-119.4],[77.0,84.0,-110.0],58],
 [[77.0,83.805,-112.0],[77.0,83.8,-105.0],58],
 [[77.0,83.805,-108.0],[77.0,83.6,-103.2],56], // stop 13: customs
 // 14..15: customs -> spirit-street
 [[77.0,83.805,-112.0],[78.5,84.5,-125.0],58],
 [[78.5,83.805,-118.5],[84.5,85.2,-134.0],58], // stop 15: spirit-street
 // 16..17: bakery
 [[84.5,83.805,-114.0],[92.5,83.8,-114.0],58],
 [[89.4,83.805,-114.0],[94.2,83.5,-114.0],56], // stop 17: bakery
 // 18..20: flower-shop
 [[84.5,83.805,-114.0],[84.5,84.2,-128.0],58],
 [[84.5,83.805,-128.0],[92.5,83.8,-128.0],58],
 [[89.4,83.805,-128.0],[94.2,83.5,-128.0],56], // stop 20: flower-shop
 // 21..23: alebrije-gallery
 [[84.5,83.805,-128.0],[84.5,84.2,-142.0],58],
 [[84.5,83.805,-142.0],[92.5,83.8,-142.0],58],
 [[89.4,83.805,-142.0],[94.2,83.5,-142.0],56], // stop 23: alebrije-gallery
 // 24..26: cafe
 [[84.5,83.805,-142.0],[78.5,84.0,-148.0],58],
 [[78.5,83.805,-146.8],[78.5,83.6,-153.5],58],
 [[78.5,83.805,-151.3],[78.5,83.5,-155.5],56], // stop 26: cafe
 // 27..31: cafe -> foyer
 [[78.5,83.805,-146.8],[78.5,84.2,-126.0],58],
 [[78.5,83.805,-130.0],[78.5,84.2,-119.4],58],
 [[76.0,83.805,-119.4],[66.0,84.5,-119.4],58],
 [[68.2,83.75,-119.4],[58.0,84.5,-119.4],58],
 [[58.0,83.75,-119.4],[58.0,86.2,-162.0],60], // stop 31: foyer
 // 32..34: foyer -> court
 [[50.0,83.75,-119.4],[42.0,84.2,-119.4],58],
 [[44.0,83.75,-119.4],[31.5,84.5,-124.0],58],
 [[31.5,83.75,-126.0],[52.0,92.0,-196.0],60], // stop 34: court
 // 35..36: court -> waterfalls
 [[27.0,83.75,-133.5],[26.5,84.5,-146.5],58],
 [[26.5,83.805,-146.5],[12.0,86.5,-154.0],60], // stop 36: waterfalls
 // 37..43: waterfalls -> foyer -> central aisle -> concert
 [[27.0,83.75,-133.5],[31.5,84.0,-124.0],58],
 [[32.0,83.75,-121.0],[44.0,84.2,-119.4],58],
 [[44.0,83.75,-119.4],[58.0,84.2,-124.0],58],
 [[58.0,83.75,-121.0],[58.0,86.2,-172.0],58],
 [[58.0,83.75,-162.0],[58.0,86.2,-234.0],58],
 [[58.0,84.10,-173.0],[58.0,86.2,-234.0],58],
 [concertPosition,concertLook,58], // stop 43: concert
 // 44..81: Full Grand Imperial Staircase Ascent -> upper-galleries -> sky-crown
 ...operaAscentFrames,
];

const walkCompiled=compileCameraPath(walkRawFrames,[
 {id:'terrace',name:'Arrival Terrace · Loved One Reception',frameIndex:0,dwellMs:6500},
 {id:'sky-overlook',name:'El Mirador · Memory Window',frameIndex:4,dwellMs:6500},
 {id:'customs',name:'Pabellón de los Recuerdos',frameIndex:13,dwellMs:6500},
 {id:'spirit-street',name:'Calle de los Espíritus',frameIndex:15,dwellMs:6000},
 {id:'bakery',name:'Panadería de los Recuerdos',frameIndex:17,dwellMs:6500},
 {id:'flower-shop',name:'Florería del Cempasúchil',frameIndex:20,dwellMs:6500},
 {id:'alebrije-gallery',name:'Galería de Alebrijes',frameIndex:23,dwellMs:6500},
 {id:'cafe',name:'Café del Reencuentro',frameIndex:26,dwellMs:6500},
 {id:'foyer',name:'Grand Opera · Royal Marble Foyer',frameIndex:31,dwellMs:6000},
 {id:'court',name:'Grand Opera · Procession Court & Parade',frameIndex:34,dwellMs:7000},
 {id:'waterfalls',name:'Cascadas de Cempasúchil Overlook',frameIndex:36,dwellMs:7000},
 {id:'concert',name:'Teatro de los Recuerdos · Parterre',frameIndex:43,dwellMs:9500},
 {id:'upper-galleries',name:'Grand Opera · Highest Clerestory Gallery',frameIndex:77,dwellMs:8000},
 {id:'sky-crown',name:'Teatro de los Recuerdos · Sky Crown Belvedere',frameIndex:81,dwellMs:10000},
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

// ── 2. MUSIC-TOUR FINALE PATH (afterlifeTourPose): starts seamlessly at underworldEscortFrame(46), climbs to Sky Crown & tours Spirit Street ──
const arrivalFrame=underworldEscortFrame(46);
const musicRawFrames=[
 [arrivalFrame.camera,arrivalFrame.look,58],
 [concertPosition,concertLook,58],
 ...operaAscentFrames,
 // Panoramic aerial sweep from Sky Crown across Spirit Street, Waterfalls, Alebrije & back to Grand Opera Concert
 [[58.0,127.0,-168.0],[78.0,88.0,-130.0],62],
 [[88.0,104.0,-128.0],[78.0,84.0,-128.0],60],
 [[76.0,90.0,-118.0],[58.0,86.0,-120.0],58],
 [[58.0,86.0,-120.0],[58.0,86.2,-172.0],58],
 [[58.0,85.0,-164.0],[58.0,86.2,-234.0],58],
 [concertPosition,concertLook,58],
];
const musicCompiled=compileCameraPath(musicRawFrames);
export const afterlifeTourFrames=musicCompiled.frames;

export function afterlifeTourPose(progress){
 const p=clamp(Number.isFinite(progress)?progress:0,0,1);
 if(p<=0)return {position:[...arrivalFrame.camera],look:[...arrivalFrame.look],target:[...arrivalFrame.look],fov:58};
 return samplePath(musicCompiled,p,false);
}

/** Stay behind the loved one on the walkable terrace, promenade, foyer, and sloped opera aisle. */
export function escortFollowPose(progress){
 const walk=underworldRecipientWalk(progress),t=Math.max(0,Math.min(1,(progress-.78)/.22)),seat=t*t*(3-2*t);
 const followZ=Math.min(-97,walk.z+3.2);
 const follow=[58,UNDERWORLD_EYE_Y+operaParterreFloorAt(58,followZ),followZ];
 const floorLift=operaParterreFloorAt(walk.x,walk.z);
 return {position:follow.map((v,i)=>v+(concertPosition[i]-v)*seat),look:[58,84.5+floorLift+2.1*seat,walk.z-2.2+(-234.0-(walk.z-2.2))*seat]};
}
