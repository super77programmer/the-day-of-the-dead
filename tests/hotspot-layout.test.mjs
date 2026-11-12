import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleHotspotIndices} from '../src/hotspot-layout.mjs';

test('overlapping hotspot labels keep the nearest available button and show distant non-overlapping labels',()=>{
 const selected=visibleHotspotIndices([
  {x:100,y:100,width:100,distance:8,eligible:true},
  {x:120,y:100,width:100,distance:3,eligible:true},
  {x:320,y:100,width:100,distance:10,eligible:true},
  {x:500,y:100,width:100,distance:1,eligible:false},
 ]);
 assert.deepEqual([...selected],[1,2]);
});
test('a focused hotspot stays available even when a closer label moves over it',()=>{
 const selected=visibleHotspotIndices([
  {x:100,y:100,width:100,distance:8,eligible:true,focused:true},
  {x:120,y:100,width:100,distance:3,eligible:true},
 ]);
 assert.deepEqual([...selected],[0]);
});
