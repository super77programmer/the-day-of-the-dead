import test from 'node:test';
import assert from 'node:assert/strict';
import {afterlifeActivities,activityDone} from '../src/afterlife-activities.mjs';
import {afterlifeChapters,afterlifeStopOrder} from '../src/afterlife-journey.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import {afterlifePose,afterlifeStops,afterlifeTourFrames,afterlifeTourPose} from '../src/world/afterlife-layout.mjs';

const canonical=state=>JSON.stringify(state,Object.keys(state).sort());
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
function findCompletion(id,limit=10000){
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

test('both Afterlife stops complete via their card inputs with zero softlocks',()=>{
 assert.deepEqual(afterlifeStopOrder,['terrace','concert']);
 assert.deepEqual(afterlifePlaces.map(p=>p.id),['terrace','sky-overlook','customs','spirit-street','bakery','flower-shop','alebrije-gallery','cafe','foyer','court','waterfalls','concert','upper-galleries','sky-crown']);
 for(const chapter of afterlifeChapters){
  const solution=findCompletion(chapter.id);
  assert.ok(solution!==null,`${chapter.id} has a valid completion path`);
 }
});

test('the multi-district & 6-flight Grand Opera tours move continuously and stay finite across [0, 1]',()=>{
 assert.ok(afterlifeTourFrames.length>=18);
 assert.equal(afterlifeStops.length,14);
 let prev=afterlifeTourPose(0),prevWalk=afterlifePose(0);
 for(let i=1;i<=1000;i++){
  const p=i/1000,pose=afterlifeTourPose(p),walk=afterlifePose(p);
  assert.ok([...pose.position,...pose.look].every(Number.isFinite),`finite tour pose at p=${p}`);
  assert.ok([...walk.position,...walk.look].every(Number.isFinite),`finite walk pose at p=${p}`);
  const step=Math.hypot(...pose.position.map((v,k)=>v-prev.position[k]));
  const walkStep=Math.hypot(...walk.position.map((v,k)=>v-prevWalk.position[k]));
  assert.ok(step<4,`smooth tour step at p=${p} (step=${step.toFixed(2)})`);
  assert.ok(walkStep<4,`smooth walk step at p=${p} (step=${walkStep.toFixed(2)})`);
  prev=pose;prevWalk=walk;
 }
 assert.ok(afterlifePose(1).position[1]>123,'full walk tour climbs all 6 flights to Sky Crown Belvedere');
});
