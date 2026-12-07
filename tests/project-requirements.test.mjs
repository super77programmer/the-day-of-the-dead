import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {requirementSteps,historyMilestones,createRequirementEvidence,schoolBriefFile,taskSheet1Requirements,groupRoles} from '../src/project-requirements.mjs';
import {exhibits} from '../src/world-learning-data.mjs';
import interviews from '../src/language-interviews.json' with {type:'json'};
import {classroomInterviewSources} from '../src/language-films.mjs';
import {sourceURL} from './helpers/source-loader.mjs';
const {createRequirementsUI}=await import(await sourceURL(new URL('../src/project-requirements-ui.ts',import.meta.url).pathname));
const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,value)};};
test('the updated school brief is mapped to town activities and working resources',()=>{
 assert.deepEqual(requirementSteps.map(step=>step.step),['Group deliverable','Step 1','Step 2','Step 3','Step 4','Step 5','Step 6','Step 7','Step 8','Step 10']);
 assert.ok(fs.existsSync(new URL('../public/project/'+schoolBriefFile,import.meta.url)));
 assert.deepEqual(groupRoles.map(role=>role.title),['Trouble Shooter','Task Tracker','Coordinator','Resource Mentor / Monitor / Technician','Facilitator']);
 assert.equal(taskSheet1Requirements.length,6);
 for(const step of requirementSteps){assert.ok(exhibits.some(ex=>ex.id===step.station));assert.ok(step.checks.length>=3);for(const [,file] of step.files){if(file==='/?dde=math')assert.equal(file,'/?dde=math');else if(/^https?:\/\//.test(file))assert.ok(new URL(file).protocol==='https:');else assert.ok(fs.existsSync(new URL('../public/project/'+file,import.meta.url)),file);}}
 assert.equal(historyMilestones[0].year,'1972');assert.equal(historyMilestones.at(-1).year,'2021');assert.ok(historyMilestones.every(item=>item.source.startsWith('https://')));
 assert.ok(exhibits.find(ex=>ex.id==='production').pages.some(page=>page.title.includes('French & German')));
 assert.match(requirementSteps.find(step=>step.id==='math-play').remaining,/teacher approval/);
 assert.match(requirementSteps.find(step=>step.id==='science-reflection').remaining,/exact reflection questions/);
 assert.match(requirementSteps.find(step=>step.id==='languages').remaining,/Review the audio and captions/);
 assert.ok(!JSON.stringify(exhibits).includes('remain deferred'));
});
test('evidence stays independent of game completion and survives reload without fabricated approvals',()=>{
 const storage=memory(),model=createRequirementEvidence(storage);
 assert.equal(model.setLink('math-play','javascript:alert(1)'),false);assert.equal(model.setLink('unknown','https://example.test'),false);
 assert.equal(model.setLink('math-play','https://example.test/my-recording'),true);model.keepAnswer('fr',1);model.keepAnswer('fr',1);model.keepAnswer('de',99);
 const restored=createRequirementEvidence(storage);assert.equal(restored.link('math-play'),'https://example.test/my-recording');assert.deepEqual(restored.answers.fr,[1]);assert.deepEqual(restored.answers.de,[]);assert.match(JSON.parse(restored.export()).note,/not verification/);
 const failing=createRequirementEvidence(null);failing.keepAnswer('de',0);assert.equal(failing.saved,false);assert.deepEqual(failing.answers.de,[0]);
});
test('both language scripts are complete and use local captioned films',()=>{
 for(const lang of ['fr','de']){
  const data=interviews[lang];assert.equal(data.turns.length,8);assert.deepEqual(data.turns.map(turn=>turn.role),['reporter','tourist','reporter','tourist','reporter','tourist','reporter','tourist']);assert.equal(data.questions.length,3);
  for(const turn of data.turns)assert.ok(turn.text.length>25&&turn.translation.length>15);
  const media=classroomInterviewSources(lang);assert.ok(media.includes('/project/interviews/'+lang+'.mp4'));assert.ok(media.includes('/project/interviews/'+lang+'.vtt'));assert.doesNotMatch(media,/https?:/);
 }
 assert.match(requirementSteps.find(step=>step.id==='languages').remaining,/full French and German lines/);
});
test('the in-game task hub opens films, saves language practice and validates student links',async()=>{
 const dom=new JSDOM('<dialog id="drawer"><div id="content"></div></dialog>',{url:'https://example.test'});
 for(const key of ['window','document','HTMLElement','HTMLFormElement','HTMLInputElement','Element','Node','FormData'])globalThis[key]=dom.window[key];
 dom.window.HTMLMediaElement.prototype.pause=function(){};
 const content=document.getElementById('content'),storage=memory(),visited=[];
 const ui=createRequirementsUI({storage,show:html=>content.innerHTML=html,visit:async id=>visited.push(id),announce(){}});
 ui.open();assert.equal(content.querySelectorAll('.requirement-step').length,14);
 const form=content.querySelector('[data-requirement-evidence="math-play"]');form.querySelector('input').value='https://example.test/course';form.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));assert.equal(createRequirementEvidence(storage).link('math-play'),'https://example.test/course');
 assert.ok(content.querySelector('a[href="/project/school-brief-latest.pdf"]'));
 content.querySelector('[data-language="de"]').click();assert.equal(content.querySelector('video source').getAttribute('src'),'/project/interviews/de.mp4');assert.equal(content.querySelectorAll('.language-transcript article').length,8);
 assert.ok(content.querySelector('video track[default][src="/project/interviews/de.vtt"]'));
 content.querySelector('[data-language="fr"]').click();
 assert.ok(content.querySelector('video source[src="/project/interviews/fr.mp4"]'));
 assert.ok(content.querySelector('video track[default][src="/project/interviews/fr.vtt"]'));
 content.querySelector('[data-language="de"]').click();
 const question=interviews.de.questions[0];content.querySelector(`[data-language-question="0"][data-language-answer="${question.correct}"]`).click();assert.deepEqual(createRequirementEvidence(storage).answers.de,[0]);
 content.querySelector('[data-requirements-open]').click();assert.equal(content.querySelectorAll('.requirement-step').length,14);
 ui.stop();dom.window.close();
});
test('the interview studio leaves speech to the group and retains student recording',()=>{
 const dom=new JSDOM('<div id="content"></div>',{url:'https://example.test'});dom.window.HTMLMediaElement.prototype.pause=function(){};
 for(const key of ['document','HTMLElement','Element','HTMLInputElement','HTMLFormElement','HTMLSelectElement','HTMLTextAreaElement','FormData'])globalThis[key]=dom.window[key];
 const content=document.getElementById('content'),ui=createRequirementsUI({storage:memory(),show:html=>content.innerHTML=html,visit:async()=>{},announce(){}});
 ui.play('fr');assert.equal(content.querySelector('[data-interview-listen]'),null);assert.ok(content.querySelector('#record-language'));assert.ok(content.querySelector('#language-film'));ui.stop();dom.window.close();
});

test('Interviews has no HeyGen preview link and German recording instructions stay in German',async()=>{
 const dom=new JSDOM('<div id="content"></div>',{url:'https://example.test'});
 dom.window.HTMLMediaElement.prototype.pause=function(){};
 for(const key of ['document','HTMLElement','Element','HTMLInputElement','HTMLFormElement'])globalThis[key]=dom.window[key];
 const content=document.getElementById('content');
 const panel=createRequirementsUI({storage:memory(),show:html=>content.innerHTML=html,visit:async()=>{},announce(){}});
 panel.play('fr');
 assert.equal(content.querySelector('a[href*="heygen.ai"]'),null);
 content.querySelector('[data-language="de"]').click();
 assert.ok(content.querySelector('section[lang="de"] #language-film[poster="/project/interviews/de.jpg"]'));
 assert.match(content.textContent,/vollständige Interview für Schritt 4/);
 assert.match(content.textContent,/Für Schritt 8 nimmt jede Person ein eigenes Video auf/);
 assert.doesNotMatch(content.textContent,/Read the complete Step 4 interview|Optional 30-second HeyGen/);
 assert.equal(content.querySelector('a[href*="heygen.ai"]'),null);
 assert.equal(content.querySelector('#record-language').textContent,'Dialog zur Übung aufnehmen');
 content.querySelector('#record-language').click();
 assert.match(content.querySelector("#language-record-status").textContent,/Erlaube den Mikrofonzugriff/);
 await Promise.resolve();
 assert.match(content.querySelector('#language-record-status').textContent,/Aufnahme konnte nicht gestartet werden/);
 content.querySelector('[data-language="fr"]').click();
 assert.equal(content.querySelector('a[href*="heygen.ai"]'),null);
 assert.match(content.querySelector('#record-language').textContent,/Record a practice voiceover/);
 panel.stop();dom.window.close();
});
