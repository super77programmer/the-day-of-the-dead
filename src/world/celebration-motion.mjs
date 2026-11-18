import {PROCESSION_LENGTH,processionAtProgress,processionProgressAtWaypoint} from './afterlife-procession.mjs';
import {MEMORIAL} from './memorial-location.mjs';
import {SCORE_REVEAL_SECONDS} from './opera-score.mjs';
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
/** Shared parametric curve from high-sky Calavera Portal (57.2, 38.0, -28) up to Arrival Terrace Gate (58, 83.4, -96). */
export const UNDERWORLD_Y=82;
export const UNDERWORLD_EYE_Y=83.75;
export function underworldBridgePoint(u){
  const clamped=clamp(u,0,1);
  return {
    x:57.2+clamped*.8+Math.sin(clamped*Math.PI)*.9,
    y:38.0+smooth(clamp((clamped-.10)/.90,0,1))*45.4,
    z:-28-clamped*68,
  };
}
/** Extended 28-second ascent: 0..9.5s rises high above town into the Sky Portal (y=38), then crosses the Marigold Sky-Bridge to Arrival Terrace (y=82). */
export function underworldFinaleFrame(seconds){
  const s=clamp(seconds,0,28);
  const takeoff=smooth(clamp(s/9.5,0,1));
  const rawBridge=clamp((s-9.5)/10.5,0,1);
  const bridgeU=smooth(rawBridge);
  const arrive=smooth(clamp((s-20.0)/3.0,0,1));
  const receive=smooth(clamp((s-19.2)/3.8,0,1));
  const orbit=smooth(clamp((s-22.2)/5.8,0,1));
  let lx,ly,lz;
  if(s<=9.5){
    lx=MEMORIAL.launch[0]+takeoff*1.2;
    ly=MEMORIAL.launch[1]+takeoff*36.35;
    lz=MEMORIAL.launch[2]-takeoff*23;
  }else{
    const pt=underworldBridgePoint(bridgeU);
    lx=pt.x;
    ly=pt.y-arrive*.08;
    lz=pt.z-arrive*6.4;
  }
  const follow=smooth(clamp(s/4.8,0,1));
  const portalPulse=smooth(clamp((s-6.5)/3.0,0,1))*(1-smooth(clamp((s-11.2)/2.5,0,1)));
  const worldReveal=smooth(clamp((s-6.8)/11.2,0,1));
  const horizonReveal=smooth(clamp((s-10.0)/8.0,0,1));
  const portalAim=smooth(clamp((s-.6)/3.0,0,1))*(1-smooth(clamp((s-8.5)/2.5,0,1)));
  const camLagX=-.35*follow*(1-orbit)+orbit*2.1;
  const camLagY=.15*follow+bridgeU*1.2+orbit*1.6;
  const camLagZ=5.0*follow+bridgeU*2.8+orbit*4.1;
  const crossLookX=58-portalAim*1.0;
  const crossLookY=ly+.55+bridgeU*1.1+portalAim*Math.min(3.8,Math.max(0,37.8-ly)*.12);
  const crossLookZ=lz-11-bridgeU*15;
  let lookX=crossLookX*(1-orbit)+58*orbit;
  let lookY=crossLookY*(1-orbit)+(UNDERWORLD_Y+2.55)*orbit;
  let lookZ=crossLookZ*(1-orbit)+(-108.0)*orbit;
  let cameraY=ly+camLagY;
  // Follow the deck underneath the camera rather than the lantern farther uphill.
  // Sharing the lantern's height while trailing behind made the camera cross gate crowns.
  const bridgeView=smooth(clamp((s-9.5)/1.5,0,1))*(1-arrive);
  const cameraU=clamp((-28-(lz+camLagZ))/68,0,1);
  cameraY-=Math.max(0,cameraY-(underworldBridgePoint(cameraU).y+.35))*bridgeView;
  // Keep the view just ahead of the lantern and above the rising deck, instead of
  // aiming horizontally through bridge planks tens of metres farther uphill.
  const nearLookZ=lz-1,nearLookU=clamp((-28-nearLookZ)/68,0,1);
  lookX+=(lx-lookX)*bridgeView;
  lookY+=(Math.max(ly,underworldBridgePoint(nearLookU).y)+.65-lookY)*bridgeView;
  lookZ+=(nearLookZ-lookZ)*bridgeView;
  return {
    seconds:s,
    lantern:[lx,ly,lz],
    camera:[lx+camLagX,cameraY,lz+camLagZ],
    look:[lookX,lookY,lookZ],
    follow,
    crossing:bridgeU,
    portalPulse,
    receive,
    orbit,
    worldReveal,
    horizonReveal,
    thanks:clamp((s-22.8)/3,0,1),
    done:s>=28,
  };
}

/**
 * Continuous path for the remembered loved one carrying the visitor's lantern: from the Arrival
 * Terrace (58, 82.06, -103.2), east through the entrance arch, along the Paseo de las Campanas to
 * the bell tower end of the cross street, back across the terrace, down the marigold promenade and
 * into the Gran Teatro, ending in the reserved seat (56.2, 82.06, -119.4) beside the visitor.
 *
 * The route itself lives in afterlife-procession.mjs as an explicit waypoint list, so the shape is
 * reviewable and the arc lengths, leg boundaries and pace are derived from it rather than restated
 * here. This used to be a closed-form 16.2 m straight line down x=58 that passed nothing.
 *
 * `arrived` is derived from remaining distance rather than a hand-picked progress fraction, so it
 * still means "she is at the seat" however long the route is.
 */
/** Remaining distance at which she counts as seated; 0.35 m is inside the reserved chair's own footprint. */
const ARRIVE_DISTANCE=.35;
export function underworldRecipientWalk(progress){
  const p=clamp(progress,0,1);
  const at=processionAtProgress(p);
  return {x:at.x,y:UNDERWORLD_Y+.06,z:at.z,yaw:at.yaw,stage:at.leg.stage,place:at.leg.name,
    arrived:PROCESSION_LENGTH-at.distance<=ARRIVE_DISTANCE};
}

/**
 * Extended 46-second escort: 0..28s climbs high into Sky Portal & crosses Sky-Bridge to Arrival Terrace;
 * 28..46s tracks the remembered loved one carrying the glowing lantern straight into Plaza de los Ancestros Concert.
 */
export function underworldEscortFrame(seconds){
  const s=clamp(seconds,0,46);
  if(s<=28){
    return {...underworldFinaleFrame(s),escort:0,stage:'crossing',done:false};
  }
  const t=smooth(clamp((s-28)/18,0,1));
  const walk=underworldRecipientWalk(t);
  const startFrame=underworldFinaleFrame(28);
  const handOff=smooth(clamp(t/.18,0,1));
  // The camera rides behind her along her own heading instead of a fixed compass offset, because the
  // procession now walks east, west and south rather than only south. `forward` is her heading and
  // `right` is 90 degrees clockwise from it; at yaw=PI (heading south, as the old straight walk always
  // did) these reduce to exactly the offsets this function used to hardcode, so the arrival shot at
  // t=1 is unchanged. The lantern rides just ahead of her and to her left, as before.
  const fx=Math.sin(walk.yaw),fz=Math.cos(walk.yaw),rx=Math.cos(walk.yaw),rz=-Math.sin(walk.yaw);
  const lx=walk.x+fx*.35-rx*.18,ly=UNDERWORLD_Y+1.35+Math.sin(t*Math.PI*6)*.04,lz=walk.z+fz*.35-rz*.18;
  // Settle into the reserved seat once she reaches the promenade, not at a fixed 72% of the walk.
  const sweepStart=processionProgressAtWaypoint(17);
  const endSweep=smooth(clamp((t-sweepStart)/(1-sweepStart),0,1));
  const back=4.8*(1-endSweep)+4.4*endSweep,side=2.3*(1-endSweep)+3.2*endSweep;
  const targetCamX=walk.x-fx*back+rx*side;
  const targetCamY=UNDERWORLD_EYE_Y+.45*endSweep;
  const targetCamZ=walk.z-fz*back+rz*side;
  const targetLookX=(walk.x+fx*2.5)*(1-endSweep)+57.6*endSweep;
  const targetLookY=UNDERWORLD_Y+1.55+endSweep*.85;
  const targetLookZ=(walk.z+fz*2.5)*(1-endSweep)+(-133.5)*endSweep;
  return {
    seconds:s,
    lantern:[lx,ly,lz],
    camera:[
      startFrame.camera[0]+(targetCamX-startFrame.camera[0])*handOff,
      startFrame.camera[1]+(targetCamY-startFrame.camera[1])*handOff,
      startFrame.camera[2]+(targetCamZ-startFrame.camera[2])*handOff,
    ],
    look:[
      startFrame.look[0]+(targetLookX-startFrame.look[0])*handOff,
      startFrame.look[1]+(targetLookY-startFrame.look[1])*handOff,
      startFrame.look[2]+(targetLookZ-startFrame.look[2])*handOff,
    ],
    follow:1,
    crossing:1,
    portalPulse:0,
    receive:1,
    orbit:1,
    worldReveal:1,
    horizonReveal:1,
    escort:t,
    stage:walk.stage,
    thanks:1,
    done:s>=46,
  };
}

/** Arrival ends at the welcome terrace; the concert is a later guided stop. */
export function underworldArrivalFrame(seconds){
 const s=clamp(seconds,0,32),base=underworldFinaleFrame(Math.min(s,28)),u=smooth(clamp((s-28)/4,0,1));
 const camera=base.camera.map((v,i)=>v+([58,UNDERWORLD_EYE_Y,-99.6][i]-v)*u),look=base.look.map((v,i)=>v+([58,UNDERWORLD_Y+1.4,-103.2][i]-v)*u);
 return {...base,seconds:s,camera,look,escort:0,stage:s>=28?'arrival':'crossing',done:s>=32};
}

/**
 * How far the grand drape is parted `seconds` after the visitor takes their seat.
 *
 * The drape's travel is paced by the opera score (RAISE_BARS bars at OPERA_BPM, so the reveal takes
 * the same 5 s a score-driven raise would), but it is anchored to the visit rather than to the world
 * clock. A score cycle running on world time reaches the fall at an arbitrary moment of the visitor's
 * arrival, so a visitor could sit down to a curtain that was already shutting; anchoring it means
 * every arrival sees the reveal, and returning later still sees the performance.
 *
 * `Infinity` is the reduced-motion value: the drape is held fully open, which is what makes the show
 * visible when nothing is allowed to animate.
 */
export function curtainFor(seconds){
  if(seconds===Infinity)return 1;
  if(!(seconds>0))return 0;
  return smooth(clamp(seconds/SCORE_REVEAL_SECONDS,0,1));
}
