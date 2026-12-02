import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {JSDOM} from 'jsdom';
import {sourceURL} from './helpers/source-loader.mjs';
import {cinematicShots} from '../src/camera/cinematic-path.mjs';

/**
 * The page half of the hidden mode, exercised against a faithful fake world.
 *
 * The fake behaves like `runtime.ts` where it matters for the camera: it keeps its own pose,
 * writes lights from one authored progress value, and accepts the written pose only when the
 * mode under test writes it. If the page ever stopped driving the camera, the poses here would
 * never move and the assertions would fail.
 */
function createFakeWorld(){
  const calls=[];
  const camera={position:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}},fov:53,lookAt(x,y,z){this.look=[x,y,z];}};
  const lookAt=[];
  camera.lookAt=(x,y,z)=>lookAt.push([x,y,z]);
  const world={
    camera,calls,lookAt,
    painted:[],
    progress:.27,
    drivers:[],
    quality:null,
    paused:null,
    motion:null,
    guide:null,
    cinema:{
      render(position,look,fov){
        calls.push(['render',position,look,fov]);
        camera.position.set(...position);
        camera.lookAt(...look);
        camera.fov=fov;
        return true;
      },
      reveal(value){calls.push(['reveal',value]);world.progress=value;return true;},
      hideThreshold(){calls.push(['hideThreshold']);return true;},
      restore(){calls.push(['restore']);return true;},
    },
    setQuality(value){world.quality=value;calls.push(['setQuality',value]);},
    setPaused(value){world.paused=value;},
    setMotion(value){world.motion=value;},
    setGuide(value){world.guide=value;},
    setCustomCameraDriver(driver){world.drivers.push(driver);calls.push(['driver',driver]);},
    clearCameraLane(){calls.push(['clearLane']);return true;},
  };
  return world;
}

async function withPage(search,run){
  const dom=new JSDOM(`<!doctype html><html><body>
    <div id="mode-chooser"><nav><button data-mode="academic-tour">Tour</button><button data-mode="free-roam">Roam</button></nav></div>
    <div id="world"><canvas></canvas></div>
    <div id="experience"><header class="world-header"><button id="menu-button">Worlds</button></header>
      <section class="chapter-caption"><h1>Chapter</h1></section>
      <div class="journey-footer"><button id="next">Next</button></div>
      <div class="movement-tools"><span>hint</span></div>
      <div id="hotspots"><button class="world-hotspot">Ofrenda</button></div>
    </div>
    <div id="announcement" aria-live="polite"></div>
    <div id="site-menu" hidden></div>
  </body></html>`,{url:`https://example.test/cinematic.html${search}`,pretendToBeVisual:true});
  const {window}=dom;
  const previous={
    window:globalThis.window,document:globalThis.document,
    requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,
    location:globalThis.location,
  };
  globalThis.window=window;globalThis.document=window.document;
  globalThis.requestAnimationFrame=window.requestAnimationFrame.bind(window);
  globalThis.cancelAnimationFrame=window.cancelAnimationFrame.bind(window);
  try{
    const {createCinematicMode,installCinematicMode}=await import(await sourceURL(path.resolve('src/cinematic-mode.ts')));
    return await run({dom,window,createCinematicMode,installCinematicMode});
  }finally{
    for(const [key,value] of Object.entries(previous)){
      if(value===undefined)delete globalThis[key];else globalThis[key]=value;
    }
    dom.window.close();
  }
}

const frameOf=(mode,dt)=>{mode.frame(dt);return mode.path.peek();};

test('the hidden page is inert without the flag, and the URL turns it on',async()=>{
  await withPage('',async({window,installCinematicMode})=>{
    assert.equal(installCinematicMode({},'?mode=free-roam'),undefined,'no flag, no mode');
    assert.equal(window.document.querySelector('.cinematic-veil'),null);
    const world=createFakeWorld();
    const mode=installCinematicMode({world:()=>world},'?cinematic=1');
    assert.ok(mode,'the flag installs the mode');
    assert.equal(mode.active,true);
    assert.equal(mode.attached,true);
    mode.stop();
    // Without a world there is nothing to film, so the page must not black the screen out.
    const nothing=installCinematicMode({},'?cinematic=1');
    assert.equal(nothing.active,false,'no world, no hiding of the interface');
    nothing.stop();
  });
});

test('filming hides the whole audience chrome and leaves the 3D canvas as the frame',async()=>{
  await withPage('?cinematic=1',async({window,installCinematicMode})=>{
    const world=createFakeWorld();
    const mode=installCinematicMode({world:()=>world},'?cinematic=1');
    const {document}=window;
    assert.equal(document.body.classList.contains('cinematic-mode'),true);
    assert.equal(document.documentElement.classList.contains('cinematic-root'),true);
    for(const selector of ['#mode-chooser','.world-header','.journey-footer','.movement-tools','.chapter-caption','#hotspots','#site-menu']){
      const element=document.querySelector(selector);
      assert.equal(element.style.getPropertyValue('display'),'none',`${selector} is not in the shot`);
    }
    const canvas=document.querySelector('#world canvas');
    assert.equal(canvas.style.pointerEvents,'none','a stray click cannot walk away mid-shot');
    assert.ok(document.querySelector('.cinematic-veil'),'the veil layer exists');
    assert.ok(document.querySelector('.cinematic-hud'),'the one-line helper exists');
    mode.stop();
  });
});

test('the world is told to stop decorating the view, and the threshold skull is out of the way',async()=>{
  await withPage('?cinematic=1&quality=high&hud=0',async({window,installCinematicMode})=>{
    const world=createFakeWorld();
    const mode=installCinematicMode({world:()=>world},'?cinematic=1&quality=high&hud=0');
    assert.equal(world.quality,'high','the URL chooses the world’s own preset');
    assert.equal(world.paused,false);
    assert.equal(world.motion,true);
    assert.equal(world.guide,false,'the floating guide never appears in a shot');
    assert.ok(world.calls.some(([name])=>name==='hideThreshold'));
    assert.ok(world.calls.some(([name])=>name==='clearLane'));
    const driver=world.drivers.at(-1);
    assert.equal(typeof driver,'function');
    assert.equal(driver(1/60,0,world.camera),false,'the world must not author a second pose on top of ours');
    assert.equal(window.document.querySelector('.cinematic-hud'),null,'hud=0 removes the helper');
    mode.stop();
  });
});

test('every frame moves the real camera along the scripted path, and the shot list is the five landmarks',async()=>{
  await withPage('?cinematic=1&pace=2',async({window,installCinematicMode})=>{
    const world=createFakeWorld();
    const mode=installCinematicMode({world:()=>world},'?cinematic=1&pace=2');
    const poses=[];
    for(let i=0;i<600;i++){
      mode.frame(1/60);
      poses.push([world.camera.position.x,world.camera.position.y,world.camera.position.z,world.camera.fov]);
    }
    let moved=0;
    for(let i=1;i<poses.length;i++)if(poses[i].some((value,axis)=>Math.abs(value-poses[i-1][axis])>1e-6))moved++;
    assert.ok(moved>500,'the camera is actually driven every frame');
    assert.ok(world.calls.filter(([name])=>name==='render').length>500);
    assert.equal(new Set(poses.map(p=>p[3])).size>1,true,'the lens is composed per shot, not fixed');
    const shots=mode.path.shots;
    assert.deepEqual(shots.map(s=>s.id),cinematicShots().map(s=>s.id));
    assert.equal(shots.length,10);
    // The last written pose is always the last written look-at target: no stale aim.
    const lastLook=world.lookAt.at(-1);
    assert.ok(lastLook.every(Number.isFinite));
    mode.stop();
  });
});

test('the time of day comes from the town’s own lighting value, not a second light rig',async()=>{
  await withPage('?cinematic=1',async({window,installCinematicMode})=>{
    const world=createFakeWorld();
    const mode=installCinematicMode({world:()=>world},'?cinematic=1');
    const revealValues=[];
    for(let i=0;i<7000;i++){mode.frame(1/60);}
    for(const call of world.calls)if(call[0]==='reveal')revealValues.push(call[1]);
    assert.ok(revealValues.length>6000,'the mood is handed to the world every frame');
    assert.ok(Math.min(...revealValues)<.15,'the dusk pass uses the earlier light');
    assert.ok(Math.max(...revealValues)>.8,'the night pass reaches the candle-lit night');
    for(const value of revealValues)assert.ok(value>=0&&value<=1,'the value stays a mix');
    // The only jump the light value may take is the one behind the closed loop veil.
    const veilSamples=[];
    const probe=installCinematicMode({world:()=>world},'?cinematic=1');
    let biggest=0;
    for(let i=0;i<3000;i++){
      probe.frame(1/60);
      const shadow={mock:true};
      const light=probe.path.peek();
      if(light.veil<.9)veilSamples.push(light.mood);
    }
    for(let i=1;i<veilSamples.length;i++)biggest=Math.max(biggest,Math.abs(veilSamples[i]-veilSamples[i-1]));
    assert.ok(biggest<.02,'the evening turns continuously while the picture is open');
    probe.stop();
    mode.stop();
  });
});

test('stopping hands the world back exactly as the visitor left it',async()=>{
  await withPage('?cinematic=1',async({window,installCinematicMode})=>{
    const world=createFakeWorld();
    const mode=installCinematicMode({world:()=>world},'?cinematic=1');
    mode.frame(1/60);
    mode.stop();
    assert.deepEqual(world.drivers.at(-1),null,'the camera driver is removed, not just bypassed');
    assert.ok(world.calls.some(([name])=>name==='restore'),'the town is set back to a walkable pose');
    const {document}=window;
    assert.equal(document.body.classList.contains('cinematic-mode'),false);
    assert.equal(document.querySelector('.cinematic-veil'),null);
    assert.equal(document.querySelector('.cinematic-hud'),null);
    assert.equal(document.querySelector('.world-header').style.getPropertyValue('display'),'','the audience chrome comes back');
    assert.equal(document.querySelector('#world canvas').style.pointerEvents,'');
    assert.equal(document.body.dataset.cinematic,undefined);
  });
});

test('the page steps past the entry chooser, and waits for a world that is not there yet',async()=>{
  await withPage('?cinematic=1',async({window,installCinematicMode})=>{
    let clicked=0;
    const roam=window.document.querySelector('[data-mode="free-roam"]');
    roam.addEventListener('click',()=>{clicked++;});
    const world=createFakeWorld();
    let deliver=undefined;
    const mode=installCinematicMode({world:()=>deliver},'?cinematic=1');
    assert.equal(clicked,0,'nothing is chosen while there is no world to film');
    deliver=world;
    // The page is driven by its own loop; one turn of it is enough to find the world.
    mode.start();
    await new Promise(resolve=>setTimeout(resolve,60));
    assert.equal(clicked,1,'the chooser chooses the free-roam start once filming begins');
    assert.equal(mode.attached,true,'the world is picked up as soon as it appears');
    assert.ok(world.calls.some(([name])=>name==='render'),'and filming begins');
    mode.stop();
  });
});

test('a vista can be jumped to by hand while filming, at either hour',async()=>{
  await withPage('?cinematic=1',async({window,installCinematicMode})=>{
    const world=createFakeWorld();
    const mode=installCinematicMode({world:()=>world},'?cinematic=1');
    mode.frame(1/60);
    for(const [vista,hour] of [[2,'dusk'],[2,'night'],[0,'dusk'],[4,'night']]){
      mode.seek(vista,hour);
      // A hold starts exactly on its authored pose; the veil has already lifted by then.
      mode.frame(1/60);
      const peek=mode.path.peek();
      assert.equal(peek.timeOfDay,hour);
      assert.equal(mode.path.shots[peek.shot].vista,vista,`vista ${vista} is where the film now stands`);
      assert.ok(peek.veil<.01,'a manual jump is not left behind the veil');
    }
    mode.restart(1,false);
    assert.equal(mode.path.loop,false,'the group can ask for a single pass');
    mode.stop();
  });
});
