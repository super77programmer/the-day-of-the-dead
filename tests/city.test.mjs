import test from 'node:test';
import assert from 'node:assert/strict';
import {groundRooms,cityGroundRooms,baselineGroundRooms,footprintArea} from '../src/world/walkable-area.mjs';
import {journeyPose,stops,resolveWalk,adjacentStop} from '../src/world/journey.mjs';

test('supported ground exploration bounds increase by at least 110 percent',()=>{
  const before=footprintArea(baselineGroundRooms),after=footprintArea(groundRooms);
  assert.ok(Math.abs(before-1459.755)<.001);
  assert.ok(footprintArea(cityGroundRooms)/before>=2.10&&footprintArea(cityGroundRooms)/before<2.20);
  assert.ok(after>footprintArea(cityGroundRooms),'new interiors add supported ground');
  assert.equal(footprintArea([[0,2,0,2],[1,3,0,2]]),6,'overlap is counted once');
});
test('city and cemetery are reachable through the market lane and their real route',()=>{
  for(const id of ['avenue','cemetery','graves'])assert.ok(stops.some(s=>s.id===id));
  const grave=journeyPose(stops.find(s=>s.id==='graves').progress);
  assert.ok(grave.position[0]>50&&grave.position[2]>-20);
  let point=[30,1.75,-40];
  for(const [x,z] of [[30,-34],[34,-30],[36,-24],[44,-21],[54,-21],[54,-15],[58,-11]]){
    point=resolveWalk([x,1.75,z],point,[]);assert.ok(Math.hypot(point[0]-x,point[2]-z)<.01);
  }
  const edge=resolveWalk([80,1.75,-11],point,[]);assert.ok(edge[0]<=65.5);
});
test('next-place navigation reaches the garden at the end of the return crossing',()=>{
  for(const progress of [.998,.9981,.99825,.9999])assert.equal(adjacentStop(progress,1).id,'garden');
  assert.equal(adjacentStop(1,1).id,'garden');
  assert.equal(adjacentStop(0,-1).id,'threshold');
  for(let i=0;i<stops.length-1;i++)assert.equal(adjacentStop(stops[i].progress,1).id,stops[i+1].id);
});
