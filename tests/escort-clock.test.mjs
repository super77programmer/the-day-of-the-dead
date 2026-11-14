import test from 'node:test';
import assert from 'node:assert/strict';
import {createEscortClock} from '../src/world/escort-clock.mjs';

test('the companion walk finishes on active time even with one rendered frame every two seconds',()=>{
 const clock=createEscortClock(.02,0);
 assert.equal(clock.sample(2000),.02+2/24);
 assert.equal(clock.sample(12000),.52);
 assert.equal(clock.sample(23520),1);
 assert.equal(clock.sample(100000),1);
});

test('pausing, hiding and disabling Motion exclude those intervals from companion progress',()=>{
 const clock=createEscortClock(0,0);
 for(const [stop,resume] of [[3000,13000],[15000,45000],[47000,77000]]){
  clock.setRunning(false,stop);const progress=clock.sample(stop);
  assert.equal(clock.sample(resume-100),progress);
  clock.setRunning(true,resume);
 }
 assert.equal(clock.sample(78000),8/24);
 assert.equal(clock.sample(94000),1);
});
