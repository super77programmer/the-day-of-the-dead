import test from 'node:test';
import assert from 'node:assert/strict';
import {groundRooms,cityGroundRooms,baselineGroundRooms,footprintArea} from '../src/world/walkable-area.mjs';
import {journeyPose,stops,resolveWalk,adjacentStop} from '../src/world/journey.mjs';

test('supported ground exploration bounds increase by at least 110 percent',()=>{
  const before=footprintArea(baselineGroundRooms),after=footprintArea(groundRooms);
  assert.ok(Math.abs(before-1459.755)<.001);
  // Itemised, not windowed. The old assertion was `ratio >= 2.10 && ratio < 2.20`. The lower
  // bound is what this test's name asks for - growth of at least 110 percent. The upper bound
  // was an undocumented sprawl proxy, and a 0.10-ratio window tolerates 146 m2 of unexplained
  // drift, which is a weaker guard than naming the intended total. So the intended layout is
  // now pinned to +/-1 m2 and any rect added, moved or resized by accident fails here:
  //   baseline town                                     1,459.76 m2   ratio 1.0000
  //   City of Remembrance, cemetery, courtyard & market 2,254.88 m2
  //   Superstore workshops expansion (+604.04 m2):
  //     Taller de Alfareria y Velas west wing            +31.24 m2
  //     Casa de Alebrijes y Papel Picado superstore     +236.50 m2
  //     Casa del Laudero y Musica basilica superstore   +336.30 m2
  //   -------------------------------------------------------------
  //   cityGroundRooms                                   4,318.68 m2   ratio 2.9585
  // The 7.00 m2 connector joining the band to that lane is a threshold, not a room, so it
  // lives in groundRooms with the other connectors - exactly as the pottery workshop's
  // 2.80 x 1.40 m doorstep does - and is not part of the figure above.
  // The 3.05 ceiling remains a sprawl guard for this superstore layout.
  const city=footprintArea(cityGroundRooms);
  assert.ok(Math.abs(city-4318.68)<1.0,`cityGroundRooms covers ${city.toFixed(2)} m2, expected 4318.68 m2`);
  assert.ok(city/before>=2.10,'the city must still add at least 110 percent to the baseline town');
  assert.ok(city/before<3.05,'sprawl guard: walkable city ground must stay under 3.05x the baseline town');
  assert.ok(after>city,'new interiors add supported ground');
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
