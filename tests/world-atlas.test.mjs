import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {fileURLToPath} from 'node:url';
import {sourceURL} from './helpers/source-loader.mjs';
import {classroomRoute} from '../src/academics/classroom-route.mjs';
import {stops} from '../src/world/journey.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import {nightPlaces} from '../src/world/night-locations.mjs';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {concertParadePose,processionLook,processionPosition} from '../src/world/afterlife-concert.mjs';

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
  assert.match(main,/beginAcademicStation\(true\);\s+if\(!worldAvailable[^]*?void readyForVisit/);
  assert.match(main,/academicTarget=undefined;placeAt[^\n]*\n showAcademicStation\(station\)/);
  assert.match(main,/if\(station.id==='math'&&!gameClosed\)\{void launchAcademicGame\(\);return;\}/);
  assert.match(main,/openStudy\('story',1\)/);
  for(const {id} of classroomRoute) assert.ok(mod.includes("station.id==='"+id+"'")||mod.includes(id+':{'),id);
});

test('the Procession Court camera frames the float across the whole orbit',()=>{
  assert.deepEqual(afterlifePlaces.find(p=>p.id==='court').position,processionPosition);
  const camera=new T.PerspectiveCamera(62,16/9,.08,950);
  camera.position.fromArray(processionPosition);
  camera.lookAt(...processionLook);
  camera.updateMatrixWorld();
  for(let i=0;i<64;i++){
    const {x,z}=concertParadePose(i/64*2*Math.PI/.24,0,7);
    const point=new T.Vector3(58+x,83.4,z-126).project(camera);
    assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1&&point.z>0&&point.z<1,'float leaves the view at phase '+i);
  }
});
