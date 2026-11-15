import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';import {sourceURL} from './helpers/source-loader.mjs';
import {walkthrough} from './helpers/afterlife-walkthrough.mjs';
import {afterlifeChapters,createAfterlifeJourney,afterlifeJourneyKey} from '../src/afterlife-journey.mjs';
import {normaliseBackup,mergeBackups,storeBackup} from '../src/journey-backup.mjs';
const {createAfterlifeJourneyUI}=await import(await sourceURL(new URL('../src/afterlife-journey-ui.ts',import.meta.url).pathname));
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
test('fifteen story stops preserve order, retain progress, and conclude by reconnecting with living people',()=>{
 const storage=memory(),model=createAfterlifeJourney(storage);assert.equal(afterlifeChapters.length,15);assert.equal(model.complete('overlook'),false);
 for(const chapter of afterlifeChapters){assert.equal(model.next.id,chapter.id);assert.ok(chapter.text.length>200&&chapter.reflection.length>40&&chapter.reply.length>40);assert.ok(model.complete(chapter.id));assert.ok(model.complete(chapter.id));}
 assert.ok(model.finished);assert.equal(createAfterlifeJourney(storage).completed.length,15);assert.equal(model.complete('unknown'),false);assert.match(afterlifeChapters.at(-1).reply,/living/);
 const snap=data=>normaliseBackup({application:'dia-de-muertos',version:1,data});
 storeBackup(storage,mergeBackups(snap({story:{version:1,completed:model.completed}}),snap({found:['story']})));
 assert.equal(createAfterlifeJourney(storage).completed.length,15);
 storage.setItem(afterlifeJourneyKey,'broken');assert.equal(createAfterlifeJourney(storage).completed.length,0);
});
test('each stop is finished by doing its own activity at the stop; Next unlocks per chapter and the last returns home',()=>{
 const dom=new JSDOM('<main></main><button id="tour-play">Tour</button>'),doc=dom.window.document;globalThis.document=doc;const model=createAfterlifeJourney(null);let near=false,changes=0,returned=0;const visited=[];
 const ui=createAfterlifeJourneyUI({mount:doc.querySelector('main'),model,visit:id=>visited.push(id),near:()=>near,changed:()=>changes++,returnHome:()=>returned++});ui.start();
 const press=value=>{const [key,...rest]=value.split(':');const input=doc.querySelector('[data-activity-text]');if(input&&key==='give'){input.value=rest.join(':');doc.querySelector('[data-act="give"]').click();}else doc.querySelector('[data-act="'+value+'"]').click();};
 assert.ok([...doc.querySelectorAll('[data-activity] button')].every(b=>b.disabled));press('give:Someone');assert.equal(model.completed.length,0);assert.match(doc.querySelector('[data-story-hint]').textContent,/Move closer/);
 near=true;ui.sync();const seen=new Set();
 for(const chapter of afterlifeChapters){
  assert.equal(doc.querySelector('[data-story-next]').disabled,true);assert.equal(doc.querySelector('[data-activity] h3').textContent,chapter.action);
  const controls=[...doc.querySelectorAll('[data-activity] [data-act]')].map(b=>b.dataset.act).join('|');assert.ok(!seen.has(controls),'activity controls are unique to '+chapter.id);seen.add(controls);
  const steps=walkthrough[chapter.id];steps.slice(0,-1).forEach(press);assert.equal(doc.querySelector('[data-story-next]').disabled,true,chapter.id+' needs every step');press(steps.at(-1));
  assert.equal(doc.querySelector('[data-story-next]').disabled,false);assert.ok(doc.querySelector('[data-story-response]').textContent.length>30);assert.ok(doc.querySelector('[data-activity-status]').textContent.length>10);doc.querySelector('[data-story-next]').click();}
 assert.deepEqual(visited,afterlifeChapters.map(c=>c.id));assert.equal(changes,45);assert.equal(returned,1);assert.equal(ui.open,false);assert.equal(doc.querySelector('audio,iframe'),null);
 ui.start();assert.equal(doc.querySelector('[data-activity-text]').value,'Abuela Rosa');doc.querySelector('[data-story-close]').click();assert.equal(doc.activeElement.id,'tour-play');dom.window.close();
});

test('a new dedication is editable and requires an explicit lantern handoff without losing other progress',()=>{
 const storage=memory(),model=createAfterlifeJourney(storage);model.act('terrace','give:Old name');model.complete('concert');model.complete('overlook');
 model.beginLantern('New name');assert.equal(model.activity('terrace').text.value,'New name');assert.equal(model.activity('terrace').done,false);assert.ok(!model.completed.includes('terrace'));assert.ok(model.completed.includes('overlook'));
 const restored=createAfterlifeJourney(storage);assert.equal(restored.activity('terrace').text.value,'New name');
 const dom=new JSDOM('<main></main><button id="tour-play">Tour</button>');globalThis.document=dom.window.document;
 const ui=createAfterlifeJourneyUI({mount:document.querySelector('main'),model:restored,visit:()=>{},near:()=>true,changed:()=>{},returnHome:()=>{}});ui.start(true);
 const input=document.querySelector('[data-activity-text]');assert.equal(input.value,'New name');input.value='Changed name';document.querySelector('[data-act="give"]').click();assert.equal(restored.activities.terrace.name,'Changed name');assert.equal(restored.activity('terrace').done,true);
 assert.equal(document.querySelector('[data-activity-text]').disabled,false);document.querySelector('[data-activity-text]').value='Another name';document.querySelector('[data-act="give"]').click();assert.equal(restored.activities.terrace.name,'Another name');dom.window.close();
});

test('the lantern handoff offers a walk to the theatre before the next story card',()=>{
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
 for(const completed of [['terrace','concert'],afterlifeChapters.map(c=>c.id)]){
  const storage=memory();storage.setItem(afterlifeJourneyKey,JSON.stringify({version:1,completed}));
  const model=createAfterlifeJourney(storage),before=model.completed,visited=[];
  const dom=new JSDOM('<main></main><button id="tour-play">Tour</button>');globalThis.document=dom.window.document;
  const ui=createAfterlifeJourneyUI({mount:document.querySelector('main'),model,visit:id=>visited.push(id),near:()=>true,changed:()=>{},returnHome:()=>{}});
  ui.start(true);
  assert.equal(ui.startAt('concert'),true);
  assert.equal(ui.stop,'concert');assert.equal(ui.open,true);assert.equal(visited.at(-1),'concert');
  assert.deepEqual(model.completed,before,'showing a completed concert does not clear any saved discovery');
  const oldVisits=visited.length;assert.equal(ui.startAt('missing-place'),false);assert.equal(ui.stop,'concert');assert.equal(visited.length,oldVisits);
  dom.window.close();
 }
});
