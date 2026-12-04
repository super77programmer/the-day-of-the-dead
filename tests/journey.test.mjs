import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyPose, chapterAt, boundWalk, resolveWalk, stops, walkingEyeHeight } from '../src/world/journey.mjs';

test('the entrance travels through the eye before arriving at walking height', () => {
  const eye = journeyPose(.16);
  assert.ok(Math.abs(eye.position[0] - .58) < .05);
  assert.ok(eye.position[2] < 1 && eye.position[2] > -.5);
  const street = journeyPose(stops[1].progress);
  assert.ok(street.position[2] < -5);
  assert.ok(street.position[1] >= 1.6 && street.position[1] <= 2);
});
test('camera travel is deterministic, finite, continuous and reversible', () => {
  let previous=journeyPose(0);
  for(let i=1;i<=10000;i++) {
    const pose=journeyPose(i/10000);
    assert.ok([...pose.position,...pose.target,pose.fov].every(Number.isFinite));
    assert.ok(Math.hypot(...pose.position.map((x,j)=>x-previous.position[j])) < .7);
    assert.deepEqual(journeyPose(i/10000),pose);
    previous=pose;
  }
  assert.deepEqual(journeyPose(-1),journeyPose(0));
  assert.deepEqual(journeyPose(2),journeyPose(1));
});
test('the lantern quarter is a reachable district across a connected ground-level bridge',()=>{
  const crossing=stops.find(s=>s.id==='crossing'),market=stops.find(s=>s.id==='market');
  assert.ok(crossing&&market,'both new places exist');
  assert.ok(journeyPose(market.progress).position[0]>30,'market is beyond the original town');
  let position=[12,1.75,-51.5];
  for(let x=12;x<=34;x+=.05)position=resolveWalk([x,1.75,-51.5],position,[]);
  assert.ok(position[0]>33.9,'exploration can walk all the way across');
  const edge=resolveWalk([21,1.75,-48],[21,1.75,-51.5],[]);
  assert.ok(edge[2]<=-50,'the canal is outside the walking deck');
  for(let i=9350;i<=10000;i++)assert.ok(Math.abs(journeyPose(i/10000).position[1]-1.75)<1e-9);
});
test('chapters expose the street, home, procession and memorial garden', () => {
  for(const stop of stops) assert.equal(chapterAt(stop.progress).id,stop.id);
});
test('walking remains inside the connected street and open rooms', () => {
  assert.deepEqual(boundWalk([100,1.75,-10],[0,1.75,-10]),[3.1,1.75,-10]);
  assert.deepEqual(boundWalk([-9,1.75,-21],[-4,1.75,-21]),[-9,1.75,-21]);
  assert.deepEqual(boundWalk([-6,1.75,-10],[0,1.75,-10]),[-3.1,1.75,-10]);
  assert.deepEqual(boundWalk([10,1.75,-54],[3,1.75,-54]),[10,1.75,-54]);
  assert.ok(boundWalk([0,9,-100],[0,1.75,-10])[2] >= -59);
});
test('the home can only be entered through its open doorway',()=>{
  assert.deepEqual(boundWalk([-3.4,1.75,-18.4],[-3.1,1.75,-18.4]),[-3.1,1.75,-18.4]);
  assert.deepEqual(boundWalk([-3.4,1.75,-21],[-3.1,1.75,-21]),[-3.4,1.75,-21]);
});
test('walking slides beside solid objects and cannot enter their volume',()=>{
  const wall=[{minX:-2,maxX:2,minZ:-13,maxZ:-12}];
  const next=resolveWalk([.3,1.75,-11.9],[0,1.75,-11.7],wall);
  assert.equal(next[0],.3);
  assert.ok(next[2]>-11.8);
});
test('the guided camera leaves the home through the center of the doorway',()=>{
  let crossings=0;
  for(let i=740;i<=815;i++){
    const [x,,z]=journeyPose(i/1000).position;
    if(x>-4.3&&x<-3.4){crossings++;assert.ok(z>-22.8&&z<-19.2,`doorway crossing at ${x}, ${z}`);}
  }
  assert.ok(crossings>0);
});
test('the full eye passage stays centered until the camera clears the skull',()=>{
  for(const progress of [.16,.17,.18,.185]){const [x,y]=journeyPose(progress).position;assert.ok(Math.abs(x-.58)<.03);assert.ok(Math.abs(y-2.78)<.08);}
});
test('the expanded journey includes a family meal and celebration courtyard',()=>{
  assert.ok(stops.some(s=>s.id==='family'));
  assert.ok(stops.some(s=>s.id==='celebration'));
  assert.deepEqual(boundWalk([-10.5,1.75,-13.8],[-10.35,1.75,-17.5]),[-10.5,1.75,-13.8]);
  assert.deepEqual(boundWalk([-14,1.75,-28.8],[-8.4,1.75,-31]),[-14,1.75,-28.8]);
});
test('camera turns remain smooth without interpolating targets through the lens',()=>{
  let previous;
  for(let i=0;i<=30000;i++){
    const pose=journeyPose(i/30000),d=pose.target.map((v,j)=>v-pose.position[j]),length=Math.hypot(...d),unit=d.map(v=>v/length);
    assert.ok(length>7.9);
    if(previous)assert.ok(Math.acos(Math.min(1,unit.reduce((sum,v,j)=>sum+v*previous[j],0)))<.08,`abrupt turn at ${i/30000}`);
    previous=unit;
  }
});

test('walkingEyeHeight keeps the Playroom upper-floor surfaces at eye height', () => {
  const prevEye = 5.05;
  const surfaces = [
    [-20.4, -17.1, -12.225, -3.375],
    [-17.1, -15.3, -8.1, -3.375],
    [-15.3, -15.2, -12.225, -3.375],
  ];
  for (const [minX, maxX, minZ, maxZ] of surfaces) {
    for (let x = minX; x <= maxX; x += 0.4) {
      for (let z = minZ; z <= maxZ; z += 0.45) {
        assert.equal(walkingEyeHeight(x, z, prevEye), 5.05,
          `upper-floor surface at (${x.toFixed(1)}, ${z.toFixed(2)}) must stay upstairs`);
      }
    }
  }
});

test('walkingEyeHeight keeps stairwell geometry on its continuous elevation', () => {
  let previous = 1.75;
  for (let z = -14.5; z <= -8.1; z += 0.05) {
    const eye = walkingEyeHeight(-16.2, z, previous);
    const expected = 1.75 + Math.max(0, Math.min(1, (z + 14.2) / 5.4)) * 3.3;
    assert.ok(Math.abs(eye - expected) < 0.01, `stair eye height at z=${z.toFixed(2)}`);
    assert.ok(Math.abs(eye - previous) < 0.04, `stair elevation jumps at z=${z.toFixed(2)}`);
    previous = eye;
  }
  assert.equal(walkingEyeHeight(-16.2, -10, 5.05), 1.75 + ((-10 + 14.2) / 5.4) * 3.3);
});

test('resolveWalk keeps the camera on the Playroom upper floor instead of snapping to street level', () => {
  const colliders = [];
  let pos = [-19, 5.05, -12];
  for (let x = -19; x >= -17.2; x -= 0.2) {
    pos = resolveWalk([x, 5.05, -10], pos, colliders);
    assert.equal(pos[1], 5.05, `camera must stay upstairs at x=${x}`);
  }
});
