import test from 'node:test';
import assert from 'node:assert/strict';
import {letteringFrame} from '../src/world/lettering-frame.mjs';

test('the English welcome stays readable before a slow transition',()=>{
  assert.equal(letteringFrame(0).english,1);
  assert.equal(letteringFrame(3.5).english,1);
  const mid=letteringFrame(4.3);
  assert.ok(mid.english>.25&&mid.spanish>.25);
});
test('the Spanish welcome persists instead of fading away',()=>{
  for(const seconds of [6,12,30,120])assert.deepEqual(letteringFrame(seconds),{english:0,spanish:1,offset:0});
});
test('reduced motion presents the Spanish lettering immediately',()=>{
  assert.deepEqual(letteringFrame(0,true),{english:0,spanish:1,offset:0});
});
