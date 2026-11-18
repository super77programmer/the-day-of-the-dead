import test from 'node:test';
import assert from 'node:assert/strict';
import {afterlifeFlightDuration,afterlifeFlightPose} from '../src/world/afterlife-flight.mjs';
import {createCrossingClock} from '../src/crossing-clock.mjs';

test('aerial route stays finite and above the walkable district throughout the flight',()=>{
 let previous;
 for(let i=0;i<=700;i++){
  const p=afterlifeFlightPose(i/10);assert.ok(p.position.every(Number.isFinite)&&p.look.every(Number.isFinite));
  assert.ok(p.position[1]>=97&&p.position[1]<160);assert.ok(p.look[1]>=82&&p.look[1]<=100);
  if(previous)assert.ok(Math.hypot(...p.position.map((v,j)=>v-previous[j]))<1,'flight path should not jump');
  previous=p.position;
 }
 assert.equal(afterlifeFlightPose(-1).progress,0);assert.equal(afterlifeFlightPose(999).progress,1);
 assert.ok(Math.hypot(...afterlifeFlightPose(0).position.map((v,i)=>v-afterlifeFlightPose(afterlifeFlightDuration).position[i]))<1e-8);
});
test('flight timing can pause and resume without advancing in the background',()=>{
 const clock=createCrossingClock(afterlifeFlightDuration,0,true);assert.equal(clock.sample(5000),5);
 clock.setRunning(false,5000);assert.equal(clock.sample(25000),5);
 clock.setRunning(true,25000);assert.equal(clock.sample(30000),10);
});
