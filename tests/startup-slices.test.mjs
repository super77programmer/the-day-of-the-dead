import test from 'node:test';
import assert from 'node:assert/strict';
import {runStartupSlices} from '../src/world/startup-slices.mjs';

test('startup work yields at milestones and at the time budget without reordering work',async()=>{
 let ms=0;
 const log=[], payload={town:'complete'};
 function* build(){
  log.push('frontage');ms+=3;yield 'First block built';
  log.push('one');ms+=4;yield;
  log.push('two');ms+=3;yield;
  log.push('three');ms+=1;yield 'Town built';
  return payload;
 }
 const out=await runStartupSlices(build(),{now:()=>ms,yieldToPage:async()=>{log.push('paint');},onProgress:label=>log.push(label)});
 assert.deepEqual(log,['paint','frontage','First block built','paint','one','two','paint','three','Town built','paint']);
 assert.deepEqual(out,{value:payload,workMs:11,maxUnitMs:4,yields:3,unitCount:4});
});

test('startup never reports a milestone that failed building',async()=>{
 const progress=[];
 function* build(){yield 'first';throw new Error('district failed');}
 await assert.rejects(runStartupSlices(build(),{yieldToPage:async()=>{},onProgress:x=>progress.push(x)}),/district failed/);
 assert.deepEqual(progress,['first']);
});

test('the painted opening yields before any background work and names the longest step',async()=>{
 let time=0;
 const events=[];
 function* town(){
  time+=4;events.push('street prefix');
  yield {name:'Build far district',opening:true};
  time+=43;events.push('far district');
  yield {name:'Finish lights'};
  time+=2;events.push('lights');
 }
 const result=await runStartupSlices(town(),{now:()=>time,initialStep:'First block',yieldToPage:async()=>{events.push('paint');},onOpening:()=>events.push('show entrance')});
 assert.deepEqual(events,['paint','street prefix','show entrance','paint','far district','paint','lights']);
 assert.equal(result.maxUnitMs,43);
 assert.equal(result.maxUnitName,'Build far district');
});

test('fast task yields preserve responsiveness without waiting for a whole frame on every batch',async()=>{
 let ms=0;
 const reasons=[];
 function* chunks(){
  ms+=7;yield;
  ms+=7;yield;
  ms+=32;yield;
  ms+=1;yield 'Visible milestone';
  ms+=1;yield {name:'Entrance shown',opening:true};
  ms+=1;yield;
 }
 await runStartupSlices(chunks(),{now:()=>ms,yieldToPage:async reason=>{reasons.push(reason);}});
 assert.deepEqual(reasons,['paint','budget','budget','paint','paint','paint']);
});
