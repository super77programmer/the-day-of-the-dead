import test from 'node:test';
import assert from 'node:assert/strict';
import {createEscortClock,ESCORT_SECONDS} from '../src/world/escort-clock.mjs';
import {PROCESSION_LENGTH,PROCESSION_PACE} from '../src/world/afterlife-procession.mjs';

// The walk's duration is the procession's length divided by its declared pace, so these expectations
// are written against ESCORT_SECONDS rather than a number. It used to be a hardcoded 24 s, which was
// right for the old 16.2 m straight walk and would have run the 76.6 m procession at 3.2 m/s.
const S=ESCORT_SECONDS;
const near=(a,b,what)=>assert.ok(Math.abs(a-b)<1e-12,`${what}: ${a} !== ${b}`);

test('the escort duration is derived from the route, not pinned to a constant',()=>{
 near(S,PROCESSION_LENGTH/PROCESSION_PACE,'ESCORT_SECONDS');
 assert.ok(S>40,`a ${PROCESSION_LENGTH.toFixed(1)} m procession should take longer than ${S.toFixed(1)} s at a walking pace`);
});

test('the companion walk finishes on active time even with one rendered frame every two seconds',()=>{
 const clock=createEscortClock(.02,0);
 near(clock.sample(2000),.02+2/S,'after 2 s');
 near(clock.sample(12000),.02+12/S,'after 12 s');
 near(clock.sample(23520),.02+23.52/S,'after 23.52 s');
 assert.equal(clock.sample(S*980),1,'the remaining 98% of the walk completes exactly on time');
 assert.equal(clock.sample(100000),1);
});

test('pausing, hiding and disabling Motion exclude those intervals from companion progress',()=>{
 const clock=createEscortClock(0,0);
 for(const [stop,resume] of [[3000,13000],[15000,45000],[47000,77000]]){
  clock.setRunning(false,stop);const progress=clock.sample(stop);
  assert.equal(clock.sample(resume-100),progress,'paused time must not advance the walk');
  clock.setRunning(true,resume);
 }
 near(clock.sample(78000),8/S,'70 s of the first 78 s were paused');
 assert.equal(clock.sample((S-8)*1000+78000),1,'the walk completes on active time alone');
});

test('the clock reaches exactly 1 from the progress runtime.ts actually starts it at',()=>{
 // runtime.ts:443 starts every escort at escortProgress=.02 and runtime.ts:209 ends it only on
 // `escortProgress>=1`. Dividing a derived duration by itself need not land on 1: .02 + (S*.98)/S came
 // out as 0.9999999999999999 for the 58.9 s procession (it happened to be exactly 1 for the old 24 s),
 // which would have left escortAnimating set forever and the camera locked to escortFollowPose - the
 // visitor could never take back control. So the exact value at every start is pinned, not a tolerance.
 for(const start of [0,.02,.25,.5,.9,.99]){
  const clock=createEscortClock(start,0);
  assert.equal(clock.sample(1e7),1,`the walk starting at ${start} never reports completion`);
 }
 // and the snap must not swallow real progress: just short of the end is still just short of the end.
 const clock=createEscortClock(.02,0);
 const justShort=clock.sample((S*.98-1)*1000);
 assert.ok(justShort<1&&justShort>.98,`one second before the end reports ${justShort.toFixed(6)}`);
});
