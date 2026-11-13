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
