const TAU=Math.PI*2;
const sidewalks={
  west:[-54.85,-53.45,-44,-21],east:[75.8,76.8,-30,-8],
  south:[12,48,-68,-66.6],north:[-32,-18,.1,1.5],
};

/** A conservative horizontal body envelope, including relaxed arms and shoes. */
export const streetBodyClearance=.30;
/** Short, separated errands keep neighbors on the real context footpaths. */
export const streetWalkers=[
  {id:'west-1',corridor:'west',axis:'z',x:-54.34,z:-40.8,reach:2.9,period:24.7,phase:.3,height:1.72,variant:0,sidewalk:sidewalks.west},
  {id:'west-2',corridor:'west',axis:'z',x:-54.34,z:-33.9,reach:2.7,period:23.6,phase:2.4,height:1.64,variant:1,sidewalk:sidewalks.west},
  {id:'west-3',corridor:'west',axis:'z',x:-54.34,z:-26.6,reach:3.3,period:28.0,phase:4.9,height:1.79,variant:2,sidewalk:sidewalks.west},
  {id:'east-1',corridor:'east',axis:'z',x:76.25,z:-26.0,reach:2.8,period:24.4,phase:1.5,height:1.70,variant:3,sidewalk:sidewalks.east},
  {id:'east-2',corridor:'east',axis:'z',x:76.25,z:-18.3,reach:2.8,period:25.4,phase:3.7,height:1.76,variant:4,sidewalk:sidewalks.east},
  {id:'east-3',corridor:'east',axis:'z',x:76.25,z:-10.5,reach:2.0,period:18.8,phase:5.2,height:1.63,variant:5,sidewalk:sidewalks.east},
  {id:'south-1',corridor:'south',axis:'x',x:25.5,z:-67,reach:5.3,period:44.8,phase:2.0,height:1.74,variant:6,sidewalk:sidewalks.south},
  {id:'south-2',corridor:'south',axis:'x',x:40.0,z:-67,reach:5.7,period:47.8,phase:4.1,height:1.80,variant:7,sidewalk:sidewalks.south},
  {id:'north-1',corridor:'north',axis:'x',x:-29.1,z:.8,reach:2.5,period:22.2,phase:1.0,height:1.67,variant:8,sidewalk:sidewalks.north},
  {id:'north-2',corridor:'north',axis:'x',x:-21.5,z:.8,reach:2.6,period:23.9,phase:3.1,height:1.75,variant:9,sidewalk:sidewalks.north},
];

/** @param {(typeof streetWalkers)[number]} walker @param {number} time */
export function sampleStreetWalker(walker,time){
  const t=Number.isFinite(time)?time:0,omega=TAU/walker.period,phase=t*omega+walker.phase;
  const velocity=Math.cos(phase),offset=Math.sin(phase)*walker.reach;
  // Facing changes gradually as the sinusoidal walk slows to a complete stop.
  const turn=.5-.5*Math.tanh(velocity*7)/Math.tanh(7);
  const speed=Math.abs(velocity)*walker.reach*omega;
  return {
    x:walker.x+(walker.axis==='x'?offset:0),z:walker.z+(walker.axis==='z'?offset:0),
    yaw:(walker.axis==='x'?Math.PI/2:0)+Math.PI*turn,
    speed,strength:Math.min(1,speed/.74),gait:t*4.8+walker.phase*3.7,
  };
}

/** @param {number} gait @param {number} strength @param {number} [bob] */
export function streetLegPose(gait,strength,bob=0){
  const amount=Math.max(0,Math.min(1,strength)),lift=Math.max(0,Math.cos(gait))*.065*amount;
  const hipY=.86+bob,ankleY=.075+lift,footZ=Math.sin(gait)*.205*amount;
  const distance=Math.hypot(hipY-ankleY,footZ),angle=Math.atan2(footZ,hipY-ankleY);
  // Fixed-length thigh and shin always bend the knee toward the toes.
  const bend=Math.acos(Math.max(-1,Math.min(1,(.42*.42+distance*distance-.40*.40)/(.84*distance))));
  return {hipY,kneeY:hipY-.42*Math.cos(angle+bend),kneeZ:.42*Math.sin(angle+bend),ankleY,footZ,lift};
}
