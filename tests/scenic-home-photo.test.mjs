import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scenicHomePhotoOffset} from '../src/world/scenic-home-photo.mjs';

test('the scenic photo eases out of its original pose and returns without a start or end jump',()=>{
 assert.deepEqual(scenicHomePhotoOffset(0),{y:0,z:0});
 assert.deepEqual(scenicHomePhotoOffset(1),{y:0,z:0});
 const eased=t=>t*t*(3-2*t);
 const distances=Array.from({length:85},(_,i)=>scenicHomePhotoOffset(eased(i/84)));
 for(let i=1;i<distances.length;i++){
  assert.ok(Math.hypot(distances[i].y-distances[i-1].y,distances[i].z-distances[i-1].z)<.005);
 }
 assert.ok(scenicHomePhotoOffset(.5).y>.06,'keep a deliberate lift rather than going static');
});
