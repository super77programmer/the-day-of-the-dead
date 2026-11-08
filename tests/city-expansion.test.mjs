import test from 'node:test';
import assert from 'node:assert/strict';
import {footprintArea,groundRooms} from '../src/world/walkable-area.mjs';
import {previousWorldArea,previousTourLength,eastDestinations,eastTourPoints} from '../src/world/east-district.mjs';
import {journeyPose,stops,boundWalk} from '../src/world/journey.mjs';
import {createRouteMeasure} from '../src/world/travel.mjs';

test('the explorable world and complete tour each grow by at least sixty percent',context=>{
 const area=footprintArea(groundRooms),length=createRouteMeasure(journeyPose).length;
 assert.ok(area>=previousWorldArea*1.6);assert.ok(length>=previousTourLength*1.6);assert.equal(stops.length,31);
 for(const place of eastDestinations){const stop=stops.find(s=>s.id===place.id);assert.ok(stop);assert.ok(Math.hypot(...journeyPose(stop.progress).position.map((v,i)=>v-place.position[i]))<1e-6);}
 context.diagnostic(`${area.toFixed(2)} m² supported ground; ${length.toFixed(2)} m measured tour; ${stops.length} destinations.`);
});

test('the entire added loop is connected to supported ground at walking height',()=>{
 const first=stops.find(s=>s.id==='cemetery').progress,last=stops.find(s=>s.id==='graves').progress;
 for(let i=0;i<=1600;i++){
  const position=journeyPose(first+(last-first)*i/1600).position;
  const supported=boundWalk(position,position);
  assert.ok(Math.hypot(...position.map((v,j)=>v-supported[j]))<.01,`Unsupported expanded route: ${position}`);
 }
 assert.ok(eastTourPoints.length>eastDestinations.length,'the loop includes connected return lanes');
});
