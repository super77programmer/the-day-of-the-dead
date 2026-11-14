import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {createTheatreViewBounds} from '../src/world/theatre-view.mjs';
import {concertPosition,concertLook} from '../src/world/afterlife-concert.mjs';
import {placeHotspots} from '../src/hotspot-layout.mjs';
const camera=(width,height)=>{const c=new PerspectiveCamera(62,width/height,.08,950);c.position.fromArray(concertPosition);c.lookAt(...concertLook);c.updateMatrixWorld();return c;};
for(const [width,height] of [[960,540],[640,480],[390,844]])test(`concert labels leave the projected performers clear at ${width}x${height}`,()=>{
 const c=camera(width,height),bounds=createTheatreViewBounds()(c,width,height);
 assert.equal(bounds.length,1);const b=bounds[0];assert.ok(b.left<width/2&&b.right>width/2);
 const candidates=[0,1,2].map((_,i)=>({x:width/2,y:(b.top+b.bottom)/2,width:Math.min(220,width-16),height:44,eligible:true,focused:i===0,distance:12+i}));
 const controls=[{left:width-170,right:width,top:height-160,bottom:height}];
 const placed=placeHotspots(candidates,{width,height},[...bounds,...controls]);
 assert.ok(placed.has(0),'the focused concert label finds clear space');
 for(const {x,y} of placed.values()){
  assert.ok(x-110>=8&&x+110<=width-8&&y-22>=8&&y+22<=height-8);
  assert.ok(x+110<=b.left-8||x-110>=b.right+8||y+22<=b.top-8||y-22>=b.bottom+8,'label covers no performer');
 }
});
test('performance protection follows the camera and leaves unrelated views unchanged',()=>{
 const c=camera(960,540),bounds=createTheatreViewBounds();
 c.lookAt(58,84,-90);c.updateMatrixWorld();assert.deepEqual(bounds(c,960,540),[]);
 c.position.set(76,83.75,-114);c.lookAt(...concertLook);c.updateMatrixWorld();assert.deepEqual(bounds(c,960,540),[]);
 c.position.set(58,110,-115);assert.deepEqual(bounds(c,960,540),[]);
});

test('portrait arrival framing and enlarged labels still leave performers and controls clear',()=>{
 const width=390,height=844,c=camera(width,height);
 c.lookAt(concertLook[0],concertLook[1]-18*.315,concertLook[2]);c.updateMatrixWorld();
 const bounds=createTheatreViewBounds()(c,width,height),b=bounds[0];assert.ok(b);
 const controls=[{left:190,right:390,top:660,bottom:844}];
 const candidates=[{x:195,y:(b.top+b.bottom)/2,width:300,height:60,eligible:true,focused:true,distance:12}];
 const placements=placeHotspots(candidates,{width,height},[...bounds,...controls]);
 assert.ok(placements.has(0));const {x,y}=placements.get(0);
 assert.ok(x-150>=8&&x+150<=382&&y-30>=8&&y+30<=836);
 for(const r of [...bounds,...controls])assert.ok(x+150<=r.left-8||x-150>=r.right+8||y+30<=r.top-8||y-30>=r.bottom+8);
});
