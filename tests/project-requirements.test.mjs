import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {JSDOM} from 'jsdom';
import {requirementSteps,historyMilestones,createRequirementEvidence} from '../src/project-requirements.mjs';
import {exhibits} from '../src/world-learning-data.mjs';
import interviews from '../src/language-interviews.json' with {type:'json'};
import {sourceURL} from './helpers/source-loader.mjs';
const {createRequirementsUI}=await import(await sourceURL(new URL('../src/project-requirements-ui.ts',import.meta.url).pathname));
const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,value)};};
test('the seven screenshot steps and end product link to actual town activities and files',()=>{
 assert.deepEqual(requirementSteps.map(step=>step.step),['1','2','3','4','5','6','7','End product']);
 for(const step of requirementSteps){assert.ok(exhibits.some(ex=>ex.id===step.station));assert.ok(step.checks.length>=4);for(const [,file] of step.files)assert.ok(fs.existsSync(new URL('../public/project/'+file,import.meta.url)),file);}
 assert.equal(historyMilestones[0].year,'1972');assert.equal(historyMilestones.at(-1).year,'2021');assert.ok(historyMilestones.every(item=>item.source.startsWith('https://')));
 assert.ok(exhibits.find(ex=>ex.id==='production').pages.some(page=>page.title.includes('French & German')));
 assert.ok(!JSON.stringify(exhibits).includes('remain deferred'));
});
test('evidence stays independent of game completion and survives reload without fabricated approvals',()=>{
 const storage=memory(),model=createRequirementEvidence(storage);
 assert.equal(model.setLink('math-play','javascript:alert(1)'),false);assert.equal(model.setLink('unknown','https://example.test'),false);
 assert.equal(model.setLink('math-play','https://example.test/my-recording'),true);model.keepAnswer('fr',1);model.keepAnswer('fr',1);model.keepAnswer('de',99);
 const restored=createRequirementEvidence(storage);assert.equal(restored.link('math-play'),'https://example.test/my-recording');assert.deepEqual(restored.answers.fr,[1]);assert.deepEqual(restored.answers.de,[]);assert.match(JSON.parse(restored.export()).note,/not verification/);
 const failing=createRequirementEvidence(null);failing.keepAnswer('de',0);assert.equal(failing.saved,false);assert.deepEqual(failing.answers.de,[0]);
});
test('both language films contain complete alternating interviews and valid downloadable captioned video',()=>{
 for(const lang of ['fr','de']){
  const data=interviews[lang];assert.equal(data.turns.length,8);assert.deepEqual(data.turns.map(turn=>turn.role),['reporter','tourist','reporter','tourist','reporter','tourist','reporter','tourist']);assert.equal(data.questions.length,3);
  for(const turn of data.turns)assert.ok(turn.text.length>25&&turn.translation.length>15);
  const video=new URL(`../public/project/interviews/${lang}.mp4`,import.meta.url).pathname;
  let probe;
  try{
   probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height:format=duration','-of','json',video],{encoding:'utf8'}));
  }catch(err){
   if(err?.code!=='ENOENT')throw err;
   const buf=fs.readFileSync(video);
   const mvhd=buf.indexOf('mvhd'),ver=buf[mvhd+4],timescale=ver===0?buf.readUInt32BE(mvhd+16):buf.readUInt32BE(mvhd+24),dur=ver===0?buf.readUInt32BE(mvhd+20):Number(buf.readBigUInt64BE(mvhd+28));
   const avc1=buf.indexOf(Buffer.from('avc1\x00\x00\x00\x00'));
   probe={streams:[{codec_name:avc1>=0?'h264':'unknown',width:avc1>=0?buf.readUInt16BE(avc1+28):0,height:avc1>=0?buf.readUInt16BE(avc1+30):0}],format:{duration:String(dur/timescale)}};
  }
  assert.equal(probe.streams[0].codec_name,'h264');assert.equal(probe.streams[0].width,960);assert.equal(probe.streams[0].height,540);assert.ok(Number(probe.format.duration)>40&&Number(probe.format.duration)<90);
  const cues=fs.readFileSync(new URL(`../public/project/interviews/${lang}.vtt`,import.meta.url),'utf8');for(const turn of data.turns){const expected=turn.text.replace(/\s+/g,' ');const spoken=cues.replace(/\n/g,' ');for(const word of expected.split(' '))assert.ok(spoken.includes(word),word);}
 }
});
test('the in-game task hub opens films, saves language practice and validates student links',async()=>{
 const dom=new JSDOM('<dialog id="drawer"><div id="content"></div></dialog>',{url:'https://example.test'});
 for(const key of ['window','document','HTMLElement','HTMLFormElement','HTMLInputElement','Element','Node','FormData'])globalThis[key]=dom.window[key];
 dom.window.HTMLMediaElement.prototype.pause=function(){};
 const content=document.getElementById('content'),storage=memory(),visited=[];
 const ui=createRequirementsUI({storage,show:html=>content.innerHTML=html,visit:async id=>visited.push(id),announce(){}});
 ui.open();assert.equal(content.querySelectorAll('.requirement-step').length,8);
 const form=content.querySelector('[data-requirement-evidence="math-play"]');form.querySelector('input').value='https://example.test/course';form.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));assert.equal(createRequirementEvidence(storage).link('math-play'),'https://example.test/course');
 content.querySelector('[data-language="de"]').click();assert.equal(content.querySelector('video source').getAttribute('src'),'/project/interviews/de.mp4');assert.equal(content.querySelectorAll('.language-transcript article').length,8);
 const question=interviews.de.questions[0];content.querySelector(`[data-language-question="0"][data-language-answer="${question.correct}"]`).click();assert.deepEqual(createRequirementEvidence(storage).answers.de,[0]);
 content.querySelector('[data-requirements-open]').click();assert.equal(content.querySelectorAll('.requirement-step').length,8);
 ui.stop();dom.window.close();
});
test('the interview studio leaves speech to the group and retains student recording',()=>{
 const dom=new JSDOM('<div id="content"></div>',{url:'https://example.test'});dom.window.HTMLMediaElement.prototype.pause=function(){};
 for(const key of ['document','HTMLElement','Element','HTMLInputElement','HTMLFormElement','HTMLSelectElement','HTMLTextAreaElement','FormData'])globalThis[key]=dom.window[key];
 const content=document.getElementById('content'),ui=createRequirementsUI({storage:memory(),show:html=>content.innerHTML=html,visit:async()=>{},announce(){}});
 ui.play('fr');assert.equal(content.querySelector('[data-interview-listen]'),null);assert.ok(content.querySelector('#record-language'));assert.ok(content.querySelector('#language-film'));ui.stop();dom.window.close();
});
