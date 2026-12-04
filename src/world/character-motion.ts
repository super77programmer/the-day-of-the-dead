import type * as T from 'three';

type Legs={legs:T.Object3D[];knees:T.Object3D[]};
/**
 * Legs for one point in a gait or dance step. Positive hip rotation carries the leg back.
 * The knee folds as the leg swings through and is nearly straight again for the heel strike,
 * instead of bending while the foot is planted in front.
 */
export function stepLegs(rig:Legs,phase:number,swing=.3,lift=1){
  for(let i=0;i<2;i++){
    const a=phase+i*Math.PI,s=Math.sin(a),c=Math.cos(a);
    rig.legs[i].rotation.x=(s-.12)*swing;
    rig.knees[i].rotation.x=(.1+1.25*Math.pow(Math.max(0,-c),1.5)*lift)*swing*1.15;
  }
}
/** Knee angle that goes with a hip angle of `swing*sin(phase)`, for code that poses each leg itself. */
export const kneeFlex=(phase:number,swing:number)=>(.1+1.25*Math.pow(Math.max(0,-Math.cos(phase)),1.5))*swing*1.15;
/** Elbow angle for a swinging arm: the forearm folds as the hand comes forward. */
export const elbowSwing=(phase:number,amount=1)=>-.16-Math.max(0,Math.sin(phase))*.55*amount;

type SeatedRig=Legs&{group:T.Object3D;feet:T.Object3D[]};
export function seatResident(rig:SeatedRig,seatTop:number,floor:number,shinPitch=0){
  const scale=rig.group.scale.y;
  rig.group.position.y=seatTop-.75*scale;
  const drop=(seatTop-floor)/scale+.11-.425*Math.cos(shinPitch);
  const pitch=Math.acos(Math.max(-1,Math.min(1,drop/.4)));
  for(let i=0;i<2;i++){
    rig.legs[i].rotation.x=-pitch;
    rig.knees[i].rotation.x=pitch+shinPitch;
    rig.feet[i].rotation.x=-shinPitch;
  }
}

type PianoRig={arms:T.Object3D[];elbows:T.Object3D[];wrists:T.Object3D[]};
export function pianoHands(rig:PianoRig,time:number,wristHeight:number,wristDepth:number){
  const upper=.27,fore=.232;
  for(let i=0;i<2;i++){
    const press=Math.max(0,Math.sin(time*(i?7.4:8.6)+i*2.1))**2;
    const dy=1.25-(wristHeight-.024*press),dz=wristDepth+.013*Math.sin(time*2+i*2.3);
    const reach=Math.max(Math.abs(upper-fore)+.001,Math.min(upper+fore-.001,Math.hypot(dy,dz)));
    const offset=Math.acos((upper*upper+reach*reach-fore*fore)/(2*upper*reach));
    const elbow=Math.acos((reach*reach-upper*upper-fore*fore)/(2*upper*fore));
    const shoulder=offset-Math.atan2(dz,dy);
    rig.arms[i].rotation.set(shoulder,0,0);
    rig.elbows[i].rotation.x=-elbow;
    rig.wrists[i].rotation.x=-1.46-shoulder+elbow;
  }
}
