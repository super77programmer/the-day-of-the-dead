import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleHotspotIndices,hotspotInViewingArea} from '../src/hotspot-layout.mjs';

test('concert plaza labels do not show through Spirit Street buildings',()=>{
 for(const id of ['concert-afterlife','underworld-concert','afterlife-alebrije']){
  assert.equal(hotspotInViewingArea(id,true,75.7),false,`${id} must not appear at the florist`);
  assert.equal(hotspotInViewingArea(id,true,58),true,`${id} remains available at the concert viewpoint`);
 }
 assert.equal(hotspotInViewingArea('marigold-waterfalls',true,75.7),true);
 assert.equal(hotspotInViewingArea('concert-afterlife',false,75.7),true);
});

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

import {placeHotspots} from '../src/hotspot-layout.mjs';
test('edge labels are clamped inside the viewport with a touch-sized target',()=>{
 const result=placeHotspots([{x:46,y:300,width:115,height:44,distance:1,eligible:true}],{width:390,height:844});
 assert.equal(result.get(0).x,65.5);
 assert.ok(result.get(0).x-115/2>=8);
});
test('crowded labels find nearby non-overlapping slots while avoiding controls',()=>{
 const candidates=Array.from({length:4},(_,i)=>({x:195,y:320,width:110,height:44,distance:i,eligible:true}));
 const controls=[{left:120,right:270,top:370,bottom:420}];
 const result=placeHotspots(candidates,{width:390,height:844},controls);
 assert.equal(result.size,4);
 const boxes=[...result.values()].map(({x,y})=>({left:x-55,right:x+55,top:y-22,bottom:y+22}));
 const overlap=(a,b)=>a.left<b.right+8&&a.right>b.left-8&&a.top<b.bottom+8&&a.bottom>b.top-8;
 for(let i=0;i<boxes.length;i++){assert.ok(!overlap(boxes[i],controls[0]));for(let j=0;j<i;j++)assert.ok(!overlap(boxes[i],boxes[j]));}
});
test('focused label wins when space is exhausted and offscreen targets remain ineligible',()=>{
 const result=placeHotspots([{x:60,y:35,width:90,height:44,distance:1,eligible:true},{x:60,y:35,width:90,height:44,distance:9,eligible:true,focused:true},{x:60,y:35,width:90,height:44,distance:0,eligible:false}],{width:120,height:70});
 assert.deepEqual([...result.keys()],[1]);
});
