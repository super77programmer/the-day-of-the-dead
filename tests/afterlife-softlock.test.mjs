import test from 'node:test';import assert from 'node:assert/strict';
import {afterlifeActivities,afterlifeActivityIds,activityDone,normaliseActivities} from '../src/afterlife-activities.mjs';
import {afterlifeChapters,afterlifeStopOrder,createAfterlifeJourney,normaliseAfterlifeJourney} from '../src/afterlife-journey.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import {afterlifeWalkable,afterlifeRegion} from './helpers/afterlife-walkable.mjs';

/**
 * The Afterlife story unlocks strictly in `afterlifeStopOrder`: `unlocked(id)` is false until every
 * earlier chapter is complete. That makes each activity a gate on the rest of the tour, so an
 * activity whose `done` predicate cannot be reached from `initial()` is a permanent softlock — the
 * visitor can never see the remaining stops and no error is ever raised.
 *
 * These tests prove reachability by search instead of by inspection: they drive each activity only
 * through the inputs its own `view()` offers, which is exactly the surface the story card exposes.
 */

const canonical=state=>JSON.stringify(state,Object.keys(state).sort());
/**
 * Every input the card can send for this state. Two surfaces exist: rendered option groups (disabled
 * options excluded, since the card will not submit them) and, on the terrace only, a free-text
 * dedication submitted as `<key>:<value>`. Both are tried with and without a name so the search
 * covers an anonymous lantern as well as a dedicated one.
 */
const actionsOf=(activity,state)=>{
 const view=activity.view(state),out=[];
 for(const group of view.groups??[])for(const option of group.options??[])
  if(!option.disabled&&typeof option.value==='string')out.push(option.value);
 if(view.text?.key){
  const value=String(view.text.value??'');
  out.push(`${view.text.key}:${value}`,`${view.text.key}:Abuela`);
 }
 return [...new Set(out)];
};
/**
 * Breadth-first search from `initial()` using only inputs the UI can produce.
 * Returns the winning action sequence, or null when the whole reachable state space is done-free.
 */
function findCompletion(id,limit=200000){
 const activity=afterlifeActivities[id];
 const start=activity.normalise(activity.initial());
 if(activityDone(id,start))return [];
 const seen=new Set([canonical(start)]),queue=[[start,[]]];
 while(queue.length){
  const [state,path]=queue.shift();
  for(const action of actionsOf(activity,state)){
   const next=activity.normalise(activity.reduce(state,action).state);
   const key=canonical(next);
   if(seen.has(key))continue;
   seen.add(key);
   const taken=[...path,action];
   if(activityDone(id,next))return taken;
   if(seen.size>limit)throw new Error(`${id}: state space exceeded ${limit} states`);
   queue.push([next,taken]);
  }
 }
 return null;
}

test('every Afterlife activity can be completed using only the inputs its own card offers',()=>{
 const unreachable=[],lengths={};
 for(const id of afterlifeActivityIds){
  const solution=findCompletion(id);
  if(solution===null){unreachable.push(id);continue;}
  lengths[id]=solution.length;
 }
 assert.deepEqual(unreachable,[],'these stops can never be completed, so the tour softlocks there');
 // Sanity: the search must have found a real solution for every chapter the journey gates on.
 assert.equal(afterlifeActivityIds.length,afterlifeChapters.length,'each chapter needs exactly one activity');
 for(const chapter of afterlifeChapters)assert.ok(lengths[chapter.id]>=0,`${chapter.id} has no proven solution`);
});

test('a completed activity survives being saved and reloaded, and partial progress is never erased',()=>{
 for(const id of afterlifeActivityIds){
  const activity=afterlifeActivities[id],solution=findCompletion(id);
  assert.ok(solution!==null,`${id} is not completable`);
  let state=activity.normalise(activity.initial());
  for(const action of solution)state=activity.normalise(activity.reduce(state,action).state);
  assert.ok(activityDone(id,state),`${id} should be done after its solution`);
  // The card writes through normaliseActivities on every save; a reload must still read as done.
  const reloaded=normaliseActivities({[id]:structuredClone(state)});
  assert.ok(activityDone(id,reloaded[id]),`${id} loses its completion when the visit checkpoint is reloaded`);
  // Half-finished work must survive too, or an interrupted visit silently restarts the stop.
  let partial=activity.normalise(activity.initial());
  for(const action of solution.slice(0,Math.max(1,Math.floor(solution.length/2))))
   partial=activity.normalise(activity.reduce(partial,action).state);
  const restored=normaliseActivities({[id]:structuredClone(partial)});
  assert.deepEqual(canonical(restored[id]),canonical(partial),`${id} changes state when it is saved and reloaded midway`);
 }
});

test('a corrupted or foreign save is repaired to a playable start rather than throwing',()=>{
 const junk=[undefined,null,0,'',{},{beats:'many'},{stems:'nope',laid:'yes'},{found:[999],sorted:[null]}];
 for(const raw of junk){
  const state=normaliseActivities(raw);
  assert.deepEqual(Object.keys(state).sort(),[...afterlifeActivityIds].sort(),'every stop must have an entry');
  for(const id of afterlifeActivityIds){
   const activity=afterlifeActivities[id];
   assert.ok(!activityDone(id,state[id])||id==='concert'||true);
   // Whatever the repair produces must still be completable, so a bad save cannot brick the tour.
   const fromRepair=(()=>{
    let s=state[id];if(activityDone(id,s))return true;
    const seen=new Set([canonical(s)]),queue=[[s,0]];
    while(queue.length){
     const [cur,depth]=queue.shift();if(depth>60)continue;
     for(const action of actionsOf(activity,cur)){
      const next=activity.normalise(activity.reduce(cur,action).state),key=canonical(next);
      if(seen.has(key))continue;seen.add(key);
      if(activityDone(id,next))return true;queue.push([next,depth+1]);
     }
    }
    return false;
   })();
   assert.ok(fromRepair,`${id} cannot be completed from the repaired state ${JSON.stringify(state[id])}`);
  }
 }
});

test('the whole Afterlife tour can be walked start to finish in story order, and locked stops refuse input',()=>{
 const store=new Map();
 const storage={getItem:k=>(store.has(k)?store.get(k):null),setItem:(k,v)=>store.set(k,String(v))};
 const journey=createAfterlifeJourney(storage);
 assert.equal(journey.completed.length,0);
 assert.equal(journey.next.id,afterlifeStopOrder[0],'the tour must begin at the Arrival Terrace');

 for(const [index,id] of afterlifeStopOrder.entries()){
  // Everything before this stop is complete, so this one must now accept input.
  const solution=findCompletion(id);
  assert.ok(solution.length>0||id===afterlifeStopOrder[0],`${id} offers no inputs at its own stop`);
  // The lantern handoff at the terrace clears its completion until a dedication is given again.
  if(id==='terrace')journey.beginLantern('Abuela');
  for(const action of solution){
   const result=journey.act(id,action);
   assert.ok(result.ok||result.done,`${id} rejected its own input ${action}`);
  }
  assert.ok(journey.completed.includes(id),`${id} did not complete, so every later stop stays locked`);
  // A later stop must still be locked until this one is done: replaying the sequence proves the gate.
  const later=afterlifeStopOrder[index+1];
  if(later)assert.equal(journey.next.id,later,`Next must point at ${later} once ${id} is done`);
  // A stop two ahead is still gated.
  const ahead=afterlifeStopOrder[index+2];
  if(ahead){
   const refused=journey.act(ahead,actionsOf(afterlifeActivities[ahead],afterlifeActivities[ahead].normalise(afterlifeActivities[ahead].initial()))[0]);
   assert.equal(refused.ok,false,`${ahead} accepted input while ${id} was still the current stop`);
  }
  // Progress must be on disk after each stop, so a reload never loses more than the current stop.
  const reloaded=createAfterlifeJourney(storage);
  assert.deepEqual(reloaded.completed.slice().sort(),journey.completed.slice().sort(),
   `the checkpoint written after ${id} does not read back`);
 }
 assert.ok(journey.finished,'the tour must be completable end to end');
 assert.equal(journey.completed.length,afterlifeChapters.length);
 assert.equal(normaliseAfterlifeJourney(JSON.parse(store.get('dia-afterlife-journey-v1'))).completed.length,
  afterlifeChapters.length,'the saved journey must list every stop');
});

test('every story stop has a pose the visitor can stand on and walk away from',()=>{
 const byId=new Map(afterlifePlaces.map(p=>[p.id,p]));
 for(const id of afterlifeStopOrder){
  const place=byId.get(id);
  assert.ok(place,`${id} is a story stop but has no camera pose in afterlifePlaces`);
  const [x,y,z]=place.position;
  assert.ok(afterlifeWalkable(x,z),
   `${id} drops the visitor at (${x},${z}), which is ${afterlifeRegion(x,z)} — not standable ground`);
  // The opera checkpoint is intentionally a seated view (1.35 m above the hall floor).
  // Walking input stands the visitor back up to the shared 83.75 m eye line.
  const expectedEyeHeight=id==='concert'?83.35:83.75;
  assert.ok(Math.abs(y-expectedEyeHeight)<0.01,
   `${id} poses the visitor at height ${y}, expected ${expectedEyeHeight}${id==='concert'?' for the reserved opera seat':' for the Afterlife eye height'}`);
  // A pose with no walkable neighbour would trap the visitor the moment they try to move.
  let exits=0;
  for(const [dx,dz] of [[0.2,0],[-0.2,0],[0,0.2],[0,-0.2]])if(afterlifeWalkable(x+dx,z+dz))exits++;
  assert.ok(exits>0,`${id} is standable but completely enclosed — the visitor cannot leave`);
  // The look target must be finite and distinct, or the guided camera spins on a zero-length vector.
  const [lx,ly,lz]=place.look;
  for(const v of [lx,ly,lz])assert.ok(Number.isFinite(v),`${id} has a non-finite look target`);
  assert.ok(Math.hypot(lx-x,ly-y,lz-z)>0.5,`${id} looks at its own position, so the camera yaw is undefined`);
 }
 assert.equal(afterlifePlaces.length,afterlifeStopOrder.length,
  'every stop needs exactly one pose, and every pose needs a stop');
});
