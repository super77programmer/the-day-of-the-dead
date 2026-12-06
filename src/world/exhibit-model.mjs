import {exhibits} from '../world-learning-data.mjs';
import {stops,journeyPose} from './journey.mjs';
import {graphSegments} from '../learning-trail.mjs';
export const exhibitLocations=exhibits.map(exhibit=>{
 const stop=stops.find(s=>s.id===exhibit.stop);if(!stop)throw Error('Missing exhibit stop');
 const pose=journeyPose(stop.progress),dx=pose.target[0]-pose.position[0],dz=pose.target[2]-pose.position[2],len=Math.hypot(dx,dz),fx=dx/len,fz=dz/len;
 let position=[pose.position[0]+fx*1.9-fz*.55,pose.position[1]-1.75,pose.position[2]+fz*1.9+fx*.55];
 if(exhibit.id==='culture')position=[-3.35,0,-11.8];
 else if(exhibit.id==='math')position=[-22.0,3.3,-11.0];
 else if(exhibit.id==='design')position=[-18.4,3.3,-15.0];
 const yaw=Math.atan2(pose.position[0]-position[0],pose.position[2]-position[2]);
 return {id:exhibit.id,stop:exhibit.stop,position,yaw,progress:stop.progress};
});
export function courseSample(value){
 const x=Math.max(0,Math.min(24,Number.isFinite(value)?value:0));
 const index=Math.min(5,Math.floor(x/4)),segment=graphSegments[index],y=segment.at(x);
 return {x,y,index,segment,position:[(x-12)/12,.78+y*.15,.19],complete:x===24};
}
export function advanceCourse(value,seconds,direction=1){return Math.max(0,Math.min(24,value+Math.max(0,Math.min(.05,seconds))*2.8*Math.sign(direction)));}
export function completedCoursePieces(x){return Math.min(6,Math.max(0,Math.floor((x+1e-8)/4)));}
