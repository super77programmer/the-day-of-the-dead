import {afterlifeWalkable,afterlifeRegion} from './tests/helpers/afterlife-walkable.mjs';
import {PROCESSION_WAYPOINTS as W,PROCESSION_LENGTH as LEN,processionAtDistance,processionAtProgress} from './src/world/afterlife-procession.mjs';
import {escortFollowPose} from './src/world/afterlife-layout.mjs';
const BODY=0.55,GAP=0.97;
const ALTAR=[60.97,64.23,-107.6,-105.6],DRAWN=[61.20,64.00,-108.20,-106.90];
const CITIZENS=[[54.2,-100.5],[61.8,-100.5],[52.8,-105.0],[63.2,-105.0],[55.0,-109.2],[61.0,-109.2]];
const RING=[];for(let i=0;i<16;i++){const a=i/16*Math.PI*2;
 if(Math.abs(Math.sin(a))<.42||(Math.abs(Math.sin(a))>.9&&Math.abs(Math.cos(a))<.3))continue;
 const rx=Math.cos(a)*9.6,rz=Math.sin(a)*9.6;
 RING.push({x:58+rx,z:-104+rz,r:.26,k:'column'},{x:58+rx*.92,z:-104+rz*.92,r:.18,k:'candle'},{x:58+rx*.86,z:-104+rz*.86,r:.09,k:'flower'});}
const segDist=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz;let t=L2?((px-ax)*dx+(pz-az)*dz)/L2:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(ax+dx*t),pz-(az+dz*t));};
const pathDist=(x,z)=>{let m=Infinity;for(let i=1;i<W.length;i++)m=Math.min(m,segDist(x,z,W[i-1][0],W[i-1][1],W[i][0],W[i][1]));return m;};
const boxGap=(x,z,b)=>{const inside=x>b[0]&&x<b[1]&&z>b[2]&&z<b[3];
 return inside?-Math.min(x-b[0],b[1]-x,z-b[2],b[3]-z):Math.max(Math.min(Math.abs(x-b[0]),Math.abs(x-b[1])),Math.min(Math.abs(z-b[2]),Math.abs(z-b[3])));};
let off=0,alt=0,drawn=0,cit=0,citMin=Infinity,ring=0,ringMin=Infinity,ringWho='',altMin=Infinity,drawnMin=Infinity;
for(let d=0;d<=LEN;d+=0.05){const{x,z}=processionAtDistance(d);
 if(!afterlifeWalkable(x,z))off++;
 const ag=boxGap(x,z,ALTAR)-BODY;if(ag<0)alt++;altMin=Math.min(altMin,ag);
 const dg=boxGap(x,z,DRAWN)-BODY;if(dg<0)drawn++;drawnMin=Math.min(drawnMin,dg);
 for(const[cx,cz]of CITIZENS){const g=Math.hypot(x-cx,z-cz);if(g<citMin)citMin=g;if(g<GAP)cit++;}
 for(const r of RING){const g=Math.hypot(x-r.x,z-r.z)-r.r;if(g<ringMin){ringMin=g;ringWho=`${r.k} (${r.x.toFixed(2)},${r.z.toFixed(2)})`;}if(g<0)ring++;}}
console.log(`ROUTE ${LEN.toFixed(2)} m, ${W.length} waypoints, ${(LEN/1.3).toFixed(1)} s at 1.3 m/s`);
console.log(`recipient off walkable ground ..... ${off}`);
console.log(`altar push-out penetration ........ ${alt}   (tightest margin ${altMin.toFixed(3)} m)`);
console.log(`drawn altar box penetration ....... ${drawn}   (tightest margin ${drawnMin.toFixed(3)} m)`);
console.log(`guard of honour violations ........ ${cit}   (tightest centre gap ${citMin.toFixed(3)} m, need ${GAP})`);
console.log(`terrace ring penetrations ......... ${ring}   (tightest surface gap ${ringMin.toFixed(3)} m, need ${BODY}) ${ringWho}`);
let camOff=0,camRegion=new Set();
for(let i=0;i<=4000;i++){const pr=i/4000;const f=escortFollowPose(pr);const[x,,z]=f.position;
 if(!afterlifeWalkable(x,z)){camOff++;camRegion.add(afterlifeRegion(x,z));}}
console.log(`\nescort camera off walkable ground .. ${camOff}/4001 ${[...camRegion].join(',')}`);
const end=escortFollowPose(1);
console.log(`camera p=1 === concertPosition ..... ${end.position.every((v,i)=>v===[58,83.35,-119.4][i])}`);
let maxX=0;for(let d=0;d<=LEN;d+=0.05){const{x}=processionAtDistance(d);maxX=Math.max(maxX,x);}
console.log(`farthest east reached .............. x=${maxX.toFixed(2)} (bell tower front is 100.9)`);
