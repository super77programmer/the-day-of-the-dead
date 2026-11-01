export const stops = [
  {id:'threshold',name:'The threshold',progress:0,start:0},
  {id:'street',name:'Calle de las flores',progress:.29,start:.215},
  {id:'home',name:'An open home',progress:.48,start:.405},
  {id:'plaza',name:'The procession',progress:.72,start:.605},
  {id:'garden',name:'A place to remember',progress:1,start:.86},
];
const frames = [
  [0,[0,2.65,7.9],[0,2.35,0],43],
  [.09,[.38,2.78,3.6],[.58,2.78,-2],48],
  [.16,[.58,2.78,.35],[.58,2.78,-5],62],
  [.215,[.5,1.85,-3.5],[0,2.25,-16],57],
  [.29,[0,1.75,-9.5],[0,2.35,-23],56],
  [.38,[.1,1.75,-18],[-5,2,-21],56],
  [.48,[-7.1,1.75,-21],[-11.7,1.8,-21],58],
  [.55,[-2.7,1.75,-21],[.5,2,-29],58],
  [.605,[0,1.75,-30],[0,2.4,-42],56],
  [.72,[.4,1.75,-38],[0,2.4,-46],57],
  [.82,[4.3,1.75,-45.5],[10,2,-53],56],
  [.9,[9,1.75,-50.5],[9.8,1.5,-56.8],54],
  [1,[9.8,1.75,-54],[9.8,1.3,-57.8],51],
];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function journeyPose(progress) {
  const p=clamp(Number.isFinite(progress)?progress:0,0,1);
  let i=frames.findIndex((f,j)=>j<frames.length-1 && p>=f[0] && p<=frames[j+1][0]);
  if(i<0)i=frames.length-2;
  const a=frames[i],b=frames[i+1],u=(p-a[0])/(b[0]-a[0]);
  const interpolate=(field)=>a[field].map((_,axis)=>{
    const p0=frames[Math.max(0,i-1)][field][axis],p1=a[field][axis],p2=b[field][axis],p3=frames[Math.min(frames.length-1,i+2)][field][axis];
    return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u);
  });
  return {position:interpolate(1),target:interpolate(2),fov:a[3]+(b[3]-a[3])*(u*u*(3-2*u))};
}
export function chapterAt(progress) {return [...stops].reverse().find(s=>progress>=s.start)??stops[0];}
const rooms=[[-3.1,3.1,-47,0],[-4.1,-3.1,-23.1,-18.9],[-12,-4.1,-24.7,-18],[-8.5,8.5,-50,-34],[3,13,-59,-49]];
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
