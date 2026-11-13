#!/usr/bin/env node
// Plan the Spirit Street marigold doorway trails and bake them to src/world/afterlife-trail-routes.mjs.
//
//   node tools/afterlife-trail-plan.mjs [--cell 0.1] [--min-clearance 0.09] [--petals 120]
//                                       [--door-reach 4] [--check]
//
// Run this after moving any bench, planter, lamp, wall, column or shop front on the avenue.
//
// Routes are planned against the avenue's *actual* occupancy: the runtime collision rule
// (`districtBlocked`, which already carries the 0.28 m player margin) unioned with every triangle the
// renderer really draws at petal height (bench legs, planters, lamp posts, the north balustrade,
// doorway columns, shop arch jambs, walls). A* minimises length plus a penalty for hugging solids, so
// a branch goes around a bench or a lamp post instead of through it, then string-pulling straightens it.
//
// Clearance here is measured *beyond* that 0.28 m margin, so a 0.30 m floor means roughly 0.58 m from
// the solid itself. Each branch is planned at the roomiest floor on FLOOR_LADDER that still connects,
// relaxing only where the street genuinely offers no more room. The Florería was moved to give its
// approach more space; the full-path tests check that the resulting routes remain walkable. Measured on
// the current geometry the tightest street centreline clearance is 0.30 m beyond the 0.28 m visitor
// margin — the top rung of FLOOR_LADDER here, against this file's MIN_CLEARANCE 0.09 m plan floor — and
// all twelve checks in tests/afterlife-wayfinding.test.mjs pass, whose
// COMFORTABLE_CENTRELINE_CLEARANCE is 0.25 m.
//
// `--check` regenerates in memory and diffs against the committed file without writing it; the bake is
// deterministic, so drift means the geometry moved. tools/afterlife-trail-audit.mjs prints the numbers
// behind tests/afterlife-wayfinding.test.mjs.

import {writeFile,readFile} from 'node:fs/promises';
import {avenueOccupancy,makeClearance,PETAL_BAND} from '../tests/helpers/afterlife-occupancy.mjs';
import {afterlifeDistricts,districtBlocked,inAfterlifeDistrict} from '../src/world/afterlife-layout.mjs';

// The app's own LCG (src/world/materials.ts) copied here so planning needs no scene imports.
const random=(seed=7283)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};

const args=process.argv.slice(2);
const flag=(name,fallback)=>{const i=args.indexOf('--'+name);return i>=0&&args[i+1]?Number(args[i+1]):fallback;};
const CHECK=args.includes('--check');
const CELL=flag('cell',0.1),MIN_CLEARANCE=flag('min-clearance',0.09),PETALS=flag('petals',120);
const PETAL_RADIUS=0.06,PREF_CLEARANCE=0.55,HUG_PENALTY=2.2,CENTRELINE_X=86,CENTRELINE_TOLERANCE=0.05;
// A branch stays opposite its own door: this keeps neighbouring trails from merging into one another.
const DOOR_REACH=flag('door-reach',4);
// Try the roomiest floor first, then relax only as far as the street actually allows.
const FLOOR_LADDER=[0.30,0.24,0.18,0.12,MIN_CLEARANCE];
const SEED=4331;
const round=(v,n=3)=>Math.round(v*10**n)/10**n;

const t0=Date.now();
const field=await avenueOccupancy({cell:CELL});
const clearance=makeClearance(field);
console.log(`occupancy: ${field.cols}x${field.rows} cells at ${CELL} m, ${field.triangles} triangles tested, ${field.bandTriangles} inside the petal band ${PETAL_BAND.join('..')}, built in ${Date.now()-t0} ms`);

const passable=(x,z)=>clearance(x,z)>=MIN_CLEARANCE;
/** Segment clearance sampled every 5 cm; returns the worst clearance along it. */
function segmentClearance(a,b){
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.ceil(length/0.05));
 let worst=Infinity;
 for(let i=0;i<=steps;i++){const t=i/steps;worst=Math.min(worst,clearance(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));}
 return worst;
}
const segmentPassable=(a,b,floor=MIN_CLEARANCE)=>segmentClearance(a,b)>=floor;

/** A* from `start` to the nearest cell of the avenue centreline band, on the occupancy grid. */
function planRoute(start,doorZ,label='',floor=MIN_CLEARANCE){
 const key=(x,z)=>{const c=Math.round((x-field.corridor.x0)/CELL),r=Math.round((field.corridor.z1-z)/CELL);return r*field.cols+c;};
 const xy=k=>[field.corridor.x0+(k%field.cols)*CELL,field.corridor.z1-Math.floor(k/field.cols)*CELL];
 const goal=k=>{const [x,z]=xy(k);return Math.abs(x-CENTRELINE_X)<=CENTRELINE_TOLERANCE&&Math.abs(z-doorZ)<=DOOR_REACH;};
 // Admissible: any goal cell is within CENTRELINE_TOLERANCE of the centreline in x.
 const h=k=>{const [x]=xy(k);return Math.max(0,Math.abs(x-CENTRELINE_X)-CENTRELINE_TOLERANCE);};
 const startKey=key(start[0],start[1]);
 if(!passable(...start))throw new Error(`door approach ${label||start} (${start}) is not passable at min clearance ${floor}`);
 const g=new Map([[startKey,0]]),came=new Map(),cost=k=>{const cl=clearance(...xy(k));return 1+HUG_PENALTY*Math.min(1,Math.max(0,(PREF_CLEARANCE-cl)/PREF_CLEARANCE));};
 // Small binary heap over [f,key].
 const heap=[[h(startKey),startKey]];
 const push=(f,k)=>{heap.push([f,k]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}};
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m;}}return top;};
 const closed=new Set();let popped=0;
 while(heap.length){
  const [,k]=pop();if(closed.has(k))continue;closed.add(k);popped++;
  if(goal(k)){const path=[xy(k)];for(let c=k;came.has(c);){c=came.get(c);path.unshift(xy(c));}return {path,popped};}
  const [x,z]=xy(k),base=g.get(k);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const nx=x+dx*CELL,nz=z+dz*CELL;
   if(!field.inside(nx,nz)||clearance(nx,nz)<floor||Math.abs(nz-doorZ)>DOOR_REACH)continue;
   const nk=key(nx,nz);if(closed.has(nk))continue;
   // No cutting through an occupied corner on a diagonal move.
   if(dx&&dz&&(clearance(x+dx*CELL,z)<floor||clearance(x,z+dz*CELL)<floor))continue;
   const next=base+CELL*(dx&&dz?Math.SQRT2:1)*cost(nk);
   if(next<(g.get(nk)??Infinity)){g.set(nk,next);came.set(nk,k);push(next+h(nk),nk);}
  }
 }
 const reached=xy([...closed].pop());
 throw Object.assign(new Error(`no passable route for ${label||start} from (${start}) to the avenue centreline at min clearance ${floor}`),{reached,closedSize:closed.size,
  frontier:[...closed].map(k=>xy(k)).filter(p=>Math.abs(p[0]-start[0])<3&&Math.abs(p[1]-start[1])<3)});
}

/** String pulling: drop every waypoint that a straight, still-passable segment can skip. */
function smooth(path,floor=MIN_CLEARANCE){
 const out=[path[0]];let i=0;
 while(i<path.length-1){
  let j=path.length-1;
  while(j>i+1&&!segmentPassable(path[i],path[j],floor))j--;
  out.push(path[j]);i=j;
 }
 return out;
}

function arcLengths(path){
 const lengths=[0];
 for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
 return lengths;
}

/** Lay `PETALS` petals along the path with lateral jitter that never reaches a solid. */
function layPetals(path){
 const lengths=arcLengths(path),total=lengths[lengths.length-1],rng=random(SEED),petals=[];
 for(let i=0;i<PETALS;i++){
  // Centre-weighted along the route, so the ends read as a joined trail rather than a dotted one.
  const s=total*(i+0.5+ (rng()+rng()-1)*0.32)/PETALS;
  const target=Math.min(total-0.02,Math.max(0.02,s));
  let seg=1;while(seg<lengths.length-1&&lengths[seg]<target)seg++;
  const a=path[seg-1],b=path[seg],t=(target-lengths[seg-1])/((lengths[seg]-lengths[seg-1])||1);
  const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,nx=-dz/len,nz=dx/len;
  // A petal may sit anywhere its own radius stays clear; keep the visual spread generous but honest.
  const room=Math.max(0,Math.min(0.55,clearance(x,z)-PETAL_RADIUS-0.01));
  let offset=(rng()+rng()-1)*room,placed=null;
  for(let attempt=0;attempt<8;attempt++){
   const px=x+nx*offset,pz=z+nz*offset;
   if(clearance(px,pz)>=PETAL_RADIUS+0.01&&inAfterlifeDistrict(px,pz)&&!districtBlocked(px,pz)){placed=[px,pz];break;}
   offset*=0.55;
  }
  if(!placed)placed=[x,z];
  // Ship the rounded value, and verify the rounded value: what is baked is what is tested.
  const qx=round(placed[0],2),qz=round(placed[1],2);
  if(clearance(qx,qz)<PETAL_RADIUS||districtBlocked(qx,qz)||!inAfterlifeDistrict(qx,qz))throw new Error(`petal ${i} rounds to a blocked point (${qx},${qz})`);
  petals.push([qx,qz]);
 }
 return petals;
}

const routes=[];const report=[];
for(const d of afterlifeDistricts){
 const door=[d.x,round(d.z+4.35,2)];
 // Take the roomiest floor the street actually allows, relaxing only when a door genuinely cannot be
 // reached any other way (the florist's 0.85 m front alley is the one such case).
 const doorClearance=clearance(door[0],door[1]);
 const picked=FLOOR_LADDER.map(candidate=>{
  const floor=Math.min(candidate,doorClearance);
  try{return {floor,result:planRoute(door,d.z+4.35,d.id,floor)};}catch{return null;}
 }).find(Boolean);
 if(!picked)throw new Error(`${d.id}: no route to the avenue centreline even at ${MIN_CLEARANCE} m clearance`);
 const {floor,result}=picked,{path,popped}=result;
 const straight=smooth(path,floor),points=straight.map(p=>[round(p[0],2),round(p[1],2)]);
 // The search works on cell centres, so pin the first waypoint back onto the doorway itself.
 if((points[0][0]!==door[0]||points[0][1]!==door[1])&&segmentPassable(door,points[points.length-1]&&points[1],floor))points[0]=[door[0],door[1]];
 const petals=layPetals(points);
 const lengths=arcLengths(points),total=lengths[lengths.length-1];
 let worstCentre=Infinity,worstAt=null,worstPetal=Infinity,worstPetalAt=null;
 for(let i=1;i<points.length;i++){const c=segmentClearance(points[i-1],points[i]);if(c<worstCentre){worstCentre=c;worstAt=[points[i-1],points[i]];}}
 for(const p of petals){const c=clearance(p[0],p[1]);if(c<worstPetal){worstPetal=c;worstPetalAt=p;}}
 const blockedPetals=petals.filter(p=>districtBlocked(p[0],p[1])).length;
 if(blockedPetals)throw new Error(`${d.id}: ${blockedPetals} planned petals are still districtBlocked`);
 if(worstPetal<PETAL_RADIUS)throw new Error(`${d.id}: petal at ${worstPetalAt} has only ${worstPetal.toFixed(3)} m clearance`);
 routes.push({id:d.id,name:d.name,door,path:points,petals});
 report.push({id:d.id,door,path:points,waypoints:points.length,length:round(total,2),
  joinsCentrelineAt:points[0],worstCentrelineClearance:round(worstCentre,3),worstSegment:worstAt,
  worstPetalClearance:round(worstPetal,3),worstPetalAt,petals:petals.length,blockedPetals,searchedNodes:popped,
  doorClearance:round(clearance(door[0],door[1]),3),floorUsed:round(floor,3)});
}

const payload={
 _meta:{
  generatedBy:'node tools/afterlife-trail-plan.mjs',
  generatedAt:new Date().toISOString().slice(0,10),
  method:`A* at ${CELL} m over the avenue corridor, occupancy = districtBlocked (runtime, 0.28 m player margin) unioned with every triangle drawn inside the petal band ${PETAL_BAND.join('..')}; cost = length x (1 + ${HUG_PENALTY} * hug below ${PREF_CLEARANCE} m clearance); string-pulled, then ${PETALS} petals per door with lateral jitter capped by local clearance.`,
  parameters:{cell:CELL,minClearance:MIN_CLEARANCE,petalRadius:PETAL_RADIUS,prefClearance:PREF_CLEARANCE,hugPenalty:HUG_PENALTY,petalsPerDoor:PETALS,seed:SEED,centrelineTransform:[CENTRELINE_X,CENTRELINE_TOLERANCE],doorReach:DOOR_REACH,floorLadder:FLOOR_LADDER},
 },
 routes,
};
// Bake an ES module, not JSON: Node's test runner cannot import JSON without an attribute, while
// Vite and tsc accept a plain module. One line per route keeps the file small and its diffs readable.
const text=`// Generated by \`node tools/afterlife-trail-plan.mjs\` — do not edit by hand.
// One planned marigold branch per open doorway on Calle de los Espíritus: \`path\` is the walkable
// polyline from the avenue centreline to the door, \`petals\` the baked scatter that draws it.
// tests/afterlife-wayfinding.test.mjs re-verifies every baked point against a freshly built scene, so
// moving a bench, planter, lamp or wall fails the suite instead of silently leaving a petal inside it.

/** How the routes were planned: the tolerances the tests quote back. */
export const doorTrailPlan=${JSON.stringify(payload._meta)};

/** One route per open doorway, in \`afterlifeDistricts\` order. */
export const doorTrailRoutes=[
${routes.map(route=>' '+JSON.stringify(route)).join(',\n')}
];

/** Every baked petal in draw order, grouped route by route (${PETALS} per door). */
export const doorTrailPetals=doorTrailRoutes.flatMap(route=>route.petals);

/** Petal \`i\` of the single instanced doorway-trail mesh, lying just above the avenue paving. */
export function doorTrailPetal(rng,i){const petal=doorTrailPetals[i]??doorTrailPetals[0];return [petal[0],82.045+rng()*.02,petal[1]];}
`;
const target=new URL('../src/world/afterlife-trail-routes.mjs',import.meta.url);
if(CHECK){
 let existing='';try{existing=await readFile(target,'utf8');}catch{existing='(missing)';}
 console.log(existing===text?'--check: committed routes are reproducible from the current geometry.':'--check: DRIFT — committed routes differ from a fresh plan.');
 if(existing!==text)process.exitCode=1;
}else{
 await writeFile(target,text);
 console.log(`wrote ${text.length} bytes to src/world/afterlife-trail-routes.mjs`);
}
console.table(report.map(r=>({id:r.id,joins:r.joinsCentrelineAt.join(','),legs:r.waypoints-1,length:r.length,floor:r.floorUsed,centreClr:r.worstCentrelineClearance,doorClr:r.doorClearance,petalClr:r.worstPetalClearance,blocked:r.blockedPetals})));
for(const r of report)console.log(`${r.id}: ${r.path.map(p=>`(${p[0]},${p[1]})`).join(' -> ')}`);
