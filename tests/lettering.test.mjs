import test from 'node:test';
import assert from 'node:assert/strict';
import {letteringFrame} from '../src/world/lettering-frame.mjs';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
const {createLettering}=await import(await sourceURL(new URL('../src/world/lettering.ts',import.meta.url).pathname));

test('the English welcome stays readable before a slow transition',()=>{
  assert.equal(letteringFrame(0).english,1);
  assert.equal(letteringFrame(12).english,1);
  const mid=letteringFrame(13);
  assert.ok(mid.english>.25&&mid.spanish>.25);
});
test('the Spanish welcome persists instead of fading away',()=>{
  for(const seconds of [14,30,120])assert.deepEqual(letteringFrame(seconds),{english:0,spanish:1,offset:0});
});
test('reduced motion preserves the primary English language',()=>{
  assert.deepEqual(letteringFrame(0,true),{english:1,spanish:0,offset:0});
});

test('titles allocate only visible language geometry and release it after leaving',()=>{
  const scene=new T.Scene(),letters=createLettering(scene),camera=new T.Vector3(0,1.75,-9.5);
  const meshes=()=>{const result=[];scene.traverse(o=>{if(o instanceof T.Mesh)result.push(o);});return result;};
  assert.equal(meshes().length,0,'startup must not eagerly extrude every bilingual title');
  letters.update(0,'street',true,16/9,camera);
  const title=scene.getObjectByName('SpatialLettering-street');assert.equal(title.children.length,1);
  const english=title.children[0];let disposed=false;english.geometry.addEventListener('dispose',()=>disposed=true);
  letters.update(13,'street',true,16/9,camera);assert.equal(title.children.length,2,'the bilingual crossfade is preserved');
  letters.update(14,'street',true,16/9,camera);assert.equal(title.children.length,1);assert.equal(disposed,true);
  const allocated=meshes().reduce((sum,m)=>sum+Object.values(m.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0)+(m.geometry.index?.array.byteLength??0),0);
  assert.ok(allocated<15*1024**2,'one view must not retain the former 104 MiB title collection');
  letters.update(20,'graves',false,16/9,new T.Vector3(61,1.75,-10));assert.equal(title.children.length,0);
  letters.dispose();assert.equal(scene.children.length,0);
});
