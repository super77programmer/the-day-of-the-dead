import {trailTasks} from '../learning-trail.mjs';
import {stops,journeyPose} from './journey.mjs';
export const levelLocations=trailTasks.map((task,index)=>{
 const stop=stops.find(s=>s.id===task.id);
 if(!stop)throw Error(`Missing world location for level ${task.id}`);
 const pose=journeyPose(stop.progress);
 const dx=pose.target[0]-pose.position[0],dz=pose.target[2]-pose.position[2],length=Math.hypot(dx,dz),fx=dx/length,fz=dz/length;
 const beacon=[pose.position[0]+fx*2+fz*.1,pose.position[1]+.6,pose.position[2]+fz*2-fx*.1];
 return {id:task.id,number:index+1,progress:stop.progress,position:pose.position,target:pose.target,fov:pose.fov,beacon};
});
