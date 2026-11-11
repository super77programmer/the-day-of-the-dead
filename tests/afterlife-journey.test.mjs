import test from 'node:test';import assert from 'node:assert/strict';import {JSDOM} from 'jsdom';import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeChapters,createAfterlifeJourney,afterlifeJourneyKey} from '../src/afterlife-journey.mjs';
import {normaliseBackup,mergeBackups,storeBackup} from '../src/journey-backup.mjs';
const {createAfterlifeJourneyUI}=await import(await sourceURL(new URL('../src/afterlife-journey-ui.ts',import.meta.url).pathname));
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
test('ten story stops preserve order, retain progress, and conclude by reconnecting with living people',()=>{
 const storage=memory(),model=createAfterlifeJourney(storage);assert.equal(afterlifeChapters.length,10);assert.equal(model.complete('overlook'),false);
 for(const chapter of afterlifeChapters){assert.equal(model.next.id,chapter.id);assert.ok(chapter.text.length>200&&chapter.reflection.length>40&&chapter.reply.length>40);assert.ok(model.complete(chapter.id));assert.ok(model.complete(chapter.id));}
 assert.ok(model.finished);assert.equal(createAfterlifeJourney(storage).completed.length,10);assert.equal(model.complete('unknown'),false);assert.match(afterlifeChapters.at(-1).reply,/living/);
 const snap=data=>normaliseBackup({application:'dia-de-muertos',version:1,data});
 storeBackup(storage,mergeBackups(snap({story:{version:1,completed:model.completed}}),snap({found:['story']})));
 assert.equal(createAfterlifeJourney(storage).completed.length,10);
 storage.setItem(afterlifeJourneyKey,'broken');assert.equal(createAfterlifeJourney(storage).completed.length,0);
});
test('story actions require the actual stop; Next unlocks per chapter and the final action returns home',()=>{
 const dom=new JSDOM('<main></main><button id="tour-play">Tour</button>'),doc=dom.window.document;globalThis.document=doc;const model=createAfterlifeJourney(null);let near=false,offers=0,returned=0;const visited=[];
 const ui=createAfterlifeJourneyUI({mount:doc.querySelector('main'),model,visit:id=>visited.push(id),near:()=>near,offer:()=>offers++,returnHome:()=>returned++});ui.start();
 assert.equal(doc.querySelector('[data-story-offer]').disabled,true);doc.querySelector('[data-story-offer]').click();assert.equal(model.completed.length,0);
 near=true;ui.sync();
 for(let i=0;i<10;i++){assert.equal(doc.querySelector('[data-story-next]').disabled,true);doc.querySelector('[data-story-offer]').click();assert.equal(doc.querySelector('[data-story-next]').disabled,false);assert.ok(doc.querySelector('[data-story-response]').textContent.length>30);doc.querySelector('[data-story-next]').click();}
 assert.deepEqual(visited,afterlifeChapters.map(c=>c.id));assert.equal(offers,10);assert.equal(returned,1);assert.equal(ui.open,false);assert.equal(doc.querySelector('audio,iframe'),null);
 ui.start();doc.querySelector('[data-story-close]').click();assert.equal(doc.activeElement.id,'tour-play');dom.window.close();
});
