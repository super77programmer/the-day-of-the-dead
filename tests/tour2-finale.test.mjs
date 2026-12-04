import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const load=file=>sourceURL(new URL('../'+file,import.meta.url).pathname).then(u=>import(u));
const {createTour2Director,OBJECTIVE_DWELL}=await load('src/tour2/director.ts');
const {tour2Stops,tour2StopPose}=await load('src/tour2/stops.ts');
const {ARRIVAL_DURATION}=await load('src/tour2/arrival.ts');
const {createShadowPacer,FILM_SHADOW_EVERY}=await import('../src/tour2/film-budget.mjs');

const stops=tour2Stops();
const fakeCamera=()=>({position:new T.Vector3(),fov:43,lookAt(){},updateProjectionMatrix(){}});

function runFilm(director,camera){
  for(let t=0;t<=ARRIVAL_DURATION+2&&director.state==='arrival';t+=.2)director.update(t,camera.position);
}

function finishTour(director,camera){
  while(director.state!=='complete'){
    const stop=director.currentStop,p=tour2StopPose(stop);
    camera.position.set(p.position[0],p.position[1],p.position[2]);
    director.update(10,camera.position);
    director.completeActiveObjective();
    director.update(12,camera.position);
  }
}

test('the film shadow pacer refreshes the sun shadow on one frame in N and restores the live setting',()=>{
  const renderer={shadowMap:{autoUpdate:true,needsUpdate:false}};
  const pacer=createShadowPacer(renderer);
  assert.equal(pacer.every,FILM_SHADOW_EVERY);
  assert.equal(pacer.begin(),true);
  assert.equal(pacer.active,true);
  assert.equal(renderer.shadowMap.autoUpdate,false,'no per-frame shadow render during the film');
  assert.equal(renderer.shadowMap.needsUpdate,true,'one fresh map at the start');
  const refreshes=[];
  for(let frame=0;frame<FILM_SHADOW_EVERY*3;frame++){
    pacer.tick();
    refreshes.push(renderer.shadowMap.autoUpdate);
  }
  assert.deepEqual(refreshes.filter(Boolean).length,3,'three refreshes across three intervals');
  assert.equal(refreshes[0],true,'the first decided frame refreshes');
  assert.equal(refreshes[1],false);
  pacer.end();
  assert.equal(pacer.active,false);
  assert.equal(renderer.shadowMap.autoUpdate,true,'live shadows restored after the film');
  assert.equal(renderer.shadowMap.needsUpdate,true);
  pacer.tick();
  assert.equal(renderer.shadowMap.autoUpdate,true,'tick is inert once the film has ended');
});

test('the film shadow pacer is a safe no-op without a shadow map',()=>{
  const pacer=createShadowPacer(undefined);
  assert.equal(pacer.begin(),false);
  pacer.tick();
  pacer.end();
  assert.equal(pacer.active,false);
});

test('the thank-you card offers keep, replay and exit, and the film offers a skip',async()=>{
  const {JSDOM}=await import('jsdom');
  const dom=new JSDOM('<div id="tour2-hud"></div>',{url:'https://test.local'});
  const previous=globalThis.document;
  globalThis.document=dom.window.document;
  try{
    const events=[],camera=fakeCamera();
    const host=dom.window.document.getElementById('tour2-hud');
    let exits=0;
    const director=createTour2Director({camera,host,onEvent:e=>events.push(e),onExit:()=>{exits+=1;}});
    director.start();
    director.update(0,camera.position);
    director.update(.2,camera.position);
    const skip=host.querySelector('.tour2-skip');
    assert.equal(skip.hidden,false,'film can be skipped');
    const card=host.querySelector('.tour2-complete');
    assert.equal(card.hidden,true);
    runFilm(director,camera);
    finishTour(director,camera);
    assert.equal(card.hidden,false,'thank-you card shown at the end of the tour');
    assert.ok(card.textContent.includes('Thank you for walking the tour.'),'thank-you line');
    assert.ok(card.textContent.includes('Gracias por recorrer el camino'),'spanish thank-you line');
    const actions=[...card.querySelectorAll('button')].map(b=>b.dataset.action);
    assert.deepEqual(actions,['keep','replay','exit'],'keep, replay and exit are offered');
    assert.equal(skip.hidden,true,'no film skip once the tour is running');
  }finally{
    globalThis.document=previous;
    dom.window.close();
  }
});

test('exit leaves the tour through the host and hides every overlay',async()=>{
  const {JSDOM}=await import('jsdom');
  const dom=new JSDOM('<div id="tour2-hud"></div>',{url:'https://test.local'});
  const previous=globalThis.document;
  globalThis.document=dom.window.document;
  try{
    const events=[],camera=fakeCamera();
    const host=dom.window.document.getElementById('tour2-hud');
    let exits=0;
    const director=createTour2Director({camera,host,onEvent:e=>events.push(e),onExit:()=>{exits+=1;}});
    director.start();
    runFilm(director,camera);
    finishTour(director,camera);
    host.querySelector('[data-action="exit"]').click();
    assert.equal(exits,1,'host exit callback runs once');
    assert.equal(director.state,'idle','the director stops driving the camera');
    assert.equal(host.querySelector('.tour2-hud').hidden,true,'overlay hidden after exit');
    assert.ok(events.some(e=>e.type==='tour-exit'),'tour-exit event emitted');
  }finally{
    globalThis.document=previous;
    dom.window.close();
  }
});

test('keep exploring returns to free roam without replaying, and replay restarts the film',async()=>{
  const {JSDOM}=await import('jsdom');
  const dom=new JSDOM('<div id="tour2-hud"></div>',{url:'https://test.local'});
  const previous=globalThis.document;
  globalThis.document=dom.window.document;
  try{
    const events=[],camera=fakeCamera();
    const host=dom.window.document.getElementById('tour2-hud');
    const director=createTour2Director({camera,host,onEvent:e=>events.push(e)});
    director.start();
    runFilm(director,camera);
    finishTour(director,camera);
    host.querySelector('[data-action="replay"]').click();
    assert.equal(director.state,'arrival','replay plays the film again');
    assert.ok(events.some(e=>e.type==='tour-replay'));
    runFilm(director,camera);
    assert.equal(director.state,'tour','the replayed film hands off to stop 1');
    finishTour(director,camera);
    host.querySelector('[data-action="keep"]').click();
    assert.equal(director.state,'idle','keep exploring dismisses the tour');
    assert.equal(host.querySelector('.tour2-hud').hidden,true);
    assert.ok(events.some(e=>e.type==='tour-dismiss'));
  }finally{
    globalThis.document=previous;
    dom.window.close();
  }
});

test('the film skip control jumps to stop 1 and dismiss ends the tour without a card',()=>{
  const camera=fakeCamera();
  const director=createTour2Director({camera});
  director.start();
  director.update(0,camera.position);
  director.update(1,camera.position);
  director.skip();
  assert.equal(director.state,'tour');
  assert.equal(director.stopIndex,0);
  director.dismiss();
  assert.equal(director.state,'idle');
  assert.equal(director.tourProgress(),0,'an idle director never drives route progress');
  director.dispose();
});

test('the wiring in main.ts shows the HUD host, dismisses for free roam and does not fight the film',async()=>{
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.ok(main.includes('<div id="tour2-hud"></div>'),'HUD host is visible (not hidden)');
  assert.ok(!main.includes('<div id="tour2-hud" hidden>'),'HUD host must not be hidden');
  assert.ok(main.includes('tour2Director.dismiss();'),'free roam hands the camera back with dismiss()');
  const begin=main.slice(main.indexOf('async function beginAcademicTour'),main.indexOf('const chooserBtns'));
  assert.ok(begin.includes("tour2Director.start({afterFilm:'hold'})"),'academic tour plays the film and holds the camera for the host');
  assert.ok(begin.includes("pendingPlayroomEntry=()=>{if(tourMode==='academic-tour'&&academicTour.stage==='rally')enterPlayroom();}"),'the playroom cut waits for the current Academic run and the film handoff');
  assert.ok(!/tour2Director\.start\(\)/.test(begin),'no bare start() that would hand the camera to the stop tour');
  assert.ok(main.includes("const enter=pendingPlayroomEntry;pendingPlayroomEntry=undefined;enter?.();"),'arrival-end performs the single cut');
  assert.ok(main.includes('createShadowPacer(world.qa.renderer)'),'film shadow budget is wired');
  assert.ok(main.includes('onExit:()=>{'),'exit callback is wired');
});

test('the academic summary is the tour finale: thank-you line and an exit that returns to the chooser',async()=>{
  const lessons=await readFile(new URL('../src/academics/classroom.lessons.ts',import.meta.url),'utf8');
  assert.ok(lessons.includes('Thank you for walking the tour.'),'thank-you line on the finale');
  assert.ok(lessons.includes('Gracias por recorrer el camino'),'spanish thank-you line');
  assert.ok(lessons.includes('data-class-summary="exit">Exit the tour'),'exit button rendered when offered');
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.ok(main.includes("exit:()=>{leaveClassroom(false);setTourMode(null);hideWorldShell();"),'exit leaves the classroom and returns to the chooser');
});

test('holding after the film hands the camera to the host without starting the stop tour',()=>{
  const events=[],camera=fakeCamera();
  const director=createTour2Director({camera,onEvent:e=>events.push(e)});
  director.start({afterFilm:'hold'});
  runFilm(director,camera);
  assert.equal(director.state,'idle','no stop tour after a held film');
  assert.equal(director.tourProgress(),0,'the director never drives route progress');
  assert.ok(events.some(e=>e.type==='arrival-end'),'the host is told the film ended, once');
  assert.ok(!events.some(e=>e.type==='stop-presented'),'no stop was presented');
  director.dispose();
});

test('Skip Intro during a held academic film ends the film and hands the camera back without starting the stop tour', async()=>{
  const {JSDOM}=await import('jsdom');
  const dom=new JSDOM('<div id="tour2-hud"></div>',{url:'https://test.local'});
  const previous=globalThis.document;
  globalThis.document=dom.window.document;
  try{
    const events=[],camera=fakeCamera();
    const host=dom.window.document.getElementById('tour2-hud');
    const director=createTour2Director({camera,host,onEvent:e=>events.push(e)});
    director.start({afterFilm:'hold'});
    director.update(0,camera.position);
    director.update(.2,camera.position);
    host.querySelector('.tour2-skip').click();
    assert.equal(director.state,'idle','skipped film does not enter the stop tour');
    assert.equal(director.tourProgress(),0);
    assert.equal(events.filter(e=>e.type==='arrival-end').length,1,'host hears one arrival-end to cut to the playroom');
    assert.ok(!events.some(e=>e.type==='stop-presented'));
    assert.equal(host.querySelector('.tour2-hud').hidden,true);
  }finally{
    globalThis.document=previous;
    dom.window.close();
  }
});

test('the director can start again after a held film (repeated academic entry)',()=>{
  const events=[],camera=fakeCamera();
  const director=createTour2Director({camera,onEvent:e=>events.push(e)});
  for(let run=0;run<2;run++){
    director.start({afterFilm:'hold'});
    runFilm(director,camera);
    assert.equal(director.state,'idle');
  }
  assert.equal(events.filter(e=>e.type==='arrival-start').length,2,'two films, one per entry');
  assert.equal(events.filter(e=>e.type==='arrival-end').length,2);
  director.dispose();
});
