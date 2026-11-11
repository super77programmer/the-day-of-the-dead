/** Free-walking feel: eased starts and stops, with Shift to hurry. Units are fractions of normal walking speed. */
export const WALK={response:11,run:1.8,maxStep:.1};
export function createGait(){return {forward:0,strafe:0};}
/**
 * Moves the current stride toward the requested input. Diagonal input is normalised so
 * walking forward-and-sideways is no faster than walking straight.
 */
export function easeWalk(gait,forward,strafe,dt,running=false){
 const length=Math.hypot(forward,strafe),scale=(length>1?1/length:1)*(running?WALK.run:1);
 const blend=1-Math.exp(-Math.max(0,dt)*WALK.response);
 gait.forward+=(forward*scale-gait.forward)*blend;gait.strafe+=(strafe*scale-gait.strafe)*blend;
 // Settle exactly at rest so an idle view can stop redrawing.
 if(!forward&&Math.abs(gait.forward)<.02)gait.forward=0;
 if(!strafe&&Math.abs(gait.strafe)<.02)gait.strafe=0;
 return gait;
}
/** Splits a long step so a hurried or low-frame-rate move cannot pass through a thin wall. */
export function walkSubsteps(distance){return Math.max(1,Math.ceil(distance/WALK.maxStep));}
