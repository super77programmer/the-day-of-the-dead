import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { JSDOM } from 'jsdom';
import { normaliseVisit } from '../src/visit-checkpoint.mjs';

const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
function declaration(name){
 const at=source.indexOf('function '+name+'(');
 const end=source.indexOf('\n}',at);
 return source.slice(at,end+2);
}
const js=code=>ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const noop=()=>{};

for(const realm of ['living','afterlife'])test(`reading preserves the ${realm} walking view and its controls`,()=>{
 const {window}=new JSDOM('<main><button id="menu-button"></button></main><section hidden><h1 id="reading-title" tabindex="-1"></h1></section><div id="rail"></div><p id="world-error"></p>',{url:'https://classroom.invalid'});
 const document=window.document;
 const world={exploringUnderworld:realm==='afterlife',camera:{position:[58,84.25,-188]},setPaused:paused=>calls.push(['paused',paused])};
 const calls=[];
 const context=vm.createContext({
  world,readingMode:false,readingMusicConsent:false,worldEntryRequest:0,checkpointDelay:null,ending:false,exploring:realm==='living',heldTravel:new Set(),manualUntil:0,
  travel:{distance:72},timeline:{scrollTrigger:{disable:noop,enable:noop,refresh:noop}},
  inputObserver:{disable:()=>calls.push('disable-scroll'),enable:()=>calls.push('enable-scroll')},
  visitControls:{close:noop,attachNavElement:noop},mountReadingGuide:noop,musicLibrary:{stopExternal:noop},readingMotion:{enter:noop,leave:noop},
  persistVisit:force=>calls.push(['save',force]),stopFilmMusic:noop,stopConcertMusic:noop,pauseTour:noop,cancelHostStory:noop,
  dialog:{open:false},checkpoint:{open:false},stopTravel:noop,clearTouch:noop,syncCheckpointHud:noop,refreshCityAudio:noop,
  exitUnderworldExplore:()=>assert.fail('Reading must retain the realm'),setExplore:()=>assert.fail('Reading must retain walking mode'),
  placeAt:()=>assert.fail('Returning from Reading must retain the camera'),scrollForDistance:d=>d*10,scrollWindowTo:y=>calls.push(['scroll',y]),
  document,reading:document.querySelector('section'),experience:document.querySelector('main'),rail:document.querySelector('#rail'),
  history:window.history,location:window.location,$:selector=>document.querySelector(selector),
 });
 vm.runInContext(js(declaration('toggleRead')),context);
 vm.runInContext('toggleRead(true)',context);
 assert.equal(window.location.hash,'#read');
 assert.equal(document.querySelector('main').hidden,true);
 vm.runInContext('toggleRead(false)',context);
 assert.deepEqual(calls,[['save',true],['paused',true],'disable-scroll',['scroll',0],['scroll',720],['paused',false]]);
 assert.equal(window.location.hash,'');
 assert.equal(document.querySelector('main').hidden,false);
 assert.equal(document.activeElement.id,'menu-button');
 assert.equal(context.world.exploringUnderworld,realm==='afterlife');
 assert.equal(context.exploring,realm==='living');
 window.close();
});

test('Continue updates immediately on a new checkpoint and identical saves cause no extra writes',()=>{
 const resumeVisit={hidden:true,textContent:''};
 const logs=[];
 const context=vm.createContext({
  normaliseVisit,savedVisit:null,resumeVisit,storage:{},writeVisit:(storage,value)=>{logs.push(value);return true;},
  nightPlaces:[{id:'memorial-market',title:'Mercado de Recuerdos'}],underworldShort:{concert:'Grand Opera'},shortName:id=>id,
 });
 vm.runInContext(js(declaration('saveCurrentVisit')+'\n'+declaration('syncResumeVisit')),context);
 vm.runInContext("saveCurrentVisit({version:1,world:'living',checkpoint:'street',directPlace:'memorial-market'})",context);
 assert.equal(resumeVisit.hidden,false);
 assert.equal(resumeVisit.textContent,'Continue · Mercado de Recuerdos');
 vm.runInContext("saveCurrentVisit({version:1,world:'living',checkpoint:'street',directPlace:'memorial-market'})",context);
 vm.runInContext("saveCurrentVisit({version:1,world:'afterlife',checkpoint:'concert'})",context);
 assert.equal(resumeVisit.textContent,'Continue · Grand Opera');
 assert.equal(logs.length,2);
});

test('returning from the Afterlife immediately saves the Living World checkpoint',()=>{
 let buttonFocused=false;
 const saved=[];
 const context=vm.createContext({
  currentChapter:'garden',savedVisit:{version:1,world:'afterlife',checkpoint:'concert',discovered:['afterlife:concert']},
  quality:'low',ambient:false,studyGameMode:true,exitUnderworldExplore:noop,
  saveCurrentVisit:value=>saved.push(normaliseVisit(value)),
  ending:false,document:{},restoreDrawerFocus:()=>{buttonFocused=true;},
 });
 vm.runInContext(js(declaration('returnToLivingWorld')+'\n'+declaration('persistVisitCheckpoint')),context);
 vm.runInContext('returnToLivingWorld()',context);
 assert.deepEqual(saved,[{
  version:1,world:'living',checkpoint:'garden',settings:{quality:'low',motion:false,challenges:true},
  discovered:['afterlife:concert','living:garden']
 }]);
 assert.equal(buttonFocused,true);
});
