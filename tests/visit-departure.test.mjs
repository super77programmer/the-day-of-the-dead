import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {JSDOM} from 'jsdom';
import {saveMemory} from '../src/memories.mjs';
import {journeyPose,stops} from '../src/world/journey.mjs';
import {createRouteMeasure} from '../src/world/travel.mjs';

const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
function declaration(name){
 const at=source.indexOf('function '+name+'('),end=source.indexOf('\n}',at)+2;
 assert.ok(at>=0&&end>at);return source.slice(at,end);
}
const javascript=code=>ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;

for(const retained of [null,{dedication:'A saved name'}])test(`the guided tour waits for Release with ${retained?'a saved dedication':'a fresh profile'}`,()=>{
 const dom=new JSDOM('<section id="drawer-content"></section>'),document=dom.window.document;
 const content=document.querySelector('section'),calls=[],storage=new Map();
 const context=vm.createContext({document,content,world:{setMemory(){},setLanternName(){},exploringUnderworld:false},ending:false,
  memory:retained,memoryDeparture:false,theatreCrossingPending:false,readingMode:false,currentChapter:'garden',placeAt:position=>calls.push('garden:'+position),
  storage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)},saveMemory,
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
 assert.equal(document.querySelector('input').value, retained?.dedication??'');
 assert.equal(document.activeElement.id,'dedication');
 const input=document.querySelector('input');input.value='Abuela María';
 input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
 assert.equal(calls.includes('depart'),false);
 document.querySelector('form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
 assert.equal(calls.filter(c=>c==='depart').length,1);
 assert.equal(context.memory.dedication,'Abuela María');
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

test('the guided tour stops at the Playroom once and holds the scene during the disc interaction',()=>{
 const route=createRouteMeasure(journeyPose);
 const ddeStopProgress=stops.find(stop=>stop.id==='playroom').progress;
 const ddeStopDistance=route.distanceAt(ddeStopProgress);
 const calls=[];
 const context=vm.createContext({
  world:{setScoreTime(){},setProgress:()=>calls.push('move')},
  concertPlayer:{clock:{duration:120,state:1,index:0}},concertIndex:0,scoreTourEnabled:true,
  dialog:{open:false},checkpoint:{open:false},cdModal:{open:false},ps5Modal:{open:false},
  readingMode:false,document:{hidden:false},pendingResumeDistance:null,
  musicTour:{frame:()=>({phase:'living',distance:ddeStopDistance+1})},
  playbackTime:(_clock,now)=>now/1000,scoreAppliedKey:'',scorePhase:'living',
  bridgeCaption:{},ddeTourStopOffered:false,ddeStopProgress,ddeStopDistance,
  travel:{distance:ddeStopDistance-1},route,syncChapter(){},
  $:selector=>selector,
  placeAt:progress=>{calls.push(progress);context.travel.distance=route.distanceAt(progress);},
  openCdModal:opener=>{calls.push(opener);context.cdModal.open=true;},
 });
 vm.runInContext(javascript(declaration('advanceMusicTour')),context);
 vm.runInContext('advanceMusicTour(1000);advanceMusicTour(2000)',context);
 assert.deepEqual(calls,[ddeStopProgress,'#tour-play']);
 context.cdModal.open=false;
 vm.runInContext('advanceMusicTour(3000)',context);
 assert.deepEqual(calls,[ddeStopProgress,'#tour-play','move']);
});
