import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {fileURLToPath} from 'node:url';
import {sourceURL} from './helpers/source-loader.mjs';
import {classroomRoute} from '../src/academics/classroom-route.mjs';
import {stops} from '../src/world/journey.mjs';
import {nightPlaces} from '../src/world/night-locations.mjs';
import {readFile} from 'node:fs/promises';

test('the atlas switches realms and searches accent-insensitively across every place',async()=>{
  const {atlasHTML,bindAtlas}=await import(await sourceURL(fileURLToPath(new URL('../src/world-atlas.ts',import.meta.url))));
  const {window}=new JSDOM(atlasHTML({realm:'dead',living:stops,dead:afterlifePlaces.map(p=>({...p,current:p.id==='court'})),interiors:nightPlaces.map(p=>({id:p.id,name:p.title}))}));
  try{
    const doc=window.document;
    bindAtlas(doc.body);
    assert.equal(doc.querySelector('[aria-current="step"]').dataset.underworldPlace,'court');
    assert.equal(doc.querySelectorAll('[data-jump]').length,stops.length);
    assert.equal(doc.querySelectorAll('[data-underworld-place]').length,afterlifePlaces.length);
    assert.equal(doc.querySelectorAll('[data-night-place]').length,nightPlaces.length);
    doc.querySelector('[data-atlas-realm=living]').click();
    assert.equal(doc.querySelector('[data-atlas-panel=living]').hidden,false);
    assert.equal(doc.querySelector('[data-atlas-panel=dead]').hidden,true);
    const input=doc.querySelector('input');
    input.value='floreria';input.dispatchEvent(new window.Event('input'));
    assert.equal(doc.querySelector('[data-atlas-panel=dead]').hidden,false);
    assert.equal(doc.querySelector('[data-underworld-place=flower-shop]').hidden,false);
    input.value='xzz997';input.dispatchEvent(new window.Event('input'));
    assert.equal(doc.querySelector('.atlas-empty').hidden,false);
  }finally{window.close();}
});

test('academic content opens before WebGL, and every station has a lesson or game on arrival',async()=>{
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  const mod=await readFile(new URL('../src/academics/classroom.lessons.ts',import.meta.url),'utf8');
  assert.match(main,/await readyForVisit\(\)[\s\S]*?academicPrelude=sceneReady&&academicProgress.completed===0[\s\S]*?if\(academicPrelude\)beginTownEntry[\s\S]*?else beginAcademicStation\(true\)/,'the fallback and returning students open their exhibit directly');
  assert.match(main,/academicTarget=undefined;placeAt[^\n]*\n showAcademicStation\(station\)/);
  assert.match(main,/function showAcademicStation\(station:ClassroomStation, raceStatus\?:string\)\{\s*world\?\.setPaused\(true\);\s*classroomLessons\?\.show\(station,\{/,'Math arrival opens the lesson before any game');
  assert.match(main,/launchRace:worldAvailable&&!readingMode\?\(\)=>\{classroomLessons\?\.close\(false\);launchAcademicRace\(\);\}/,'the lesson offers the official race only if 3D is available');
  assert.match(main,/if\(button\)void beginLanternRace\(button,true\)/,'the Academic race goes through the Playroom disc adapter');
  assert.match(main,/openStudy\('story',1\)/);
  for(const {id} of classroomRoute) assert.ok(mod.includes("station.id==='"+id+"'")||mod.includes(id+':{'),id);
});
