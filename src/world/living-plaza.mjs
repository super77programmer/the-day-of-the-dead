/** Santa Cecilia keeps the viewing aisle open and sends the parade around the audience. */
export const plazaStage = { width:8.8, depth:3.4, x:0, z:-47.5, floor:.42 };
export const plazaAudience = [
  {x:-1.45,z:-40.4,childScale:.69},{x:1.45,z:-40.4,childScale:.74},{x:-2.35,z:-40.91},{x:2.35,z:-40.91},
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


// Offset seats in time so applause travels through the audience and never reads as synchronized waving.
export function plazaApplausePose(time,seat){
  const cycle=time+(seat*.73), strength=Math.max(0,Math.min(1,(Math.sin(cycle*1.2)-.08)*3));
  const close=(.5+.5*Math.cos(cycle*(13+(seat%3)*.55)))**2;
  return {
    pitch:-.19-.47*strength,
    inward:.10+strength*(.66*close-.10),
    elbow:-.43-.78*strength,
  };
}
