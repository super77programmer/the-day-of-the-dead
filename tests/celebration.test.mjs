import test from 'node:test';
import assert from 'node:assert/strict';
import {fireworkFrame,processionPose,finaleFrame} from '../src/world/celebration-motion.mjs';
test('fireworks are finite, deterministic and gently bounded',()=>{
  let largest=0;
  for(let t=0;t<80;t+=.07)for(let i=0;i<7;i++){
    const f=fireworkFrame(t,i);assert.deepEqual(fireworkFrame(t,i),f);assert.ok(Object.values(f).every(Number.isFinite));assert.ok(f.opacity>=0&&f.opacity<=.75);assert.ok(f.radius>=0&&f.radius<=6.8);largest=Math.max(largest,f.radius);
  }
  assert.ok(largest>6.7,'larger bursts fill the expanded town sky');
});
test('firework launch, burst and cycle boundaries fade continuously',()=>{
  for(let i=0;i<7;i++)for(let time=.01;time<36;time+=.01){
    assert.ok(Math.abs(fireworkFrame(time,i).opacity-fireworkFrame(time-.01,i).opacity)<.03);
  }
});
test('welcoming marchers keep a clear central walking lane',()=>{
  for(let t=0;t<60;t+=.1)for(let i=0;i<4;i++){const p=processionPose(t,i);assert.ok(Math.abs(p.x)>=1.9&&Math.abs(p.x)<=2.7);assert.ok(p.z>=-9&&p.z<=-3);assert.ok(Object.values(p).every(Number.isFinite));}
});
test('the finale ascends smoothly and retains the closing view',()=>{
  let last=finaleFrame(0);
  for(let i=1;i<=2400;i++){const f=finaleFrame(i/100);assert.ok(f.y>=last.y);assert.ok(f.y-last.y<.08);assert.ok(f.follow>=0&&f.follow<=1);last=f;}
  assert.equal(finaleFrame(30).y,34);assert.equal(finaleFrame(30).follow,1);assert.equal(finaleFrame(-2).y,1.65);
});
