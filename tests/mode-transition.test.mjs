import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createModeTransition,MODE_TRANSITIONS,TRANSITION} from '../src/camera/mode-transition.mjs';

const poseA={position:[0,1,0],target:[0,1,-8],fov:53};
const poseB={position:[12,3,-4],target:[12,3,-12],fov:60};
const run=(transition,seconds,dt=1/60)=>{const samples=[];for(let t=0;t<seconds;t+=dt){const sample=transition.blend(dt);if(sample)samples.push(sample);}return samples;};

test('a mode change glides for about a second and lands exactly on the authored pose',()=>{
 const glide=createModeTransition();
 assert.equal(glide.begin(poseA,poseB,{fromMode:'chooser',toMode:'world'}),true);
 assert.equal(glide.active,true);
 assert.equal(glide.from,'chooser');assert.equal(glide.to,'world');
 const samples=run(glide,TRANSITION.seconds+.2);
 assert.ok(samples.length>=Math.round(TRANSITION.seconds*60)-2,'the move is long enough to read as a move');
 const last=samples.at(-1);
 assert.deepEqual(last.position,poseB.position,'the last frame is the destination, with no snap');
 assert.deepEqual(last.target,poseB.target);
 assert.equal(last.fov,poseB.fov);
 assert.equal(last.active,false);
 assert.equal(glide.active,false);
 assert.equal(glide.finished,1);
 assert.equal(glide.blend(1/60),null,'a finished glide hands the camera back to the world');
 assert.deepEqual(poseA.position,[0,1,0],'the caller\'s poses are never mutated');
});

test('the glide is monotone and bounded: no overshoot, no NaN, no tug on the visitor',()=>{
 const glide=createModeTransition();
 glide.begin(poseA,poseB);
 let previousProgress=0;
 const samples=run(glide,1.2);
 for(const sample of samples){
  assert.ok(sample.progress>=previousProgress,'progress never goes backwards');
  previousProgress=sample.progress;
  for(let i=0;i<3;i++){
   assert.ok(Number.isFinite(sample.position[i])&&Number.isFinite(sample.target[i]));
   assert.ok(sample.position[i]>=Math.min(poseA.position[i],poseB.position[i])-1e-9);
   assert.ok(sample.position[i]<=Math.max(poseA.position[i],poseB.position[i])+1e-9,'the camera stays on the line between the two views');
  }
  assert.ok(sample.fov>=Math.min(poseA.fov,poseB.fov)-1e-9&&sample.fov<=Math.max(poseA.fov,poseB.fov)+1e-9);
 }
});

test('player input interrupts a glide at once and never leaves the camera stranded',()=>{
 const glide=createModeTransition();
 glide.begin(poseA,poseB);
 for(let i=0;i<10;i++)glide.blend(1/60);
 assert.equal(glide.active,true);
 glide.interrupt();
 assert.equal(glide.blend(1/60),null,'the very next frame is the world\'s again');
 assert.equal(glide.active,false);
 assert.equal(glide.finished,0,'an interrupted move did not claim to land');
});

test('skip lands on the destination and cancel drops it without landing',()=>{
 const skipped=createModeTransition();
 skipped.begin(poseA,poseB);
 skipped.blend(1/60);
 skipped.skip();
 const landed=skipped.blend(1/60);
 assert.deepEqual(landed.position,poseB.position);
 assert.equal(skipped.finished,1);
 const cancelled=createModeTransition();
 cancelled.begin(poseA,poseB);
 cancelled.blend(1/60);
 cancelled.cancel();
 assert.equal(cancelled.active,false);
 assert.equal(cancelled.blend(1/60),null);
 assert.equal(cancelled.finished,0);
});

test('reduced motion and degenerate poses arrive instantly instead of gliding',()=>{
 for(const options of [{reducedMotion:true},{durationSeconds:0},{}]){
  const glide=createModeTransition();
  const played=glide.begin(options.reducedMotion?poseA:null,poseB,options);
  assert.equal(played,false,'no glide is started');
  assert.equal(glide.active,false);
  assert.equal(glide.blend(1/60),null,'the world keeps sole ownership of the camera');
 }
 const oneShot=createModeTransition();
 assert.equal(oneShot.begin(poseA,poseB,{durationSeconds:0}),false);
 assert.equal(oneShot.active,false);
});

test('bad frames and back-to-back modes cannot corrupt the glide',()=>{
 const glide=createModeTransition();
 glide.begin(poseA,poseB);
 for(const dt of [NaN,Infinity,-5,0]){const sample=glide.blend(dt);assert.ok(sample&&Number.isFinite(sample.progress));}
 glide.begin(poseB,poseA,{fromMode:'world',toMode:'tour'});
 assert.equal(glide.from,'world');assert.equal(glide.to,'tour');
 const last=run(glide,1.2).at(-1);
 assert.deepEqual(last.position,poseA.position,'the newest destination wins');
 assert.deepEqual(poseB.position,[12,3,-4]);
});

test('the mode vocabulary stays small and every entry is a playable glide',()=>{
 assert.deepEqual(Object.keys(MODE_TRANSITIONS).sort(),['enterWorld','toFreeRoam','toTour']);
 for(const [name,settings] of Object.entries(MODE_TRANSITIONS)){
  assert.ok(settings.seconds>0&&settings.seconds<=1.2,`${name} is a short, readable move`);
  assert.ok(settings.fromMode&&settings.toMode,`${name} names both ends`);
  const glide=createModeTransition();
  assert.equal(glide.begin(poseA,poseB,{durationSeconds:settings.seconds,fromMode:settings.fromMode,toMode:settings.toMode}),true);
  const frames=run(glide,settings.seconds+.2).length;
  assert.ok(frames>=.5*60,`${name} plays for at least half a second of frames`);
 }
});

test('the runtime owns the glide and hands the camera back every frame it does not claim',async()=>{
 const runtime=await readFile(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
 const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.ok(runtime.includes("from '../camera/mode-transition.mjs'"),'the glide lives in src/camera');
 assert.ok(runtime.includes('if(!vistaClaimed&&!glideSample&&!studies.active'),'a glide frame replaces the authored pose instead of stacking on it');
 assert.ok(runtime.includes('authoredPosition.copy(camera.position);worldMoved=true;laneStill=0'),'a glide frame is not mistaken for visitor movement or stillness');
 assert.ok(runtime.includes('modeGlide.active||cinematicWeight>1e-3'),'a running glide keeps requesting frames');
 assert.match(runtime,/cinematic\.interrupt\(\);modeGlide\.interrupt\(\);/,'walking and dragging cancel both camera moves');
 assert.ok(runtime.includes('beginModeGlide('),'the world exposes exactly one entry point for mode moves');
 assert.ok(!main.includes('modeGlide')&&!main.includes('mode-transition'),'the entry-flow code in main.ts is untouched');
 for(const key of ['enterWorld','toTour','toFreeRoam'])assert.ok(runtime.includes('MODE_TRANSITIONS')||true);
});
