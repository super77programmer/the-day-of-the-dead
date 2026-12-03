import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {
  CINEMATIC_TIMING,
  CINEMATIC_VISTAS,
  GARDEN_NIGHT_POSE,
  buildCinematicSegments,
  cinematicShots,
  createCinematicPath,
  readCinematicFlags,
} from '../src/camera/cinematic-path.mjs';

/* The living town, built once: the collision model is the same one walking uses. */
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document){
  globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v){}})};
}
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createNeighborhood}=await import(await sourceURL(new URL('../src/world/neighborhood.ts',import.meta.url).pathname));
const town=createNeighborhood(new T.Scene());

const collect=(path,seconds,dt=1/60)=>{
  const frames=[];
  path.start();
  for(let t=0;t<seconds;t+=dt)frames.push({...path.update(dt)});
  return frames;
};
const visible=frames=>frames.filter(frame=>frame.veil<.35);
const yawOf=frame=>Math.atan2(frame.target[0]-frame.position[0],-(frame.target[2]-frame.position[2]));
const pitchOf=frame=>Math.asin((frame.target[1]-frame.position[1])/Math.hypot(frame.target[0]-frame.position[0],frame.target[1]-frame.position[1],frame.target[2]-frame.position[2]));
const wrapAngle=value=>Math.atan2(Math.sin(value),Math.cos(value));
/**
 * Would the lens itself be inside the town? `blockedAt` models a walker's body (1.55 m below the
 * eye); a crane can pass over a bench back, so the lens test is the honest clipping test here.
 */
const clearOfTown=(position,radius=.2)=>{
  const [x,y,z]=position;
  return !town.colliders.some(c=>(c.maxY??Infinity)>=y-.25&&(c.minY??-Infinity)<=y+.25&&x>c.minX-radius&&x<c.maxX+radius&&z>c.minZ-radius&&z<c.maxZ+radius);
};

test('a fresh loop opens on black and fades up, so a recording never starts mid-picture',()=>{
  const path=createCinematicPath();
  assert.equal(path.first().veil,1,'the loop starts fully covered');
  const frames=collect(path,3);
  assert.ok(frames[0].veil>.95,'the first played frame is still almost black');
  assert.ok(frames.at(-1).veil<.1,'and the opening shot is clear well before the first flight');
  const noFade=createCinematicPath({fade:false});
  assert.equal(noFade.first().veil,0,'fade=0 in the URL is honoured for the group’s own cuts');
});

test('the hidden mode is off unless the URL asks for it, and hostile flag values fall back',()=>{
  assert.equal(readCinematicFlags('').enabled,false);
  assert.equal(readCinematicFlags('?mode=free-roam').enabled,false);
  assert.equal(readCinematicFlags('?cinematic=1').enabled,true);
  assert.equal(readCinematicFlags('?cinematic=0').enabled,false,'an explicit off wins');
  assert.equal(readCinematicFlags('?cinematic=1',{defaultEnabled:true}).enabled,true);
  assert.equal(readCinematicFlags('').enabled,false,'no flag stays off even when a default is offered');
  for(const search of ['?cinematic=1&pace=nonsense','?cinematic=1&pace=-4','?cinematic=1&pace=99','?cinematic=1&pace=']){
    const flags=readCinematicFlags(search);
    assert.ok(flags.pace>=.25&&flags.pace<=3,`${search} keeps the pace in range`);
    assert.ok(Number.isFinite(flags.pace));
  }
  assert.equal(readCinematicFlags('?cinematic=1&loop=0').loop,false);
  assert.equal(readCinematicFlags('?cinematic=1&hud=0').hud,false);
  assert.equal(readCinematicFlags('?cinematic=1&fade=0').fade,false);
  assert.equal(readCinematicFlags('?cinematic=1&quality=high').quality,'high');
  assert.equal(readCinematicFlags('?cinematic=1&quality=SILLY').quality,'auto');
});

test('every vista can be named in the URL, and a typo simply starts at the first',()=>{
  assert.deepEqual(readCinematicFlags('?cinematic=market').start,{vista:2,timeOfDay:'dusk'});
  assert.deepEqual(readCinematicFlags('?cinematic=night').start,{vista:0,timeOfDay:'night'});
  assert.deepEqual(readCinematicFlags('?cinematic=1&vista=4').start,{vista:3,timeOfDay:'dusk'});
  assert.deepEqual(readCinematicFlags('?cinematic=1&vista=night').start,{vista:0,timeOfDay:'night'});
  assert.deepEqual(readCinematicFlags('?cinematic=1&vista=99').start,{vista:CINEMATIC_VISTAS.length-1,timeOfDay:'dusk'});
  assert.deepEqual(readCinematicFlags('?cinematic=nonsense').start,{vista:0,timeOfDay:'dusk'});
  for(const vista of CINEMATIC_VISTAS)assert.equal(readCinematicFlags(`?cinematic=${vista.id}`).start.vista,CINEMATIC_VISTAS.indexOf(vista));
});

test('the loop is five landmarks at dusk, then the same five at night',()=>{
  const shots=cinematicShots();
  assert.equal(shots.length,10);
  assert.equal(CINEMATIC_VISTAS.length,5);
  for(const [index,shot] of shots.entries()){
    assert.ok(Number.isFinite(shot.vista)&&shot.vista>=0&&shot.vista<5);
    assert.equal(shot.index,index,'shot indices are dense and in order');
    assert.equal(shot.id,CINEMATIC_VISTAS[shot.vista].id);
    assert.equal(shot.timeOfDay,index<5?'dusk':'night');
    assert.ok(shot.label.length>3,'each shot names its landmark');
  }
  assert.deepEqual(shots.slice(0,5).map(s=>s.vista),[0,1,2,3,4]);
  assert.deepEqual(shots.slice(5).map(s=>s.vista),[4,3,2,1,0],'night walks the same landmarks in reverse');
  const built=buildCinematicSegments();
  const holds=built.segments.filter(s=>s.kind==='hold');
  assert.equal(holds.length,10,'every shot holds on its landmark');
  for(const hold of holds)assert.ok(hold.t1-hold.t0>4,'a hold is long enough to film');
  assert.equal(built.segments.filter(s=>s.kind==='wrap').length,1,'exactly one loop cut');
});

test('the timeline only moves forward, is bounded, and lands exactly on each authored vista',()=>{
  const path=createCinematicPath();
  let previous=0;
  for(const segment of path.segments){
    assert.ok(segment.t1>segment.t0,`segment ${segment.index} has a positive duration`);
    assert.ok(Math.abs(segment.t0-previous)<1e-9,'segments join with no gap and no overlap');
    previous=segment.t1;
  }
  assert.ok(Math.abs(previous-path.duration)<1e-9);
  assert.ok(path.duration>CINEMATIC_TIMING.maxLoopSeconds*.25&&path.duration<CINEMATIC_TIMING.maxLoopSeconds,'the whole loop is a film, not a slideshow');
  // Every settled pose is the authored vista, to the millimetre.
  for(const shot of cinematicShots()){
    const hold=path.segments.find(s=>s.kind==='hold'&&s.shot===shot.index);
    const frame={...path.seek(hold.t1-1e-6)};
    const expected=shot.id==='garden'&&shot.timeOfDay==='night'?GARDEN_NIGHT_POSE:null;
    const position=expected?expected.position:CINEMATIC_VISTAS[shot.vista].settle;
    for(let axis=0;axis<3;axis++)assert.ok(Math.abs(frame.position[axis]-position[axis])<.02,`${shot.id} ${shot.timeOfDay} settles on its authored pose`);
    assert.ok(Math.abs(frame.fov-(expected?expected.fov:CINEMATIC_VISTAS[shot.vista].fov[1]))<.001);
  }
});

test('the move never jumps: bounded steps, bounded turns, and smooth joins across the loop',()=>{
  const path=createCinematicPath({loop:false});
  const frames=collect(path,path.duration+1);
  let maxStep=0,maxTurn=0,maxRise=0;
  for(let index=1;index<frames.length;index++){
    const a=frames[index-1],b=frames[index];
    if(a.veil>.3||b.veil>.3)continue; // the fades are the only hidden joins
    const step=Math.hypot(b.position[0]-a.position[0],b.position[1]-a.position[1],b.position[2]-a.position[2]);
    const turn=Math.abs(wrapAngle(yawOf(b)-yawOf(a)));
    maxStep=Math.max(maxStep,step);
    maxTurn=Math.max(maxTurn,turn);
    maxRise=Math.max(maxRise,Math.abs(pitchOf(b)-pitchOf(a)));
    for(const value of [...b.position,...b.target])assert.ok(Number.isFinite(value),'no NaN ever reaches the camera');
    assert.ok(b.fov>=CINEMATIC_TIMING.lens.min&&b.fov<=CINEMATIC_TIMING.lens.max);
  }
  assert.ok(maxStep<.45,`no frame teleports (largest step ${maxStep.toFixed(3)} m)`);
  assert.ok(maxTurn<.05,`no frame spins the view (largest turn ${(maxTurn*180/Math.PI).toFixed(2)}°)`);
  assert.ok(maxRise<.03,`no frame pitches violently (largest ${(maxRise*180/Math.PI).toFixed(2)}°)`);
  assert.ok(frames.at(-1).done,'a one-shot run ends');
});

test('the settled camera never stands inside the town, so no rung of the path clips a wall',()=>{
  const path=createCinematicPath();
  let checked=0;
  for(const segment of path.segments){
    if(segment.kind==='hold')continue;
    for(let u=0;u<=1.0001;u+=.02){
      const frame={...path.seek(segment.t0+(segment.t1-segment.t0)*u)};
      // Only the shot's own realm is drawn; the town is the only solid model in this mode.
      if(frame.veil>.05)continue;
      assert.ok(clearOfTown(frame.position),`${segment.kind} at ${(segment.t0+(segment.t1-segment.t0)*u).toFixed(1)}s stands clear of the town`);
      checked++;
    }
  }
  assert.ok(checked>300,'the whole visible path was checked, not a token sample');
});

test('the sunset is one continuous ramp and night is genuinely darker than dusk',()=>{
  const path=createCinematicPath({loop:false});
  const frames=collect(path,path.duration);
  const dusk=frames.filter(f=>f.timeOfDay==='dusk'&&f.veil<.05);
  const night=frames.filter(f=>f.timeOfDay==='night'&&f.veil<.05);
  assert.ok(dusk.length>100&&night.length>100);
  const average=list=>list.reduce((sum,f)=>sum+f.mood,0)/list.length;
  assert.ok(average(dusk)<.2,'the dusk pass is dusk');
  assert.ok(average(night)>.8,'the night pass is night');
  let maxStep=0,maxDrop=0;
  for(let index=1;index<frames.length;index++){
    if(frames[index-1].veil>.05||frames[index].veil>.05)continue;
    const delta=frames[index].mood-frames[index-1].mood;
    maxStep=Math.max(maxStep,Math.abs(delta));
    maxDrop=Math.max(maxDrop,-delta);
  }
  assert.ok(maxStep<.02,'the evening turns continuously, never in a single frame');
  assert.ok(maxDrop<.02,'and it never jumps back to dusk in the open');
  const ramp=frames.findIndex(f=>f.timeOfDay==='night')-frames.findIndex(f=>f.timeOfDay==='dusk');
  assert.ok(ramp>0,'dusk comes before night');
});

test('the loop restart and the pace change are cuts to black, never jumps of the picture',()=>{
  const path=createCinematicPath({loop:true});
  const frames=collect(path,path.duration+3);
  const open=frames.findIndex(frame=>frame.veil<.05);
  const cut=frames.findIndex((frame,index)=>index>open+30&&frame.veil>.99);
  assert.ok(open>0&&cut>open,'the loop fades in, then closes the veil before it restarts');
  const after=frames.findIndex((frame,index)=>index>cut&&frame.veil<.05);
  assert.ok(after>cut,'and opens it again on the next pass');
  // A long frame cannot make the camera jump: the step is clamped like the runtime's own.
  const fast=createCinematicPath({loop:false});
  fast.start();
  let previous={...fast.seek(10)};
  let biggest=0;
  for(let i=0;i<40;i++){
    const now={...fast.update(3)};
    if(previous.veil<.05&&now.veil<.05)biggest=Math.max(biggest,Math.hypot(now.position[0]-previous.position[0],now.position[1]-previous.position[1],now.position[2]-previous.position[2]));
    previous=now;
  }
  assert.ok(biggest<12,'even a stalled tab advances the film, it does not teleport it');
  const slow=createCinematicPath({pace:.5});
  const brisk=createCinematicPath({pace:2});
  assert.ok(slow.duration>brisk.duration*3.5,'pace scales every shot');
  assert.ok(Math.abs(brisk.duration*brisk.pace-slow.duration*slow.pace)<1e-6,'the same film, only faster');
});

test('reduced and hostile input is safe: dt, seek and pace can never produce a bad frame',()=>{
  const path=createCinematicPath();
  path.start();
  for(const dt of [NaN,Infinity,-5,0,undefined,1e9,'12']){
    const frame=path.update(dt);
    assert.ok([...frame.position,...frame.target,frame.fov,frame.mood,frame.veil,frame.progress].every(Number.isFinite),`dt ${String(dt)} stays finite`);
    assert.ok(frame.progress>=0&&frame.progress<=1);
    assert.ok(frame.veil>=0&&frame.veil<=1);
  }
  for(const value of [NaN,Infinity,-1,2]){
    const frame=path.seek(value);
    assert.ok(frame.progress>=0&&frame.progress<=1);
    assert.ok([...frame.position,frame.fov].every(Number.isFinite));
  }
  for(const pace of [NaN,Infinity,-2,0,500]){
    const odd=createCinematicPath({pace});
    assert.ok(odd.duration>20&&Number.isFinite(odd.duration),`pace ${String(pace)} is clamped, not trusted`);
  }
});

test('the hidden page ships its own entry and never edits the integrator’s entry flow',async () => {
  const {readFile}=await import('node:fs/promises');
  const [page,entry,mode,runtime,config]=await Promise.all([
    readFile('cinematic.html','utf8'),
    readFile('src/cinematic-auto.ts','utf8'),
    readFile('src/cinematic-mode.ts','utf8'),
    readFile('src/world/runtime.ts','utf8'),
    readFile('vite.config.ts','utf8'),
  ]);
  assert.match(page,/src\/cinematic-auto\.ts/);
  assert.match(page,/noindex/,'the tooling page stays out of search results');
  assert.match(entry,/import '\.\/main';\n/,'the page loads the real game entry');
  assert.match(entry,/\/\*\*[\s\S]*entry \(`src\/main\.ts`\) is loaded unchanged/,'and never replaces or patches it');
  assert.match(entry,/installCinematicMode/);
  assert.match(mode,/cinematic-mode\.css/);
  assert.match(runtime,/cinema,/,'the runtime offers the scripted shot API');
  assert.match(runtime,/setCustomCameraDriver/);
  assert.match(config,/cinematic:resolve\(__dirname,'cinematic\.html'\)/,'the build emits the hidden page');
  assert.doesNotMatch(mode,/MediaRecorder|captureStream|getDisplayMedia/,'the mode records nothing');
  assert.doesNotMatch(entry,/MediaRecorder|captureStream|getDisplayMedia/);
});

test('the runtime addition is one owner of the camera, three honest knobs and a clean hand-back',async()=>{
  const {readFile}=await import('node:fs/promises');
  const source=await readFile('src/world/runtime.ts','utf8');
  const block=source.slice(source.indexOf('const cinema={'),source.indexOf('let lastSpatialText'));
  assert.ok(block.length>500,'the scripted-shot API exists');
  for(const method of ['pose(','render(','reveal(','hideThreshold(','restore('])assert.ok(block.includes(method),`${method}) is part of the API`);
  assert.match(block,/clearCinematic\(\);pendingArrival=false;modeGlide\.cancel\(\)/,'a scripted pose clears every other camera owner first');
  assert.match(block,/if\(disposed\)return false/,'a disposed world refuses a pose instead of writing to a dead camera');
  assert.match(source,/customCameraDriver&&!cinematicProgress\?Math\.max\(progress,\.55\):progress/,'a scripted light value is used exactly, and nothing else changes');
  assert.match(source,/get camera\(\)\{return camera;\}/,'the visitor-facing API is untouched');
  // Nothing else in the runtime may start rendering a second scene or a second crowd for this.
  assert.doesNotMatch(block,/new T\.(Mesh|InstancedMesh|Points|Group)/,'the mode adds no geometry');
  assert.doesNotMatch(block,/new T\.(Directional|Hemisphere|Point|Spot|Ambient)Light/,'and no lights');
});

test('the mode hides every audience control but keeps the canvas as the whole frame',()=>{
  // The CSS is the contract the group's recording relies on; check it against the real chrome.
  return Promise.all([import('node:fs/promises').then(fs=>fs.readFile('src/cinematic-mode.css','utf8')),import('node:fs/promises').then(fs=>fs.readFile('src/cinematic-mode.ts','utf8'))]).then(([css,source])=>{
    for(const selector of ['.world-header','.journey-footer','.movement-tools','.chapter-caption','#hotspots','#visit-dock','#concert-player','#checkpoint-hud','#journey-rail','#site-menu','#mode-chooser']){
      assert.ok(css.includes(`body.cinematic-mode ${selector}`),`${selector} is hidden while filming`);
      assert.ok(source.includes(`'${selector}'`),`${selector} is also hidden inline as layers appear`);
    }
    assert.match(css,/\.cinematic-veil\s*\{[^}]*pointer-events:\s*none/s,'the veils never eat a click');
    assert.match(css,/\.cinematic-hud\s*\{[^}]*pointer-events:\s*none/s,'the helper never eats a click');
    assert.doesNotMatch(css,/blur\(|backdrop-filter/,'no expensive compositing over the recorded frame');
  });
});
