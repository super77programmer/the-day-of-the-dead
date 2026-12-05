import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STORM,stormFrame} from '../src/world/petal-storm.mjs';

test('petal transition completes by wall time when a render frame stalls',()=>{
 const runtime=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 assert.match(runtime,/petalStorm\.step\(Math\.max\(0,rawDt\),camera\)/,
  'transition timing must not use the movement simulation delta capped at 50 ms');
 const reduced=stormFrame(STORM.reducedSeconds,STORM.reducedSeconds);
 assert.equal(reduced.done,true);
 assert.equal(reduced.opacity,0);
});
