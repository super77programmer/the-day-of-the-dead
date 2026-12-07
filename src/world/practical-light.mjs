// Keep a fixed render-light budget. Fade the old fixture out before changing its
// transform, so pooled light never slides across walls or teleports at full power.
export function createPracticalLightHandoff(light) {
  const target=light.clone();
  let lastTime, lastCamera, pending=false;
  const matches=()=>light.position.distanceToSquared(target.position)<1e-8
    && light.distance===target.distance && light.decay===target.decay && light.color.equals(target.color);
  const assign=()=>{
    light.position.copy(target.position);
    light.color.copy(target.color);
    light.distance=target.distance;
    light.decay=target.decay;
  };
  const move=(from,to,step)=>from+Math.sign(to-from)*Math.min(Math.abs(to-from),step);
  return {target,update(time,camera){
    const dt=time-lastTime;
    const cut=lastTime===undefined || !Number.isFinite(dt) || dt<0 || dt>.35
      || (camera && lastCamera && camera.distanceToSquared(lastCamera)>36);
    lastTime=time;
    if(camera){ if(lastCamera)lastCamera.copy(camera);else lastCamera=camera.clone(); }
    if(cut){assign();light.intensity=target.intensity;pending=false;return;}
    const step=Math.min(.05,dt)*480;
    if(!matches()){
      pending=true;
      light.intensity=move(light.intensity,0,step);
      if(light.intensity===0)assign();
      return;
    }
    if(pending){
      light.intensity=move(light.intensity,target.intensity,step);
      if(light.intensity===target.intensity)pending=false;
    }else light.intensity=target.intensity;
  }};
}
