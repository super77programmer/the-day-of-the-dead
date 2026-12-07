import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {classroomRoute,createClassroomProgress} from '../src/academics/classroom-route.mjs';
import {classroomArrival} from '../src/academics/arrival.mjs';
import {storyParts} from '../src/story-pages.mjs';
import {sourceURL} from './helpers/source-loader.mjs';

test('the tour only saves completed stations in order and resumes at the first unfinished one', () => {
  const {window}=new JSDOM('',{url:'https://classroom.test'});
  try {
    const storage=window.localStorage;
    const progress=createClassroomProgress(storage);
    assert.equal(progress.finish('math'),false);
    assert.equal(progress.completed,0);
    assert.equal(progress.finish('culture'),true);
    assert.equal(progress.finish('culture'),false);
    const resumed=createClassroomProgress(storage);
    assert.equal(resumed.next.id,'story');
    for (const station of classroomRoute.slice(1)) assert.equal(resumed.finish(station.id),true);
    assert.equal(resumed.next,undefined);
    assert.equal(createClassroomProgress(storage).completed,classroomRoute.length);
    resumed.restart();
    assert.equal(createClassroomProgress(storage).next.id,'culture');
  } finally { window.close(); }
});

test('the 3D story opens as a complete book and both language exhibits must be reviewed', async () => {
  const {window}=new JSDOM('<button id="opener">Open</button>',{url:'https://classroom.test'});
  const keys=['window','document','HTMLElement'];
  const previous=keys.map(key=>Object.getOwnPropertyDescriptor(globalThis,key));
  [window,window.document,window.HTMLElement].forEach((value,i)=>{
    Object.defineProperty(globalThis,keys[i],{configurable:true,value});
  });
  window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  window.HTMLDialogElement.prototype.close=function(){this.open=false;};
  try {
    const {createClassroomLessons}=await import(await sourceURL(fileURLToPath(new URL('../src/academics/classroom.lessons.ts',import.meta.url))));
    const lesson=createClassroomLessons();
    const station=id=>classroomRoute.find(entry=>entry.id===id);
    const page=()=>document.querySelector('#classroom-title');
    const action=id=>document.querySelector(`[data-lesson-action="${id}"]`);
    const next=()=>action('next').click();
    let done=0,turned=0,exited=0;
    const options={guided:{number:2,total:classroomRoute.length},done:()=>done++,leave:()=>exited++};
    lesson.show(station('story'),{...options,physicalBook:{turn:delta=>turned+=delta}});
    assert.ok(lesson.open);
    assert.equal(document.activeElement,page());
    assert.equal(page().textContent,storyParts[0].chapter,'the academic book opens on the first folio');
    assert.equal(action('next').textContent,'Turn page');
    assert.ok(document.querySelector('a[href="/project/story.docx"][download]'));
    assert.match(document.querySelector('.class-resource').textContent,/Abuela Rosa.*Point of view.*Internal.*bicycle/s);
    for (const [index,part] of storyParts.entries()) {
      if(index>0)next();
      assert.equal(page().textContent,part.chapter);
      assert.ok(document.querySelector('.class-large-text').textContent.includes(part.text));
      assert.equal(done,0);
    }
    assert.equal(turned,storyParts.length-1);
    assert.equal(action('next').textContent,'Finish reading and continue');
    next();
    assert.equal(done,1);
    lesson.close(false);

    lesson.show(station('production'),options);
    assert.deepEqual([...document.querySelectorAll('[data-class-lang]')].map(b=>b.dataset.classLang),['de','fr','comic']);
    assert.ok(action('next').disabled);
    document.querySelector('[data-class-lang="fr"]').click();
    assert.match(document.querySelector('.class-voice-badge').textContent,/Classroom edition.*AI voices/);
    assert.equal(document.querySelector('.class-film source').getAttribute('src'),'/project/interviews/fr.mp4');
    assert.ok(action('next').disabled);
    assert.equal(document.querySelector('video track').getAttribute('src'),'/project/interviews/fr.vtt');
    document.querySelector('video').dispatchEvent(new window.Event('ended'));
    next();
    assert.ok(action('next').disabled);
    assert.equal(document.activeElement.dataset.classLang,'fr');
    document.querySelector('[data-class-lang="comic"]').click();
    assert.equal(document.querySelector('video'),null);
    for (let i=1;i<=8;i++){
      assert.match(document.querySelector('.class-comic-page-status').textContent,new RegExp(`Page ${i} of 8`));
      assert.match(document.querySelector('figcaption').textContent,new RegExp(`Panel ${i} of 8`));
      if(i<8)next();
    }
    next();
    assert.equal(document.activeElement.dataset.classLang,'comic');
    assert.ok(action('next').disabled,'the comic is separate from the interview');
    document.querySelector('[data-class-lang="de"]').click();
    assert.equal(document.querySelector('.class-film source').getAttribute('src'),'/project/interviews/de.mp4');
    assert.equal(document.querySelector('.class-film track').getAttribute('src'),'/project/interviews/de.vtt');
    assert.match(document.querySelector('.class-voice-badge').textContent,/Classroom edition.*AI voices/);
    assert.equal(document.querySelector('video track').getAttribute('src'),'/project/interviews/de.vtt');
    assert.ok(action('next').disabled);
    const transcript=document.querySelector('#class-german-transcript');
    transcript.open=true;
    transcript.dispatchEvent(new window.Event('toggle'));
    next();
    assert.equal(document.activeElement.dataset.classLang,'de');
    assert.equal(action('next').disabled,false);
    next();
    assert.equal(done,2);

    lesson.show(station('math'),{...options,launchGame:()=>exited++});
    assert.equal(action('next').textContent,'Open DDE 6');
    assert.equal(document.querySelectorAll('.class-table tbody tr').length,6);
    assert.ok(document.querySelector('.math-evidence a[href="/documents.html?doc=math"]'));
    next();
    assert.equal(done,2,'opening the game does not finish the math station');
    assert.equal(exited,1);
    lesson.close(false);
    assert.equal(lesson.open,false);

    lesson.show(station('culture'),options);
    next();
    assert.match(document.querySelector('.class-timeline').textContent,/1972.*2021/s);
    next();
    assert.equal(document.querySelectorAll('.class-causes section').length,3);
    assert.ok(document.querySelector('a[href="/documents.html?doc=brochure"]'));

    lesson.show(station('design'),options);
    for(const file of ['cd-front.png','cd-back.png','game-disc.png']){
      assert.equal(document.querySelector('.class-art').getAttribute('src'),'/project/'+file);
      if(file!=='game-disc.png')next();
    }

    lesson.show(station('anatomy'),options);
    next();
    assert.equal(document.querySelectorAll('.class-joints svg').length,3);
    assert.equal(document.querySelectorAll('.class-muscles svg').length,2);

    lesson.show(station('chemistry'),options);
    assert.ok(document.querySelector('svg[aria-label*="cross-linked"]'));

    lesson.show(station('rhetoric'),options);
    assert.match(document.querySelector('.class-content').textContent,/3–5 minute|all seven members/);
    assert.ok(document.querySelector('a[href="/project/video-script.pdf"]'));

    lesson.show(station('reflection'),options);
    assert.equal(page().textContent,'What did the team learn?');
    assert.ok(action('next'));
    next();
    assert.match(document.querySelector('.class-hand-in').textContent,/Google Classroom/);

    lesson.summary(classroomRoute.length,{restart(){},leave(){},presentation(){}});
    assert.match(document.querySelector('.class-hand-in').textContent,/Google Classroom/);
  } finally {
    keys.forEach((key,i)=>previous[i]?Object.defineProperty(globalThis,key,previous[i]):delete globalThis[key]);
    window.close();
  }
});

test('Academic Journey starts on its first required stop and automatically advances to the next stop',async()=>{
  const {readFile}=await import('node:fs/promises');
  const source=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(source,/async function startAcademicJourney\(\)[\s\S]*?if\(academicPrelude\)beginTownEntry\([\s\S]*?beginAcademicStation\(\)/,'the academic route opens its first subject when the gate crossing finishes');
  assert.match(source,/function finishAcademicStation\(id:string\)[\s\S]*?beginAcademicStation\(\)/);
  assert.match(source,/function showAcademicStation\(station:ClassroomStation, raceStatus\?:string\)\{\s*world\?\.setPaused\(true\);\s*classroomLessons\?\.show\(station,\{/,'Math arrival opens the lesson before any game');
  assert.match(source,/launchRace:worldAvailable&&!readingMode\?\(\)=>\{classroomLessons\?\.close\(false\);launchAcademicRace\(\);\}/,'the lesson offers the official race only if 3D is available');
  assert.match(source,/if\(button\)void beginLanternRace\(button,true\)/,'the Academic race goes through the Playroom disc adapter');
  assert.match(source,/worldAvailable&&!readingMode&&world\?\.openStudy\('story',1\)/,'arrival at English opens the 3D book on its first story folio');
  const {classroomRoute}=await import('../src/academics/classroom-route.mjs');
  assert.deepEqual(classroomRoute.map(stop=>stop.id),['culture','story','math','design','chemistry','rhetoric','production','anatomy','reflection']);
  const {readFile:read}=await import('node:fs/promises');
  const languageSource=await read(new URL('../src/academics/classroom.lessons.ts',import.meta.url),'utf8');
  assert.match(languageSource,/countries\.map/,'the language stop opens a deliberate French/German choice in place');
  assert.match(languageSource,/seen\.size<2/,'the required course waits until both language films have been reviewed');
});

test('the classroom art and film controls point to checked-in student materials', async () => {
  for(const name of ['academics/german-comic.jpg','academics/pamphlet-page-1.jpg','academics/pamphlet-page-2.jpg',
    'academics/story-empty-frame.jpg','academics/story-town-lantern.jpg','academics/story-marigold-bridge.jpg',
    'academics/story-remembrance-acts.jpg','academics/story-bicycle-home.jpg','project/car-road-math.pdf',
    'project/interviews/dialogues.md','project/school-brief-latest.pdf','project/game-disc.png','project/PS5_Disc_The_Day_of_the_Dead.xcf','project/group-recording-pack.pdf','project/video-script.pdf','project/story.docx']){
    await access(new URL('../public/'+name,import.meta.url));
  }
  const {readFile}=await import('node:fs/promises');
  const source=await readFile(new URL('../src/academics/subject-pages.ts',import.meta.url),'utf8');
  assert.doesNotMatch(source,/student dialogue recordings are pending|silent captioned animation slot/);
  assert.match(source,/Step 8/);
  assert.match(source,/captionedInterview/);
  assert.doesNotMatch(source,/HeyGen|AI voices/i);
});

test('subject arrivals walk short legs, cut long legs and bypass motion in the reading fallback',()=>{
  const state={now:500,sceneReady:true,motion:true,direct:false};
  assert.deepEqual(classroomArrival(8,state),{kind:'walk',deadline:7000});
  assert.equal(classroomArrival(105,state).kind,'cut');
  assert.equal(classroomArrival(.001,state).kind,'now');
  assert.equal(classroomArrival(105,{...state,motion:false}).kind,'now');
  assert.equal(classroomArrival(105,{...state,sceneReady:false}).kind,'now');
  assert.equal(classroomArrival(105,{...state,direct:true}).kind,'now');
});
