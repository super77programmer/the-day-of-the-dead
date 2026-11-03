import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuideTour} from '../src/guide-tour.mjs';
test('a guide requires consent and a settled arrival before speaking',()=>{
 const shown=[],g=createGuideTour({show:id=>shown.push(id)}),p={id:'home',stationDistance:0,speed:0,blocked:false};
 g.update({...p,now:0});g.update({...p,now:2000});assert.deepEqual(shown,[]);
 g.setEnabled(true);g.update({...p,now:2100});g.update({...p,now:2700});assert.deepEqual(shown,[]);
 g.update({...p,now:2850});assert.deepEqual(shown,['home']);g.update({...p,now:9000});assert.deepEqual(shown,['home']);
});
test('walking, a changed place or an open reading surface cancels a pending arrival',()=>{
 const shown=[],g=createGuideTour({show:id=>shown.push(id)}),p={id:'home',stationDistance:0,speed:0,blocked:false};g.setEnabled(true);
 g.update({...p,now:0});g.update({...p,speed:1,now:600});g.update({...p,now:800});g.update({...p,blocked:true,now:1300});g.update({...p,id:'family',now:1500});g.update({...p,id:'family',now:2300});assert.deepEqual(shown,['family']);
});
test('disabled guides never resume themselves; a reset permits a new visit',()=>{
 const shown=[],g=createGuideTour({show:id=>shown.push(id)}),p={id:'home',stationDistance:0,speed:0,blocked:false};g.setEnabled(true);g.update({...p,now:0});g.setEnabled(false);g.update({...p,now:2000});assert.deepEqual(shown,[]);
 g.setEnabled(true);g.update({...p,now:2100});g.update({...p,now:2900});g.reset();g.update({...p,now:3000});g.update({...p,now:3800});assert.deepEqual(shown,['home','home']);
});
