import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {JSDOM} from 'jsdom';
import {sourceURL} from './helpers/source-loader.mjs';

const {openTownRace}=await import(await sourceURL(fileURLToPath(new URL('../src/world/v79-town-race.ts',import.meta.url))));

for(const [width,height] of [[390,844],[1366,768]])test('rivals, six checkpoints, and CD return at '+width+'×'+height,()=>{
 const {window}=new JSDOM('<button id="cd">Playroom CD</button><main></main>',{pretendToBeVisual:true});
 const {document}=window;
 window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 window.HTMLDialogElement.prototype.close=function(){this.open=false;};
 const previous=new Map();
 let frame,now=1000,lastCamera,done,paused=false;
 const bindings={window,document,HTMLElement:window.HTMLElement,requestAnimationFrame:f=>{frame=f;return 1;},cancelAnimationFrame:()=>{frame=null;}};
 for(const [k,v] of Object.entries(bindings)){previous.set(k,globalThis[k]);globalThis[k]=v;}
 try {
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,width/height,.1,120);
  const renderer={domElement:{clientWidth:width,clientHeight:height},render:(_s,c)=>{lastCamera=c;c.updateMatrixWorld(true);scene.updateMatrixWorld(true);}};
  const el=sel=>document.querySelector(sel);
  el('#cd').focus();
  openTownRace({renderer,scene,camera,mount:el('main'),setPaused:p=>{paused=p;},wasPaused:false,onClose:v=>{done=v;}});
  const next=(ms=25)=>{now+=ms;frame(now);};
  const key=(type,k)=>window.dispatchEvent(new window.KeyboardEvent(type,{key:k,bubbles:true,cancelable:true}));
  const button=label=>[...document.querySelectorAll('.v79-race-card button')].find(b=>b.textContent===label);
  const until=(f,max=1600)=>{for(let i=0;i<max&&!f();i++)next();assert.ok(f(),'race reached expected panel');};
  const rivals=['Teal rival','Violet rival'].map(n=>scene.getObjectByName(n));
  next();assert.equal(paused,true);assert.equal(el('[data-position]').textContent,'2nd of 3');
  for(const r of rivals){
   assert.ok(r);
   const screen=r.position.clone().add(new T.Vector3(0,.45,0)).project(lastCamera);
   assert.ok(Math.abs(screen.x)<1&&Math.abs(screen.y)<1,'both rivals visible at the start: '+r.name+' '+screen.toArray());
  }
  assert.ok(scene.getObjectByName('Arena grandstands and spectator rails').count>=80,'two populated grandstands fit the route');
  const choices=[...document.querySelectorAll('[name=arena-car]')];
  assert.equal(choices.length,3);
  choices[1].click();
  assert.equal(choices[1].checked,true);
  assert.equal(el('.arena-minimap').hidden,true);
  button('Start race').click();
  assert.equal(el('.arena-countdown').textContent,'3');
  assert.equal(el('[data-speed]').textContent,'0 km/h');
  assert.equal(el('.arena-minimap').hidden,false);
  assert.equal(document.querySelectorAll('[data-map-check]').length,6);
  for(const count of ['2','1','GO'])until(()=>el('.arena-countdown').textContent===count,55);
  assert.equal(el('[data-speed]').textContent,'0 km/h');
  key('keydown','ArrowDown');
  until(()=>el('[data-position]').textContent==='3rd of 3');
  key('keyup','ArrowDown');
  for(const [i,answer] of ['2','4','1.5','3','1.5','4'].entries()){
   until(()=>el('.v79-race-card h2').textContent==='Bridge checkpoint '+(i+1)+' of 6');
   assert.match(el('.v79-race-formula').textContent,new RegExp('^Piece '+(i+1)+':'));
   const stopped=rivals.map(r=>r.position.toArray());
   for(let n=0;n<120;n++)next(250);
   assert.deepEqual(rivals.map(r=>r.position.toArray()),stopped,'rivals idle during deliberation');
   for(const r of rivals){
    const screen=r.position.clone().add(new T.Vector3(0,.45,0)).project(lastCamera);
    assert.ok(Math.abs(screen.x)<1 && Math.abs(screen.y)<1,'checkpoint '+(i+1)+' keeps '+r.name+' in frame: '+screen.toArray());
   }
   if(i===0){button('6').click();assert.match(el('[role=status]').textContent,/Not quite/);button('3').click();}
   else button(answer).click();
   button('Drive the crossing').click();
   next(120);
   assert.equal(document.querySelectorAll('.arena-map-check.is-complete').length,i+1);
  }
  until(()=>el('.v79-race-card h2').textContent==='Race complete');
  assert.match(el('.v79-race-card p').textContent,/^Finished [123](st|nd|rd) of 3/);
  assert.ok(el('.v79-race-card p').textContent.includes(el('[data-position]').textContent));
  button('Deliver the lantern').click();
  button('Return to the Playroom CD').click();
  assert.equal(done,true);assert.equal(paused,false);assert.equal(el('.v79-race'),null);assert.equal(scene.children.length,0);
  assert.equal(document.activeElement,el('#cd'));
 }finally{
  for(const [k,v] of previous){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
  window.close();
 }
});

test('Marigold Arena sponsor art fits one batch in two stands and a track board',async()=>{
 const {buildArenaGrandstands}=await import(await sourceURL(fileURLToPath(new URL('../src/world/arena-presentation.ts',import.meta.url))));
 const {townRaceWaypoints}=await import(await sourceURL(fileURLToPath(new URL('../src/world/v79-town-race.ts',import.meta.url))));
 const {window}=new JSDOM();
 const oldWindow=globalThis.window,oldDocument=globalThis.document;
 Object.assign(globalThis,{window,document:window.document});
 try{
  window.CanvasRenderingContext2D=function(){};
  const text=[];window.HTMLCanvasElement.prototype.getContext=()=>({fillRect(){},strokeRect(){},fillText(line){text.push(line);}});
  const route=new T.CatmullRomCurve3(townRaceWaypoints.map(([x,z])=>new T.Vector3(x,0,z)),true,'centripetal');
  route.arcLengthDivisions=512;
  const root=new T.Group(),box=new T.BoxGeometry(),arena=buildArenaGrandstands(root,box,route.getSpacedPoints(144));
  assert.ok(arena.arena.getObjectByName('Arena grandstands and spectator rails').count>80);
  assert.equal(arena.arena.getObjectByName('Fictional arena sponsor boards').geometry.index.count,24);
  assert.deepEqual(text.filter(t=>!t.startsWith('FICTIONAL')),['MARIGOLD MOTORS','LUNA GEAR','CIELO SPARK']);
  arena.dispose();box.dispose();assert.equal(root.children.length,0);
 }finally{
  for(const [k,v] of [['window',oldWindow],['document',oldDocument]]){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
  window.close();
 }
});
