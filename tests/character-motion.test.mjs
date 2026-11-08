import test from 'node:test';
import assert from 'node:assert/strict';
import {residentTorsoGeometry,residentLimbGeometry,smoothLook} from '../src/world/character-geometry.mjs';

test('look smoothing is independent of frame rate and never overshoots',()=>{
  for(const target of [-4,-.4,2,7]){
    let a=0,b=0;
    for(let i=0;i<60;i++)a=smoothLook(a,target,1/60);
    for(let i=0;i<30;i++)b=smoothLook(b,target,1/30);
    assert.ok(Math.abs(a-b)<1e-12);assert.ok(Math.abs(a-target)<1e-7);
    assert.equal(smoothLook(a,target,0),a);
    assert.ok(smoothLook(0,target,.05)/target>0&&smoothLook(0,target,.05)/target<1);
  }
});

test('rounded character segments preserve the existing human rig dimensions',()=>{
  const limb=residentLimbGeometry(),torso=residentTorsoGeometry();
  limb.computeBoundingBox();torso.computeBoundingBox();
  assert.ok(Math.abs(limb.boundingBox.max.y-.5)<1e-6);assert.ok(Math.abs(limb.boundingBox.min.y+.5)<1e-6);
  assert.ok(torso.boundingBox.min.y>.86&&torso.boundingBox.max.y<1.37);
  assert.ok(torso.boundingBox.max.x<.21,'the body stays within the authored clearance');
  for(const geometry of [limb,torso]){assert.ok(geometry.attributes.normal);assert.ok(geometry.attributes.position.count<1000);assert.ok(Array.from(geometry.attributes.position.array).every(Number.isFinite));geometry.dispose();}
});
