import {editionFloor} from './world-editions.mjs';

const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const turnDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const angle=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1]);

/** Walk the same cleared centreline as free roam. Corners are eased turns on the
 * spot, so the camera never cuts through a bridge rail or a courtyard stall. */
export function createEditionScenicWalk(district,eye){
 const points=district.walk;
 const legs=[];
 let duration=0;
 const heading=points.slice(0,-1).map((point,i)=>angle(point,points[i+1]));
 for(let i=0;i<heading.length;i++){
  const from=points[i],to=points[i+1],yaw=heading[i];
  const length=Math.hypot(to[0]-from[0],to[1]-from[1]);
  const seconds=Math.max(1.1,length/3.0);
  legs.push({from,to,yaw,turn:0,seconds,start:duration});
  duration+=seconds;
  if(i<heading.length-1){
   const turn=turnDelta(yaw,heading[i+1]);
   if(Math.abs(turn)<.02)continue;
   const seconds=.5+Math.abs(turn)*.27;
   legs.push({from:to,to,yaw,turn,seconds,start:duration});
   duration+=seconds;
  }
 }
 const end=points.at(-1),back=angle(end,district.origin);
 legs.push({from:end,to:end,yaw:heading.at(-1),turn:turnDelta(heading.at(-1),back),seconds:1.2,start:duration});
 duration+=1.2;
 legs.push({from:end,to:end,yaw:back,turn:0,seconds:2.4,start:duration});
 duration+=2.4;
 return {duration,pose(seconds){
  const at=Math.max(0,Math.min(duration,seconds));
  const leg=legs.find(value=>at<value.start+value.seconds)??legs.at(-1);
  const t=ease((at-leg.start)/leg.seconds);
  const x=mix(leg.from[0],leg.to[0],t),z=mix(leg.from[1],leg.to[1],t);
  const y=eye+(editionFloor(x,z,district.surfaces)??0),yaw=leg.yaw+leg.turn*t;
  return {position:[x,y,z],look:[x+8*Math.sin(yaw),y+.23,z-8*Math.cos(yaw)]};
 }};
}
