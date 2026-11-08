import test from 'node:test';import assert from 'node:assert/strict';
import {interiorViewDistance} from '../src/world/interior-view.mjs';
test('closed interior views cull distant town while doorways and exterior views retain their horizon',()=>{
 for(const aspect of [.46,1,1.78,2.3]){
  assert.equal(interiorViewDistance([-35,1.75,11],[1,0,0],aspect,60),22);
  assert.equal(interiorViewDistance([-57,1.75,11],[-1,0,0],aspect,60),22);
  assert.equal(interiorViewDistance([-46,1.75,22],[0,0,1],aspect,60),24);
  assert.equal(interiorViewDistance([-35,1.75,11],[-1,0,0],aspect,60),950);
  assert.equal(interiorViewDistance([-46,1.75,22],[0,0,-1],aspect,60),950);
 }
 for(const p of [[-46,1.75,18],[-35,5,11],[0,1.75,-20],[-60.9,1.75,11]])assert.equal(interiorViewDistance(p,[1,0,0],1.7,60),950);
});
