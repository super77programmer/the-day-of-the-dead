import test from 'node:test';import assert from 'node:assert/strict';import{levelLocations}from '../src/world/level-locations.mjs';
test('six ordered levels occupy distinct places along the actual town route',()=>{
 assert.deepEqual(levelLocations.map(l=>l.id),['home','plaza','workshop','kitchen','graves','garden']);
 for(let i=0;i<levelLocations.length;i++){
  const a=levelLocations[i];assert.ok([...a.position,...a.target].every(Number.isFinite));
  if(i)assert.ok(a.progress>levelLocations[i-1].progress);
  for(const b of levelLocations.slice(i+1))assert.ok(Math.hypot(...a.position.map((v,k)=>v-b.position[k]))>3,'levels must not stack at one location');
 }
});

import * as T from 'three';
test('numbered beacons project inside portrait and landscape views when approaching their level stops',()=>{for(const aspect of [320/844,390/844,768/1024,1366/768])for(const level of levelLocations){const camera=new T.PerspectiveCamera(level.fov+(aspect<.8?7:0),aspect,.045,950);camera.position.fromArray(level.position);const forward=new T.Vector3(level.target[0]-level.position[0],0,level.target[2]-level.position[2]).normalize();camera.position.addScaledVector(forward,-3);camera.lookAt(new T.Vector3(...level.target));camera.updateMatrixWorld();const point=new T.Vector3(...level.beacon).project(camera);assert.ok(Math.abs(point.x)<.85&&Math.abs(point.y)<.85&&point.z<1,`${level.id} at aspect ${aspect} must have a visible beacon`);}});
