import test from 'node:test';
import assert from 'node:assert/strict';
import {operaDancePose,operaShowCues,operaLoopBeats} from '../src/world/opera-show.mjs';
import {escortFollowPose} from '../src/world/afterlife-layout.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';
import {concertPosition} from '../src/world/afterlife-concert.mjs';

test('the lantern-following view stays behind its companion and arrives within the concert activity',()=>{
 let previous;
 for(let i=0;i<=1000;i++){
  const pose=escortFollowPose(i/1000),walk=underworldRecipientWalk(i/1000);
  assert.ok([...pose.position,...pose.look].every(Number.isFinite));
  const gap=Math.hypot(pose.position[0]-walk.x,pose.position[2]-walk.z);
  if(i>60&&i<940)assert.ok(gap>1.6&&gap<3.3,'the visitor stays a few steps behind the companion (closer only across the roundel turn) before settling into the audience');
  if(previous)assert.ok(Math.hypot(...pose.position.map((v,j)=>v-previous[j]))<.09,'follow path stays continuous');
  previous=pose.position;
 }
 assert.ok(Math.hypot(...previous.map((v,j)=>v-concertPosition[j]))<4.5,'arrival permits the concert activity without walking back');
});
test('dancers stay clear of the front stalls through the whole choreography',()=>{
 // Stage patches of the four dancers (theatre-local x,z); the choreography itself is tested in opera-show.test.mjs.
 const dancers=[[-3.2,-4.9],[3.2,-4.9],[-1.05,-4.9],[1.05,-4.9]],beat=60/operaShowCues.bpm,total=operaLoopBeats()*beat;
 for(let t=0;t<total;t+=.02)for(const [x,z] of dancers){
  const p=operaDancePose(t,x<0?-1:1);
  assert.ok(z+p.dz<-4.75,'a dancer steps into the curtain line');
  for(const [ox,oz] of dancers)if(ox!==x)assert.ok(Math.hypot(x+p.dx-(ox+operaDancePose(t,ox<0?-1:1).dx),z-oz)>1.6,'two dancers crowd each other');
  for(const side of [-1,1])for(let column=0;column<6;column++)assert.ok(Math.hypot(x+p.dx-side*(1.8+column*1.04),z+p.dz-(-2.04))>1.08,'dancer clears spectator space');
 }
});
