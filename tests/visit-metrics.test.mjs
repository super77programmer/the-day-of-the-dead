import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameWindow,recordVisitPhase} from '../src/visit-metrics.mjs';

test('launch phases produce matching browser timeline and world dataset values',()=>{
 const host={dataset:{}};
 recordVisitPhase(host,'testPhase',3,17.25);
 assert.equal(host.dataset.testPhaseMs,'14.3');
 assert.equal(performance.getEntriesByName('paths:testPhase').at(-1).duration,14.25);
 performance.clearMeasures('paths:testPhase');
});

test('frame timing reports a bounded rolling distribution and clears across pauses',()=>{
 const window=createFrameWindow(5);
 for(const value of [50,12,18,21,17,30,Infinity,0,-1])window.add(value);
 assert.deepEqual(window.summary(),{count:5,p50:18,p95:30,worst:30});
 window.clear();
 assert.equal(window.summary(),null);
});
