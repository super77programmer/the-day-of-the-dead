import test from 'node:test';
import assert from 'node:assert/strict';
import {createRouteMeasure,advanceTravel,advanceManualTravel,advanceSchoolRail,scrollIntent} from '../src/world/travel.mjs';
import {journeyPose,walkingEyeHeight,blockedAt,resolveWalk} from '../src/world/journey.mjs';

test('distance mapping is reversible and spreads scroll across the physical route',()=>{
  const route=createRouteMeasure(journeyPose);
  assert.ok(route.length>100);
  for(let i=0;i<=100;i++){const p=i/100;assert.ok(Math.abs(route.progressAt(route.distanceAt(p))-p)<.0003);}
});
test('even an end-of-world scroll request advances at a walking pace without overshooting',()=>{
  let state={distance:0,velocity:0};
  for(let i=0;i<600;i++){const next=advanceTravel(state,100,1/60);assert.ok(next.distance-state.distance<=2/60+.00001);assert.ok(Math.abs(next.velocity-state.velocity)<=2.5/60+.00001);state=next;}
  assert.ok(state.distance>18&&state.distance<20,'travel is brisker than the previous 16m per ten seconds cap');
  for(let i=0;i<10000;i++)state=advanceTravel(state,16,1/60);
  assert.ok(Math.abs(state.distance-16)<.001);assert.ok(Math.abs(state.velocity)<.001);
});
test('a huge wheel impulse cannot queue a long uncontrolled flight',()=>{
  assert.ok(scrollIntent(20,20,100000)<=22.2);
  assert.ok(scrollIntent(20,20,-100000)>=17.8);
  assert.ok(scrollIntent(20,20,120)>20.6,'ordinary input has a modestly quicker response');
  assert.ok(scrollIntent(20,50,-100)<20);
});
test('the stairs rise continuously and the landing stays on the upper floor',()=>{
  assert.equal(walkingEyeHeight(-16.2,-14.2,1.75),1.75);
  assert.ok(Math.abs(walkingEyeHeight(-16.2,-8.8,5.05)-5.05)<1e-9);
  assert.ok(Math.abs(walkingEyeHeight(-16.2,-11.5,3.4)-3.4)<.01);
  assert.equal(walkingEyeHeight(-14,-12,5.05),5.05);
  assert.equal(walkingEyeHeight(-14,-12,1.75),1.75);
});
test('upper-floor furniture does not collide with a person downstairs',()=>{
  const upper=[{minX:-17,maxX:-15,minZ:-12,maxZ:-11,minY:3.3,maxY:4.2}];
  assert.equal(blockedAt(-16,-11.5,upper,.24,1.75),false);
  assert.equal(blockedAt(-16,-11.5,upper,.24,5.05),true);
});
test('walking can climb and descend the actual staircase without teleporting floors',()=>{
  let position=[-16.2,1.75,-14.5];
  for(let z=-14.5;z<=-8.3;z+=.05){const next=resolveWalk([-16.2,position[1],z],position,[]);assert.ok(Math.abs(next[1]-position[1])<.12);position=next;}
  assert.ok(Math.abs(position[1]-5.05)<.01);
  for(let z=-8.3;z>=-14.5;z-=.05)position=resolveWalk([-16.2,position[1],z],position,[]);
  assert.ok(Math.abs(position[1]-1.75)<.01);
});
test('guided ascent and descent stay continuous when meeting either landing',()=>{
  let previous=journeyPose(.56);
  for(let i=5601;i<=7500;i++){const pose=journeyPose(i/10000);assert.ok(Math.abs(pose.position[1]-previous.position[1])<.05,`vertical discontinuity at ${i/10000}`);previous=pose;}
});

test('School rail catches up with bounded small steps without overshooting its stop',()=>{
 const start={distance:0,velocity:0};
 let expected=start;
 for(let i=0;i<7;i++)expected=advanceTravel(expected,10,.05,1);
 const slowFrame=advanceSchoolRail(start,10,.35,1);
 assert.ok(Math.abs(slowFrame.distance-expected.distance)<1e-9);
 assert.ok(Math.abs(slowFrame.velocity-expected.velocity)<1e-9);
 assert.deepEqual(advanceSchoolRail(start,10,12,1),slowFrame,'a tab stall must not move through a block');
 assert.deepEqual(advanceSchoolRail({distance:.5,velocity:2},.51,.35,1),{distance:.51,velocity:0});
 assert.equal(advanceManualTravel(start,10,.35,1,true).distance,advanceManualTravel(start,10,.05,1,true).distance);
});

test('the low-frame-rate Afterlife rail preserves its tighter response and cannot pass an arrival',()=>{
  const start={distance:387.43,velocity:0},target=475.76;
  const desktop=advanceTravel(start,target,0.05,2.61,4);
  const slow=advanceSchoolRail(start,target,0.3,2.61,4);
  assert.ok(slow.distance>desktop.distance,'School catches up on slow, active frames');
  assert.deepEqual(advanceSchoolRail(start,target,0.3,2.61,4),Array.from({length:6}).reduce(s=>advanceTravel(s,target,0.05,2.61,4),start));
  assert.deepEqual(advanceSchoolRail({distance:475.75,velocity:2},target,0.35,2.61,4),{distance:target,velocity:0});
});
