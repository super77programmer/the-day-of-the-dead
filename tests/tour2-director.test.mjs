import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const load=file=>sourceURL(new URL('../'+file,import.meta.url).pathname).then(u=>import(u));
const {createTour2Director,OBJECTIVE_DWELL}=await load('src/tour2/director.ts');
const {tour2Stops,tour2StopPose}=await load('src/tour2/stops.ts');
const {ARRIVAL_DURATION}=await load('src/tour2/arrival.ts');

const stops=tour2Stops();
function fakeCamera(){
  const camera={position:new T.Vector3(),fov:43,look:null,updateProjectionMatrix(){},lookAt(v){this.look=v.clone();}};
  return camera;
}
const step=(director,now,dt,cameraPosition)=>{
  for(let t=0;t<dt-1e-6;t+=1/30)director.update(now+t,cameraPosition);
  director.update(now+dt,cameraPosition);
};

test('the director plays the arrival film and hands off to stop 1',()=>{
  const events=[],camera=fakeCamera();
  const director=createTour2Director({camera,onEvent:e=>events.push(e)});
  assert.equal(director.state,'idle');
  director.start();
  assert.equal(director.state,'arrival');
  assert.equal(events[0].type,'arrival-start');
  director.update(0);
  assert.ok(Math.abs(camera.position.z-20.5)<1e-6,'first frame is the establishing shot');
  assert.ok(Math.abs(camera.fov-38)<1e-6);
  step(director,0,4);
  assert.ok(camera.look.z<-1,'the camera looks toward the gate');
  step(director,4,10); // through the bridge shot and into the street shot
  assert.ok(camera.position.z<11,'the camera has come down the approach');
  step(director,14,ARRIVAL_DURATION-13.9);
  assert.equal(director.state,'tour','the film ends into the tour');
  assert.equal(director.currentStop.id,'gate');
  assert.ok(Math.abs(camera.position.z-7.9)<1e-6,'handoff lands on the guided tour start');
  assert.ok(Math.abs(camera.fov-43)<1e-6);
  const types=events.map(e=>e.type);
  assert.ok(types.includes('arrival-shot'),'shot changes are announced');
  assert.equal(types.filter(t=>t==='arrival-end').length,1,'one arrival-end');
  assert.deepEqual(events[events.length-1],{type:'stop-presented',stopId:'gate',number:1,total:12});
  assert.equal(director.tourProgress(),stops[0].progress,'the host should drive world.setProgress from this');
  director.dispose();
});

test('skip() jumps straight into the tour; objectives gate advancement',()=>{
  const events=[],camera=fakeCamera();
  const director=createTour2Director({camera,onEvent:e=>events.push(e)});
  director.skip();
  assert.equal(director.state,'tour');
  assert.equal(director.currentStop.id,'gate');
  assert.equal(director.completeActiveObjective(),false,'cannot complete before arriving');
  // Walk the camera to the gate stop pose.
  const pose=tour2StopPose(stops[0]);
  camera.position.set(pose.position[0],pose.position[1],pose.position[2]);
  director.update(1,camera.position);
  assert.equal(director.arrived,true);
  assert.equal(director.completeActiveObjective(),true,'objective completes on arrival');
  assert.equal(director.objectiveDone,true);
  step(director,1,OBJECTIVE_DWELL+.1,camera.position);
  assert.equal(director.currentStop.id,'bridge','auto-advance after the dwell');
  assert.equal(director.arrived,false,'the next stop waits for its own arrival');
  const bridgePose=tour2StopPose(tour2Stops()[1]);
  camera.position.set(bridgePose.position[0],bridgePose.position[1],bridgePose.position[2]);
  director.update(4,camera.position);
  assert.equal(director.arrived,true,'walking to the bridge stop arrives');
  const types=events.map(e=>e.type);
  assert.ok(types.includes('stop-arrive'));
  assert.ok(types.includes('objective-complete'));
  assert.ok(types.includes('stop-advance'));
  director.dispose();
});

test('a full objective-driven pass completes the tour',()=>{
  const events=[],camera=fakeCamera();
  const director=createTour2Director({camera,onEvent:e=>events.push(e)});
  director.skip();
  let now=0;
  for(let i=0;i<stops.length;i++){
    const pose=tour2StopPose(stops[i]);
    camera.position.set(pose.position[0],pose.position[1],pose.position[2]);
    step(director,now+=1,.15,camera.position);
    assert.equal(director.arrived,true,'arrived at '+stops[i].id);
    assert.equal(director.completeActiveObjective(),true,'objective at '+stops[i].id);
    step(director,now+=1,OBJECTIVE_DWELL+.1,camera.position);
    if(i<stops.length-1)assert.equal(director.currentStop.id,stops[i+1].id,'advanced to '+stops[i+1].id);
  }
  assert.equal(director.state,'complete');
  assert.ok(events.some(e=>e.type==='tour-complete'));
  assert.equal(director.tourProgress(),stops[stops.length-1].progress);
  director.restart();
  assert.equal(director.state,'idle');
  assert.equal(director.currentStop,undefined);
  director.dispose();
});

test('the built-in HUD surfaces stops, objectives and completion (DOM)',async()=>{
  const {JSDOM}=await import('jsdom');
  const dom=new JSDOM('<div id="tour2-hud"></div>',{url:'https://test.local'});
  const previousDocument=globalThis.document;
  globalThis.document=dom.window.document;
  try{
    const events=[],camera=fakeCamera();
    const host=dom.window.document.getElementById('tour2-hud');
    const director=createTour2Director({camera,host,onEvent:e=>events.push(e)});
    const root=host.querySelector('.tour2-hud');
    assert.ok(root,'hud root built');
    assert.equal(root.hidden,true,'hidden while idle');
    director.skip();
    assert.equal(root.hidden,false);
    const objective=host.querySelector('.tour2-objective');
    assert.ok(objective.hidden,'objective panel waits for arrival');
    const pose=tour2StopPose(stops[0]);
    camera.position.set(pose.position[0],pose.position[1],pose.position[2]);
    director.update(1,camera.position);
    assert.equal(objective.hidden,false,'objective panel shown on arrival');
    assert.ok(objective.textContent.includes('Pass beneath the town gate'),'english objective shown');
    assert.ok(objective.textContent.includes('Pasa bajo la puerta'),'spanish objective shown');
    assert.ok(objective.textContent.includes('Stop 1 of 12'));
    assert.equal(host.querySelectorAll('.tour2-dots .dot').length,12,'one dot per stop');
    assert.ok(!host.querySelector('.tour2-guide').hidden,'guide bubble shows her line');
    director.completeActiveObjective();
    assert.ok(objective.classList.contains('is-done'),'checkmark state');
    step(director,1,OBJECTIVE_DWELL+.1,camera.position);
    assert.ok(objective.textContent.includes('flower bridge'),'advanced to the bridge stop');
    while(director.state!=='complete'){
      const stop=director.currentStop,p=tour2StopPose(stop);
      camera.position.set(p.position[0],p.position[1],p.position[2]);
      director.update(10,camera.position);
      director.completeActiveObjective();
      director.update(12,camera.position);
    }
    assert.equal(host.querySelector('.tour2-complete').hidden,false,'completion card shown');
    director.dispose();
    assert.equal(host.querySelector('.tour2-hud'),null,'dispose removes the hud');
  }finally{
    globalThis.document=previousDocument;
    dom.window.close();
  }
});

test('School keeps the opening on schedule even when frames arrive several seconds apart',()=>{
  const events=[],school=createTour2Director({camera:fakeCamera(),arriveInWallTime:true,onEvent:e=>events.push(e)});
  const standard=createTour2Director({camera:fakeCamera()});
  school.start({afterFilm:'hold'});standard.start({afterFilm:'hold'});
  for(const t of [0,3,7,10,16,23,25]){school.update(t);standard.update(t);}
  assert.equal(school.state,'idle');
  assert.equal(standard.state,'arrival','the existing good-device camera clock is not changed');
  assert.equal(events.filter(e=>e.type==='arrival-end').length,1);
  school.dispose();standard.dispose();
});

test('returning from a hidden tab does not skip the School opening',()=>{
  const director=createTour2Director({camera:fakeCamera(),arriveInWallTime:true});
  director.start({afterFilm:'hold'});director.update(0);director.update(4);
  director.resetFrameClock();director.update(100);
  assert.equal(director.state,'arrival');
  assert.ok(Math.abs(director.arrivalRemaining()-(ARRIVAL_DURATION-4))<1e-7);
  director.dispose();
});
