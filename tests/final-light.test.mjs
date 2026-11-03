import test from 'node:test';
import assert from 'node:assert/strict';
import {MEMORIAL} from '../src/world/memorial-location.mjs';
import {journeyPose,stops} from '../src/world/journey.mjs';
import {finaleFrame} from '../src/world/celebration-motion.mjs';

test('the final candle follows the graves without returning through the market',()=>{
  const grave=stops.find(s=>s.id==='graves');
  let length=0,last=journeyPose(grave.progress).position;
  for(let i=1;i<=600;i++){
    const p=grave.progress+(1-grave.progress)*i/600,point=journeyPose(p).position;
    assert.ok(point[0]>53&&point[2]>-12,'the ending stays beside the cemetery');
    length+=Math.hypot(...point.map((v,j)=>v-last[j]));last=point;
  }
  assert.ok(length<12,'no long return walk');
  assert.ok(Math.hypot(last[0]-MEMORIAL.candle[0],last[2]-MEMORIAL.candle[2])<5);
});
test('three distinct homes are visited before the cemetery',()=>{
  for(const [id,z] of [['workshop',-28.1],['kitchen',-21.4],['preparation',-13.9]]){
    const stop=stops.find(s=>s.id===id);assert.ok(stop);
    const position=journeyPose(stop.progress).position;
    assert.ok(position[0]<28&&Math.abs(position[2]-z)<.01);
    assert.ok(stop.progress<stops.find(s=>s.id==='cemetery').progress);
  }
});
test('the named lantern and farewell use the final memorial origin',()=>{
  const first=finaleFrame(0);assert.deepEqual([first.x,first.y,first.z],MEMORIAL.launch);
  const last=finaleFrame(19);assert.ok(last.y>30);assert.ok(last.x>53&&last.z>-12);
});
