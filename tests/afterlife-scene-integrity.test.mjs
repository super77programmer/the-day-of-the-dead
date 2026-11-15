import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {buildAfterlifeDistricts} from './helpers/afterlife-occupancy.mjs';
import {afterlifeDistricts,afterlifePlanters,afterlifeCourtyardPlanters,streetBenches,districtBlocked} from '../src/world/afterlife-layout.mjs';
import {afterlifeWalkable,afterlifeRegion} from './helpers/afterlife-walkable.mjs';

/**
 * Scene integrity for the Afterlife: every drawn node must have a finite transform, and every prop
 * the visitor can walk into must be solid.
 *
 * Both halves exist because of one real defect. The courtyard bougainvillea planters were positioned
 * from `[[0,[x,z]],[1,[x,z]]].entries()`, an extra layer of index that an `as number[]` cast hid from
 * the compiler; `position.set` stored the coordinate pair as NaN, so all fourteen meshes got NaN world
 * matrices and both planters rendered nowhere while still being counted and submitted. `tsc` passed,
 * every existing test passed, and the trail audit passed, because nothing looked at the transforms.
 *
 * Test 1 fails on any non-finite transform anywhere in the realm, which covers that whole class.
 * Test 2 pins the planters to the corners they are authored for. Test 3 keeps the drawn pot and its
 * collider from drifting apart. Test 4 keeps the perimeter walkway the colliders narrowed passable.
 */

const finite=v=>Number.isFinite(v);
const allFinite=matrix=>matrix.elements.every(finite);

test('no node in the Afterlife realm has a non-finite transform, and no mesh has empty world bounds',async()=>{
 const {root}=await buildAfterlifeDistricts();
 const badTransform=[],badBounds=[];
 const box=new T.Box3();let meshes=0,groups=0;
 root.traverse(object=>{
  groups++;
  for(const vector of [object.position,object.scale])
   if(!finite(vector.x)||!finite(vector.y)||!finite(vector.z))
    badTransform.push(`${object.name||object.type} position/scale ${vector.toArray()}`);
  const q=object.quaternion;
  if(!finite(q.x)||!finite(q.y)||!finite(q.z)||!finite(q.w))badTransform.push(`${object.name||object.type} quaternion`);
  if(!allFinite(object.matrix))badTransform.push(`${object.name||object.type} matrix`);
  if(!allFinite(object.matrixWorld))badTransform.push(`${object.name||object.type} matrixWorld`);
  if(!object.isMesh)return;
  meshes++;
  // A mesh can have a finite transform and still be unrenderable if its own vertices went NaN.
  const position=object.geometry?.getAttribute?.('position');
  if(position)for(let i=0;i<position.count;i++)
   if(!finite(position.getX(i))||!finite(position.getY(i))||!finite(position.getZ(i))){
    badBounds.push(`${object.name||object.geometry.type} has NaN vertices`);break;
   }
  box.setFromObject(object);
  if(box.isEmpty()||!finite(box.min.y)||!finite(box.max.y))
   badBounds.push(`${object.name||object.geometry.type} world bounds ${box.min.toArray()}..${box.max.toArray()}`);
 });
 assert.deepEqual(badTransform.slice(0,8),[],
  'a NaN transform makes the node render nowhere while still costing a draw call');
 assert.deepEqual(badBounds.slice(0,8),[],'a mesh with empty or NaN world bounds cannot render');
 assert.ok(groups>400&&meshes>400,`the district scene should be fully built, saw ${groups} nodes / ${meshes} meshes`);
});

test('the courtyard bougainvillea planters stand at the corners they are authored for',async()=>{
 const {root}=await buildAfterlifeDistricts();
 const planters=root.children.filter(o=>/courtyard bougainvillea/i.test(o.name||''));
 assert.equal(planters.length,afterlifeCourtyardPlanters.length,
  'one drawn planter per authored corner');
 planters.forEach((planter,i)=>{
  const [x,z]=afterlifeCourtyardPlanters[i];
  assert.equal(planter.position.x,x,`${planter.name} must stand at its authored x`);
  assert.equal(planter.position.z,z,`${planter.name} must stand at its authored z`);
  assert.equal(planter.position.y,82,`${planter.name} must stand on the avenue floor`);
  // The planter has to be in the street, not at the origin where a NaN used to leave it.
  const box=new T.Box3().setFromObject(planter);
  assert.ok(box.min.x>69&&box.max.x<104&&box.min.z>-161&&box.max.z<-92,
   `${planter.name} bounds ${box.min.toArray()}..${box.max.toArray()} are outside the avenue`);
  assert.ok(box.min.y>=81.99,`${planter.name} sinks below the floor at y=${box.min.y.toFixed(2)}`);
  assert.ok(box.max.y>84,`${planter.name} should carry its blossom canopy above head height`);
 });
});

test('every courtyard planter pot is solid, and the solid matches the drawn pot',async()=>{
 const {root}=await buildAfterlifeDistricts();
 for(const [i,[x,z]]of afterlifeCourtyardPlanters.entries()){
  // The visitor must be stopped by the pot, exactly as the twelve marigold planters already are.
  assert.ok(districtBlocked(x,z),`courtyard planter ${i} at (${x},${z}) is not a collider`);
  // Its canopy is overhead scenery, so 0.9 m clear of the pot — outward along x, and both ways along
  // z — must stay walkable. Inward along x is not tested: the west planter is tucked against the
  // cantina's west wall, which is solid in its own right.
  const outward=x<86?-0.9:0.9;
  for(const [dx,dz] of [[outward,0],[0,0.9],[0,-0.9]])
   assert.equal(districtBlocked(x+dx,z+dz),false,
    `courtyard planter ${i} blocks ground at (${(x+dx).toFixed(2)},${(z+dz).toFixed(2)}), beyond its 0.5 m pot`);
  // The collider must sit where the drawing is, or the visitor is stopped by nothing.
  const planter=root.children.find(o=>o.name===`Afterlife courtyard bougainvillea ${i+1}`);
  assert.ok(planter,`no drawn group named 'Afterlife courtyard bougainvillea ${i+1}'`);
  const box=new T.Box3().setFromObject(planter);
  assert.ok(x>=box.min.x&&x<=box.max.x&&z>=box.min.z&&z<=box.max.z,
   `courtyard planter ${i} collider at (${x},${z}) is outside its drawn bounds `
   +`${box.min.toArray().map(v=>v.toFixed(2))}..${box.max.toArray().map(v=>v.toFixed(2))}`);
 }
 // The existing street furniture keeps its own colliders, so this cannot be satisfied by a blanket.
 for(const [x,z] of afterlifePlanters)assert.ok(districtBlocked(x,z),'marigold planter lost its collider');
 for(const [x,z] of streetBenches)assert.ok(districtBlocked(x,z),'bench lost its collider');
});

test('the perimeter walkway outside both shop rows stays passable, and stops at the house fronts',()=>{
 // The avenue room spans x 70..103 and the shop rows occupy x 72..80 and 92..100, but the room is not
 // all walkway: the row houses stand inside it with their street fronts at x 70.6 and x 101.4
 // (avenueFacades). The walkway is what lies between a house front and a shop wall, 0.64 m on each
 // side after the 0.28 m visitor margin. This test used to measure the lane at x 70.4 and x 102.6,
 // which is inside the houses: a visitor there sees the house walls from behind, so they vanish.
 const STEP=0.05;
 // Widest contiguous walkable span, measured between the first and last free sample of the run. Adding
 // STEP per free sample instead would over-report every lane by one step.
 const widestLane=(from,to,z)=>{
  let best=0,start=null;
  for(let x=from;x<=to+1e-9;x+=STEP){
   if(afterlifeWalkable(x,z)){start??=x;best=Math.max(best,x-start);}else start=null;
  }
  return +best.toFixed(2);
 };
 const longestRun=(x,from,to)=>{
  let best=0,start=null;
  for(let z=from;z<=to+1e-9;z+=STEP){
   if(afterlifeWalkable(x,z)){start??=z;best=Math.max(best,Math.abs(z-start));}else start=null;
  }
  return +best.toFixed(2);
 };
 // Pinned at what the colliders actually leave beside a shop, so narrowing the walkway is a conscious act.
 assert.equal(widestLane(70,71.8,-119),0.6,'the west walkway beside the Florería changed');
 assert.equal(widestLane(100.2,103,-130),0.6,'the east walkway beside the Galería changed');
 // Each walkway runs the whole length of its row of houses without a break.
 assert.ok(longestRun(71.2,-142.7,-108.8)>=33.5,'the west perimeter walkway is no longer continuous');
 // The east walkway is deliberately interrupted by the base of the bell tower (z -107..-104), which
 // closes the cross street; a visitor passes it through the open cross street just to the west.
 assert.ok(longestRun(100.8,-142.7,-107.6)>=34.5,'the east perimeter walkway south of the bell tower is no longer continuous');
 assert.ok(longestRun(100.8,-103.4,-93.4)>=9.5,'the east perimeter walkway north of the bell tower is no longer continuous');
 assert.ok(longestRun(100.2,-108.2,-103.6)>=4.5,'there is no way round the foot of the bell tower');
 // Nobody stands inside a house, inside the masonry of the entrance arch, or behind a house front.
 for(const [x,z,what] of [[70.3,-125,'a west row house'],[70.3,-97,'the north-west row house'],[102.6,-120,'an east row house'],[101.6,-139,'an east row house'],[70.45,-108.2,'the south pier of the entrance arch'],[70.45,-102.8,'the north pier of the entrance arch']])
  assert.equal(afterlifeWalkable(x,z),false,`a visitor can stand inside ${what} at (${x},${z})`);
 // The arch itself stays open across its whole clear width, less the visitor margin at each jamb.
 for(let z=-107.3;z<=-103.7+1e-9;z+=0.1)for(const x of [69.6,70.45,71.2])
  assert.ok(afterlifeWalkable(x,z),`the entrance arch is blocked at (${x},${z.toFixed(1)}), which is ${afterlifeRegion(x,z)}`);
 // Both corner planters stand in open paving south of the rows, with room to pass on every side.
 for(const [x,z] of afterlifeCourtyardPlanters){
  assert.ok(z<-142.7,`the planter at (${x},${z}) stands in front of a row house`);
  for(const [dx,dz] of [[-.9,0],[.9,0],[0,-.9],[0,.9]])
   assert.ok(afterlifeWalkable(x+dx,z+dz),`no way past the planter at (${x},${z}) on side (${dx},${dz}): ${afterlifeRegion(x+dx,z+dz)}`);
 }
 // The avenue centreline and the pedestrian lanes must never be touched by a corner planter. The lanes end at the solid north balustrade (its margin starts at z -93.23).
 for(const x of [83.5,86,88.5])for(let z=-159;z<=-93.5;z+=0.5)
  assert.equal(districtBlocked(x,z),false,`a planter collider reached the lane at (${x},${z})`);
});

test('every district group is drawn where the layout puts it, and no two share a position',async()=>{
 const {root}=await buildAfterlifeDistricts();
 const seen=new Map();
 for(const d of afterlifeDistricts){
  const group=root.children.find(o=>o.name===`${d.name} · open interior`);
  assert.ok(group,`no drawn group for ${d.id} ('${d.name} · open interior')`);
  assert.equal(group.position.x,d.x,`${d.id} drawn at x=${group.position.x}, layout says ${d.x}`);
  assert.equal(group.position.z,d.z,`${d.id} drawn at z=${group.position.z}, layout says ${d.z}`);
  assert.equal(group.position.y,82,`${d.id} is not on the avenue floor`);
  const key=`${d.x},${d.z}`;
  assert.ok(!seen.has(key),`${d.id} and ${seen.get(key)} share the position ${key}`);
  seen.set(key,d.id);
  // Its doorway must be standable, so a mis-placed group cannot seal a shop.
  assert.ok(afterlifeWalkable(d.x,d.z+4.35),`${d.id} doorway at (${d.x},${d.z+4.35}) is ${afterlifeRegion(d.x,d.z+4.35)}`);
 }
 assert.equal(seen.size,afterlifeDistricts.length);
});

test('every doorway threshold carpet runs its full 1.3 m, so no shop is left with a truncated welcome',()=>{
 // afterlife-districts.ts walks the carpet depth back from 1.3 m until the whole 2.6 m width in front
 // of the door is clear of anything districtBlocked stops a visitor at. When the Floreria sat 0.8 m
 // from the Cantina's back wall this loop fired for that one shop and its petals ended at the
 // doorstep; the row now keeps a 10 m pitch, so no shop should need it. Replicating the loop here pins
 // that, because a truncated carpet is invisible to every other check: the petals are still walkable,
 // still clear of drawn geometry, and still 1,200 of them.
 const openFront=(d,depth)=>{
  for(let x=-1.3;x<=1.3;x+=0.13)if(districtBlocked(d.x+x,d.z+3.3+depth))return false;
  return true;
 };
 const thresholds={};
 for(const d of afterlifeDistricts){
  let threshold=1.3;
  while(threshold>0.45&&!openFront(d,threshold))threshold-=0.05;
  thresholds[d.id]=+threshold.toFixed(2);
  assert.equal(thresholds[d.id],1.3,
   `${d.id}'s threshold carpet was truncated to ${thresholds[d.id]} m: something now blocks the street`
   +` in front of its door, which also means its walkable approach has narrowed`);
 }
 assert.equal(Object.keys(thresholds).length,afterlifeDistricts.length);
 // The clear street ahead of each door, measured the same way the trail audit measures an approach.
 const clearAhead={};
 for(const d of afterlifeDistricts){
  let run=0;
  for(let depth=0;depth<=6;depth+=0.05){
   if(openFront(d,depth))run=+(depth+0.05).toFixed(2);else break;
  }
  clearAhead[d.id]=run;
  assert.ok(run>=2.2,`${d.id} has only ${run} m of clear street in front of its door`);
 }
 // The 2 m alleys are the tightest fronts; pin the Floreria's so a future move cannot quietly reopen the
 // slot the Floreria used to have.
 assert.equal(clearAhead['flower-shop'],2.25,'the Floreria approach depth changed');
 // The Cantina no longer faces an alley: it fronts the cross street the entrance arch opens onto.
 assert.equal(clearAhead['cantina'],6.05,'the Cantina approach depth changed');
});

test('all ten shops get finished side elevations, and no shop is left with a plain box roofline',async()=>{
 // The perimeter walkway outside both rows is reachable (tools/afterlife-world-audit.mjs), so the side
 // elevations are seen at close range and not only from the avenue. detailAfterlifeArchitecture gives
 // every shop a limestone plinth, a timber beam and four recessed shuttered side windows, and then an
 // id-specific roofline for each of the ten. Gating any of that behind an id check is how the Floreria
 // once lost its portico columns, so pin the uniform part.
 const {root}=await buildAfterlifeDistricts();
 for(const d of afterlifeDistricts){
  const group=root.children.find(o=>o.name===`${d.name} · open interior`);
  assert.ok(group,`${d.id} has no drawn group`);
  const names=[];
  group.traverse(o=>{if(o.name)names.push(o.name);});
  const elevations=names.filter(n=>n===`${d.id} · finished Mexican courtyard elevations`);
  assert.equal(elevations.length,1,
   `${d.id} should carry exactly one finished-elevations group, found ${elevations.length}`);
  const windows=names.filter(n=>n==='Recessed shuttered side window');
  assert.equal(windows.length,4,
   `${d.id} has ${windows.length} recessed shuttered side windows, expected four (two per side elevation)`);
  // And a distinct roofline, so no shop is left as a plain slab.
  // The two prototype shops (spirit-street-facades.ts) name their own: a clay gable over a timber
  // corredor, and a tiled parapet with a corner mirador. They used to pass this through the
  // pavilion's stone drum, which sat unseen inside their upper storey.
  const roofline=names.filter(n=>/Family home clay roof and timber structure|azotea|Talavera cornice|stone drum below the tiled dome|under a clay gable|tiled parapet and corner mirador/i.test(n));
  assert.ok(roofline.length>=1,`${d.id} has no id-specific roofline: ${names.join(' | ').slice(0,200)}`);
  // The street-facing portico belongs to all ten as well; this is the invariant the row pitch test
  // protects from the other side.
  assert.ok(names.some(n=>n===`${d.name} · neighbor`),`${d.id} is missing its shopkeeper rig`);
 }
});
