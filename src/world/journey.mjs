import {groundRooms} from './walkable-area.mjs';
import {MEMORIAL} from './memorial-location.mjs';
import {HOME_LAYOUT} from './home-layout.mjs';
import {TOUR_CAST, CAST, MANUAL_STOP_IDS} from './cast.mjs';
export {TOUR_CAST, CAST, MANUAL_STOP_IDS};
const quarterProgress=p=>p<=.9?p:.9+(p-.9)*(.025/.072);
export const stops = [
  {id:'threshold',name:'The threshold',progress:0,start:0},
  {id:'street',name:'Calle de las Flores',progress:.27,start:.215},
  {id:'home',name:'An open home',progress:.42,start:.34},
  {id:'music-salon',name:'Villa music salon',progress:.442,start:.428},
  {id:'hearth-parlor',name:'West hearth parlor',progress:.474,start:.462},
  {id:'family',name:'At the family table',progress:.54,start:.505},
  {id:'playroom',name:'Upstairs, together',progress:.64,start:.623},
  {id:'west-study',name:'West Study & Craft Wing',progress:.651,start:.646},
  {id:'overlook',name:'Bedroom & shared lounge',progress:.674,start:.657},
  {id:'celebration',name:'Celebration courtyard',progress:.865,start:.855},
  {id:'plazuela',name:'Plazuela de las Flores',progress:.869,start:.8675},
  {id:'plaza',name:'The procession',progress:quarterProgress(.935),start:quarterProgress(.91)},
  {id:'crossing',name:'The marigold crossing',progress:quarterProgress(.956),start:quarterProgress(.95)},
  {id:'market',name:'The lantern market',progress:.925,start:.921},
  {id:'artisan-courtyard',name:'Barrio de los Artesanos',progress:.9263,start:.9258},
  {id:'workshop',name:'The paper-flower home',progress:.946,start:.942},
  {id:'kitchen',name:'The family kitchen',progress:.961,start:.957},
  {id:'preparation',name:'A home being decorated',progress:.976,start:.972},
  {id:'avenue',name:'The family neighborhood',progress:.9846,start:.980},
  {id:'cemetery',name:'The cemetery of light',progress:.989,start:.9875},
  {id:'tomb',name:'Inside the guitarist’s tomb',progress:.9924,start:.9904},
  {id:'tombs',name:'Tomb 4 & side altars',progress:.9952,start:.9938},
  {id:'graves',name:'Among the memories',progress:.9982,start:.9968},
  {id:'garden',name:'A final light',progress:1,start:.9991},
];
// Cast wiring: attach speaker, line and manual flag from cast.mjs to each stop.
// Visual world (ids, names, progress, start, frames, pose) is unchanged.
{
  const castById = new Map(TOUR_CAST.map(c => [c.stopId, c]));
  for (const stop of stops) {
    const cast = castById.get(stop.id);
    if (cast) {
      stop.speaker = cast.speaker;
      stop.speakerRole = cast.speakerRole;
      stop.tourist = cast.tourist;
      stop.line = cast.line;
      stop.manual = cast.manual;
      stop.continueAfter = cast.continueAfter;
      if (cast.gate) stop.gate = cast.gate;
      if (cast.finish) stop.finish = cast.finish;
    }
  }
}
export const frames = [
  [0,[0,2.65,7.9],[0,2.35,0],43],
  [.09,[.38,2.78,3.6],[.58,2.78,-2],48],
  [.16,[.58,2.78,.35],[.58,2.78,-5],62],
  [.188,[.58,2.78,-1.4],[.58,2.78,-8],60],
  [.215,[.5,1.85,-3.5],[0,2.25,-16],57],
  [.27,[0,1.75,-9.5],[0,2.35,-23],56],
  [.335,[.1,1.75,-18],[-5,2,-21],56],
  [.378,[-3.6,1.75,-21],[-9.2,1.85,-21],57],
  [.42,[-7.1,1.75,-21],[-11.7,1.8,-21],58],
  [.43,[-5.85,1.75,-18.3],[-6.4,1.45,-13.2],58],
  [.442,[-4.65,1.75,-13.0],[-7.25,1.25,-13.2],58],
  [.454,[-5.85,1.75,-18.3],[-10.5,1.75,-18.3],57],
  [.464,[-10.6,1.75,-18.3],[-18,1.65,-20.1],57],
  [.474,[-15.2,1.75,-18.3],[-23.5,1.45,-20.3],58],
  [.486,[-10.6,1.75,-18.3],[-10.35,1.8,-16.8],57],
  [.50,[-10.35,1.75,-16],[-10.5,1.6,-10.5],56],
  [.54,[-10.5,1.75,-13.8],[-10.5,1.35,-10.5],55],
  [.552,[-11,1.75,-14.8],[-14.7,1.75,-14.7],56],
  [.565,[-14.1,1.75,-14.7],[-16.2,2.15,-13],56],
  [.575,[-16.2,1.75,-14.6],[-16.2,3.25,-11.2],56],
  [.593,[-16.2,3.4,-11.5],[-16.2,5.05,-8.4],56],
  [.61,[-16.2,5.05,-8.4],[-20,4.5,-10.6],56],
  [.627,[-18.25,5.05,-8.4],[-22.4,4.65,-12],56],
  [.64,[-18.25,5.05,-9.65],[-21.3,4.35,-12.35],55],
  [.641,[-21.2,5.05,-9.65],[-21.2,4.7,-15.1],56],
  [.644,[-21.2,5.05,-15.1],[-24.6,4.7,-15.1],56],
  [.648,[-24.2,5.05,-15.1],[-24.6,4.7,-12.2],56],
  [.651,[-24.6,5.05,-12.2],[-26,4.4,-11],56],
  [.654,[-24.2,5.05,-15.1],[-21.2,4.7,-15.1],56],
  [.658,[-21.2,5.05,-15.1],[-18.25,4.7,-15.1],56],
  [.659,[-21.2,5.05,-9.65],[-18.25,4.7,-8.4],56],
  [.660,[-18.25,5.05,-8.4],[-15,4.7,-9],56],
  [.662,[-14.05,5.05,-8.4],[-10.2,4.5,-11.4],56],
  [.674,[-13.65,5.05,-14.7],[-9.6,3.95,-14.85],58],
  [.686,[-14.05,5.05,-8.4],[-16.2,4.4,-10.5],56],
  [.699,[-16.2,5.05,-8.4],[-16.2,2.3,-14.2],56],
  [.715,[-16.2,3.4,-11.5],[-16.2,1.75,-14.6],56],
  [.729,[-16.2,1.75,-14.7],[-13.2,1.8,-14.7],56],
  [.74,[-14.1,1.75,-14.7],[-10.5,1.75,-14.8],56],
  [.751,[-10.35,1.75,-14.8],[-10.35,1.75,-18],56],
  [.763,[-10.35,1.75,-18.4],[-7.5,1.8,-21],56],
  [.777,[-7.2,1.75,-21],[0,2,-23],58],
  [.788,[-2.7,1.75,-21],[0,2,-32],58],
  [.812,[0,1.75,-32],[-8,1.9,-34.5],57],
  [.828,[-7.6,1.75,-34.5],[-12,1.9,-34.5],57],
  [.838,[-9.2,1.75,-34.5],[-9.2,1.9,-30],57],
  [.849,[-9.2,1.75,-31],[-15,1.9,-28],57],
  [.865,[-14,1.75,-28.8],[-19,1.9,-28.4],56],
  [.8663,[-19.4,1.75,-29],[-30,1.9,-28],58],
  [.8671,[-23.2,1.75,-29],[-35,2,-28],58],
  [.868,[-29,1.75,-29],[-38.5,1.8,-28],58],
  [.869,[-32.8,1.75,-29],[-38.5,1.7,-28],59],
  [.871,[-31.2,1.75,-29.2],[-43.5,1.7,-29.2],58],
  [.873,[-25.5,1.75,-29.0],[-19.4,1.8,-29.0],58],
  [.8745,[-19.4,1.75,-29.0],[-11.4,1.8,-30.5],58],
  [.875,[-11.4,1.75,-30.5],[-9.2,1.9,-31],57],
  [.888,[-9.2,1.75,-31],[-9.2,1.9,-34.5],57],
  [.9,[-9.2,1.75,-34.5],[-2,2,-38],57],
  [.914,[-3,1.75,-36.4],[0,2.4,-46],57],
  [.935,[.4,1.75,-36.6],[0,2.4,-46],57],
  [.939,[7.4,1.75,-36.6],[0,2.4,-46],57],
  [.942,[7.4,1.75,-48.5],[10,2,-48.5],57],
  [.947,[10,1.75,-48.5],[12,2,-51.5],57],
  [.951,[12,1.75,-51.5],[26,3,-51.5],58],
  [.956,[21,1.75,-51.5],[34,4.3,-49],59],
  [.962,[29,1.75,-51.5],[36,2.4,-48],58],
  [.967,[34,1.75,-48],[35,3.4,-40],60],
  [.972,[35,1.75,-47.6],[35,3.4,-40],61],
].map(([p,...rest])=>[quarterProgress(p),...rest]);
frames.push(
  [.9253,[37.8,1.75,-43.2],[37.8,2.0,-38.0],59],
  [.9256,[38.5,1.75,-39.8],[49.0,2.2,-39.8],59],
  [.9258,[49.0,1.75,-39.8],[52.5,2.4,-45.2],59],
  [.9260,[49.0,1.75,-44.4],[56.0,2.4,-48.0],59],
  [.9263,[52.2,1.75,-45.2],[60.5,2.5,-49.5],60],
  [.92635,[56.0,1.75,-45.5],[60.4,2.2,-41.0],60],
  [.9264,[59.8,1.75,-45.2],[60.4,2.2,-41.0],60],
  [.9265,[60.4,1.75,-44.0],[62.5,2.0,-40.5],60],
  [.9266,[60.4,1.75,-41.4],[66.0,2.2,-40.5],60],
  [.9267,[60.4,1.75,-44.0],[60.4,2.0,-48.5],59],
  [.9268,[60.4,1.75,-46.4],[62.6,2.2,-51.1],59],
  [.9269,[61.2,1.75,-51.1],[66.5,2.1,-51.5],60],
  [.9270,[64.0,1.75,-51.1],[67.5,1.9,-52.5],60],
  [.9271,[64.2,1.75,-56.2],[67.4,2.5,-66.0],60],
  [.9272,[66.8,1.75,-60.5],[67.4,4.2,-69.0],61],
  [.9273,[64.2,1.75,-56.2],[64.0,2.0,-51.1],59],
  [.9274,[63.8,1.75,-51.1],[58.0,2.0,-51.1],59],
  [.9275,[60.0,1.75,-51.1],[55.1,2.2,-57.2],59],
  [.9276,[55.1,1.75,-55.2],[55.1,2.2,-62.0],60],
  [.9277,[54.8,1.75,-58.5],[49.5,2.0,-60.8],60],
  [.9278,[53.5,1.75,-64.5],[53.5,2.4,-74.0],61],
  [.9279,[54.8,1.75,-58.5],[55.1,2.0,-52.0],59],
  [.9280,[55.1,1.75,-54.2],[53.8,2.1,-45.5],59],
  [.92805,[53.8,1.75,-45.6],[49.0,2.1,-44.2],59],
  [.9281,[49.0,1.75,-44.2],[49.0,2.2,-39.8],59],
  [.9282,[49.0,1.75,-39.8],[38.5,2.0,-39.8],59],
  [.9283,[38.5,1.75,-39.8],[32.0,2.0,-46.0],58],
  [.929,[32,1.75,-46],[30,2,-40],58],
  [.932,[29.8,1.75,-40],[29.8,2,-32],58],
  [.936,[29.8,1.75,-34],[31,2,-31.5],58],
  [.938,[31,1.75,-31.5],[31,2,-28.1],58],
  [.940,[31,1.75,-28.1],[27,1.7,-28.1],58],
  [.943,[28.8,1.75,-28.1],[24.2,1.4,-28.1],58],
  [.946,[HOME_LAYOUT.stopX,1.75,-28.1],[21.7,1.4,-28.1],59],
  [.949,[28.8,1.75,-28.1],[31,1.8,-28.1],58],
  [.952,[31,1.75,-28.1],[31,2,-21.4],58],
  [.955,[31,1.75,-21.4],[27,1.7,-21.4],58],
  [.958,[28.8,1.75,-21.4],[24.2,1.4,-21.4],58],
  [.961,[HOME_LAYOUT.stopX,1.75,-21.4],[21.7,1.4,-21.4],59],
  [.964,[28.8,1.75,-21.4],[31,1.8,-21.4],58],
  [.967,[31,1.75,-21.4],[31,2,-13.9],58],
  [.970,[31,1.75,-13.9],[27,1.7,-13.9],58],
  [.973,[28.8,1.75,-13.9],[24.2,1.4,-13.9],58],
  [.976,[HOME_LAYOUT.stopX,1.75,-13.9],[21.7,1.4,-13.9],59],
  [.979,[28.8,1.75,-13.9],[31,1.8,-13.9],58],
  [.9805,[31,1.75,-13.9],[33,2,-20],58],
  [.982,[33,1.75,-20],[36.5,2,-26.5],58],
  [.9835,[37.1,1.75,-26.8],[38.5,1.85,-22.5],59],
  [.9846,[37.1,1.75,-26.8],[38.4,1.85,-18.5],59],
  [.9854,[37.1,1.75,-21.5],[38.2,1.85,-15.5],58],
  [.9862,[37.1,1.75,-14.8],[35.7,1.8,-17.8],59],
  [.987,[37.1,1.75,-20.8],[40.5,2.0,-18.5],58],
  [.9875,[40.6,1.75,-20.8],[46,2.3,-21],58],
  [.9882,[44.2,1.75,-21],[54,2.3,-21],58],
  [.989,[49.5,1.75,-21],[62.5,2.2,-21],58],
  [.990,[55.0,1.75,-21],[64.5,2.0,-21],58],
  [.9908,[60.4,1.75,-21],[67.2,1.75,-21],58],
  [.9916,[64.2,1.75,-21],[67.4,1.55,-21],58],
  [.9924,[65.0,1.75,-22.25],[67.4,1.45,-21],57],
  [.9931,[66.6,1.75,-22.3],[68.1,1.5,-21],57],
  [.99335,[65.4,1.75,-22.25],[61.2,1.75,-21.6],58],
  [.9936,[63.8,1.75,-22.0],[58.5,1.8,-21.8],58],
  [.994,[60.4,1.75,-21.2],[54.2,2.0,-21.2],58],
  [.9944,[54.2,1.75,-21.2],[54.2,1.9,-30.5],58],
  [.9948,[54.2,1.75,-28.6],[59.5,1.65,-31.0],58],
  [.9952,[61.25,1.75,-28.6],[61.25,1.25,-31.5],59],
  [.9958,[54.2,1.75,-28.6],[54.2,1.8,-21.2],58],
  [.9964,[54.2,1.75,-21.2],[54.0,1.8,-14.0],58],
  [.9969,[54.0,1.75,-20.0],[54.0,1.8,-12.0],58],
  [.9974,[54.0,1.75,-15.5],[51.5,1.4,-12.5],57],
  [.9982,[55.4,1.75,-11.4],[50.2,1.15,-12.35],57],
  [.9991,[55.8,1.75,-10.2],[55.8,1.45,-5],55],
  [1,MEMORIAL.camera,MEMORIAL.candle,53],
);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Distribute the expanded town by real route length rather than squeezing a
// district into a few thousandths of progress. Preserve the entrance/stairs.
// The travel controller still caps physical speed independently of this map.
// Give the Study detour progress in proportion to distance, avoiding compressed camera jumps.
const studyBegin=frames.findIndex(f=>f[0]===.64),studyEnd=frames.findIndex(f=>f[0]===.662),studyStop=frames.findIndex(f=>f[0]===.651);
const studyDistances=[0];let studyLength=0;
for(let i=studyBegin+1;i<=studyEnd;i++){studyLength+=Math.hypot(...frames[i][1].map((v,j)=>v-frames[i-1][1][j]));studyDistances.push(studyLength);}
for(let i=studyBegin;i<=studyEnd;i++)frames[i][0]=.64+.022*studyDistances[i-studyBegin]/studyLength;
const studyStation=stops.find(s=>s.id==='west-study');studyStation.progress=frames[studyStop][0];studyStation.start=frames[studyStop-1][0];
const townStart=frames.findIndex(f=>f[0]===.828),originalPhases=frames.map(f=>f[0]);
let townLength=0;const townDistances=[0];
const viewAt=i=>{const v=frames[i][2].map((x,j)=>x-frames[i][1][j]),n=Math.hypot(...v);return v.map(x=>x/n);};
for(let i=townStart+1;i<frames.length;i++){
  const a=viewAt(i-1),b=viewAt(i),turn=Math.acos(Math.max(-1,Math.min(1,a.reduce((sum,v,j)=>sum+v*b[j],0))));
  townLength+=Math.max(2.2,Math.hypot(...frames[i][1].map((v,j)=>v-frames[i-1][1][j])))+turn*3.6;
  townDistances.push(townLength);
}
for(let i=townStart;i<frames.length;i++)frames[i][0]=i===frames.length-1?1:.828+.172*townDistances[i-townStart]/townLength;
function townProgress(p){
  if(p<=.828)return p;
  if(p>=1)return 1;
  const i=originalPhases.findIndex((v,j)=>j<originalPhases.length-1&&p>=v&&p<=originalPhases[j+1]);
  if(i<0)return 1;
  const t=(p-originalPhases[i])/(originalPhases[i+1]-originalPhases[i]);
  return frames[i][0]+t*(frames[i+1][0]-frames[i][0]);
}
for(const stop of stops){stop.progress=townProgress(stop.progress);stop.start=townProgress(stop.start);}
// Interpolate viewing angles rather than world targets: opposite targets must
// never pass through the camera and produce an abrupt vertical spin.
const angles=frames.map((frame,i)=>{
  const d=frame[2].map((v,j)=>v-frame[1][j]);
  return [Math.atan2(d[0],-d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2]))];
});
for(let i=1;i<angles.length;i++){
  while(angles[i][0]-angles[i-1][0]>Math.PI)angles[i][0]-=Math.PI*2;
  while(angles[i][0]-angles[i-1][0]<-Math.PI)angles[i][0]+=Math.PI*2;
}
// A camera that is meant to hold a heading must not turn away and back
// because the following room has a different heading.
function monotoneCubic(p0,p1,p2,p3,u){
  const before=p1-p0,delta=p2-p1,after=p3-p2;
  const incoming=before*delta<=0?0:2*before*delta/(before+delta);
  const outgoing=delta*after<=0?0:2*delta*after/(delta+after);
  return (2*u**3-3*u*u+1)*p1+(u**3-2*u*u+u)*incoming
    +(-2*u**3+3*u*u)*p2+(u**3-u*u)*outgoing;
}
export function journeyPose(progress) {
  const p=clamp(Number.isFinite(progress)?progress:0,0,1);
  // Tour continuity: robust frame lookup even when progress lands exactly on a boundary
  // or when floating rounding pushes p just beyond the last frame.
  let i=frames.findIndex((f,j)=>j<frames.length-1 && p>=f[0] && p<=frames[j+1][0]);
  if(i<0)i=frames.length-2;
  const a=frames[i],b=frames[i+1];
  const span=Math.max(1e-8,b[0]-a[0]),u=clamp((p-a[0])/span,0,1);
  const interpolate=(field)=>a[field].map((_,axis)=>{
    const p0=frames[Math.max(0,i-1)][field][axis],p1=a[field][axis],p2=b[field][axis],p3=frames[Math.min(frames.length-1,i+2)][field][axis];
    // Scene readiness: guard against non-finite frame data from uninitialized world state.
    if(![p0,p1,p2,p3].every(Number.isFinite)) return p1;
    return monotoneCubic(p0,p1,p2,p3,u);
  });
  const position=interpolate(1);
  if((p>=.575&&p<=.61)||(p>=.699&&p<=.729))position[1]=1.75+clamp((position[2]+14.2)/5.4,0,1)*3.3;
  const [yaw,pitch]=[0,1].map(axis=>{
    const p0=angles[Math.max(0,i-1)][axis],p1=angles[i][axis],p2=angles[i+1][axis],p3=angles[Math.min(angles.length-1,i+2)][axis];
    if(![p0,p1,p2,p3].every(Number.isFinite)) return p1;
    const raw=monotoneCubic(p0,p1,p2,p3,u);
    // Camera yaw/pitch: keep pitch within safe bounds to avoid vertical spin / gimbal flip.
    return axis===1 ? clamp(raw,-Math.PI/2+0.05,Math.PI/2-0.05) : raw;
  });
  const target=[position[0]+Math.sin(yaw)*Math.cos(pitch)*8,position[1]+Math.sin(pitch)*8,position[2]-Math.cos(yaw)*Math.cos(pitch)*8];
  // Desktop-first fov: smoothstep keeps 1366x768 and 1920x1080 framing stable; fallback keeps fov finite.
  const fovBase=Number.isFinite(a[3])&&Number.isFinite(b[3]) ? a[3]+(b[3]-a[3])*(u*u*(3-2*u)) : 58;
  return {position,target,fov:fovBase};
}
export function chapterAt(progress) {
  if(progress>=.686&&progress<.751)return stops.find(s=>s.id==='family')??stops[0];
  if(progress>=.751&&progress<.788)return stops.find(s=>s.id==='home')??stops[0];
  const celebrationStart=stops.find(s=>s.id==='celebration')?.start??.855;
  if(progress>=.788&&progress<celebrationStart)return stops.find(s=>s.id==='street')??stops[0];
  return [...stops].reverse().find(s=>progress>=s.start)??stops[0];
}
export function adjacentStop(progress,direction=1){
  return direction>0?(stops.find(s=>s.progress>progress+.000001)??stops[stops.length-1]):([...stops].reverse().find(s=>s.progress<progress-.000001)??stops[0]);
}
const stairs=[-17.1,-15.3,-14.5,-8.1],upperRooms=[[-26.8,-17.8,-16.4,-8.1],[-17.8,-13.3,-8.8,-8.1],[-14.8,-13.3,-16.4,-8.1],[-13.3,-7.95,-16.4,-8.1],[-20.4,-15.2,-12.225,-3.375]];
const workshopStairs=[
  [53.3,55.2,-43.0,-38.2],
  [45.9,47.7,-82.0,-77.2],
  [63.2,65.0,-82.8,-78.0],
];
const workshopUpperRooms=[
  // Taller de Alfarería y Velas Floor 2 (y = 3.60, eye = 5.35)
  [53.1,68.5,-44.1,-41.9],[64.0,68.5,-42.0,-37.3],[55.2,64.1,-39.5,-37.3],[55.2,59.6,-42.0,-39.4],[53.1,55.3,-38.2,-37.3],
  // Casa del Laudero y Música Floor 2 Mezzanine (y = 3.60, eye = 5.35)
  [45.5,61.5,-82.9,-82.0],[47.7,61.5,-82.2,-75.2],[45.5,47.9,-77.2,-75.2],
  // Casa de Alebrijes y Papel Picado Floor 2 Gallery (y = 3.60, eye = 5.35)
  [62.9,71.9,-83.9,-82.8],[69.1,71.9,-82.9,-58.2],[65.0,69.2,-82.9,-72.5],[62.9,65.7,-78.0,-58.2],[65.6,69.2,-65.5,-58.2],
];
export function walkingEyeHeight(x,z,previousEye=1.75){
  // When already upstairs, upper-floor rooms take priority over stairs so the
  // camera stays at the correct floor height even in stair-overlap areas
  // (e.g. Playroom upper floor must not drop to street level).
  if(previousEye>4.7){
    if(upperRooms.some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]))return 5.05;
    if(workshopUpperRooms.some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]))return 5.35;
  }
  if(x>=stairs[0]&&x<=stairs[1]&&z>=stairs[2]&&z<=stairs[3])return 1.75+clamp((z+14.2)/5.4,0,1)*3.3;
  for(const ws of workshopStairs){
    if(x>=ws[0]&&x<=ws[1]&&z>=ws[2]&&z<=ws[3])return 1.75+clamp((ws[3]-z)/(ws[3]-ws[2]),0,1)*3.6;
  }
  return 1.75;
}
function walkRoomsForEye(prevEye){
  return [...(prevEye>4.7?[...upperRooms,...workshopUpperRooms]:groundRooms),stairs,...workshopStairs];
}
function stepBoundWalk(x,z,prevX,prevZ,prevEye){
  const rooms=walkRoomsForEye(prevEye);
  if(rooms.some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3])) return [x,walkingEyeHeight(x,z,prevEye),z];
  const inside=rooms.filter(r=>prevX>=r[0]&&prevX<=r[1]&&prevZ>=r[2]&&prevZ<=r[3]);
  const candidates=inside.length?inside:rooms.filter(r=>prevX>=r[0]-.2&&prevX<=r[1]+.2&&prevZ>=r[2]-.2&&prevZ<=r[3]+.2);
  const pool=candidates.length?candidates:[rooms[0]];
  let bestX=x,bestZ=z,bestD2=Infinity;
  for(const r of pool){
    const cx=clamp(x,r[0],r[1]),cz=clamp(z,r[2],r[3]),d2=(cx-x)*(cx-x)+(cz-z)*(cz-z);
    if(d2<bestD2){bestD2=d2;bestX=cx;bestZ=cz;}
  }
  return [bestX,walkingEyeHeight(bestX,bestZ,prevEye),bestZ];
}
export function boundWalk(proposed,previous) {
  const x=proposed[0],z=proposed[2];
  const rooms=walkRoomsForEye(previous[1]);
  if(rooms.some(r=>previous[0]>=r[0]&&previous[0]<=r[1]&&previous[2]>=r[2]&&previous[2]<=r[3]&&x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3])){
    return [x,walkingEyeHeight(x,z,previous[1]),z];
  }
  const dist=Math.hypot(x-previous[0],z-previous[2]);
  if(dist<=.35)return stepBoundWalk(x,z,previous[0],previous[2],previous[1]);
  const steps=Math.ceil(dist/.35);
  let cur=[previous[0],previous[1],previous[2]];
  for(let i=1;i<=steps;i++){
    const t=i/steps;
    const next=stepBoundWalk(previous[0]+(x-previous[0])*t,previous[2]+(z-previous[2])*t,cur[0],cur[2],cur[1]);
    if(Math.hypot(next[0]-cur[0],next[2]-cur[2])<1e-6&&i<steps)return next;
    cur=next;
  }
  return cur;
}
export function blockedAt(x,z,colliders,radius=.24,eye=1.75){return colliders.some(c=>(c.minY??-Infinity)<eye+.15&&(c.maxY??Infinity)>eye-1.55&&x>c.minX-radius&&x<c.maxX+radius&&z>c.minZ-radius&&z<c.maxZ+radius);}
export function resolveWalk(proposed,previous,colliders) {
  const goal=boundWalk(proposed,previous),steps=Math.max(1,Math.ceil(Math.hypot(goal[0]-previous[0],goal[2]-previous[2])/.08));
  let x=previous[0],z=previous[2],eye=previous[1];const dx=(goal[0]-x)/steps,dz=(goal[2]-z)/steps;
  for(let i=0;i<steps;i++){
    const step=boundWalk([x+dx,eye,z+dz],[x,eye,z]);
    if(Math.abs(step[1]-eye)>.28)continue;
    if(!blockedAt(step[0],z,colliders,.24,step[1]))x=step[0];
    if(!blockedAt(x,step[2],colliders,.24,step[1]))z=step[2];
    eye=walkingEyeHeight(x,z,eye);
  }
  return [x,eye,z];
}
