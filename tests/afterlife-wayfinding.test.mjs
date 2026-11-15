import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {buildAfterlifeDistricts,avenueOccupancy,makeClearance,PETAL_BAND} from './helpers/afterlife-occupancy.mjs';
import {afterlifeDistricts,streetBenches,afterlifePlanters,districtSolids,districtBlocked,inAfterlifeDistrict} from '../src/world/afterlife-layout.mjs';
import {doorTrailRoutes,doorTrailPetals,doorTrailPlan} from '../src/world/afterlife-trail-routes.mjs';

const PETALS_PER_DOOR=120;
const PETAL_RADIUS=0.06;
/** A petal must clear the runtime margin and never sit inside drawn stonework, timber or iron. */
const PETAL_CLEARANCE=0.07;
/** The tightest centreline the plan allows at the bottom of its floor ladder. */
const MIN_CENTRELINE_CLEARANCE=0.09;
/** What the street actually achieves now that every front has a real alley: see the passage test. */
const COMFORTABLE_CENTRELINE_CLEARANCE=0.25;
/** runtime.ts caps one walking step at 0.2 m and refuses any move `districtBlocked` rejects. */
const WALK_STEP=0.2;
/** Measured minimums for a doorway a visitor can genuinely walk into. All ten currently exceed them. */
const MIN_APPROACH_DEPTH=1.5,MIN_CROSSING_LANE=0.6,MIN_LANE_CLEARANCE=0.3,MIN_ROW_PITCH=10,MIN_ALLEY=2;

const {root,world}=await buildAfterlifeDistricts();
// x reaches past both portico column lines (72.28 and 99.72) so every front can be measured alike.
const field=await avenueOccupancy({root,corridor:{x0:71.4,x1:100.6,z0:-159.5,z1:-92.6}});
const clearance=makeClearance(field);
const street=root.getObjectByName('Calle de los Espíritus · walkable avenue');
const trailGroup=street.getObjectByName('Marigold trails to open doors');
const trailMesh=trailGroup.children[0];
const matrix=new T.Matrix4(),position=new T.Vector3();
/** The petals the renderer really draws, in draw order, as world points (instance matrices are local). */
function drawnPetals(mesh){
 mesh.updateWorldMatrix(true,false);
 const out=[];
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix).applyMatrix4(mesh.matrixWorld);
  out.push([position.x,position.y,position.z]);
 }
 return out;
}
const branchPetals=drawnPetals(trailMesh);
const avenueCarpets=street.children.filter(o=>o.isInstancedMesh&&o.name==='Marigold petal carpet');
const doorwayPetals=afterlifeDistricts.flatMap(d=>{
 const group=root.getObjectByName(d.name+' · open interior'),out=[];
 group.traverse(o=>{if(o.isInstancedMesh&&o.name==='Marigold petal carpet')out.push(...drawnPetals(o));});
 return out.map(p=>({id:d.id,p}));
});
const distanceToPath=(point,path)=>{
 let best=Infinity;
 for(let i=1;i<path.length;i++){
  const [ax,az]=path[i-1],[bx,bz]=path[i],dx=bx-ax,dz=bz-az,lengthSquared=dx*dx+dz*dz;
  const t=lengthSquared?Math.max(0,Math.min(1,((point[0]-ax)*dx+(point[1]-az)*dz)/lengthSquared)):0;
  best=Math.min(best,Math.hypot(point[0]-(ax+dx*t),point[1]-(az+dz*t)));
 }
 return best;
};
/** Which named piece of street furniture a point sits inside, for a readable failure. */
function namedSolidAt(x,z){
 const bench=streetBenches.findIndex(([bx,bz])=>Math.abs(x-bx)<2&&Math.abs(z-bz)<2);
 if(bench>=0&&districtSolids.slice(bench,bench+1).some(r=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3]))return `bench ${bench} at ${streetBenches[bench]}`;
 const planter=afterlifePlanters.findIndex(([px,pz])=>Math.abs(x-px)<.8&&Math.abs(z-pz)<.8);
 if(planter>=0)return `planter ${planter} at ${afterlifePlanters[planter]}`;
 const room=afterlifeDistricts.findIndex(d=>Math.abs(x-d.x)<5&&Math.abs(z-d.z)<5.5);
 if(room>=0)return `${afterlifeDistricts[room].id} wall, counter or shelf`;
 return 'an avenue solid';
}

test('doorway trails stay one instanced draw, keep the recorded petal budget and cast no shadows',()=>{
 assert.equal(trailGroup.children.length,1,'the branches remain a single instanced mesh');
 assert.ok(trailMesh.isInstancedMesh);
 assert.equal(trailMesh.name,'Marigold petal carpet');
 assert.equal(trailMesh.count,PETALS_PER_DOOR*afterlifeDistricts.length,'petal budget is unchanged, so the recorded Dead Arrival triangle counts still hold');
 assert.equal(doorTrailPetals.length,trailMesh.count);
 assert.equal(trailMesh.castShadow,false);assert.equal(trailMesh.receiveShadow,false);
 assert.equal(avenueCarpets.length,2);
 for(const carpet of avenueCarpets){
  let farthest=Infinity;
  for(const [,y,z] of drawnPetals(carpet)){farthest=Math.min(farthest,z);assert.ok(y>82.02&&y<82.08);}
  assert.ok(farthest<-155,`the centreline carpet still reaches the far doors (z=${farthest.toFixed(2)})`);
 }
});

test('no generated petal anywhere on Spirit Street is a point the app blocks for a walking visitor',()=>{
 const offenders=[];
 const check=(list,where)=>{for(const entry of list){const [x,,z]=entry.p??entry;if(districtBlocked(x,z))offenders.push(`${where} (${x.toFixed(2)},${z.toFixed(2)}) inside ${namedSolidAt(x,z)}`);}};
 check(branchPetals.map(p=>({p})),'doorway trail');
 check(avenueCarpets.flatMap(c=>drawnPetals(c)).map(p=>({p})),'avenue carpet');
 check(doorwayPetals,'doorway carpet');
 assert.deepEqual(offenders.slice(0,12),[],`${offenders.length} petals sit where districtBlocked stops a visitor`);
});

test('no generated petal lies inside geometry the renderer actually draws at petal height',()=>{
 const offenders=[];
 for(const [x,y,z] of branchPetals){
  assert.ok(y>PETAL_BAND[0]&&y<PETAL_BAND[1]+0.02,'petals lie on the paving, not in the band the rasteriser scans');
  if(field.isOccupied(x,z))offenders.push(`(${x.toFixed(2)},${z.toFixed(2)})`);
  else assert.ok(clearance(x,z)>=PETAL_RADIUS,`petal at (${x.toFixed(2)},${z.toFixed(2)}) has only ${clearance(x,z).toFixed(3)} m of room`);
 }
 assert.deepEqual(offenders.slice(0,12),[],`${offenders.length} branch petals are inside drawn solids`);
 for(const {id,p} of doorwayPetals){
  const [x,,z]=p;
  assert.ok(!field.isOccupied(x,z)||clearance(x,z)>0,`${id} doorway petal at (${x.toFixed(2)},${z.toFixed(2)}) is inside drawn solids`);
 }
});

test('every branch is a continuous walkable route, not just two reachable endpoints',()=>{
 assert.equal(doorTrailRoutes.length,afterlifeDistricts.length);
 for(const route of doorTrailRoutes){
  const district=afterlifeDistricts.find(d=>d.id===route.id),context=`${route.id} route ${JSON.stringify(route.path)}`;
  assert.ok(route.path.length>=2,context);
  assert.deepEqual(route.path[0],district?[district.x,Math.round((district.z+4.35)*100)/100]:route.path[0],`${route.id} starts at its own open front`);
  assert.ok(Math.abs(route.path[route.path.length-1][0]-86)<=0.05,`${route.id} joins the avenue centreline carpet`);
  // Sample the whole polyline at 5 cm: the visitor follows a line, not a pair of points.
  let worst=Infinity,worstAt=null,steps=0;
  for(let i=1;i<route.path.length;i++){
   const [ax,az]=route.path[i-1],[bx,bz]=route.path[i],length=Math.hypot(bx-ax,bz-az);
   assert.ok(length<25,`${route.id} leg ${i} is ${length.toFixed(2)} m long`);
   const samples=Math.max(1,Math.ceil(length/0.05));
   for(let s=0;s<=samples;s++){
    const x=ax+(bx-ax)*s/samples,z=az+(bz-az)*s/samples;steps++;
    assert.equal(inAfterlifeDistrict(x,z),true,`${route.id} leaves the walkable district at (${x.toFixed(2)},${z.toFixed(2)})`);
    assert.equal(districtBlocked(x,z),false,`${route.id} crosses a solid at (${x.toFixed(2)},${z.toFixed(2)}) — ${namedSolidAt(x,z)}`);
    const room=clearance(x,z);
    if(room<worst){worst=room;worstAt=[x,z];}
   }
  }
  assert.ok(worst>=MIN_CENTRELINE_CLEARANCE,`${route.id} narrows to ${worst.toFixed(3)} m at (${worstAt.map(v=>v.toFixed(2))}), under the ${MIN_CENTRELINE_CLEARANCE} m floor`);
  assert.ok(steps>100,`${route.id} was sampled along its whole length`);
  // Branches stay opposite their own door so two trails never merge into one another.
  for(const [,z] of route.path)assert.ok(Math.abs(z-(district.z+4.35))<=doorTrailPlan.parameters.doorReach+1e-9,`${route.id} wanders to z=${z}, away from its own doorway`);
  // A branch may only enter its own interior, and only as far as the threshold.
  for(const d of afterlifeDistricts)for(const [x,z] of route.path){
   const inside=x>d.x-4&&x<d.x+4&&z>d.z-3.8&&z<d.z+4;
   if(inside)assert.equal(d.id,route.id,`${route.id} routes through the ${d.id} interior`);
  }
 }
});

test('a visitor walking each branch with the runtime movement rule arrives at the door without one refused step',()=>{
 for(const route of doorTrailRoutes){
  const path=[...route.path].reverse(); // walk it as a visitor does: centreline first, doorway last
  const planned=route.path.reduce((sum,p,i,arr)=>i?sum+Math.hypot(p[0]-arr[i-1][0],p[1]-arr[i-1][1]):0,0);
  let [x,z]=path[0],target=1,steps=0,refused=0,walked=0;
  while(target<path.length&&steps<4000){
   const [tx,tz]=path[target],dx=tx-x,dz=tz-z,distance=Math.hypot(dx,dz);
   if(distance<1e-9){target++;continue;}
   const scale=Math.min(WALK_STEP,distance)/distance,nx=x+dx*scale,nz=z+dz*scale;
   // runtime.ts: a move the district blocks is simply not applied, so the visitor stops dead.
   if(inAfterlifeDistrict(nx,nz)&&!districtBlocked(nx,nz)){walked+=Math.hypot(nx-x,nz-z);x=nx;z=nz;}else refused++;
   steps++;
  }
  const door=path[path.length-1];
  assert.equal(refused,0,`${route.id}: the runtime refused ${refused} of ${steps} steps, so the trail leads somewhere a visitor cannot walk`);
  assert.ok(target>=path.length,`${route.id}: the walk stalled at (${x.toFixed(2)},${z.toFixed(2)}) after ${steps} steps`);
  assert.ok(Math.hypot(x-door[0],z-door[1])<0.25,`${route.id}: the walk ended ${Math.hypot(x-door[0],z-door[1]).toFixed(2)} m short of the doorway`);
  // The petals must trace the route, not lead the visitor on a longer detour than the plan.
  assert.ok(walked<planned+WALK_STEP,`${route.id}: following the trail walks ${walked.toFixed(2)} m for a ${planned.toFixed(2)} m route`);
 }
});

test('the visible petals are the walkable route: nothing stray, no gap a visitor could lose the trail in',()=>{
 for(let j=0;j<doorTrailRoutes.length;j++){
  const route=doorTrailRoutes[j],mine=branchPetals.slice(j*PETALS_PER_DOOR,(j+1)*PETALS_PER_DOOR);
  assert.equal(mine.length,PETALS_PER_DOOR);
  for(const [x,,z] of mine)assert.ok(distanceToPath([x,z],route.path)<0.75,`${route.id}: a petal at (${x.toFixed(2)},${z.toFixed(2)}) is not on its own route`);
  // Walk the route and confirm a petal is always in view, so nobody loses the trail between legs.
  let walked=0,gap=0,worstGap=0;
  for(let i=1;i<route.path.length;i++){
   const [ax,az]=route.path[i-1],[bx,bz]=route.path[i],length=Math.hypot(bx-ax,bz-az),samples=Math.ceil(length/0.25);
   for(let s=0;s<=samples;s++){
    const point=[ax+(bx-ax)*s/samples,az+(bz-az)*s/samples];
    const near=mine.some(([x,,z])=>Math.hypot(x-point[0],z-point[1])<0.9);
    walked++;if(!near){gap++;worstGap=Math.max(worstGap,gap);}else gap=0;
   }
  }
  assert.ok(worstGap<=6,`${route.id}: ${worstGap} consecutive 0.25 m samples have no petal within 0.9 m`);
  assert.ok(mine.length===new Set(mine.map(([x,,z])=>`${x},${z}`)).size,`${route.id} repeats a petal position`);
 }
});

test('the reported bench crossing is gone: no branch runs through a bench, planter or lamp line',()=>{
 const workshop=doorTrailRoutes.find(r=>r.id==='workshop');
 assert.ok(workshop,'the mask workshop keeps a branch');
 // PR #6 ran the workshop centreline straight along z=-137.65, across the bench at x=90.05..91.35.
 const benchRects=streetBenches.map(([x,z])=>[x-.42,x+.42,z-1.75,z+1.75]);
 const insideBench=(x,z)=>benchRects.some(r=>x>r[0]-.28&&x<r[1]+.28&&z>r[2]-.28&&z<r[3]+.28);
 for(const route of doorTrailRoutes){
  const points=[...route.path,...route.petals];
  for(const [x,z] of points)assert.equal(insideBench(x,z),false,`${route.id} still crosses a bench collision area at (${x.toFixed(2)},${z.toFixed(2)})`);
 }
 assert.ok(workshop.path.every(([,z],i)=>i===0||z>-136.5||z<-138.5),
  `the workshop branch must leave the bench line before crossing: ${JSON.stringify(workshop.path)}`);
 const crossing=workshop.path.filter(([x])=>x>89.5&&x<92.5).map(([,z])=>z);
 assert.ok(crossing.length&&crossing.every(z=>z>-135.3&&z<-133.4),
  `the workshop crosses the street in the gap north of the bench and its lamp, got z=${crossing}`);
 // Planters are runtime solids too, so the petal check above already covers them; keep the count honest.
 assert.equal(afterlifePlanters.length,12);
});

test('the baked plan records the tolerances it was generated with, and no branch is left squeezing',()=>{
 assert.equal(doorTrailPlan.parameters.cell,0.1);
 assert.equal(doorTrailPlan.parameters.petalRadius,PETAL_RADIUS);
 assert.equal(doorTrailPlan.parameters.minClearance,MIN_CENTRELINE_CLEARANCE);
 assert.equal(doorTrailPlan.parameters.petalsPerDoor,PETALS_PER_DOOR);
 assert.match(doorTrailPlan.method,/districtBlocked/);
 assert.match(doorTrailPlan.method,/petal band/);
 const tight=doorTrailRoutes.map(route=>[route.id,worstCentrelineClearance(route)]).filter(([,w])=>w<COMFORTABLE_CENTRELINE_CLEARANCE);
 assert.deepEqual(tight,[],
  `every branch should clear ${COMFORTABLE_CENTRELINE_CLEARANCE} m beyond the visitor margin, tight: ${JSON.stringify(tight)}`);
});

/** Tightest clearance along a baked polyline, sampled at 5 cm. */
function worstCentrelineClearance(route){
 let worst=Infinity;
 for(let i=1;i<route.path.length;i++){
  const [ax,az]=route.path[i-1],[bx,bz]=route.path[i],samples=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/0.05));
  for(let s=0;s<=samples;s++)worst=Math.min(worst,clearance(ax+(bx-ax)*s/samples,az+(bz-az)*s/samples));
 }
 return worst;
}
/** Length of the contiguous free run (runtime rule and drawn geometry) north of `z0` at `x`. */
function runNorth(x,z0,free){let z=z0;while(z<z0+6&&free(x,z))z+=0.05;return Math.round((z-z0)*100)/100;}
/** Widest contiguous free run inside the 4 m in front of a door, and its best clearance. */
function widestRun(x,z0,free){
 let best=0,run=0,at=z0,bestClearance=0;
 for(let z=z0;z<z0+4;z+=0.05){
  if(free(x,z)){run+=0.05;if(run>best){best=run;at=z-run/2;}bestClearance=Math.max(bestClearance,clearance(x,z));}
  else run=0;
 }
 return {best:Math.round(best*100)/100,at,bestClearance};
}
const freeEverywhere=(x,z)=>!districtBlocked(x,z)&&!field.isOccupied(x,z);

test('every doorway has a convincingly walkable approach, not a slot between two walls',()=>{
 const rows=[];
 for(const d of afterlifeDistricts){
  const front=d.z+4;
  // Depth a visitor can stand in straight ahead of the door, clear of both the collision rule and
  // anything actually drawn at petal height.
  const approach=runNorth(d.x,front,freeEverywhere);
  // The trail reaches every door from the avenue centreline at x=86, so it crosses the avenue-facing
  // portico column: that lane has to be wide enough to walk through, not just to squeeze a petal down.
  const colX=d.x<86?d.x+3.72:d.x-3.72;
  const lane=widestRun(colX,front,freeEverywhere);
  rows.push({id:d.id,front,approach,colX,lane:lane.best,laneClearance:Math.round(lane.bestClearance*1000)/1000});
  assert.ok(approach>=MIN_APPROACH_DEPTH,
   `${d.id}: only ${approach} m of walkable depth in front of the door at z=${front} (need ${MIN_APPROACH_DEPTH} m)`);
  assert.ok(lane.best>=MIN_CROSSING_LANE,
   `${d.id}: the lane past its portico column at x=${colX} is ${lane.best} m wide (need ${MIN_CROSSING_LANE} m)`);
  assert.ok(lane.bestClearance>=MIN_LANE_CLEARANCE,
   `${d.id}: that lane only clears ${lane.bestClearance.toFixed(3)} m beyond the visitor margin (need ${MIN_LANE_CLEARANCE} m)`);
 }
 // The Florería was the defect this test exists for: a 1.0 m pitch left 0.8 m between wall faces and
 // 0.2 m of drawn-free slot, with no lane past its own columns at all. It is pinned at what a 10 m
 // pitch gives. The Cantina used to be its twin; it now fronts the open cross street instead, so it
 // must measure strictly better than an alley front.
 const florist=rows.find(r=>r.id==='flower-shop'),cantina=rows.find(r=>r.id==='cantina');
 assert.deepEqual([florist.approach,florist.lane,florist.laneClearance],[1.55,.65,.4],
  `the florist's 10 m-pitched approach changed: ${JSON.stringify(florist)}`);
 assert.ok(cantina.approach>=5&&cantina.lane>=3,`the cantina should front the open cross street: ${JSON.stringify(cantina)}`);
 console.log(rows.map(r=>`${r.id}: approach ${r.approach} m, lane ${r.lane} m @x=${r.colX}, clearance ${r.laneClearance} m`).join('\n'));
});

test('the shop row keeps an even pitch so a portico can never seal a doorway again',()=>{
 for(const side of [76,96]){
  const row=afterlifeDistricts.filter(d=>d.x===side).sort((a,b)=>b.z-a.z);
  for(let i=1;i<row.length;i++){
   const north=row[i-1],south=row[i],pitch=Math.abs(south.z-north.z),alley=(north.z-4)-(south.z+4);
   assert.ok(pitch>=MIN_ROW_PITCH,
    `${north.id} and ${south.id} are pitched ${pitch} m apart; below ${MIN_ROW_PITCH} m their porticos crowd the alley`);
   assert.ok(alley>=MIN_ALLEY,
    `only ${alley} m of alley between the ${south.id} front and the ${north.id} back (need ${MIN_ALLEY} m)`);
  }
 }
});

test('all ten shops keep the same portico: no doorway is left unfinished to make a route fit',()=>{
 for(const d of afterlifeDistricts){
  for(const side of [-3.72,3.72]){
   const x=d.x+side,z=d.z+4.5;
   // The column base is 0.54 m square and 0.22 m tall, so it reaches the petal band and must rasterise.
   assert.ok(field.isOccupied(x,z),
    `${d.id} is missing its ${side<0?'west':'east'} portico column at (${x},${z}) — a route was bought with architecture`);
  }
 }
});

test('the trails travel with the avenue: one group under the street, culled and disposed with it',()=>{
 assert.equal(trailGroup.parent,street,'the branch group hangs off the avenue so threshold occlusion hides it with the street');
 assert.equal(trailMesh.parent,trailGroup);
 const bounds=new T.Box3();
 for(const [x,y,z] of branchPetals)bounds.expandByPoint(new T.Vector3(x,y,z));
 assert.ok(bounds.min.x>70&&bounds.max.x<103&&bounds.min.z>-160&&bounds.max.z<-92.5,
  `the branches stay inside the avenue room, got x ${bounds.min.x.toFixed(2)}..${bounds.max.x.toFixed(2)}, z ${bounds.min.z.toFixed(2)}..${bounds.max.z.toFixed(2)}`);
 assert.ok(street.children.some(o=>o.isInstancedMesh&&o.name==='Marigold petal carpet'),'the centreline carpet is untouched');
 world.dispose();
 assert.equal(trailGroup.children.length,1);
});
