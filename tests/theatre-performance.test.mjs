import test from 'node:test';
import assert from 'node:assert/strict';
import {theatreDancePose} from '../src/world/theatre-performance.mjs';
import {escortFollowPose} from '../src/world/afterlife-layout.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';
import {concertPosition} from '../src/world/afterlife-concert.mjs';
import {PROCESSION_LENGTH} from '../src/world/afterlife-procession.mjs';

test('the lantern-following view stays behind its companion and arrives within the concert activity',()=>{
 // "Behind her" used to mean `camera z > her z + 2`, which held while the walk was a straight line
 // south. The procession now runs east along the cross street and back, so north-of-her is not
 // behind-her for most of it. The invariants that matter are unchanged and are route-independent: the
 // camera never clips her body, never moves faster than a follow camera should, and lands exactly on
 // the reserved-seat view. The continuity bound was <0.06 m per 1/1000 of progress, tuned to a 16.2 m
 // walk where she moves 0.0162 m per step; on a 76.6 m route she moves 0.0766 m, so the bound is now
 // expressed against her own speed - measured peak is 1.44x, while she settles into her seat.
 const STEP=PROCESSION_LENGTH/1000,BODY=0.55;
 let previous,peak=0,minGap=Infinity;
 for(let i=0;i<=1000;i++){
  const p=i/1000,pose=escortFollowPose(p),walk=underworldRecipientWalk(p);
  assert.ok([...pose.position,...pose.look].every(Number.isFinite));
  minGap=Math.min(minGap,Math.hypot(pose.position[0]-walk.x,pose.position[2]-walk.z));
  if(previous)peak=Math.max(peak,Math.hypot(...pose.position.map((v,j)=>v-previous[j])));
  previous=pose.position;
 }
 assert.ok(minGap>BODY,`the follow camera clips the companion, closest approach ${minGap.toFixed(3)} m against her ${BODY} m body radius`);
 assert.ok(peak<STEP*2,`the follow camera moves ${peak.toFixed(4)} m per step against her ${STEP.toFixed(4)} m - it is swinging, not following`);
 assert.deepEqual(previous,concertPosition,'the walk must land exactly on the reserved-seat view so the concert activity needs no walking back');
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
