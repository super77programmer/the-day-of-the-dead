import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createTourPlayback} from '../src/tour-playback.mjs';
import {createAcademicTourFlow} from '../src/academic-tour-flow.mjs';
import {chapterAt, journeyPose, stops} from '../src/world/journey.mjs';
import {advanceTravel, createRouteMeasure} from '../src/world/travel.mjs';

const route=createRouteMeasure(journeyPose);
const points=stops.map(({id,progress})=>({id,distance:route.distanceAt(progress),dwellMs:250}));
const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');

test('all 24 authored camera stations arrive in order using the live movement engine, even when paused at 18',()=>{
 const playback=createTourPlayback(points,{sequential:true});
 playback.reset(1);playback.start();
 let state={distance:0,velocity:0},now=0,lastProgress=0;
 const reached=['threshold'];
 let done=false;
 for(let tick=0;tick<100_000;tick++){
  now+=16;
  const step=playback.update({distance:state.distance,now});
  if(step.done){done=true;break;}
  if(step.snap!==undefined){
   const stop=stops[reached.length];
   assert.equal(step.stopId,stop.id);
   assert.equal(chapterAt(stop.progress).id,stop.id);
   assert.ok(Math.abs(step.snap-state.distance)<.015);
   const pose=journeyPose(stop.progress);
   assert.ok([...pose.position,...pose.target,pose.fov].every(Number.isFinite));
   state={distance:step.snap,velocity:0};reached.push(stop.id);
   if(stop.id==='preparation'){
    playback.pause();assert.deepEqual(playback.update({distance:state.distance,now}),{hold:true});
    now+=24000;playback.start();
   }
  }else if(!step.hold){
   state=advanceTravel(state,step.target,.016,1.8);
   const progress=route.progressAt(state.distance);
   assert.ok(progress>=lastProgress-1e-8,'camera moves forward continuously');
   lastProgress=progress;
  }
 }
 assert.equal(done,true);
 assert.equal(reached.length,24);
 assert.deepEqual(reached,stops.map(s=>s.id));
 assert.equal(state.distance,route.length);
});

test('sequential playback keeps its stop identity at nearby camera marks and does not skip on resume',()=>{
 const player=createTourPlayback([{id:'first',distance:1},{id:'second',distance:1.03}],{sequential:true,dwellMs:0});
 player.start();
 assert.equal(player.update({distance:0,now:0}).target,1);
 assert.equal(player.update({distance:1,now:1}).stopId,'first');
 player.pause();player.start();
 assert.equal(player.update({distance:1,now:2}).target,1.03);
 assert.equal(player.update({distance:1.03,now:3}).stopId,'second');
 assert.equal(player.update({distance:1.03,now:4}).done,true);
});

test('the explicit legacy ICT skip does not claim maths credit and preserves cinema and film order',()=>{
 let rallyDone=false;
 const flow=createAcademicTourFlow({rallyDone:()=>rallyDone});
 flow.begin();
 assert.equal(flow.advance().reason,'rally-required');
 assert.equal(flow.skipLegacyGame(),true);
 assert.equal(rallyDone,false);
 assert.equal(flow.completions,0);
 assert.equal(flow.skipLegacyGame(),false);
 assert.equal(flow.advance().next,'video');
 assert.equal(flow.advance().next,'finale');
 assert.equal(flow.completions,1);
 flow.begin();
 assert.equal(flow.advance().reason,'rally-required');
 assert.match(main,/if\(!configuredAcademicRunner\)\{[\s\S]{0,400}academicTour.skipLegacyGame\(\)/,'the real runner gate remains required when configured');
});

test('Preparation offers the local story and a route-continuation button rather than handing its camera to Free Roam',()=>{
 assert.match(main,/id="academic-next-room"[^>]+>Continue to the family neighborhood/);
 assert.match(main,/\$\('#academic-next-room'\).onclick=\(\)=>continueAcademicTown\(\)/);
 assert.match(main,/currentChapter==='preparation'&&tourMode==='academic-tour'&&!exploring\)\{\s*\/\/[^\n]*\n\s*showHostStory\('preparation'\);return;/);
});
