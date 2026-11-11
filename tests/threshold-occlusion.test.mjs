import test from 'node:test';import assert from 'node:assert/strict';
import {hiddenByThreshold} from '../src/world/threshold-occlusion.mjs';
const camera={x:0,y:2.65,z:7.9},sphere=(x,y,z,r=.01)=>({center:{x,y,z},radius:r});
test('opaque mask defers only spheres wholly outside both eye apertures',()=>{
 assert.equal(hiddenByThreshold(sphere(20,2,-20),camera,1),true);
 for(const eye of [-.58,.58]){const depth=28,plane=8.55;assert.equal(hiddenByThreshold(sphere(eye*depth/plane,2.65+.13*depth/plane,7.9-depth),camera,1),false);}
 assert.equal(hiddenByThreshold(sphere(0,2,-1,3),camera,1),false);
 assert.equal(hiddenByThreshold(sphere(20,2,-20),camera,.999),false);
 assert.equal(hiddenByThreshold(sphere(20,2,0),camera,1),false);
 assert.equal(hiddenByThreshold(sphere(1000,2,-20),camera,1),false);
});
test('sampled visible points can never belong to a culled sphere',()=>{
 for(let i=0;i<10000;i++){const s=sphere(Math.sin(i*2.1)*40,2+Math.cos(i*.7)*10,-1-(i%100),.01+(i%17)*.07);if(!hiddenByThreshold(s,camera,1))continue;
 for(let j=0;j<50;j++){const a=j*2.4,y=1-2*j/49,rr=Math.sqrt(1-y*y),x=s.center.x+s.radius*Math.cos(a)*rr,yy=s.center.y+s.radius*y,z=s.center.z+s.radius*Math.sin(a)*rr,t=8.55/(camera.z-z),px=x*t,py=2.65+(yy-2.65)*t;assert.ok([-.58,.58].every(eye=>Math.abs(px-eye)>.54||Math.abs(py-2.78)>.62));}
 }
});
