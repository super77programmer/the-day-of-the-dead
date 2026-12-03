import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {createDrawGuard} from '../src/draw-budget.mjs';
import {createPerfOverlay,perfRequested} from '../src/perf-overlay.mjs';
import {renderProfile} from '../src/render-policy.mjs';
import {instancedBatch,createDistanceTiers,createVisibilityPause} from '../src/world/lod-budget.mjs';

const root=path.resolve(import.meta.dirname,'..');

test('the draw guard only trades crowd distance, never pixels or shadows',()=>{
 const guard=createDrawGuard({limit:1400});
 const steps=[];
 for(let i=0;i<900;i++)if(guard.sample(1/60,2400))steps.push(+guard.scale.toFixed(2));
 assert.ok(steps.length>=1,'a busy view is noticed');
 assert.ok(guard.scale<1);
 assert.ok(guard.scale>=.6,'the guard never collapses the crowd distance to zero');
 const settled=guard.scale;
 // Recovery is slower than the fall, so the guard cannot oscillate.
 const up=[];
 for(let i=0;i<4000;i++)if(guard.sample(1/60,600))up.push(+guard.scale.toFixed(2));
 assert.ok(up.length>=3,'a quiet view recovers the distance');
 assert.equal(guard.scale,1);
 for(let i=1;i<up.length;i++)assert.ok(up[i]>up[i-1]);
 assert.ok(settled<1);
});

test('the draw guard ignores idle windows, warm-up and healthy frames',()=>{
 const idle=createDrawGuard({limit:1400});
 for(let i=0;i<2000;i++)assert.equal(idle.sample(1/60,0),false);
 assert.equal(idle.scale,1,'standing still draws nothing and must not look expensive');
 const healthy=createDrawGuard({limit:1400});
 for(let i=0;i<3000;i++)assert.equal(healthy.sample(1/60,900),false);
 assert.equal(healthy.scale,1);
 const warmup=createDrawGuard({limit:1400,warmup:6});
 for(let i=0;i<300;i++)warmup.sample(1/60,2600);
 assert.equal(warmup.scale,1,'startup frames are excluded from the measurement');
 assert.equal(createDrawGuard().sample(1/60,900,{active:false}),false,'a paused scene is never judged');
});

test('the perf overlay is opt-in and reports the composed frame',()=>{
 assert.equal(perfRequested('?perf=1'),true);
 assert.equal(perfRequested('?quality=high&perf=1'),true);
 assert.equal(perfRequested('?perf'),true);
 assert.equal(perfRequested(''),false);
 assert.equal(perfRequested('?stats'),false);
 assert.equal(createPerfOverlay(undefined).enabled,false,'no DOM means no overlay');
 const appended=[];
 const make=tag=>{const node={tagName:tag.toUpperCase(),textContent:'',style:{},dataset:{},width:0,height:0,className:'',children:[],
  setAttribute(){},append(...kids){this.children.push(...kids);},appendChild(kid){this.children.push(kid);},remove(){},getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})};
  appended.push(node);return node;};
 const doc={createElement:make,body:{append(node){doc.mounted=node;}}};
 const overlay=createPerfOverlay(doc,{bars:60});
 assert.equal(overlay.enabled,true);
 assert.deepEqual(appended.map(node=>node.tagName),['DIV','DIV','CANVAS']);
 const panel=doc.mounted,painted=panel.children[0];
 for(let i=0;i<40;i++)overlay.frame(1/50,{calls:812,triangles:1450000,geometries:180,textures:24,programs:9,preset:'high',quality:'auto',tier:1,ratio:1.7,width:2308,height:1298,realm:'living',fpsLimit:60});
 assert.match(painted.textContent,/fps/);assert.match(painted.textContent,/draws/);assert.match(painted.textContent,/high preset/);assert.match(painted.textContent,/tri/);
 assert.match(painted.textContent,/2308×1298/);
 assert.equal(painted.textContent.split('\n').length,5,'five compact lines, so the overlay never hides the scene');
 overlay.dispose();
});

test('instancedBatch collapses many copies into one draw call with per-instance colour',()=>{
 const geometry=new T.BoxGeometry(.1,.2,.1),material=new T.MeshBasicMaterial({vertexColors:true});
 const items=Array.from({length:40},(_,i)=>({position:new T.Vector3(i*.2,1,0),color:i%2?'#ff0000':'#00ff00'}));
 const mesh=instancedBatch(geometry,material,items,{name:'Test emissive batch',sphere:new T.Sphere(new T.Vector3(4,1,0),8)});
 assert.ok(mesh instanceof T.InstancedMesh);
 assert.equal(mesh.count,40);
 assert.equal(mesh.name,'Test emissive batch');
 assert.equal(mesh.castShadow,false,'emissive additions must not join the shadow pass');
 assert.ok(mesh.instanceColor,'per-instance colour is retained');
 const color=new T.Color();mesh.getColorAt(1,color);assert.equal(color.getHexString(),'ff0000');
 const matrix=new T.Matrix4();mesh.getMatrixAt(3,matrix);
 assert.equal(new T.Vector3().setFromMatrixPosition(matrix).x.toFixed(1),'0.6');
 assert.equal(instancedBatch(geometry,material,[]),null,'an empty batch adds no draw call');
 mesh.dispose();geometry.dispose();material.dispose();
});

test('distance tiers swap subtrees with hysteresis and restore near detail on demand',()=>{
 const parent=new T.Group(),figure=new T.Object3D(),proxy=new T.Object3D();
 parent.add(figure,proxy);
 const tiers=createDistanceTiers(parent);
 tiers.add(figure,30,{proxy});
 const camera=new T.Vector3(0,0,0);
 figure.position.set(0,0,-40);tiers.update(camera,1);
 assert.equal(figure.visible,false);assert.equal(proxy.visible,true);
 figure.position.set(0,0,-27);tiers.update(camera,1);
 assert.equal(figure.visible,false,'inside the hysteresis band the far representation is kept, so nothing flickers');
 figure.position.set(0,0,-20);tiers.update(camera,1);
 assert.equal(figure.visible,true);assert.equal(proxy.visible,false);
 tiers.update(camera,.5);
 assert.equal(figure.visible,false,'a lower detail scale simplifies sooner');
 tiers.showAll();
 assert.equal(figure.visible,true);assert.equal(proxy.visible,false);
 tiers.update(undefined);assert.equal(figure.visible,true,'no camera means full detail');
 tiers.dispose();assert.equal(tiers.count,0);
});

test('one visibility-pause gate covers visibility, pause, reduced motion and off-screen',()=>{
 const flips=[];
 const gate=createVisibilityPause({onChange:running=>flips.push(running)});
 assert.equal(gate.running,true);
 gate.setVisible(false);assert.equal(gate.running,false);
 gate.setVisible(true);assert.equal(gate.running,true);
 gate.setPaused(true);assert.equal(gate.running,false);
 gate.setPaused(false);gate.setMotion(false);assert.equal(gate.running,false,'reduced motion stops simulation');
 gate.setMotion(true);gate.setOffscreen(true);assert.equal(gate.running,false,'a host outside the viewport stops simulation');
 gate.setOffscreen(false);assert.equal(gate.running,true);
 assert.deepEqual(flips,[false,true,false,true,false,true,false,true].slice(0,flips.length));
});

test('the runtime routes the preset through the renderer, the crowd scale and the overlay',async()=>{
 const runtime=await readFile(path.join(root,'src/world/runtime.ts'),'utf8');
 assert.match(runtime,/resolvePreset\(\{search:location\.search/,'the preset is resolved from the URL');
 assert.match(runtime,/preset\}/, 'renderProfile receives the preset');
 assert.match(runtime,/createDrawGuard\(\{limit:preset==='high'\?1600:1400,ceiling:drawCeiling\(preset\)\}\)/,'round-20 limits kept; a preset may add a hard ceiling on top');
 assert.match(runtime,/crowd:profile\.density\.crowd/,'crowd density follows the preset');
 assert.match(runtime,/profile\.density\.crowd\*drawGuard\.scale/,'the draw guard only scales crowd distance');
 assert.match(runtime,/createFlameHalos\(livingRoot,world\.p\.flame,\{max:Math\.round\(2600\*profile\.density\.effects\)\}\)/,'emissive halo budget follows the preset');
 assert.match(runtime,/createWorldOfTheDead\(afterlifeScene,world\.p,\{density:profile\.density\}\)/);
 assert.match(runtime,/perfRequested\(location\.search\)/);
 assert.match(runtime,/overlay\?\.frame\(renderDt/);
 assert.match(runtime,/overlay\?\.dispose\(\)/,'the overlay is removed with the world');
 assert.match(runtime,/drawGuard\.sample\(renderDt,0\)/,'idle steps report no draws instead of a fake cheap frame');
 // The four round-20 guards stay in place.
 assert.match(runtime,/cancelTick\(\)/,'visibility pause still cancels the frame loop');
 assert.match(runtime,/renderProfile\(\{width:w,height:h,dpr:devicePixelRatio,\.\.\.hints,quality,tier:budget\.tier\}\)/,'adaptive DPR still goes through render-policy');
 assert.match(runtime,/resolvePreset|createFrameBudget/);
 const rally=await readFile(path.join(root,'src/mathsrally/main.ts'),'utf8');
 assert.match(rally,/resolvePreset\(\{search:location\.search,gpu:\(\)=>probeGraphicsInfo\(\)\.name\}\)/,'the rally honours ?quality=high and detect');
 assert.match(runtime,/gpu:\(\)=>probeGraphicsInfo\(\)\.name/,'the town honours detect with the probed GPU name');
 assert.match(runtime,/probeGraphicsBackend\(\)/,'the round-20 software-renderer probe still runs');
 assert.match(rally,/perfOverlay\?\.frame\(dt/);
 assert.match(rally,/function disposeRally\(\)/,'the rally keeps its dispose guard');
 assert.match(rally,/closeSharedAudio\(\)/,'the rally keeps the shared audio manager');
 assert.match(rally,/getSharedAudioContext/);
});

test('the local run scripts expose the flag and the README documents it, in both copies',async()=>{
 for(const dir of ['','public/']){
  const bat=await readFile(path.join(root,`${dir}run-local.bat`),'utf8');
  const ps1=await readFile(path.join(root,`${dir}run-local.ps1`),'utf8');
  const readme=await readFile(path.join(root,`${dir}README-LOCAL.md`),'utf8');
  assert.match(bat,/powershell -NoProfile -ExecutionPolicy Bypass -File/,'the batch delegates to the PowerShell server');
  assert.match(bat,/%FLAGS%/,'the batch forwards flags to PowerShell');
  assert.match(bat,/perf=1/);
  assert.ok(ps1.includes("'^(high|adaptive|auto|detect|gpu|school|laptop)$'"),'the PowerShell script accepts the same flags, plus the wave-4 presets');
  assert.ok(bat.includes('=="school"'),'the batch script accepts ?quality=school');
  assert.ok(ps1.includes('school'),'and so does PowerShell');
  assert.ok(ps1.includes("$query += 'perf=1'"));
  assert.match(readme,/run-local\.bat high/);
  assert.match(readme,/\?quality=high/);
  assert.match(readme,/\?perf=1/);
  assert.match(readme,/RTX 5050/);
 }
 const rootReadme=await readFile(path.join(root,'README-LOCAL.md'),'utf8');
 const publicReadme=await readFile(path.join(root,'public/README-LOCAL.md'),'utf8');
 assert.equal(rootReadme,publicReadme,'the packaged copy matches the repository copy');
});

test('frame budget still leaves a healthy high-preset run on tier 0',()=>{
 const high=renderProfile({width:1366,height:768,dpr:2,preset:'high'});
 assert.equal(high.fps,60);
});
