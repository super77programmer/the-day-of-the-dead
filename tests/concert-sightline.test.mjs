import test from 'node:test';
import assert from 'node:assert/strict';
import {operaCourt} from '../src/world/opera-layout.mjs';
import {concertParadePose} from '../src/world/afterlife-concert.mjs';

test('parade preserves the stage sightline throughout the complete cycle and wraps smoothly',()=>{
 const period=2*Math.PI/.24,camZ=10.5,stageZ=-7.1;
 for(let i=0;i<7;i++){
  for(let n=0;n<=2000;n++){
   const {x,z}=concertParadePose(period*n/2000,i,7);
   const radius=i===0?1.35:i<3?.72:.42;
   // Project the closest horizontal edge of each actor to the stage plane.
   const stageEdge=(Math.abs(x)-radius)*(camZ-stageZ)/(camZ-z+radius);
   assert.ok(stageEdge>4.3,`actor ${i}, step ${n}, stage edge ${stageEdge}`);
   assert.ok(x-radius>operaCourt[0]+.3&&x+radius<operaCourt[1]-.3&&z-radius>operaCourt[2]+.3&&z+radius<operaCourt[3]-.3,'actor remains on its outdoor procession court');
  }
  const a=concertParadePose(0,i,7),b=concertParadePose(period,i,7);
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-10);
 }
});
