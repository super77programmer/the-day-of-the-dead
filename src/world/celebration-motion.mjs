const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=t=>t*t*(3-2*t);
export function fireworkFrame(time,index=0){
  const age=((Math.max(0,time)+index*3.7)%12),burst=clamp((age-.9)/2.9,0,1);
  return {age,radius:4.2*(1-(1-burst)**2),opacity:age<.9?.5:age<3.8?.75*(1-burst)**1.5:0,y:age<.9?7+age/.9*16:23-burst*1.5};
}
export function processionPose(time,index){
  const a=time*.26+index*Math.PI,side=index<2?-1:1;
  return {x:side*(2.3+Math.cos(a)*.35),z:-6+Math.sin(a)*3,y:Math.abs(Math.sin(time*3+index))*.025,yaw:Math.atan2(-side*Math.sin(a)*.35,Math.cos(a)*3)};
}
export function finaleFrame(seconds){
  const t=clamp(seconds/19,0,1),rise=smooth(t);
  return {x:9.8+rise*1.7,y:1.65+rise*32.35,z:-56.7-rise*3.3,follow:smooth(clamp(seconds/5,0,1)),thanks:clamp((seconds-12)/3,0,1)};
}
