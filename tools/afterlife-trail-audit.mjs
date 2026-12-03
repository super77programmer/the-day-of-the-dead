#!/usr/bin/env node
// Audit the baked marigold branches on Calle de los Espíritus against the world as it really draws.
//
//   node tools/afterlife-trail-audit.mjs [--extra 0.22] [--cell 0.1]
//
// Two independent questions, both answered from a freshly built scene rather than from the plan:
//   1. would the app stop a visitor here?  — `districtBlocked`, which already carries the 0.28 m margin,
//      optionally widened by `--extra` to prove the petals are not merely legal but comfortably clear;
//   2. is anything actually drawn here?    — every triangle the renderer emits inside the petal band
//      82.025..82.085, rasterised at `--cell` metres, plus enclosed interiors a visitor could not reach.
// The centreline walk reports the tightest point of each branch, so a route that squeezes between the
// florist and the cantina's back wall says so in metres instead of looking fine on a screenshot.
//
// Exits non-zero on any blocked petal or any branch that dips below the plan's own clearance floor,
// so it can gate a commit as well as explain one. tests/afterlife-wayfinding.test.mjs asserts the same
// properties; this tool prints the numbers behind them.
import {avenueOccupancy,makeClearance,PETAL_BAND,buildAfterlifeDistricts} from '../tests/helpers/afterlife-occupancy.mjs';
import {afterlifeDistricts,districtSolids,districtBlocked} from '../src/world/afterlife-layout.mjs';
import {doorTrailRoutes,doorTrailPetals,doorTrailPlan} from '../src/world/afterlife-trail-routes.mjs';

const flag=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>=0?Number(process.argv[i+1]):fallback;};
const EXTRA=flag('extra',0),CELL=flag('cell',0.1);
const FLOOR=doorTrailPlan.parameters.minClearance;
/** `districtBlocked` widened by EXTRA metres on every face. */
const blocked=(x,z)=>districtSolids.some(r=>x>r[0]-.28-EXTRA&&x<r[1]+.28+EXTRA&&z>r[2]-.28-EXTRA&&z<r[3]+.28+EXTRA);
const round=(v,d=2)=>Math.round(v*10**d)/10**d;

const {root}=await buildAfterlifeDistricts();
const field=await avenueOccupancy({cell:CELL,root});
const clearance=makeClearance(field);
const occupiedCells=field.occupied.reduce((n,v)=>n+v,0);
console.log(`occupancy: ${field.cols}x${field.rows} cells at ${CELL} m, ${field.triangles} triangles tested, `
 +`${field.bandTriangles} inside the petal band ${PETAL_BAND.join('..')}, ${occupiedCells} occupied `
 +`(${(100*occupiedCells/field.occupied.length).toFixed(1)}%, ${field.filled} of them enclosed interiors)`);
if(EXTRA)console.log(`extra clearance beyond the 0.28 m visitor margin: ${EXTRA} m`);

const rows=[];let blockedPetals=0,drawnPetalHits=0,worstOverall=Infinity;
for(const route of doorTrailRoutes){
 // Routes are keyed by *door*, not by district: several districts have more than
 // one opening and the ids do not always match. Fall back to the route's own
 // endpoint so the audit reports every branch instead of crashing on the first
 // one whose id is not also a district id.
 const district=afterlifeDistricts.find(d=>d.id===route.id);
 const door=[district?district.x:route.path[0][0],district?round(district.z+4.35):route.path[0][1]];
 const hits=route.petals.filter(([x,z])=>blocked(x,z));
 const drawn=route.petals.filter(([x,z])=>field.isOccupied(x,z));
 blockedPetals+=hits.length;drawnPetalHits+=drawn.length;
 let worst=Infinity,worstAt=null,samples=0;
 for(let i=1;i<route.path.length;i++){
  const [ax,az]=route.path[i-1],[bx,bz]=route.path[i],length=Math.hypot(bx-ax,bz-az),steps=Math.max(1,Math.ceil(length/0.05));
  for(let s=0;s<=steps;s++){
   const x=ax+(bx-ax)*s/steps,z=az+(bz-az)*s/steps;samples++;
   if(districtBlocked(x,z))throw new Error(`${route.id}: centreline crosses a solid at (${round(x)},${round(z)})`);
   const room=clearance(x,z);if(room<worst){worst=room;worstAt=[round(x),round(z)];}
  }
 }
 worstOverall=Math.min(worstOverall,worst);
 const petalClearance=Math.min(...route.petals.map(([x,z])=>clearance(x,z)));
 rows.push({id:route.id,legs:route.path.length-1,
  door:`${round(door[0])},${round(door[1])}`,joins:`${route.path.at(-1)[0]},${route.path.at(-1)[1]}`,
  samples,centreClr:round(worst,3),tightestAt:worstAt.join(','),petalClr:round(petalClearance,3),
  blocked:hits.length,drawn:drawn.length});
 if(hits.length)console.error(`${route.id}: blocked petals ${hits.slice(0,6).map(p=>`(${p.join(',')})`).join(' ')}${hits.length>6?` +${hits.length-6} more`:''}`);
}
console.table(rows);
console.log(`petals: ${doorTrailPetals.length} baked, ${blockedPetals} blocked${EXTRA?` at +${EXTRA} m`:''}, ${drawnPetalHits} inside drawn geometry`);
console.log(`tightest centreline clearance on the street: ${round(worstOverall,3)} m beyond the 0.28 m visitor margin (plan floor ${FLOOR} m)`);
for(const route of doorTrailRoutes)console.log(`${route.id}: ${route.path.map(p=>`(${p.join(',')})`).join(' -> ')}`);
// `--extra` widens the margin past the rule the app actually enforces, so it reports headroom rather
// than gating: only a hit at the real margin, drawn geometry, or a centreline below the floor fails.
const realHits=EXTRA?doorTrailPetals.filter(([x,z])=>districtBlocked(x,z)).length:blockedPetals;
if(realHits||drawnPetalHits||worstOverall<FLOOR-1e-9){
 console.error(`AUDIT FAILED — ${realHits} petals inside the visitor margin, ${drawnPetalHits} inside drawn geometry. Rerun \`node tools/afterlife-trail-plan.mjs\`.`);
 process.exitCode=1;
}else{
 console.log('AUDIT PASS');
 if(EXTRA)console.log(`(informational: ${blockedPetals} petals fall within ${EXTRA} m of a solid face — headroom, not a collision)`);
}
