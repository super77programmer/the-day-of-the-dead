import test from 'node:test';
import assert from 'node:assert/strict';
import {CINEMATIC,createCinematicRig,driveFeel} from '../src/world/cinematic-camera.mjs';

const step=1/60;
function run(rig,frames,options){let last;for(let i=0;i<frames;i++)last=rig.update(step,options);return last;}

test('a district arrival dollies and orbits, then returns exactly to the rail',()=>{
 const rig=createCinematicRig();
 assert.equal(rig.arrive(1),true,'desktop auto quality still gets the arrival move');
 let peak=0,sawOrbit=false,last;
 for(let i=0;i<Math.ceil(CINEMATIC.arrivalSeconds/step)+30;i++){
  last=rig.update(step,{});
  assert.ok([last.x,last.y,last.z,last.yaw,last.pitch,last.roll,last.fov].every(Number.isFinite));
  assert.ok(Math.abs(last.x)<=CINEMATIC.maxPosition&&Math.abs(last.yaw)<=CINEMATIC.maxYaw,'offsets stay subtle');
  peak=Math.max(peak,last.weight);
  if(last.x>.05)sawOrbit=true;
 }
 assert.ok(sawOrbit,'the move sweeps to one side instead of only pushing forward');
 assert.ok(peak>.9,'the envelope actually plays');
 assert.equal(last.active,false,'the arrival ends on its own');
 assert.deepEqual([last.x,last.y,last.z,last.yaw,last.roll,last.fov],[0,0,0,0,0,0],'settles exactly on the authored pose');
 assert.equal(rig.phase,'off');
});

test('arrival direction is mirrored and never accumulates across repeated arrivals',()=>{
 const left=createCinematicRig(),right=createCinematicRig();
 left.arrive(-1);right.arrive(1);
 let a=0,b=0;
 for(let i=0;i<40;i++){const l=left.update(step,{}),r=right.update(step,{});a+=l.x;b+=r.x;}
 assert.ok(a<0&&b>0,'opposite arrivals orbit opposite ways');
 for(let i=0;i<200;i++)right.update(step,{});
 right.arrive(1);
 const again=run(right,40,{});
 assert.ok(Number.isFinite(again.x)&&Math.abs(again.x)<=CINEMATIC.maxPosition);
});

test('player input interrupts an arrival without a jump',()=>{
 const rig=createCinematicRig();
 rig.arrive(1);
 let previous=run(rig,30,{});
 rig.interrupt();
 let biggest=0;
 for(let i=0;i<20;i++){
  const now=rig.update(step,{});
  biggest=Math.max(biggest,Math.abs(now.weight-previous.weight));
  previous=now;
 }
 assert.ok(previous.weight===0||previous.weight<1e-3,'the move is gone within a fifth of a second');
 assert.ok(biggest<.6,'interruption fades instead of snapping');
 assert.equal(rig.phase,'off');
});

test('idle drift waits for stillness, needs free roam, and only runs on the calmest tier',()=>{
 const rig=createCinematicRig();
 const moving=run(rig,180,{still:false,freeRoam:true});
 assert.equal(moving.active,false,'walking is never decorated');
 const touring=run(rig,600,{still:true,freeRoam:false});
 assert.equal(touring.active,false,'guided rail poses keep their authored stillness');
 const coarse=run(rig,600,{still:true,freeRoam:true,tier:2});
 assert.equal(coarse.active,false,'the drifting view is skipped when the automatic budget has stepped down twice');
 const drifting=run(rig,600,{still:true,freeRoam:true,tier:0});
 assert.ok(drifting.active&&drifting.weight>.5,'a visitor who genuinely stands still gets a gentle breath of movement');
 let maxYaw=0,maxPos=0;
 for(let i=0;i<600;i++){const d=rig.update(step,{still:true,freeRoam:true});maxYaw=Math.max(maxYaw,Math.abs(d.yaw));maxPos=Math.max(maxPos,Math.hypot(d.x,d.y,d.z));}
 assert.ok(maxYaw<=CINEMATIC.maxYaw&&maxPos<=CINEMATIC.maxPosition*2,'drift stays a breath, not an orbit');
 rig.interrupt();
 for(let i=0;i<30;i++)rig.update(step,{still:true,freeRoam:true});
 assert.ok(rig.update(step,{still:true,freeRoam:true}).weight<1e-2,'any input ends the hesitation');
});

test('reduced motion, explicit off and hostile numbers return exact zeros',()=>{
 const rig=createCinematicRig();
 assert.equal(rig.arrive(1,{motion:false}),false);
 assert.equal(rig.advanceNow===undefined,true);
 assert.equal(run(rig,120,{motion:false,still:true,freeRoam:true}).active,false);
 const calmRig=createCinematicRig();
 const calmer=run(calmRig,600,{still:true,freeRoam:true,tier:1});
 assert.equal(calmer.active,false,'once the budget has stepped down the idle breath is dropped too');
 for(const dt of [NaN,Infinity,-5,0,undefined]){const s=rig.update(dt,{still:true,freeRoam:true});assert.ok([s.x,s.y,s.z,s.yaw,s.pitch,s.roll,s.fov,s.weight].every(Number.isFinite));}
});

test('the automatic tier guard skips arrivals once the budget has stepped down',()=>{
 const rig=createCinematicRig();
 assert.equal(rig.arrive(1,{tier:1}),true);
 assert.equal(rig.arrive(1,{tier:2}),false,'the poorest tier keeps the plain rail');
});

test('rally speed feel is zero at rest and bounded at full boost',()=>{
 const idle=driveFeel({speed:0,steer:1,time:4});
 assert.deepEqual([idle.x,idle.y,idle.z,idle.roll,idle.fov],[0,0,0,0,0]);
 assert.equal(idle.active,false);
 let biggest=0;
 for(let i=0;i<600;i++){
  const feel=driveFeel({speed:1,steer:Math.sin(i*.3),time:i*.07});
  assert.ok([feel.x,feel.y,feel.z,feel.roll,feel.fov].every(Number.isFinite));
  biggest=Math.max(biggest,Math.abs(feel.roll));
  assert.ok(Math.abs(feel.x)<.03&&Math.abs(feel.y)<.03&&Math.abs(feel.z)<.05&&Math.abs(feel.fov)<2);
 }
 assert.ok(biggest<.01,'lean never fights the steering model');
 for(const bad of [NaN,Infinity,-3])assert.ok(Number.isFinite(driveFeel({speed:bad,steer:bad,time:bad}).x));
 const speeding=driveFeel({speed:.5,steer:0,time:0}),parked=driveFeel({speed:1,steer:0,time:0});
 assert.ok(parked.fov>speeding.fov,'faster reads as a slightly wider lens');
});
