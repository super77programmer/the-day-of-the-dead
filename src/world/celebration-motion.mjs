import {MEMORIAL} from './memorial-location.mjs';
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
/** Shared parametric curve from the Calavera Threshold Portal (56.8, 17.5, -18) up to the Arrival Terrace Gate (58, 149.4, -134). */
export const UNDERWORLD_Y=148;
export const UNDERWORLD_EYE_Y=149.75;
export function underworldBridgePoint(u){
  const clamped=clamp(u,0,1);
  return {
    x:56.8+clamped*1.2+Math.sin(clamped*Math.PI)*.9,
    y:17.5+clamped*131.9,
    z:-18-clamped*116,
  };
}
/** Extended 28-second ascent through a glowing Calavera-marigold portal and inspired path arches to the World of the Dead. */
export function underworldFinaleFrame(seconds){
  const s=clamp(seconds,0,28);
  const takeoff=smooth(clamp(s/6.5,0,1));
  const rawBridge=clamp((s-6.5)/12.5,0,1);
  const bridgeU=.5*rawBridge+.5*smooth(rawBridge);
  const arrive=smooth(clamp((s-19)/3.2,0,1));
  const receive=smooth(clamp((s-18.2)/4,0,1));
  const orbit=smooth(clamp((s-21.5)/6.5,0,1));
  let lx,ly,lz;
  if(s<=6.5){
    lx=MEMORIAL.launch[0]+takeoff*.8;
    ly=MEMORIAL.launch[1]+takeoff*15.85;
    lz=MEMORIAL.launch[2]-takeoff*13;
  }else{
    const pt=underworldBridgePoint(bridgeU);
    lx=pt.x;
    ly=pt.y-arrive*.08;
    lz=pt.z-arrive*6.4;
  }
  const follow=smooth(clamp(s/4.2,0,1));
  const portalPulse=smooth(clamp((s-3.5)/3,0,1))*(1-smooth(clamp((s-8.5)/2.5,0,1)));
  const worldReveal=smooth(clamp((s-.6)/6.8,0,1));
  const horizonReveal=smooth(clamp((s-5.2)/3.8,0,1));
  const portalAim=smooth(clamp((s-.4)/2.8,0,1))*(1-smooth(clamp((s-5.5)/2.5,0,1)));
  const camLagX=-1.15*follow*(1-orbit)+orbit*2.1;
  const camLagY=.4*follow+bridgeU*1.3+orbit*1.6;
  const camLagZ=5.0*follow+bridgeU*2.8+orbit*4.1;
  const crossLookX=58-portalAim*1.2;
  const crossLookY=ly+.65+bridgeU*1.1+portalAim*Math.max(0,17.2-ly)*.38;
  const crossLookZ=lz-11-bridgeU*17;
  const lookX=crossLookX*(1-orbit)+58*orbit;
  const lookY=crossLookY*(1-orbit)+(UNDERWORLD_Y+2.55)*orbit;
  const lookZ=crossLookZ*(1-orbit)+(-147.8)*orbit;
  return {
    seconds:s,
    lantern:[lx,ly,lz],
    camera:[lx+camLagX,ly+camLagY,lz+camLagZ],
    look:[lookX,lookY,lookZ],
    follow,
    crossing:bridgeU,
    portalPulse,
    receive,
    orbit,
    worldReveal,
    horizonReveal,
    thanks:clamp((s-22.5)/3,0,1),
    done:s>=28,
  };
}

/**
 * Continuous path for the remembered loved one carrying the visitor's lantern from the
 * Arrival Terrace (58, 148.06, -141.2) -> through Ofrenda Customs (-153.8) -> into
 * Plaza de los Ancestros beside the Concert Stage guitarist (-174.6).
 */
export function underworldRecipientWalk(progress){
  const p=clamp(progress,0,1);
  // Walks cleanly down the glowing center marigold aisle through Ofrenda Customs, then steps beside the stage guitarist at the Concert Gala.
  const x=58-smooth(clamp((p-.72)/.28,0,1))*1.25;
  const z=-141.2-p*33.6;
  const stage=p<.22?'terrace':p<.5?'customs':p<.88?'promenade':'concert';
  const yaw=Math.PI+smooth(clamp((p-.72)/.28,0,1))*.14;
  return {x,y:UNDERWORLD_Y+.06,z,yaw,stage,arrived:p>=.995};
}

/**
 * Extended 48-second escort: 0..28s crosses the Sky-Bridge to the Arrival Terrace;
 * 28..48s tracks the remembered loved one carrying the glowing lantern through Ofrenda Customs
 * into the Grand Concert Plaza where the guitarist & band perform.
 */
export function underworldEscortFrame(seconds){
  const s=clamp(seconds,0,48);
  if(s<=28){
    return {...underworldFinaleFrame(s),escort:0,stage:'crossing',done:false};
  }
  const t=smooth(clamp((s-28)/20,0,1));
  const walk=underworldRecipientWalk(t);
  const startFrame=underworldFinaleFrame(28);
  const handOff=smooth(clamp(t/.18,0,1));
  const lx=walk.x+.18,ly=UNDERWORLD_Y+1.35+Math.sin(t*Math.PI*6)*.04,lz=walk.z-.35;
  const endSweep=smooth(clamp((t-.72)/.28,0,1));
  const targetCamX=walk.x-2.3*(1-endSweep)-3.2*endSweep;
  const targetCamY=UNDERWORLD_EYE_Y+.45*endSweep;
  const targetCamZ=walk.z+4.8*(1-endSweep)+4.4*endSweep;
  const targetLookX=walk.x*(1-endSweep)+57.6*endSweep;
  const targetLookY=UNDERWORLD_Y+1.55+endSweep*.85;
  const targetLookZ=(walk.z-2.5)*(1-endSweep)+(-179.4)*endSweep;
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
    done:s>=48,
  };
}
