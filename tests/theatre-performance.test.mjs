import test from 'node:test';
import assert from 'node:assert/strict';
import {theatreDancePose} from '../src/world/theatre-performance.mjs';
import {escortFollowPose} from '../src/world/afterlife-layout.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';
import {concertPosition} from '../src/world/afterlife-concert.mjs';

test('the lantern-following view stays behind its companion and arrives within the concert activity',()=>{
 let previous;
 for(let i=0;i<=1000;i++){
  const pose=escortFollowPose(i/1000),walk=underworldRecipientWalk(i/1000);
  assert.ok([...pose.position,...pose.look].every(Number.isFinite));
  if(i<780)assert.ok(pose.position[2]>walk.z+2,'camera stays behind the companion before settling into the audience');
  if(previous)assert.ok(Math.hypot(...pose.position.map((v,j)=>v-previous[j]))<.06,'follow path stays continuous');
  previous=pose.position;
 }
 assert.ok(Math.hypot(...previous.map((v,j)=>v-concertPosition[j]))<4.5,'arrival permits the concert activity without walking back');
});
test('dance phrases stay finite, continuous and clear of the seated galleries',()=>{
 const dancers=[[-2.2,2.6,0],[2.2,2.6,1.6],[-1.8,-.3,3.1],[1.8,-.3,4.7]];
 for(let i=0;i<2400;i++)for(const [x,z,phase] of dancers){
  const t=i/20,p=theatreDancePose(t,phase),next=theatreDancePose(t+.001,phase);
  assert.ok(Object.values(p).every(Number.isFinite));
  assert.ok(Math.hypot(p.dx,p.dz)<.21,'steps remain within the performer’s patch');
  assert.ok(Math.abs(p.yaw)<.33,'dancers face their audience rather than orbiting');
  assert.ok(Math.hypot(next.dx-p.dx,next.dz-p.dz)<.001,'no position jump');
  for(const side of [-1,1])for(let row=0;row<4;row++)assert.ok(Math.hypot(x+p.dx-side*3.2,z+p.dz-(-3.8+row*1.8))>1.08,'dancer clears spectator space');
 }
});
