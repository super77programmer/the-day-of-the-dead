export const stops = [
  {id:'threshold',name:'The threshold',progress:0,start:0},
  {id:'street',name:'Calle de las flores',progress:.27,start:.215},
  {id:'home',name:'An open home',progress:.42,start:.36},
  {id:'family',name:'At the family table',progress:.54,start:.48},
  {id:'celebration',name:'Celebration courtyard',progress:.72,start:.665},
  {id:'plaza',name:'The procession',progress:.84,start:.78},
  {id:'garden',name:'A place to remember',progress:1,start:.92},
];
const frames = [
  [0,[0,2.65,7.9],[0,2.35,0],43],
  [.09,[.38,2.78,3.6],[.58,2.78,-2],48],
  [.16,[.58,2.78,.35],[.58,2.78,-5],62],
  [.188,[.58,2.78,-1.4],[.58,2.78,-8],60],
  [.215,[.5,1.85,-3.5],[0,2.25,-16],57],
  [.27,[0,1.75,-9.5],[0,2.35,-23],56],
  [.335,[.1,1.75,-18],[-5,2,-21],56],
  [.42,[-7.1,1.75,-21],[-11.7,1.8,-21],58],
  [.46,[-9.6,1.75,-20],[-10.35,2,-16.8],56],
  [.50,[-10.35,1.75,-16],[-10.5,1.6,-10.5],56],
  [.54,[-10.5,1.75,-13.8],[-10.5,1.35,-10.5],55],
  [.575,[-10.35,1.75,-16],[-9.5,2,-21],56],
  [.61,[-7.2,1.75,-21],[0,2,-23],58],
  [.635,[-2.7,1.75,-21],[0,2,-32],58],
  [.66,[0,1.75,-32],[-8.3,2,-34],57],
  [.682,[-8.3,1.75,-34],[-8.4,2,-31],57],
  [.697,[-8.4,1.75,-31],[-15,2,-28],57],
  [.72,[-14,1.75,-28.8],[-19,1.7,-28.4],56],
  [.74,[-11.4,1.75,-30.5],[-8.4,2,-31],57],
  [.758,[-8.4,1.75,-31],[-8.3,2,-35],57],
  [.778,[-8.3,1.75,-34],[-2,2,-38],57],
  [.80,[-3,1.75,-37],[0,2.4,-46],57],
  [.84,[.4,1.75,-38],[0,2.4,-46],57],
  [.90,[4.3,1.75,-45.5],[10,2,-53],56],
  [.95,[9,1.75,-50.5],[9.8,1.5,-56.8],54],
  [1,[9.8,1.75,-54],[9.8,1.3,-57.8],51],
];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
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
export function journeyPose(progress) {
  const p=clamp(Number.isFinite(progress)?progress:0,0,1);
  let i=frames.findIndex((f,j)=>j<frames.length-1 && p>=f[0] && p<=frames[j+1][0]);
  if(i<0)i=frames.length-2;
  const a=frames[i],b=frames[i+1],u=(p-a[0])/(b[0]-a[0]);
  const interpolate=(field)=>a[field].map((_,axis)=>{
    const p0=frames[Math.max(0,i-1)][field][axis],p1=a[field][axis],p2=b[field][axis],p3=frames[Math.min(frames.length-1,i+2)][field][axis];
    return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u);
  });
  const position=interpolate(1);
  const [yaw,pitch]=[0,1].map(axis=>{
    const p0=angles[Math.max(0,i-1)][axis],p1=angles[i][axis],p2=angles[i+1][axis],p3=angles[Math.min(angles.length-1,i+2)][axis];
    return .5*(2*p1+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u);
  });
  const target=[position[0]+Math.sin(yaw)*Math.cos(pitch)*8,position[1]+Math.sin(pitch)*8,position[2]-Math.cos(yaw)*Math.cos(pitch)*8];
  return {position,target,fov:a[3]+(b[3]-a[3])*(u*u*(3-2*u))};
}
export function chapterAt(progress) {return [...stops].reverse().find(s=>progress>=s.start)??stops[0];}
const rooms=[[-3.1,3.1,-47,0],[-4.1,-3.1,-23.1,-18.9],[-12,-4.1,-24.7,-18],[-11.7,-9,-18.3,-15.8],[-12.7,-8.3,-16.4,-8.3],[-10.5,-7.9,-34.5,-30.5],[-21.3,-8.1,-32.1,-24.1],[-8.5,8.5,-50,-34],[3,13,-59,-49]];
export function boundWalk(proposed,previous) {
  const x=proposed[0],z=proposed[2];
  const room=rooms.find(r=>previous[0]>=r[0]-.2&&previous[0]<=r[1]+.2&&previous[2]>=r[2]-.2&&previous[2]<=r[3]+.2)??rooms[0];
  if(rooms.some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3])) return [x,1.75,z];
  return [clamp(x,room[0],room[1]),1.75,clamp(z,room[2],room[3])];
}
export function blockedAt(x,z,colliders,radius=.24){return colliders.some(c=>x>c.minX-radius&&x<c.maxX+radius&&z>c.minZ-radius&&z<c.maxZ+radius);}
export function resolveWalk(proposed,previous,colliders) {
  const goal=boundWalk(proposed,previous),steps=Math.max(1,Math.ceil(Math.hypot(goal[0]-previous[0],goal[2]-previous[2])/.08));
  let x=previous[0],z=previous[2];const dx=(goal[0]-x)/steps,dz=(goal[2]-z)/steps;
  for(let i=0;i<steps;i++){
    const step=boundWalk([x+dx,1.75,z+dz],[x,1.75,z]);
    if(!blockedAt(step[0],z,colliders))x=step[0];
    if(!blockedAt(x,step[2],colliders))z=step[2];
  }
  return [x,1.75,z];
}
