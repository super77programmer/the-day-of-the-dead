import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {normaliseBackup,parseBackup,mergeBackups,backupSummary,storeBackup,backupKeys} from '../src/journey-backup.mjs';
import {createProjectAdventure} from '../src/project-games.mjs';
import {createRequirementEvidence} from '../src/project-requirements.mjs';
import {sourceURL} from './helpers/source-loader.mjs';
const {createJourneyBackupUI}=await import(await sourceURL(new URL('../src/journey-backup-ui.ts',import.meta.url).pathname));
const memory=()=>{const data=new Map();return {data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)};};
const snapshot=(data={})=>normaliseBackup({application:'dia-de-muertos',version:1,data});
test('a full journey backup merges progress, discoveries, notes and language practice without erasing current work',()=>{
 const current=snapshot({project:{rounds:{story:3},journal:{learning:'My current learning note'}},found:['story'],evidence:{links:{story:'https://example.test/current'},answers:{fr:[0]}}});
 const incoming=snapshot({project:{completed:['math'],rounds:{story:1,anatomy:4},course:6,journal:{learning:'An older note',contribution:'My earlier contribution'}},found:['math','story','fake'],evidence:{links:{story:'https://example.test/older',languages:'https://example.test/interview'},answers:{fr:[0,1],de:[2]}}});
 const merged=mergeBackups(current,incoming),storage=memory();storeBackup(storage,merged);
 const project=createProjectAdventure(storage),evidence=createRequirementEvidence(storage);
 assert.equal(project.round('story'),3);assert.equal(project.round('anatomy'),4);assert.ok(project.completed.includes('math'));assert.equal(project.course,6);
 assert.equal(project.journal.learning,'My current learning note');assert.equal(project.journal.contribution,'My earlier contribution');
 assert.equal(evidence.link('story'),'https://example.test/current');assert.deepEqual(evidence.answers,{fr:[0,1],de:[2]});assert.deepEqual(JSON.parse(storage.getItem(backupKeys.found)),['story','math']);assert.equal(backupSummary(merged).languageAnswers,3);
});
test('previous discoveries, project and task-evidence exports remain restorable',()=>{
 const model=createProjectAdventure(null);model.start();model.saveJournal({contribution:'My real contribution'});
 assert.equal(parseBackup(model.export()).data.project.journal.contribution,'My real contribution');
 assert.deepEqual(parseBackup(JSON.stringify({progress:JSON.parse(model.export()),found:['story']})).data.found,['story']);
 assert.deepEqual(parseBackup(JSON.stringify({links:{story:'https://example.test/story'},languagePractice:{fr:[1],de:[]}})).data.evidence.answers.fr,[1]);
});
test('invalid, oversized and unsupported files cannot inject unknown state or executable links',()=>{
 assert.throws(()=>parseBackup('{bad'),/valid JSON/);assert.throws(()=>parseBackup('x'.repeat(512001)),/512 KB/);assert.throws(()=>parseBackup('{"application":"dia-de-muertos","version":2}'),/not supported/);assert.throws(()=>parseBackup('{}'),/Choose a journey/);
 const result=snapshot({project:{rounds:{story:999},completed:['fake'],journal:{learning:'x'.repeat(5000)}},found:['fake'],evidence:{links:{story:'javascript:alert(1)'},answers:{fr:[-1,0,0,8]}}});
 assert.equal(result.data.project.rounds.story,0);assert.equal(result.data.project.journal.learning.length,4000);assert.deepEqual(result.data.project.completed,[]);assert.deepEqual(result.data.found,[]);assert.deepEqual(result.data.evidence.links,{});assert.deepEqual(result.data.evidence.answers.fr,[0]);
});
test('a failed multi-key restore rolls back earlier writes',()=>{
 const storage=memory();storage.setItem(backupKeys.project,'original-project');storage.setItem(backupKeys.found,'original-found');
 const original=storage.setItem;let writes=0;storage.setItem=(key,value)=>{writes++;if(writes===2)throw Error('Quota');original(key,value);};
 assert.throws(()=>storeBackup(storage,snapshot()),/could not be saved/);assert.equal(storage.getItem(backupKeys.project),'original-project');assert.equal(storage.getItem(backupKeys.found),'original-found');assert.throws(()=>storeBackup(null,snapshot()),/saving is unavailable/);
});
test('the restore screen validates a selected file before it can restore and reload',async()=>{
 const dom=new JSDOM('<div id="content"></div>');for(const key of ['window','document','HTMLElement','HTMLInputElement','Element','Node'])globalThis[key]=dom.window[key];
 let reloads=0;const storage=memory(),content=document.getElementById('content'),ui=createJourneyBackupUI({storage,snapshot:()=>snapshot(),show:html=>content.innerHTML=html,reload:()=>reloads++});
 ui.open();const input=document.getElementById('journey-backup-file'),restore=document.getElementById('restore-journey-backup');assert.equal(restore.disabled,true);
 Object.defineProperty(input,'files',{configurable:true,value:[{size:500,text:async()=>JSON.stringify(snapshot({found:['story']}))}]});input.dispatchEvent(new dom.window.Event('change',{bubbles:true}));await new Promise(resolve=>setTimeout(resolve,0));assert.equal(restore.disabled,false);restore.click();assert.equal(reloads,1);assert.deepEqual(JSON.parse(storage.getItem(backupKeys.found)),['story']);dom.window.close();
});
