const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/** A distance table also gives turns time to breathe, even at a stationary point. */
export function createRouteMeasure(poseAt,samples=5000){
  const distances=[0];let previous=poseAt(0),length=0;
  const direction=pose=>{const d=pose.target.map((v,i)=>v-pose.position[i]),n=Math.hypot(...d);return d.map(v=>v/n);};
  let lastDirection=direction(previous);
  for(let i=1;i<=samples;i++){
    const pose=poseAt(i/samples),view=direction(pose);
    const turn=Math.acos(clamp(view.reduce((sum,v,j)=>sum+v*lastDirection[j],0),-1,1));
    length+=Math.hypot(...pose.position.map((v,j)=>v-previous.position[j]))+turn*1.4;
    distances.push(length);previous=pose;lastDirection=view;
  }
  return {length,
    distanceAt(progress){const n=clamp(progress,0,1)*samples,i=Math.min(samples-1,Math.floor(n));return distances[i]+(distances[i+1]-distances[i])*(n-i);},
    progressAt(distance){const d=clamp(distance,0,length);let lo=0,hi=samples;while(hi-lo>1){const mid=(lo+hi)>>1;if(distances[mid]<d)lo=mid;else hi=mid;}return (lo+(d-distances[lo])/(distances[hi]-distances[lo]||1))/samples;},
  };
}

/** A large input or a slow frame cannot produce a camera lurch. */
export function advanceTravel(state,target,deltaSeconds){
  const dt=clamp(deltaSeconds,0,.05),error=target-state.distance;
  if(Math.abs(error)<.0001&&Math.abs(state.velocity)<.02)return {distance:target,velocity:0};
  const wanted=Math.sign(error)*Math.min(1.6,Math.sqrt(2*1.9*Math.abs(error)),Math.abs(error)*3);
  const velocity=state.velocity+clamp(wanted-state.velocity,-1.9*dt,1.9*dt),distance=state.distance+velocity*dt;
  if((target-distance)*error<=0)return {distance:target,velocity:0};
  return {distance,velocity};
}

/** Limit pending wheel/touch travel; changing direction cancels the old queue. */
export function scrollIntent(current,target,deltaPixels){
  const delta=clamp(deltaPixels,-240,240)*1.1/260;
  const base=(target-current)*delta<0?current:target;
  return clamp(base+delta,current-1.8,current+1.8);
}
