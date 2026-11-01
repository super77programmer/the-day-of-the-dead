import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyPose, chapterAt, boundWalk, resolveWalk, stops } from '../src/world/journey.mjs';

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
  for(let i=1;i<=1000;i++) {
    const pose=journeyPose(i/1000);
    assert.ok([...pose.position,...pose.target,pose.fov].every(Number.isFinite));
    assert.ok(Math.hypot(...pose.position.map((x,j)=>x-previous.position[j])) < .7);
    assert.deepEqual(journeyPose(i/1000),pose);
    previous=pose;
  }
  assert.deepEqual(journeyPose(-1),journeyPose(0));
  assert.deepEqual(journeyPose(2),journeyPose(1));
});
test('chapters expose the street, home, procession and memorial garden', () => {
  for(const stop of stops) assert.equal(chapterAt(stop.progress).id,stop.id);
});
test('walking remains inside the connected street and open rooms', () => {
  assert.deepEqual(boundWalk([100,1.75,-10],[0,1.75,-10]),[3.1,1.75,-10]);
  assert.deepEqual(boundWalk([-9,1.75,-21],[-4,1.75,-21]),[-9,1.75,-21]);
  assert.deepEqual(boundWalk([-9,1.75,-10],[0,1.75,-10]),[-3.1,1.75,-10]);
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
  for(let i=480;i<=605;i++){
    const [x,,z]=journeyPose(i/1000).position;
    if(x>-4.3&&x<-3.4)assert.ok(z>-22.8&&z<-19.2,`doorway crossing at ${x}, ${z}`);
  }
});
