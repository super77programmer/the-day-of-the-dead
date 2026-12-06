const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const TRAVEL={maxSpeed:2,acceleration:2.5,guidedSpeed:1.6,pixelsPerMeter:230,maxPending:2.2};

/** A distance table also gives turns time to breathe, even at a stationary point. */
export function createRouteMeasure(poseAt,samples=5000){
  const safeSamples = Number.isFinite(samples) ? Math.max(1, Math.floor(samples)) : 5000;
  const distances=[0];let previous=poseAt(0),length=0;
  const direction=pose=>{
    if(!pose||!Array.isArray(pose.position)||!Array.isArray(pose.target)) return [0,0,-1];
    const d=pose.target.map((v,i)=>v-pose.position[i]),n=Math.hypot(...d);
    return n>1e-9 ? d.map(v=>v/n) : [0,0,-1];
  };
  let lastDirection=direction(previous);
  for(let i=1;i<=safeSamples;i++){
    const pose=poseAt(i/safeSamples),view=direction(pose);
    const dot = clamp(view.reduce((sum,v,j)=>sum+v*lastDirection[j],0),-1,1);
    const turn=Math.acos(dot);
    // Guard against malformed pose (missing position) — treat as no movement.
    const step = (pose&&pose.position&&previous&&previous.position)
      ? Math.hypot(...pose.position.map((v,j)=>v-previous.position[j]))
      : 0;
    length+=step+turn*.65;
    distances.push(length);previous=pose;lastDirection=view;
  }
  // Avoid zero-length division: if the whole route is a single point, progress maps 1:1.
  const total = length || 1;
  return {length,
    distanceAt(progress){const n=clamp(Number.isFinite(progress)?progress:0,0,1)*safeSamples,i=Math.min(safeSamples-1,Math.floor(n));return distances[i]+(distances[i+1]-distances[i])*(n-i);},
    progressAt(distance){const d=clamp(Number.isFinite(distance)?distance:0,0,length);let lo=0,hi=safeSamples;while(hi-lo>1){const mid=(lo+hi)>>1;if(distances[mid]<d)lo=mid;else hi=mid;}const span=distances[hi]-distances[lo];return (lo+(span? (d-distances[lo])/span : 0))/safeSamples;},
  };
}

/** A large input or a slow frame cannot produce a camera lurch. */
export function advanceTravel(state,target,deltaSeconds,speed=1,response=1){
  const safeState = state && Number.isFinite(state.distance) && Number.isFinite(state.velocity)
    ? state : {distance: Number.isFinite(state?.distance)?state.distance:0, velocity: Number.isFinite(state?.velocity)?state.velocity:0};
  const safeTarget = Number.isFinite(target) ? target : safeState.distance;
  const dt=clamp(Number.isFinite(deltaSeconds)?deltaSeconds:0,0,.05)*clamp(Number.isFinite(speed)?speed:1,1,3),error=safeTarget-safeState.distance;
  if(Math.abs(error)<.0001&&Math.abs(safeState.velocity)<.02)return {distance:safeTarget,velocity:0};
  const acceleration=TRAVEL.acceleration*clamp(Number.isFinite(response)?response:1,1,12);
  const wanted=Math.sign(error)*Math.min(TRAVEL.maxSpeed,Math.sqrt(2*acceleration*Math.abs(error)),Math.abs(error)*3*clamp(Number.isFinite(response)?response:1,1,12));
  const velocity=safeState.velocity+clamp(wanted-safeState.velocity,-acceleration*dt,acceleration*dt),distance=safeState.distance+velocity*dt;
  if((safeTarget-distance)*error<=0)return {distance:safeTarget,velocity:0};
  return {distance,velocity};
}

/** A slow guided School frame can consume several small physics steps without
 * letting a long stall cross an entire block. Manual control keeps its guard. */
export function advanceSchoolRail(state,target,elapsedSeconds,speed=1,response=1){
 let remaining=clamp(Number.isFinite(elapsedSeconds)?elapsedSeconds:0,0,.35);
 let next=state;
 while(remaining>1e-6){
  const step=Math.min(.05,remaining);
  next=advanceTravel(next,target,step,speed,response);
  remaining-=step;
 }
 return next;
}

/** Manual intent has no lifetime after release, regardless of an old target. */
export function advanceManualTravel(state,target,deltaSeconds,speed=1,active=false){
 return active?advanceTravel(state,target,deltaSeconds,speed,12):{distance:state.distance,velocity:0};
}

/** Limit pending wheel/touch travel; changing direction cancels the old queue. */
export function scrollIntent(current,target,deltaPixels){
  const safeCurrent = Number.isFinite(current)?current:0, safeTarget=Number.isFinite(target)?target:0;
  const safeDelta = Number.isFinite(deltaPixels)? clamp(deltaPixels,-240,240)*1.2/TRAVEL.pixelsPerMeter : 0;
  const base=(safeTarget-safeCurrent)*safeDelta<0?safeCurrent:safeTarget;
  return clamp(base+safeDelta,safeCurrent-TRAVEL.maxPending,safeCurrent+TRAVEL.maxPending);
}
