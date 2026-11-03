import {MEMORIAL} from './memorial-location.mjs';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=t=>t*t*(3-2*t);
export function fireworkFrame(time,index=0){
  const age=((Math.max(0,time)+index*1.71)%12),burst=clamp((age-1.3)/3.8,0,1);
  const opacity=age<1.3?.45*smooth(clamp(age/.3,0,1)):(.45+.3*smooth(clamp((age-1.3)/.2,0,1)))*(1-burst)**1.3;
  return {age,radius:6.8*(1-(1-burst)**2),opacity,y:age<1.3?9+age/1.3*22:31-burst*2.2};
}
export function processionPose(time,index){
  const a=time*.26+index*Math.PI,side=index<2?-1:1;
  return {x:side*(2.3+Math.cos(a)*.35),z:-6+Math.sin(a)*3,y:Math.abs(Math.sin(time*3+index))*.025,yaw:Math.atan2(-side*Math.sin(a)*.35,Math.cos(a)*3)};
}
export function finaleFrame(seconds){
  const t=clamp(seconds/19,0,1),rise=smooth(t);
  return {x:MEMORIAL.launch[0]+rise*1.7,y:MEMORIAL.launch[1]+rise*32.35,z:MEMORIAL.launch[2]-rise*3.3,follow:smooth(clamp(seconds/5,0,1)),thanks:clamp((seconds-12)/3,0,1)};
}
