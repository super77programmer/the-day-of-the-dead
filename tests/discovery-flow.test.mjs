import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {createProjectAdventure} from '../src/project-games.mjs';
import {stops} from '../src/world/journey.mjs';
import {highlightStops} from '../src/tour-playback.mjs';
const root=new URL('../',import.meta.url).pathname;
const {createFieldQuestions}=await import(await sourceURL(root+'src/field-questions.ts'));
const {createWorldStudyUI}=await import(await sourceURL(root+'src/world-study-ui.ts'));
const {createLearningObjects}=await import(await sourceURL(root+'src/world/learning-objects.ts'));
const {townMapHTML}=await import(await sourceURL(root+'src/town-map.ts'));
function setup(storageOverride){
 const dom=new JSDOM('<div id="experience"></div><canvas></canvas>',{url:'https://example.test'});
 for(const key of ['window','document','HTMLElement','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement','HTMLButtonElement','HTMLFormElement','Element','Node','KeyboardEvent','FormData'])globalThis[key]=dom.window[key];
 const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:t=>({width:String(t).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 dom.window.HTMLCanvasElement.prototype.getContext=()=>context;
 const mount=document.getElementById('experience'),storage=storageOverride===undefined?dom.window.localStorage:storageOverride,model=createProjectAdventure(storage);
 let legacyAnswers=0,blocked=false,html='',clue='';
 const objects=createLearningObjects(new T.Scene(),document.createElement('div'),document.querySelector('canvas'),{activityAnswer(){},request(){},change(){},piece(){},answer(){legacyAnswers++;return 'inactive';}});
 const world={studyState:objects.state,studyPage:objects.pageBy,studyQuiz:objects.setQuiz,studyAnswer:objects.answer,setInteractionBlocked(value){blocked=value;}};
 const ui=createWorldStudyUI({mount,world:()=>world,open(){},close(){},show(){},announce(){},legacyQuiz:()=>false,returnQuestion(){objects.close();ui.sync();field.open(clue);}});
 const field=createFieldQuestions({mount,storage,model,world:()=>world,prepare(){},inspect(id){clue=id;objects.open(id);ui.sync();ui.showQuestionReturn(true);},show(value){html=value;},announce(){}});
 return {dom,mount,storage,model,objects,ui,field,get html(){return html;},get blocked(){return blocked;},get legacyAnswers(){return legacyAnswers;}};
}
test('a discovered question survives clue inspection, saves its answer and reloads at the next task',()=>{
 const h=setup();h.field.open('story');assert.equal(h.blocked,true);
 document.querySelector('[data-field-inspect]').click();assert.equal(h.field.active,false);
 assert.equal(document.getElementById('study-quiz').hidden,true,'inactive six-level Discover quiz must not appear in clues');
 assert.equal(document.getElementById('study-return-question').hidden,false);
 document.getElementById('study-return-question').click();assert.equal(h.field.active,true);
 document.querySelector(`[data-field-answer="${h.model.step('story').correct}"]`).click();
 assert.equal(h.legacyAnswers,0);assert.equal(h.model.round('story'),1);
 h.field.notebook();assert.match(h.html,/1 answers kept/);assert.match(h.html,/progress is saved/);
 const reloaded=createProjectAdventure(h.storage);assert.equal(reloaded.round('story'),1);
 h.objects.dispose();h.dom.window.close();
});
test('question shortcuts preserve browser modifiers and retain keyboard focus in the card',()=>{
 const h=setup();h.field.update({id:'story',name:'The story room'},false);
 for(const modifier of ['ctrlKey','metaKey','altKey']){const key=new KeyboardEvent('keydown',{key:'e',[modifier]:true,cancelable:true,bubbles:true});document.dispatchEvent(key);assert.equal(key.defaultPrevented,false);assert.equal(h.field.active,false);}
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'e',cancelable:true,bubbles:true}));assert.equal(h.field.active,true);
 const card=document.getElementById('field-question'),buttons=card.querySelectorAll('button');buttons[buttons.length-1].focus();document.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',cancelable:true,bubbles:true}));assert.equal(document.activeElement,buttons[0]);
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',cancelable:true,bubbles:true}));assert.equal(h.field.active,false);assert.equal(h.blocked,false);
 h.objects.dispose();h.dom.window.close();
});
test('unavailable and failing storage show session-only progress and an export action',()=>{
 for(const storage of [null,{getItem(){return null;},setItem(){throw Error('Quota exceeded');}}]){
  const h=setup(storage);h.field.open('story');h.field.notebook();assert.equal(h.model.saved,false);assert.match(h.html,/Progress is kept for this visit only/);assert.doesNotMatch(h.html,/progress is saved in this browser/);assert.match(h.html,/data-field-export/);h.objects.dispose();h.dom.window.close();
 }
});
test('world-only help excludes question instructions and the optional map retains all destinations',async()=>{
 const h=setup(),main=await readFile(root+'src/main.ts','utf8'),css=await readFile(root+'src/audit-improvements.css','utf8');
 const style=document.createElement('style');style.textContent=css;document.head.append(style);h.mount.dataset.questions='false';h.mount.innerHTML=main.match(/<p class="walk-help">[\s\S]*?<\/p>/)[0];
 assert.equal(window.getComputedStyle(document.querySelector('.question-walk-help')).display,'none');assert.notEqual(window.getComputedStyle(document.querySelector('.world-walk-help')).display,'none');
 h.mount.innerHTML=townMapHTML([73,1.75,-43],'garden-boulevard');assert.equal(h.mount.querySelectorAll('.map-more [data-map-stop]').length,31);assert.equal(h.mount.querySelector('.map-you').getAttribute('cx'),'73');
 assert.ok(highlightStops.every(id=>stops.some(s=>s.id===id)));assert.equal(stops.length,31);
 h.objects.dispose();h.dom.window.close();
});
test('town textures render neutral pixels while stalled and accept ordinary loaded images',async()=>{
 const h=setup(),requests=[],load=T.TextureLoader.prototype.load;
 T.TextureLoader.prototype.load=function(url,onLoad,_progress,onError){requests.push({url,onLoad,onError});return new T.Texture();};
 try{
  const {createPalette}=await import(await sourceURL(root+'src/world/materials.ts'));
  const {createTownMaterials,townTextureRevision}=await import(await sourceURL(root+'src/world/town-materials.ts'));
  const materials=createTownMaterials(createPalette());assert.equal(requests.length,6);
  assert.equal(materials.plaster.map.image.width,1);assert.equal(materials.plaster.map.isDataTexture,undefined,'HTML images must use the regular texture upload path');
  const image=document.createElement('img');image.width=256;image.height=256;const loaded=new T.Texture(image),before=townTextureRevision();requests[0].onLoad(loaded);
  assert.equal(materials.plaster.map.image,image);assert.equal(townTextureRevision(),before+1);
  requests[1].onError();assert.equal(materials.plaster.normalMap.image.width,1,'a failed image retains its fallback');
 }finally{T.TextureLoader.prototype.load=load;h.objects.dispose();h.dom.window.close();}
});
