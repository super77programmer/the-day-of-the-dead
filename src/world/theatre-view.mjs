import {Vector3} from 'three';
// Performer envelope on the elevated 10x Opera House stage (y = 2.0 m, zWorld = -237.5..-230.0).
const corners=[];
for(const x of [49.0,67.0])for(const y of [83.85,88.6])for(const z of [-237.5,-230.0])corners.push(new Vector3(x,y,z));
/** Reserve the visible performance, not a fixed center-screen patch, as the visitor looks around. */
export function createTheatreViewBounds(){
 const projected=new Vector3();
 return (camera,width,height)=>{
  const p=camera.position;
  if(p.x<18||p.x>98||p.z<-230||p.z>-162||p.y<82.5||p.y>86.8)return [];
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const corner of corners){
   projected.copy(corner).project(camera);
   if(projected.z<=-1||projected.z>=1)return [];
   const x=(projected.x*.5+.5)*width,y=(.5-projected.y*.5)*height;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<0||left>width||bottom<0||top>height)return [];
  return [{left:Math.max(0,left),right:Math.min(width,right),top:Math.max(0,top),bottom:Math.min(height,bottom)}];
 };
}
