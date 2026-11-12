import test from 'node:test';
import assert from 'node:assert/strict';
import {createCrossingClock} from '../src/crossing-clock.mjs';

test('a 32-second crossing finishes after 32 active seconds even at one rendered frame per second',()=>{
 const clock=createCrossingClock(32,1000);
 for(let second=1;second<=32;second++)assert.equal(clock.sample(1000+second*1000),second);
 assert.equal(clock.sample(90000),32);
});
test('reading, backgrounding and paused time do not skip the cinematic on return',()=>{
 const clock=createCrossingClock(32,0);
 clock.setRunning(false,5000);
 assert.equal(clock.sample(65000),5);
 clock.setRunning(true,70000);
 assert.equal(clock.sample(73000),8);
 clock.setRunning(false,74000);
 clock.setRunning(true,94000);
 assert.equal(clock.sample(95000),10);
});
test('duplicate and older timestamps cannot rewind or double-count crossing time',()=>{
 const clock=createCrossingClock(32,1000);
 assert.equal(clock.sample(5000),4);
 assert.equal(clock.sample(5000),4);
 assert.equal(clock.sample(2000),4);
 assert.equal(clock.sample(6000),5);
});
