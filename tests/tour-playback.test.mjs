import test from 'node:test';
import assert from 'node:assert/strict';
import {createTourPlayback,highlightStops} from '../src/tour-playback.mjs';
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

test('highlights can dwell at the entrance and complete all selected landmarks',()=>{
 const tour=createTourPlayback([0,20,50],{dwellMs:100});tour.start({includeFirst:true});
 assert.equal(tour.update({distance:0,now:0}).snap,0);
 assert.equal(tour.update({distance:0,now:99}).hold,true);
 assert.equal(tour.update({distance:0,now:101}).target,20);
 assert.equal(tour.update({distance:20,now:102}).snap,20);
 assert.equal(tour.update({distance:20,now:203}).target,50);
 tour.update({distance:50,now:204});assert.equal(tour.update({distance:50,now:305}).done,true);
 assert.equal(highlightStops.length,8);assert.equal(new Set(highlightStops).size,8);
});
