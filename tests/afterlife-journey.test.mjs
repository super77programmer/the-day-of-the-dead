import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeChapters,createAfterlifeJourney,afterlifeJourneyKey} from '../src/afterlife-journey.mjs';
import {normaliseBackup,mergeBackups,storeBackup} from '../src/journey-backup.mjs';

const {createAfterlifeJourneyUI}=await import(await sourceURL(new URL('../src/afterlife-journey-ui.ts',import.meta.url).pathname));
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};

test('Grand Opera Afterlife story preserves two-stop order (terrace -> concert) with nothing after the opera theater',()=>{
 const storage=memory(),model=createAfterlifeJourney(storage);
 assert.deepEqual(afterlifeChapters.map(c=>c.id),['terrace','concert']);
 assert.equal(model.complete('unknown'),false);
 for(const chapter of afterlifeChapters){
  assert.equal(model.next.id,chapter.id);
  assert.ok(chapter.text.length>150&&chapter.reflection.length>30&&chapter.reply.length>30);
  assert.ok(model.complete(chapter.id));
 }
 assert.ok(model.finished);
 assert.equal(createAfterlifeJourney(storage).completed.length,2);
 const snap=data=>normaliseBackup({application:'dia-de-muertos',version:1,data});
 storeBackup(storage,mergeBackups(snap({story:{version:1,completed:model.completed}}),snap({found:['story']})));
 assert.equal(createAfterlifeJourney(storage).completed.length,2);
 storage.setItem(afterlifeJourneyKey,'broken');
 assert.equal(createAfterlifeJourney(storage).completed.length,0);
});

test('concert finish action is available immediately and returns home cleanly without post-opera blockers',()=>{
 const dom=new JSDOM('<main></main><button id="tour-play">Tour</button>'),doc=dom.window.document;globalThis.document=doc;
 const model=createAfterlifeJourney(null);let near=false,returned=0;const visited=[];
 const ui=createAfterlifeJourneyUI({mount:doc.querySelector('main'),model,visit:id=>visited.push(id),near:()=>near,changed:()=>{},returnHome:()=>returned++});
 ui.start();
 assert.equal(doc.querySelector('[data-act="give"]').disabled,true);
 near=true;ui.sync();
 doc.querySelector('[data-activity-text]').value='Abuela Rosa';
 doc.querySelector('[data-act="give"]').click();
 doc.querySelector('[data-story-next]').click();
 assert.equal(ui.stop,'concert');
 assert.equal(doc.querySelector('[data-story-next]').disabled,false,'concert completion requires no post-opera errand');
 doc.querySelector('[data-act="beat"]').click();
 doc.querySelector('[data-story-next]').click();
 assert.deepEqual(visited,['terrace','concert']);
 assert.equal(returned,1);
 assert.equal(ui.open,false);
 dom.window.close();
});

test('a new dedication is editable and requires an explicit lantern handoff without losing concert progress',()=>{
 const storage=memory(),model=createAfterlifeJourney(storage,{rememberDedication:()=>true});
 model.act('terrace','give:Old name');model.complete('concert');
 model.beginLantern('New name');
 assert.equal(model.activity('terrace').text.value,'New name');
 assert.equal(model.activity('terrace').done,false);
 assert.ok(!model.completed.includes('terrace'));
 assert.ok(model.completed.includes('concert'));
 const restored=createAfterlifeJourney(storage,{restoreDedication:true,rememberDedication:()=>true});
 assert.equal(restored.activity('terrace').text.value,'New name');
 const dom=new JSDOM('<main></main><button id="tour-play">Tour</button>');globalThis.document=dom.window.document;
 const ui=createAfterlifeJourneyUI({mount:document.querySelector('main'),model:restored,visit:()=>{},near:()=>true,changed:()=>{},returnHome:()=>{}});
 ui.start(true);
 const input=document.querySelector('[data-activity-text]');
 assert.equal(input.value,'New name');
 input.value='Changed name';
 document.querySelector('[data-act="give"]').click();
 assert.equal(restored.activities.terrace.name,'Changed name');
 assert.equal(restored.activity('terrace').done,true);
 dom.window.close();
});

test('the lantern handoff offers a walk to the opera house before the concert card',()=>{
 const model=createAfterlifeJourney(memory()),visited=[];let followed=0;
 const dom=new JSDOM('<main></main><button id="tour-play">Tour</button>');globalThis.document=dom.window.document;
 const ui=createAfterlifeJourneyUI({mount:document.querySelector('main'),model,visit:id=>visited.push(id),near:()=>true,changed:()=>{},followTheatre:()=>followed++,returnHome:()=>{}});
 ui.start(true);document.querySelector('[data-act="give"]').click();
 assert.equal(model.next.id,'concert');
 assert.match(document.querySelector('[data-story-next]').textContent,/opera house together/);
 document.querySelector('[data-story-next]').click();
 assert.equal(followed,1);assert.equal(ui.open,false);assert.deepEqual(visited,['terrace']);
 dom.window.close();
});

test('explicit theatre arrival keeps repeat and completed journeys at the concert without resetting progress',()=>{
 for(const completed of [['terrace','concert']]){
  const storage=memory();storage.setItem(afterlifeJourneyKey,JSON.stringify({version:1,completed}));
  const model=createAfterlifeJourney(storage),before=model.completed,visited=[];
  const dom=new JSDOM('<main></main><button id="tour-play">Tour</button>');globalThis.document=dom.window.document;
  const ui=createAfterlifeJourneyUI({mount:document.querySelector('main'),model,visit:id=>visited.push(id),near:()=>true,changed:()=>{},returnHome:()=>{}});
  ui.start(true);
  assert.equal(ui.startAt('concert'),true);
  assert.equal(ui.stop,'concert');assert.equal(ui.open,true);assert.equal(visited.at(-1),'concert');
  assert.deepEqual(model.completed,before);
  const oldVisits=visited.length;assert.equal(ui.startAt('missing-place'),false);assert.equal(ui.stop,'concert');assert.equal(visited.length,oldVisits);
  dom.window.close();
 }
});


test('legacy fifteen-stop progress migrates to the opera story without automatically restoring its dedication',()=>{
 const storage=memory();storage.setItem('dia-afterlife-journey-v1',JSON.stringify({version:1,completed:['terrace','concert','bakery'],activities:{terrace:{given:true,name:'Private past name'},concert:{beats:8},bakery:{baked:true}}}));
 const model=createAfterlifeJourney(storage);
 assert.deepEqual(model.completed,['terrace','concert']);assert.equal(model.activities.terrace.name,'');
 assert.equal(model.activities.terrace.given,true);assert.equal(model.activities.concert.beats,1);
 assert.equal(storage.getItem('dia-afterlife-journey-v1'),null);assert.ok(storage.getItem(afterlifeJourneyKey));
});

test('Afterlife handoff keeps progress but persists names only with explicit browser consent',()=>{
 const storage=memory(),model=createAfterlifeJourney(storage);
 model.act('terrace','give:Only this page');assert.equal(model.activities.terrace.name,'Only this page');
 assert.equal(JSON.parse(storage.getItem(afterlifeJourneyKey)).activities.terrace.name,'');
 const restored=createAfterlifeJourney(storage);assert.deepEqual(restored.completed,['terrace']);assert.equal(restored.activities.terrace.name,'');
});
