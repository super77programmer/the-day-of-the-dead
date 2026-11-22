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
    assert.deepEqual([...document.querySelectorAll('[data-class-lang]')].map(b=>b.dataset.classLang),['de','fr']);
    assert.ok(action('next').disabled);
    document.querySelector('[data-class-lang="fr"]').click();
    assert.ok(action('next').disabled);
    document.querySelector('video').dispatchEvent(new window.Event('ended'));
    next();
    assert.ok(action('next').disabled);
    assert.equal(document.activeElement.dataset.classLang,'fr');
    document.querySelector('[data-class-lang="de"]').click();
    for (let i=1;i<=4;i++){
      assert.match(document.querySelector('figcaption').textContent,new RegExp(`Page ${i} of 4`));
      if(i===4)assert.ok(document.querySelector('video track[srclang="de"]'));
      next();
    }
    assert.equal(document.activeElement.dataset.classLang,'de');
    assert.equal(action('next').disabled,false);
    next();
    assert.equal(done,2);

    lesson.show(station('math'),{...options,launchGame:()=>exited++});
    assert.equal(action('next').textContent,'Open DDE 6');
    next();
    assert.equal(done,2,'opening the game does not finish the math station');
    assert.equal(exited,1);
    lesson.close(false);
    assert.equal(lesson.open,false);
  } finally {
    keys.forEach((key,i)=>previous[i]?Object.defineProperty(globalThis,key,previous[i]):delete globalThis[key]);
    window.close();
  }
});

test('the classroom art and film controls point to checked-in student materials', async () => {
  for(const name of ['academics/german-comic.jpg','academics/pamphlet-page-1.jpg','academics/pamphlet-page-2.jpg',
    'academics/story-empty-frame.jpg','academics/story-town-lantern.jpg','academics/story-marigold-bridge.jpg',
    'academics/story-remembrance-acts.jpg','academics/story-bicycle-home.jpg','project/car-road-math.pdf',
    'project/interviews/de.mp4','project/interviews/de.vtt','project/interviews/fr.mp4','project/interviews/fr.vtt']){
    await access(new URL('../public/'+name,import.meta.url));
  }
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
