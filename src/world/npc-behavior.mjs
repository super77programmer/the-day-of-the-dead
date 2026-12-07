import {sampleStreetWalker} from './street-neighbor-motion.mjs';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const npcRadius=walker=>Math.max(.34,walker.height/1.742*.48);
export const wrapNpcAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** Short individual blinks, with no additional meshes or scene lights. */
export function residentBlink(time,seed=0){const period=4.1+(seed%5)*.37,t=((time+seed*1.73)%period+period)%period;return t<.14?Math.max(.08,Math.abs(t-.07)/.07):1;}
export function npcTouchesSolid(x,z,radius,height,obstacle,y=.035){
 if(obstacle.maxY<=y+.12||obstacle.minY>=y+height)return false;
 const dx=x-clamp(x,obstacle.minX,obstacle.maxX),dz=z-clamp(z,obstacle.minZ,obstacle.maxZ);
 return dx*dx+dz*dz<radius*radius-1e-8;
}
/** Segment / box intersection at eye height prevents greetings through walls. */
export function npcSightBlocked(from,to,o,edge=.02){
 let near=0,far=1;
 for(const [key,min,max] of [['x',o.minX,o.maxX],['y',o.minY,o.maxY],['z',o.minZ,o.maxZ]]){
  const delta=to[key]-from[key];if(Math.abs(delta)<1e-8){if(from[key]<min||from[key]>max)return false;continue;}
  let a=(min-from[key])/delta,b=(max-from[key])/delta;if(a>b)[a,b]=[b,a];near=Math.max(near,a);far=Math.min(far,b);if(near>far)return false;
 }
 return near<1-edge&&far>edge;
}
/** Authored footpaths plus actual body sweeps: residents never improvise shortcuts through scenery. */
export function createNpcCrowd(walkers){
 const relevant=new Map();
 const agents=walkers.map((w,i)=>{const p=sampleStreetWalker(w,0);return {id:w.id,x:p.x,z:p.z,yaw:p.yaw,clock:0,gait:p.gait,strength:0,headYaw:0,headPitch:0,wave:0,mode:'walk',modeTimer:0,cooldown:0,errandNext:6+i%7*1.9,chatPartner:-1,visitorSeen:false,blockedFor:0,distance:0,turns:0,turnYaw:p.yaw,radius:npcRadius(w),height:w.height};});
 const solidAt=(a,x,z)=>(relevant.get(a)??[]).some(o=>npcTouchesSolid(x,z,a.radius,a.height,o));
 function separated(a,x,z,ignore=-1){return agents.every((b,j)=>b===a||j===ignore||Math.hypot(x-b.x,z-b.z)>=a.radius+b.radius+.08);}
 function leave(a){const b=agents[a.chatPartner];if(b&&b.chatPartner===agents.indexOf(a)){b.chatPartner=-1;b.mode='walk';b.cooldown=9;}a.chatPartner=-1;}
 function reverse(a,w){const angle=TAU*a.clock/w.period+w.phase;a.clock=((Math.PI-angle-w.phase)/TAU*w.period%w.period+w.period)%w.period;a.turnYaw=sampleStreetWalker(w,a.clock).yaw;a.turns++;}
 function setObstacles(next){for(let i=0;i<agents.length;i++){const a=agents[i],w=walkers[i],b=w.sidewalk;relevant.set(a,next.filter(o=>o.minX<b[1]+5&&o.maxX>b[0]-5&&o.minZ<b[3]+5&&o.maxZ>b[2]-5&&o.maxY>.12&&o.minY<w.height+.1));}for(let i=0;i<agents.length;i++){const a=agents[i],w=walkers[i];if(!solidAt(a,a.x,a.z)&&separated(a,a.x,a.z))continue;let best=null,distance=Infinity;
   for(let j=0;j<256;j++){const clock=w.period*j/256,p=sampleStreetWalker(w,clock),d=Math.hypot(p.x-a.x,p.z-a.z);if(d<distance&&!solidAt(a,p.x,p.z)&&separated(a,p.x,p.z)){best={...p,clock};distance=d;}}
   if(best){a.x=best.x;a.z=best.z;a.yaw=best.yaw;a.clock=best.clock;}
  }}
 function step(delta,camera){const dt=clamp(Number.isFinite(delta)?delta:0,0,.08);if(!dt)return;
  for(let i=0;i<agents.length;i++){
   const a=agents[i],w=walkers[i];a.cooldown=Math.max(0,a.cooldown-dt);a.modeTimer=Math.max(0,a.modeTimer-dt);a.errandNext-=dt;
   const dx=camera.x-a.x,dz=camera.z-a.z,d=Math.hypot(dx,dz),sameFloor=Math.abs(camera.y-.95)<1.7;
   if(!sameFloor||d>6.5)a.visitorSeen=false;
   if(a.mode==='converse'&&(a.modeTimer<=0||agents[a.chatPartner]?.chatPartner!==i)){leave(a);a.mode='walk';a.cooldown=9;}
   if(['greet','errand','yield'].includes(a.mode)&&a.modeTimer<=0){a.mode='walk';a.cooldown=Math.max(a.cooldown,8);}
   if(sameFloor&&d<4.2&&!a.visitorSeen&&a.cooldown<=0&&!(relevant.get(a)??[]).some(o=>npcSightBlocked({x:a.x,y:a.height*.9,z:a.z},camera,o))){leave(a);a.mode='greet';a.modeTimer=1.8+(i%3)*.2;a.visitorSeen=true;}
   if(a.mode==='walk'&&a.cooldown<=0){for(let j=i+1;j<agents.length;j++){const b=agents[j];if(b.mode!=='walk'||b.cooldown>0||walkers[j].corridor!==w.corridor)continue;const gap=Math.hypot(b.x-a.x,b.z-a.z);if(gap>1.05&&gap<1.8){a.mode=b.mode='converse';a.modeTimer=b.modeTimer=2.5+(i%2)*.4;a.chatPartner=j;b.chatPartner=i;break;}}}
   if(a.mode==='walk'&&a.errandNext<=0){a.mode='errand';a.modeTimer=1.4+i%3*.4;a.errandNext=15+i%7*1.7;}
   let desiredYaw=a.yaw,targetStrength=0,headYaw=Math.sin(a.clock*.85+w.variant*1.7)*.12,headPitch=0,wave=0;
   if(a.mode==='walk'){
    const nextClock=a.clock+dt,p=sampleStreetWalker(w,nextClock),distance=Math.hypot(p.x-a.x,p.z-a.z),count=Math.max(1,Math.ceil(distance/.08));let blocked=false;
    for(let n=1;n<=count&&!blocked;n++){const x=a.x+(p.x-a.x)*n/count,z=a.z+(p.z-a.z)*n/count;blocked=solidAt(a,x,z)||!separated(a,x,z)||(sameFloor&&Math.hypot(camera.x-x,camera.z-z)<a.radius+.34);}
    if(!blocked){a.clock=nextClock;a.x=p.x;a.z=p.z;a.distance+=distance;a.gait+=distance/.82*TAU;targetStrength=clamp(distance/dt/.55,0,1);desiredYaw=p.yaw;a.blockedFor=0;}
    else{a.blockedFor+=dt;if(a.blockedFor>.65+(i%3)*.12){reverse(a,w);a.mode='yield';a.modeTimer=.35+i%2*.2;a.blockedFor=0;}}
   }else if(a.mode==='greet'){
    const aim=Math.atan2(dx,dz);desiredYaw=aim;headYaw=clamp(wrapNpcAngle(aim-a.yaw),-.5,.5);headPitch=-.04;wave=1;
   }else if(a.mode==='converse'){
    const b=agents[a.chatPartner];if(b)desiredYaw=Math.atan2(b.x-a.x,b.z-a.z);headPitch=Math.sin(a.modeTimer*3+i)*.04;wave=.28;
   }else if(a.mode==='yield'){desiredYaw=a.turnYaw;}else if(a.mode==='errand'){headYaw=Math.sin(a.modeTimer*1.3+i)*.28;headPitch=.08;}
   a.yaw+=wrapNpcAngle(desiredYaw-a.yaw)*(1-Math.exp(-dt*5.5));
   a.strength+=(targetStrength-a.strength)*(1-Math.exp(-dt*10));
   a.headYaw+=(headYaw-a.headYaw)*(1-Math.exp(-dt*6));a.headPitch+=(headPitch-a.headPitch)*(1-Math.exp(-dt*5));a.wave+=(wave-a.wave)*(1-Math.exp(-dt*6));
  }
 }
 return {agents,step,setObstacles};
}
/** In-place attention keeps seated people and shopkeepers anchored to their furniture. */
export function createResidentAttention(position,baseYaw=0,seed=0){
 let time=0,remaining=0,seen=false,attention=0,wave=0;
 return{update(delta,camera){const dt=clamp(Number.isFinite(delta)?delta:0,0,.08);time+=dt;const dx=camera.x-position[0],dz=camera.z-position[2],distance=Math.hypot(dx,dz),near=distance<4.5&&Math.abs(camera.y-position[1]-1.1)<1.8;
  if(!near&&distance>6)seen=false;if(near&&!seen){seen=true;remaining=1.7+seed%3*.2;}remaining=Math.max(0,remaining-dt);
  const desired=near?1:0;attention+=(desired-attention)*(1-Math.exp(-dt*4));wave+=((remaining>0?1:0)-wave)*(1-Math.exp(-dt*7));
  return{headYaw:clamp(wrapNpcAngle(Math.atan2(dx,dz)-baseYaw),-.62,.62)*attention+Math.sin(time*.6+seed)*.055*(1-attention),headPitch:Math.sin(time*.8+seed)*.02,wave,attention,blink:residentBlink(time,seed),time};
 }};
}
