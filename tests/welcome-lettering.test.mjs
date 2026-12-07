import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {journeyPose,stops} from '../src/world/journey.mjs';
import {afterlifeStops,afterlifeSpiritStops} from '../src/world/afterlife-layout.mjs';

test('the legacy welcome object is not constructed or rendered at any stop',async()=>{
 const {createLettering}=await import(await sourceURL(fileURLToPath(new URL('../src/world/lettering.ts',import.meta.url))));
 const scene=new T.Scene(),lettering=createLettering(scene);
 const check=label=>{
  assert.equal(scene.getObjectByName('SpatialLettering-street'),undefined,label);
  assert.ok(!scene.children.some(o=>o.position.distanceToSquared(new T.Vector3(0,3.12,-16))<1e-8),label);
 };
 check('fresh shared scene used by the race');
 assert.ok(scene.getObjectByName('SpatialLettering-home'),'the ordinary stop signs stay');
 for(const aspect of [390/844,1366/768]){
  for(const {id,progress} of stops){
   const camera=new T.Vector3(...journeyPose(progress).position);
   lettering.update(0,id,true,aspect,camera);
   check(id);
  }
  for(const {id} of [...afterlifeStops,...afterlifeSpiritStops]){
   lettering.update(15,'underworld',true,aspect,new T.Vector3(58,90,-107));
   check(id);
  }
 }
});
