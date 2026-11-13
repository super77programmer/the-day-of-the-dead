/** Rounded, obstacle-free pedestrian loop inside the avenue; distance controls gait. */
const R=2.5,L=25,HALF=Math.PI*R,TOTAL=2*L+2*HALF;
export function spiritStreetPose(distance){
 let s=((distance%TOTAL)+TOTAL)%TOTAL;
 if(s<L)return {x:83.5,z:-111-s,yaw:Math.PI};s-=L;
 if(s<HALF){const a=Math.PI+s/R;return {x:86+R*Math.cos(a),z:-136+R*Math.sin(a),yaw:-a};}s-=HALF;
 if(s<L)return {x:88.5,z:-136+s,yaw:0};s-=L;
 const a=s/R;return {x:86+R*Math.cos(a),z:-111+R*Math.sin(a),yaw:-a};
}
export function createSpiritStreetMotion(){
 const agents=Array.from({length:4},(_,i)=>({distance:i*TOTAL/4,gait:i*1.7,speed:0,...spiritStreetPose(i*TOTAL/4)}));
 return {agents,step(delta,visitor){const dt=Math.min(.08,Math.max(0,Number.isFinite(delta)?delta:0));if(!dt)return;
  // Compute proposals together so an earlier update cannot push the next neighbor.
  const proposals=agents.map((a,i)=>{const next=spiritStreetPose(a.distance+.6*dt),ahead=agents[(i+1)%agents.length],gap=(ahead.distance-a.distance+TOTAL)%TOTAL;
   const obstructed=Math.abs(visitor.y-83.4)<1.8&&Math.hypot(visitor.x-next.x,visitor.z-next.z)<1.15;
   return {next,allowed:!obstructed&&gap>2};});
  agents.forEach((a,i)=>{const allowed=proposals[i].allowed;a.speed+=(Number(allowed)*.6-a.speed)*Math.min(1,dt*7);if(!allowed)a.speed=0;const step=a.speed*dt;a.distance=(a.distance+step)%TOTAL;a.gait+=step/.82*Math.PI*2;Object.assign(a,spiritStreetPose(a.distance));});
 }};
}
