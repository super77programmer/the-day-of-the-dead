import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const root=path.resolve(import.meta.dirname,'..');
const load=rel=>sourceURL(path.join(root,rel));
const {createDustPlumes,plumeFade}=await import(await load('src/world/dust-plumes.ts'));
const {createSkidMarks,skidAlpha,ribbonQuad}=await import(await load('src/world/skid-marks.ts'));
const {createGateBanners,spinDecay}=await import(await load('src/world/gate-banners.ts'));
const {createCheerCrowd,cheerDelay,cheerPose,CHEER_SECONDS}=await import(await load('src/world/cheer-wave.ts'));

const stubCamera=()=>({quaternion:new T.Quaternion()});
const matricesOf=mesh=>Array.from({length:mesh.count},(_,i)=>{const m=new T.Matrix4();mesh.getMatrixAt(i,m);return m;});
const scaleOf=matrix=>{const s=new T.Vector3();matrix.decompose(new T.Vector3(),new T.Quaternion(),s);return s.x;};

test('dust plumes are a ring buffer of billboard quads in one draw call',()=>{
 const scene=new T.Scene();
 const dust=createDustPlumes(scene,{capacity:8});
 assert.equal(dust.capacity,8);
 assert.equal(dust.alive,0);
 let meshes=0,instanced=0;
 scene.traverse(o=>{if(o instanceof T.Mesh){meshes++;if(o instanceof T.InstancedMesh)instanced++;}});
 assert.equal(meshes,1,'the whole plume pool is one submission');
 assert.equal(instanced,1,'the pool is instanced, not one mesh per puff');
 for(let i=0;i<10;i++)dust.emit({x:i,y:2,z:-i},{jitter:0,life:.3});
 assert.equal(dust.head,10%8,'emit recycles slots strictly round-robin');
 assert.ok(dust.alive<=8,'the ring buffer never exceeds its capacity');
 dust.update(0,stubCamera());
 const [mesh]=scene.children;
 const fade=mesh.geometry.getAttribute('aFade');
 assert.equal(fade.count,8,'one fade value per ring slot');
 for(let i=0;i<8;i++)assert.ok(fade.getX(i)>=0&&fade.getX(i)<=1,'fade stays a unit interval');
 // The oldest two puffs (slots 0 and 1) were overwritten by the last emits.
 const matrices=matricesOf(mesh);
 const slot0=new T.Vector3().setFromMatrixPosition(matrices[0]);
 assert.ok(Math.abs(slot0.x-8)<.001,'slot 0 was overwritten by the ninth puff');
 assert.ok(scaleOf(matrices[0])>.05,'live puffs keep visible billboard scale');
 // After their lives end, dead slots collapse instead of being freed.
 for(let step=0;step<12;step++)dust.update(.1,stubCamera());
 assert.equal(dust.alive,0);
 const dead=matricesOf(mesh);
 for(let i=0;i<8;i++)assert.ok(scaleOf(dead[i])<.001,'dead slots shrink to nothing');
 dust.reset();assert.equal(dust.head,0);assert.equal(dust.alive,0);
 dust.dispose();
 assert.equal(scene.children.length,0,'dispose returns the scene to its prior state');
});

test('plume fade blooms quickly and dissolves slowly, all inside the unit interval',()=>{
 assert.equal(plumeFade(0,1),0,'a newborn puff is invisible');
 assert.ok(plumeFade(.16,1)>.99,'the bloom is quick');
 assert.ok(plumeFade(.3,1)>plumeFade(.9,1),'the dissolve is slow and monotonic late in life');
 for(const age of [0,.1,.5,.9,1,2])assert.ok(plumeFade(age,1)>=0&&plumeFade(age,1)<=1);
});

test('skid marks are one merged ribbon with a ring buffer of fading segments',()=>{
 const scene=new T.Scene();
 const skids=createSkidMarks(scene,{capacity:4,life:2,opacity:.5});
 assert.equal(skids.mark(0,{x:0,y:0,z:0}),false,'the first point only anchors the ribbon');
 assert.equal(skids.mark(0,{x:1,y:0,z:0}),true,'the second point opens one quad');
 assert.equal(skids.segments,1);
 let meshes=0,instanced=0;
 scene.traverse(o=>{if(o instanceof T.Mesh){meshes++;if(o instanceof T.InstancedMesh)instanced++;}});
 assert.equal(meshes,1,'every mark merges into a single strip');
 assert.equal(instanced,0,'the ribbon is merged geometry, not instances');
 assert.equal(skids.mark(0,{x:1.05,y:0,z:0}),false,'sub-MIN segments do not fragment the ribbon');
 assert.equal(skids.mark(0,{x:40,y:0,z:0}),false,'a teleport restarts the streak without a connector');
 for(const x of [41,42,43,44,45])assert.equal(skids.mark(0,{x,y:0,z:0}),true);
 assert.equal(skids.segments,4,'the segment pool stops growing at capacity');
 assert.equal(skids.head,2,'writes wrap around the ring');
 const position=scene.children[0].geometry.getAttribute('position');
 assert.equal(position.getX(0),43,'the oldest segment slot was recycled by a later mark');
 const color=scene.children[0].geometry.getAttribute('color');
 assert.ok(Math.abs(color.getW(0)-.5)<1e-6,'a fresh mark paints at full skid opacity');
 for(let i=0;i<46;i++)skids.update(.1);
 assert.ok(Math.abs(color.getW(0))<.001,'aged marks fade fully through per-vertex alpha');
 assert.equal(skidAlpha(0,2,.5),.5);
 assert.equal(skidAlpha(2,2,.5),0);
 assert.ok(skidAlpha(1,2,.5)>.15&&skidAlpha(1,2,.5)<.5,'fading is partial mid-life');
 const quad=ribbonQuad({x:0,y:0,z:0},{x:0,y:0,z:-1},2,0);
 assert.deepEqual(quad.map(p=>p.map(v=>+v.toFixed(3))),[[1,0,0],[-1,0,0],[-1,0,-1],[1,0,-1]],'ribbons run perpendicular to the wheel path');
 skids.reset();assert.equal(skids.segments,0);
 skids.dispose();assert.equal(scene.children.length,0);
});

test('checkpoint gate banners spin on pass and freeze with motion',()=>{
 const scene=new T.Scene();
 const banners=createGateBanners(scene,{capacity:6});
 const first=banners.add({x:0,y:5,z:-10,color:'#e8734a'});
 const second=banners.add({x:2,y:5,z:-10,color:'#59b7a8'});
 assert.equal(first,0);assert.equal(second,1);
 assert.equal(banners.count,2);
 let meshes=0,instanced=0;
 scene.traverse(o=>{if(o instanceof T.Mesh){meshes++;if(o instanceof T.InstancedMesh)instanced++;}});
 assert.equal(meshes,1,'all gate banners share one draw call');
 assert.equal(instanced,1);
 banners.update(.016);
 const rest=matricesOf(scene.children[0])[0];
 banners.pass(0);
 assert.ok(banners.spinVelocity(0)>0,'a passed gate gets a spin impulse');
 assert.equal(banners.spinVelocity(1),0,'untouched banners keep their sway only');
 let velocity=banners.spinVelocity(0);
 for(let i=0;i<60;i++){banners.update(.05);const next=banners.spinVelocity(0);assert.ok(next<=velocity+1e-9,'spin bleeds off monotonically');velocity=next;}
 assert.ok(velocity<.05,'the spin settles back into idle sway');
 const spun=matricesOf(scene.children[0])[0];
 assert.ok(Math.abs(spun.elements[0]-rest.elements[0])>.001,'the banner actually rotated');
 const frozen=spun.elements.slice();
 for(let i=0;i<5;i++)banners.update(.05,false);
 assert.deepEqual(matricesOf(scene.children[0])[0].elements,frozen,'a paused rally freezes banner motion');
 assert.ok(Math.abs(spinDecay(2,.5)-2*Math.exp(-.5*1.9))<1e-9,'spin decay is the documented exponential');
 banners.reset();assert.equal(banners.spinVelocity(0),0);
 banners.dispose();assert.equal(scene.children.length,0);
});

test('cheer wave rolls across instanced spectators as the car passes',()=>{
 assert.ok(Math.abs(cheerDelay(10)-10/7.5)<1e-9,'the wave delay is distance over wave speed');
 assert.deepEqual(cheerPose(0),{hop:0,armRaise:0,lean:0});
 assert.deepEqual(cheerPose(1),{hop:0,armRaise:0,lean:0},'a settled spectator returns to rest');
 assert.ok(cheerPose(.25).armRaise>.4,'arms rise early in the cheer');
 assert.ok(cheerPose(.5).hop>.5,'the hop peaks mid-cheer');
 const scene=new T.Scene();
 const crowd=createCheerCrowd(scene,{capacity:8});
 for(const [i,x] of [[0,0],[1,10],[2,20]]){
   assert.equal(crowd.add({x:6,y:0,z:-x*9,courseX:x,facing:-Math.PI/2}),i);
 }
 assert.equal(crowd.count,3);
 let meshes=0,instanced=0,armInstances=0;
 scene.traverse(o=>{if(o instanceof T.Mesh){meshes++;if(o instanceof T.InstancedMesh){instanced++;armInstances=Math.max(armInstances,o.count);}}});
 // R1 adds hair, sculpted faces and contact shadows to every spectator. The batch count is fixed (seven), whatever the crowd size.
 assert.equal(instanced,7,'legs, bodies, heads, hair, faces, arms and contact shadows are seven instanced batches');
 assert.equal(meshes,7);
 assert.equal(armInstances,16,'arms are two instances per spectator slot');
 crowd.waveAt(0,0,1);
 crowd.update(.1);
 assert.equal(crowd.cheering,1,'only the spectator the wave reached is mid-cheer');
 crowd.update(1.5);
 assert.equal(crowd.cheering,1,'the wave arrives at the second spectator as the first settles');
 crowd.update(3.5);
 assert.equal(crowd.cheering,1,'the wave keeps travelling down the stand');
 crowd.update(6);
 assert.equal(crowd.cheering,0,'the crowd settles when the wave has passed');
 // A car driving by cheers each spectator as it crosses their station.
 crowd.observeCar(9.8,10);
 crowd.observeCar(10.2,10.1);
 crowd.update(10.2);
 assert.ok(crowd.cheering>=1,'crossing a spectator sets off their cheer');
 crowd.reset();
 assert.equal(crowd.cheering,0);
 crowd.dispose();
 assert.equal(scene.children.length,0,'dispose removes every instanced batch');
});

test('the rally wires every polish system behind the car and disposes them',async()=>{
 const rally=await readFile(path.join(root,'src/mathsrally/main.ts'),'utf8');
 assert.match(rally,/createDustPlumes\(scene,\{capacity:110\}\)/,'dust pool is bounded at build time');
 assert.match(rally,/createSkidMarks\(scene,\{capacity:210\}\)/,'skid ribbon pool is bounded at build time');
 assert.match(rally,/createGateBanners\(scene,\{capacity:GATE_POSITIONS\.length\*2\}\)/,'two banners hang on every checkpoint gate');
 assert.match(rally,/createCheerCrowd\(scene,\{capacity:64\}\)/,'the spectator crowd is a fixed instanced pool');
 assert.match(rally,/dust\?\.emit\(\{x:lateral\+side\*\.82,y:graphY\(progress\)\+\.3,z:worldZ\(progress\)\+1\.18\}/,'plumes trail behind the rear wheels');
 assert.match(rally,/skids\?\.mark\(side<0\?0:1,\{x:lateral\+side\*\.9,y:graphY\(progress\)\+\.01,z:worldZ\(progress\)\+1\.03\}\)/,'skid ribbons run under the rear tyres');
 assert.match(rally,/gateBanners\?\.pass\(GATE_POSITIONS\.indexOf\(event\.task\.x\)\)/,'crossing a checkpoint spins its gate banners');
 assert.match(rally,/cheerCrowd\?\.observeCar\(progress,now\/1000\)/,'the crowd watches the car pass');
 assert.match(rally,/cheerCrowd\?\.waveAt\(/,'gate crossings and the finish launch a full cheer wave');
 assert.match(rally,/dust\?\.reset\(\);skids\?\.reset\(\);gateBanners\?\.reset\(\);cheerCrowd\?\.reset\(\)/,'a restart clears every polish pool');
 assert.match(rally,/dust\?\.dispose\(\);skids\?\.dispose\(\);gateBanners\?\.dispose\(\);cheerCrowd\?\.dispose\(\)/,'disposeRally releases the polish pools');
 assert.ok(!rally.includes('math rally'),'the rally keeps the maths rally naming');
});

test('the rally intro overlay is fully visible and center-clickable at both desktop sizes', async() => {
  const css = await readFile(new URL('../src/mathsrally/style.css', import.meta.url), 'utf8');
  const rally = await readFile(new URL('../src/mathsrally/main.ts', import.meta.url), 'utf8');
  // The overlay must be pointer-events:auto so clicks reach the start button.
  assert.match(css, /\.mr-overlay\{[^}]*pointer-events:auto/,
    'overlay must be pointer-events:auto so the start button is clickable');
  // The dialog itself must also be pointer-events:auto.
  assert.match(css, /\.mr-dialog\{[^}]*pointer-events:auto/,
    'dialog must be pointer-events:auto');
  // The overlay must cover the center area at both 1366x768 and 1920x1080.
  // inset:120px 0 56px leaves at least 562px (768-120-56) at 768p and 904px (1080-120-56) at 1080p.
  assert.match(css, /\.mr-overlay\{[^}]*inset:120px 0 56px/,
    'overlay inset must cover the center area at both desktop sizes');
  // The overlay must have a high enough z-index to sit above HUD and controls.
  assert.match(css, /\.mr-overlay\{[^}]*z-index:5/,
    'overlay z-index must be above HUD and controls');
  // The rally main.ts must not call focus() in showOverlay (it can suppress first click).
  assert.ok(!rally.includes('overlay.querySelector.*focus'),
    'showOverlay must not call focus() which can suppress the first click');
  // The intro function must add a click listener to #mr-start.
  assert.match(rally, /#mr-start'\)\.addEventListener\('click'/,
    'intro must add a click listener to #mr-start');
});
