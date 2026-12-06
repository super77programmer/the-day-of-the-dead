import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {JSDOM} from 'jsdom';
import {classEncounters,classVoiceClips,encounterBeat} from '../src/class-encounters.mjs';
import {classCast,classPlayer,classCastAt,classGuideApproach} from '../src/class-cast.mjs';
import {stops} from '../src/world/journey.mjs';
import {sourceURL} from './helpers/source-loader.mjs';
const {createClassEncounter}=await import(await sourceURL(resolve(import.meta.dirname,'../src/class-encounter-ui.ts')));
const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const html=source.match(/<dialog id="class-encounter"[\s\S]*?<\/dialog>/)?.[0];

test('scenes meet the seven credited participants in story order and have actual model anchors',()=>{
 const order=['street','home','playroom','celebration','cemetery','arrival-terrace'];
 assert.deepEqual(Object.keys(classEncounters),order);
 assert.deepEqual(order.slice(0,-1).map(id=>stops.findIndex(stop=>stop.id===id)),[1,2,6,9,19]);
 const lines=Object.values(classEncounters).flatMap(scene=>scene.beats.map(encounterBeat));
 assert.deepEqual(new Set(lines.map(b=>b.speaker.name)),new Set([classPlayer.name,...classCast.map(p=>p.name)]));
 const brochure=lines.find(b=>b.id==='mokhles-brochure'),gate=lines.find(b=>b.id==='mokhles-event');
 assert.ok(brochure.zoom<gate.zoom&&brochure.position[1]<gate.position[1]);
 for(const line of lines){
  assert.ok(line.caption.trim().length>25); assert.ok(line.position.every(Number.isFinite));
  if(line.audio!==null)assert.ok(line.audio.startsWith('/media/cast-voices/'));
 }
 assert.deepEqual(Object.keys(classVoiceClips),[],'first pass does not invent recordings');
});
test('captions work without audio and one Continue or Skip returns to the original stop flow',()=>{
 const dom=new JSDOM(html),root=dom.window.document.querySelector('dialog');
 root.showModal=()=>root.setAttribute('open','');
 root.close=()=>root.removeAttribute('open');
 let notes=[];
 root.querySelector('audio').pause=()=>notes.push('pause voice');
 const scene=createClassEncounter(root,{shot:(at,zoom)=>notes.push([at,zoom]),restore:()=>notes.push('restore'),canPlayVoice:()=>true,changed:()=>{}});
 let resumes=0;
 assert.equal(scene.show('missing',()=>resumes++),false);
 assert.equal(scene.show('street',()=>resumes++),true);
 assert.equal(scene.active,true);
 assert.ok(root.querySelector('[data-cast-speaker]').textContent.includes(classPlayer.name));
 assert.equal(root.querySelector('audio').hasAttribute('src'),false);
 assert.equal(root.querySelector('[data-cast-voice]').hidden,true);
 const next=root.querySelector('[data-cast-next]');
 next.click();assert.match(root.querySelector('[data-cast-caption]').textContent,/Día de Muertos/);
 next.click();assert.match(root.querySelector('[data-cast-caption]').textContent,/3D brochure/);
 next.click();assert.equal(scene.active,false);assert.equal(resumes,1);
 assert.equal(scene.show('street',()=>resumes++),false,'one introduction per run');
 assert.equal(scene.show('playroom',()=>resumes++),true);
 root.querySelector('[data-cast-skip]').click();
 assert.equal(resumes,2);
 assert.equal(notes.filter(n=>n==='restore').length,2);
 assert.equal(scene.show('celebration',()=>resumes++),true);
 assert.equal(root.querySelector('[data-cast-caption]').lang,'fr');
 assert.equal(root.querySelector('[data-cast-translation]').hidden,false);
 scene.cancel();assert.equal(resumes,2,'leaving does not advance a stale run');
 scene.reset();assert.equal(scene.show('street',()=>resumes++),true);scene.cancel();dom.window.close();
});
test('cast is a prelude to existing game, cinema and afterlife rather than a second completion gate',()=>{
 assert.match(source,/if\(!presentGuidedStop\(id,true\)\)resumeGuidedAcademic\(\)/);
 assert.match(source,/presentClassEncounter\('arrival-terrace',\(\)=>\{world\?\.startMalekWalk\(\);startAfterlifeAutoTour\(true\);\}\)/);
 assert.match(source,/stationId=\{street:'culture',graves:'anatomy'/);
 assert.match(source,/if\(id==='playroom'&&academicPlayroomPending\(\)\)/);
 assert.match(source,/if\(id==='celebration'&&academicTour\.stage==='theater'\)/);
 assert.match(source,/ducked:hostUI\.open\|\|!!classroomLessons\?\.open\|\|classEncounter\.active/);
});

test('the city entrance removes only the giant threshold mask and sends Mokhles in from the side',()=>{
 const neighborhood=readFileSync(new URL('../src/world/neighborhood.ts',import.meta.url),'utf8');
 const world=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 assert.match(world,/setTourExhibits\(value:boolean\)\{studies\.setTourExhibits\(value\);world\.setCityEntrance\(value\)/);
 assert.match(neighborhood,/thresholdMask\.visible=!cityEntrance&&progress<\.157/);
 assert.match(neighborhood,/skull\.visible=!cityEntrance&&progress<\.24/);
 assert.match(neighborhood,/buildCalaveraGate\(staticRoot,p\)/,'the city gate remains');
 const start=classGuideApproach(0),mid=classGuideApproach(.238),end=classGuideApproach(.27),post=classCastAt('class-guide:gate');
 assert.ok(start.position[0]<mid.position[0]&&mid.position[0]<end.position[0]&&end.position[0]<0,'approaches from the side, not through Ahmad');
 assert.deepEqual(end.position,post.position);
 assert.deepEqual(classGuideApproach(0,false).position,post.position,'reduced motion uses his standing pose');
 assert.ok(Math.abs(classGuideApproach(.223).stride)>0.01);
 assert.match(source,/progress>=\.268/,'his conversation label does not show before the meet');
});

test('Mokhles shows an anchored progressive caption without changing screen reader copy or the tour gate',async()=>{
 const dom=new JSDOM(html),root=dom.window.document.querySelector('dialog');
 root.showModal=()=>root.setAttribute('open','');root.close=()=>root.removeAttribute('open');
 root.querySelector('audio').pause=()=>{};
 const scene=createClassEncounter(root,{shot:()=>{},anchor:()=>({x:100,y:212}),restore:()=>{},canPlayVoice:()=>true,changed:()=>{}});
 let continued=0;
 try{
  scene.show('street',()=>continued++);
  const next=root.querySelector('[data-cast-next]'), bubble=root.querySelector('[data-cast-bubble]'),line=root.querySelector('[data-cast-bubble-text]');
  next.click();
  assert.equal(root.dataset.castLayout,'bubble');
  assert.equal(line.textContent,'Welcome!');
  assert.match(root.querySelector('[data-cast-caption]').textContent,/offerings for the people they miss/);
  assert.equal(bubble.getAttribute('aria-hidden'),'true');
  assert.equal(bubble.style.getPropertyValue('--cast-bottom'),'198px');
  next.click();
  assert.equal(line.textContent,'Here’s','starting a new line replaces the previous timer');
  await new Promise(r=>setTimeout(r,190));
  assert.equal(line.textContent,'Here’s our');
  const full=root.querySelector('[data-cast-full]');full.click();
  assert.match(line.textContent,/what you’ll see on the walk/);
  next.click();assert.equal(continued,1);assert.equal(bubble.hidden,true);
 }finally{scene.cancel();dom.window.close();}
});

test('the encounter owns its one screenshot instead of first reading back a redundant paused rail frame',()=>{
 const runtime=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 assert.match(source,/scene\.setPaused\(true,false\);\s*const opened=classEncounter\.show/);
 assert.match(runtime,/if\(!value\|\|capture\)renderFrame\(\);/);
 assert.match(runtime,/if\(value\)\{cancelTick\(\);if\(capture\)copyFrameToFreeze\(\);warmNearbySign\(\);\}/);
 assert.match(runtime,/updateFrustum\(\);renderFrame\(\);copyFrameToFreeze\(\);freeze\.hidden=false/);
});

test('automatic academic narration comes from scripted cast stops rather than a duplicate legacy story card',()=>{
 const updates=source.match(/guideTour\.update\(\{[^}]+\}\)/g)??[];
 assert.equal(updates.length,2);
 assert.ok(updates.every(call=>call.includes("blocked:tourMode==='academic-tour'||")));
 assert.match(source,/\$\('#hear-host'\)\.onclick=\(\)=>showHostStory/,'the optional story is still available by choice');
});

test('the brochure stays optional and the street action reports the explicit choice',()=>{
 const dom=new JSDOM(html),root=dom.window.document.querySelector('dialog');
 root.showModal=()=>root.setAttribute('open','');root.close=()=>root.removeAttribute('open');
 root.querySelector('audio').pause=()=>{};
 const scene=createClassEncounter(root,{shot:()=>{},restore:()=>{},canPlayVoice:()=>true,changed:()=>{}});
 const choices=[],button=root.querySelector('[data-cast-brochure]'),next=root.querySelector('[data-cast-next]');
 for(const useBrochure of [false,true]){
  scene.reset();scene.show('street',choice=>choices.push(choice));
  assert.equal(button.hidden,true);
  next.click();assert.equal(button.hidden,true);
  next.click();assert.equal(button.hidden,false);
  (useBrochure?button:next).click();assert.equal(scene.active,false);
 }
 assert.deepEqual(choices,[false,true]);dom.window.close();
});
