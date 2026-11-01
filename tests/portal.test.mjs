import test from 'node:test';
import assert from 'node:assert/strict';
import { portalFrame } from '../src/portal-frames.mjs';

test('the first frame presents the whole skull and the final frame passes through its eye',()=>{
  const first=portalFrame(0,1.6),last=portalFrame(1,1.6);
  assert.equal(first.opacity,1);assert.equal(last.opacity,0);
  assert.ok(first.camera.z>9);assert.ok(last.camera.z<0);
  assert.equal(last.camera.x,-.78);assert.equal(last.camera.y,.5);
});
test('camera advance is monotonic and aligns with the eye before crossing the face',()=>{
  let previous=Infinity;
  for(let i=0;i<=100;i++){const f=portalFrame(i/100,1.6);assert.ok(f.camera.z<=previous);previous=f.camera.z;if(f.camera.z<1){assert.equal(f.camera.x,-.78);assert.equal(f.camera.y,.5);}}
});
test('mobile framing pulls the camera back and every frame remains finite',()=>{
  assert.ok(portalFrame(0,.46).camera.z>portalFrame(0,1.6).camera.z);
  for(const aspect of [.25,.46,1,2.4])for(const p of [-2,0,.25,.5,.9,1,3]){const f=portalFrame(p,aspect);assert.ok(Object.values(f.camera).every(Number.isFinite));assert.ok(f.opacity>=0&&f.opacity<=1);}
});
test('scrubbing backward returns exactly the same frame without accumulating drift',()=>{
  const a=portalFrame(.42,.8);portalFrame(.95,.8);assert.deepEqual(portalFrame(.42,.8),a);
  assert.deepEqual(portalFrame(-1,1),portalFrame(0,1));assert.deepEqual(portalFrame(2,1),portalFrame(1,1));
});
