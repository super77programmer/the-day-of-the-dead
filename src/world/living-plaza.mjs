/** Santa Cecilia keeps the viewing aisle open and sends the parade around the audience. */
export const plazaStage = { width:8.8, depth:3.4, x:0, z:-47.5, floor:.42 };
export const plazaAudience = [
  {x:-1.45,z:-40.4},{x:1.45,z:-40.4},{x:-2.35,z:-40.91},{x:2.35,z:-40.91},
  {x:-3.02,z:-41.35},{x:3.02,z:-41.35},{x:-1.45,z:-41.55},{x:1.45,z:-41.55},
  {x:-2.35,z:-41.80},{x:2.35,z:-41.80},{x:-1.65,z:-42.5},{x:1.65,z:-42.5},
];
export const plazaDancers = [
  {x:-2.65,z:-46.55},{x:2.65,z:-46.55},{x:-3.65,z:-47.48},{x:3.65,z:-47.48},
];

export function livingParadePose(angle) {
  const rx=5.3, rz=3.2;
  return {x:Math.sin(angle)*rx,z:-41.55+Math.cos(angle)*rz,
    yaw:Math.atan2(Math.cos(angle)*rx,-Math.sin(angle)*rz)};
}

/** Small, non-synchronised warmth changes for shared practical lights, not new lights. */
export function nightLightPulse(time,phase=0) {
  const t=Number.isFinite(time)?time:0,p=Number.isFinite(phase)?phase:0;
  return 1+.018*Math.sin(t*1.7+p)+.012*Math.sin(t*3.9+p*1.7);
}
