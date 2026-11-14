/** Eight-count partnered dance: small planted steps and expressive upper-body phrases.
 * No free-running orbit: each performer stays in their own clear patch of the floor. */
export function theatreDancePose(seconds,phase=0){
 const t=(Number.isFinite(seconds)?seconds:0)*1.65+phase;
 const phrase=(1-Math.cos(t*.25))*.5;
 return {step:t,dx:Math.sin(t*.5)*.18,dz:Math.sin(t)*.10,
  rise:Math.max(0,Math.sin(t))*.014,yaw:Math.sin(t*.25)*.32,
  sway:Math.sin(t)*.035,head:Math.sin(t*.5)*.12,
  leftArm:-.48-phrase*.42,rightArm:.48+phrase*.42,
  elbow:-.48-Math.sin(t*.5)*.18,skirt:Math.sin(t*.5-.35)*.075};
}
