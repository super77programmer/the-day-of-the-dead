import test from 'node:test';
import assert from 'node:assert/strict';
import {createEscortClock,escortSeconds as S} from '../src/world/escort-clock.mjs';

test('the companion walk finishes on active time even with one rendered frame every two seconds',()=>{
 const clock=createEscortClock(.02,0);
  // The walk lasts as long as its route takes at walking pace; a one-minute route is the sanity bound.
 assert.ok(S>=40&&S<=70,'the escort should take between 40 and 70 seconds, not '+S);
 assert.ok(Math.abs(clock.sample(2000)-(.02+2/S))<1e-12);
 assert.ok(Math.abs(clock.sample(.5*S*1000)-.52)<1e-12);
 assert.equal(clock.sample(.98*S*1000),1);
 assert.equal(clock.sample(100000),1);
});

test('pausing, hiding and disabling Motion exclude those intervals from companion progress',()=>{
 const clock=createEscortClock(0,0);
 for(const [stop,resume] of [[3000,13000],[15000,45000],[47000,77000]]){
  clock.setRunning(false,stop);const progress=clock.sample(stop);
  assert.equal(clock.sample(resume-100),progress);
  clock.setRunning(true,resume);
 }
 assert.ok(Math.abs(clock.sample(78000)-8/S)<1e-12);
 assert.equal(clock.sample(70000+S*1000),1);
});
