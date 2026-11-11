import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';
import {soundtrackEnergy} from '../src/soundtrack-energy.mjs';
import {createMusicTour} from '../src/music-tour.mjs';
import {stops,journeyPose} from '../src/world/journey.mjs';
import {createRouteMeasure} from '../src/world/travel.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('../src/local-soundtrack.json',import.meta.url)));
test('both supplied recordings ship locally in world order with intact content and full-length dynamics',()=>{
 assert.deepEqual(manifest.tracks.map(t=>t.id),['S2eXKEOw1BU','OnFEO6_OrYc']);
 for(const track of manifest.tracks){
  assert.ok(track.src.startsWith('/media/soundtrack/'));const bytes=fs.readFileSync(new URL('../public'+track.src,import.meta.url));
  assert.equal(bytes.length,track.size);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),track.sha256);
  assert.ok(track.duration>230&&track.duration<240);assert.ok(Math.abs(track.energy.levels.length*track.energy.step-track.duration)<.25);
  assert.ok(track.energy.levels.every(n=>Number.isFinite(n)&&n>=0&&n<=100));assert.ok(new Set(track.energy.levels).size>30);
 }
});
test('recorded dynamics follow pause and seek without a free-running effect timer',()=>{
 const envelope={step:.125,levels:[0,100,20]};assert.equal(soundtrackEnergy(envelope,.0625),.5);assert.equal(soundtrackEnergy(envelope,.125),1);assert.equal(soundtrackEnergy(envelope,.25),.2);assert.equal(soundtrackEnergy(envelope,.125,false),0);assert.equal(soundtrackEnergy(envelope,NaN),0);assert.equal(soundtrackEnergy(envelope,100),0);
});
test('actual song lengths lead from all living stops through the portal into the complete Afterlife tour',()=>{
 const route=createRouteMeasure(journeyPose),tour=createMusicTour(stops.map(s=>({id:s.id,distance:route.distanceAt(s.progress)})),route.length),[first,second]=manifest.tracks;
 assert.equal(tour.frame({index:0,time:first.duration*.899,duration:first.duration}).distance,route.length);
 assert.equal(tour.frame({index:0,time:first.duration,duration:first.duration}).phase,'crossing');
 assert.equal(tour.frame({index:1,time:0,duration:second.duration}).phase,'crossing');
 assert.equal(tour.frame({index:1,time:40,duration:second.duration}).phase,'afterlife');
 assert.equal(tour.frame({index:1,time:second.duration,duration:second.duration}).progress,1);
});
