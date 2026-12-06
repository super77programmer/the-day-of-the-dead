import test from 'node:test';
import assert from 'node:assert/strict';
import {createTourPlayback,guidedCheckpointIndex} from '../src/tour-playback.mjs';
import {advanceTravel,advanceManualTravel} from '../src/world/travel.mjs';
test('autotour starts on demand, settles at each destination and reaches the finish',()=>{
 const tour=createTourPlayback([0,10,20]);assert.equal(tour.update({distance:0,now:0}).hold,true);tour.start();assert.equal(tour.update({distance:0,now:1}).target,10);
 assert.equal(tour.update({distance:9.99,now:5000}).snap,10);assert.equal(tour.update({distance:10,now:10999}).hold,true);assert.equal(tour.update({distance:10,now:11001}).target,20);
 tour.update({distance:20,now:20000});assert.equal(tour.update({distance:20,now:26001}).done,true);assert.equal(tour.enabled,false);
});
test('stories get a bounded listening interval before an unattended tour resumes',()=>{
 const tour=createTourPlayback([0,10,20]);tour.start();tour.update({distance:0,now:0});tour.update({distance:10,now:1000});
 assert.equal(tour.update({distance:10,now:1500,storyOpen:true}).hold,true);const resumed=tour.update({distance:10,now:26501,storyOpen:true});assert.equal(resumed.closeStory,true);assert.equal(resumed.target,20);
});
test('pausing discards the old destination, and resume chooses from the actual position',()=>{
 const tour=createTourPlayback([0,10,20]);tour.start();tour.update({distance:0,now:0});tour.pause();assert.equal(tour.update({distance:12,now:9000}).hold,true);tour.start();assert.equal(tour.update({distance:12,now:10000}).target,20);
});
test('selected speed increases travel while respecting frame and speed limits',()=>{
 let normal={distance:0,velocity:0},fast={...normal};for(let i=0;i<120;i++){normal=advanceTravel(normal,100,1/60,1);fast=advanceTravel(fast,100,1/60,1.8);}
 assert.ok(fast.distance>normal.distance*1.5);const slowFrame=advanceTravel({distance:0,velocity:2},100,30,3);assert.ok(slowFrame.distance<=.31);
});
test('held input responds promptly and releasing it discards even a distant queued target',()=>{
 let state={distance:0,velocity:0};for(let i=0;i<6;i++)state=advanceManualTravel(state,100,1/60,1.8,true);
 assert.ok(state.distance>.20,'a short scroll gesture must produce visible responsive travel');
 for(let i=0;i<600;i++)state=advanceManualTravel(state,1000,1/60,1.8,true);
 const released=advanceManualTravel(state,1000,1/60,1.8,false);assert.equal(released.velocity,0);assert.equal(released.distance,state.distance);
 for(let i=0;i<180;i++)assert.deepEqual(advanceManualTravel(released,1000,1/60,1.8,false),released);
});
test('per-stop dwell scales cleanly to 3–6s and cursor activity pauses and resumes swiftly',()=>{
 const tour=createTourPlayback([{distance:0,dwellMs:3000},{distance:10,dwellMs:3600},{distance:20,dwellMs:5800}]);
 tour.start();
 assert.equal(tour.update({distance:0,now:0}).target,10);
 // Cursor movement mid-travel pauses immediately and resumes the instant cursor stops moving.
 assert.equal(tour.update({distance:5,now:1000,cursorActive:true}).hold,true);
 assert.equal(tour.update({distance:5,now:1001,cursorActive:false}).target,10);
 // Stop at 10 uses its 3.6s importance dwell, yields while cursor active, and resumes quickly once idle.
 assert.equal(tour.update({distance:9.99,now:2000}).snap,10);
 assert.equal(tour.update({distance:10,now:5599}).hold,true);
 assert.equal(tour.update({distance:10,now:5601}).target,20);
 assert.equal(tour.update({distance:19.99,now:9000}).snap,20);
 assert.equal(tour.update({distance:20,now:10000,cursorActive:true}).hold,true);
 assert.equal(tour.update({distance:20,now:15000,cursorActive:true}).hold,true);
 assert.equal(tour.update({distance:20,now:15001,cursorActive:false}).done,true);
});

test('academic HUD keeps Overlook while the forward rail passes through earlier rooms',()=>{
 const stops=[0,17.806,35.924,46.288,61.46,72.091,92.537,109.834,138.03,193.8];
 assert.deepEqual([138.019,149.92,160.16,169.36,179.7,193.8].map(d=>guidedCheckpointIndex(stops,d)),[8,8,8,8,8,9]);
 assert.equal(guidedCheckpointIndex(stops,46.288),3,'an explicit backward visit still shows its reached stop');
});
