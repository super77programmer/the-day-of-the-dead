import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {JSDOM} from 'jsdom';
import {createMemorySession,saveMemory} from '../src/memories.mjs';

const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
function declaration(name){
 const at=source.indexOf('function '+name+'('),end=source.indexOf('\n}',at)+2;
 assert.ok(at>=0&&end>at);return source.slice(at,end);
}
const javascript=code=>ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;

for(const retained of [null,{dedication:'A saved name'}])test(`the guided tour waits for Release with ${retained?'a saved dedication':'a fresh profile'}`,()=>{
 const dom=new JSDOM('<section id="drawer-content"></section>'),document=dom.window.document;
 const content=document.querySelector('section'),calls=[],records=new Map();
 const storage={setItem:(key,value)=>records.set(key,value),getItem:key=>records.get(key),removeItem:key=>records.delete(key)};
 if(retained)saveMemory(storage,retained.dedication,{persist:true});
 const memorySession=createMemorySession(storage);
 const context=vm.createContext({document,content,world:{setMemory(){},setLanternName(){},exploringUnderworld:false},ending:false,
  memory:memorySession.current,memorySession,memoryDeparture:false,theatreCrossingPending:false,readingMode:false,currentChapter:'garden',placeAt:position=>calls.push('garden:'+position),
  afterlifeStory:{beginLantern(){}},syncAfterlifeActivities(){},announce(){},
  detachMusicTour:()=>calls.push('detach'),concertPlayer:{pause:()=>calls.push('pause')},visitControls:{close(){}},
  cancelHostStory(){},stopTravel(){},pauseTour(){},
  heading:(title,body)=>'<h2>'+title+'</h2>'+body,icon:()=>'',
  showDrawer:html=>{content.innerHTML=html;calls.push('form');},
  $:selector=>document.querySelector(selector),dialog:{close:()=>calls.push('close')},
  beginCrossing:()=>calls.push('depart'),jumpTo:()=>calls.push('jump'),
  setTimeout:()=>assert.fail('dedication must not start a countdown')});
 vm.runInContext(javascript(['showMemory','finishJourney','finishGuidedLivingTour'].map(declaration).join('\n')),context);
 const start=source.indexOf("content.addEventListener('submit',"),end=source.indexOf('\ndocument.querySelectorAll',start);
 vm.runInContext(javascript(source.slice(start,end)),context);
 vm.runInContext('finishGuidedLivingTour()',context);
 assert.deepEqual(calls,['garden:1','detach','pause','form']);
 assert.equal(context.theatreCrossingPending,true);
 assert.equal(document.querySelector('#dedication').value,'');
 assert.equal(document.querySelector('#saved-memory-notice').hidden,!retained);
 assert.equal(document.querySelector('#remember-memory').checked,false);
 assert.equal(document.activeElement.id,'dedication');
 const input=document.querySelector('input');input.value='Abuela María';
 input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
 assert.equal(calls.includes('depart'),false);
 document.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
 assert.equal(calls.filter(c=>c==='depart').length,1);
 assert.equal(context.memory.dedication,'Abuela María');
 assert.equal(memorySession.hasSaved,false);
 assert.equal(calls.includes('jump'),false,'a ready visitor should not take another timed town route');
});

test('music tour seeks to its retained distance before applying a frame',()=>{
 let sampled=0,applied=0,departures=0;const seeks=[];
 const context=vm.createContext({world:{setScoreTime(){},setProgress(){applied++;},studying:false},
  concertPlayer:{clock:{duration:120,state:2,index:0,time:0},seek:t=>seeks.push(t)},
  concertIndex:0,scoreTourEnabled:true,dialog:{open:false},checkpoint:{open:false},cdModal:{open:false},ps5Modal:{open:false},readingMode:false,
  document:{hidden:false},pendingResumeDistance:75,musicTour:{timeAtDistance:(d,duration)=>d/duration,frame:()=>{sampled++;return{phase:'crossing'};}},
  playbackTime:()=>0,scoreAppliedKey:'',finishGuidedLivingTour:()=>departures++});
 vm.runInContext(javascript(declaration('advanceMusicTour')),context);
 vm.runInContext('advanceMusicTour(0)',context);
 assert.deepEqual(seeks,[75/120]);assert.equal(sampled,0);assert.equal(applied,0);
 vm.runInContext('advanceMusicTour(1)',context);
 assert.equal(departures,1,'the soundtrack reaches the same visitor-controlled departure gate');
});
