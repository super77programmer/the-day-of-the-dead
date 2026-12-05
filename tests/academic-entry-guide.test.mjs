import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {classroomRoute} from '../src/academics/classroom-route.mjs';
import {sourceURL} from './helpers/source-loader.mjs';

test('Academic entry enables the guide without an off announcement; Free Roam still opts out',()=>{
  const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
  for(const [start,end] of [['async function startAcademicJourney','function beginAcademicStation'],['function startAcademicTour','function startDataFilesMode']]){
    const src=main.slice(main.indexOf(start),main.indexOf(end,main.indexOf(start)));
    assert.match(src,/guideTour\.reset\(\);setGuide\(true,false\)/);
    assert.doesNotMatch(src,/setGuide\(false\)/);
  }
  assert.match(main.slice(main.indexOf('async function startFreeRoam'),main.indexOf('siteMenu=createSiteMenu')),/setGuide\(false\)/);
});

test('the brochure names its three pages and advances without a scene hotspot',async()=>{
  const dom=new JSDOM('',{url:'https://classroom.test'});
  const keys=['window','document','HTMLElement'];
  const prior=keys.map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
  [dom.window,dom.window.document,dom.window.HTMLElement].forEach((value,i)=>Object.defineProperty(globalThis,keys[i],{configurable:true,value}));
  dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  try{
    const {createClassroomLessons}=await import(await sourceURL(fileURLToPath(new URL('../src/academics/classroom.lessons.ts',import.meta.url))));
    let finished=0;
    createClassroomLessons().show(classroomRoute.find(s=>s.id==='culture'),{guided:{number:1,total:7},done:()=>{finished++;},leave:()=>{}});
    for(const [n,label] of [[1,'Open the brochure'],[2,'See causes and effects'],[3,'Continue tour']]){
      assert.match(document.querySelector('.class-brochure-step').textContent,new RegExp(`Brochure page ${n} of 3`));
      const action=document.querySelector('footer [data-lesson-action="next"]');
      assert.equal(action.textContent,label);
      assert.equal(finished,0);
      action.click();
    }
    assert.equal(finished,1);
  }finally{
    dom.window.close();
    keys.forEach((k,i)=>prior[i]?Object.defineProperty(globalThis,k,prior[i]):delete globalThis[k]);
  }
});
