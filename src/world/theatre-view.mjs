import {Vector3} from 'three';
// Performer envelope, including the dancers along the front of the raised stage.
const corners=[];
for(const x of [50.6,65.4])for(const y of [82.65,86.9])for(const z of [-136.5,-130])corners.push(new Vector3(x,y,z));
/** Reserve the visible performance, not a fixed center-screen patch, as the visitor looks around. */
export function createTheatreViewBounds(){
 const projected=new Vector3();
 return (camera,width,height)=>{
  const p=camera.position;
  if(p.x<40||p.x>=70||p.z<-129||p.z>-106||Math.abs(p.y-83.75)>2)return [];
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const corner of corners){
   projected.copy(corner).project(camera);
   // Do not project a box through the near plane or behind the visitor.
   if(projected.z<=-1||projected.z>=1)return [];
   const x=(projected.x*.5+.5)*width,y=(.5-projected.y*.5)*height;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<0||left>width||bottom<0||top>height)return [];
  return [{left:Math.max(0,left),right:Math.min(width,right),top:Math.max(0,top),bottom:Math.min(height,bottom)}];
 };
}
