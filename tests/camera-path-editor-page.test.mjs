import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {JSDOM} from 'jsdom';
import {sourceURL} from './helpers/source-loader.mjs';
import {WAYPOINT_LIMITS} from '../src/camera/waypoint-path.mjs';

/**
 * The page half of the hidden path editor, against a faithful fake world.
 *
 * The fake keeps the runtime's contract for the camera (`cinema.pose()` reports the pose the lens
 * actually holds; `cinema.render()` writes a new one), so a recorded waypoint here is exactly what
 * a recorded waypoint is on a real visit: the pose the group is looking at.
 */
function createFakeWorld(){
  const calls=[];
  const world={
    calls,
    camera:{position:{x:0,y:0,z:0},look:[0,0,0],fov:53},
    painted:[],
    progress:.27,
    cinema:{
      pose(){
        return {position:[world.camera.position.x,world.camera.position.y,world.camera.position.z],target:[...world.camera.look],fov:world.camera.fov};
      },
      render(position,look,fov){
        calls.push(['render',position.map(v=>Number(v.toFixed(3))),look.map(v=>Number(v.toFixed(3))),fov]);
        world.camera.position={x:position[0],y:position[1],z:position[2]};
        world.camera.look=[...look];
        world.camera.fov=fov;
        return true;
      },
      reveal(value){calls.push(['reveal',value]);world.progress=value;return true;},
      hideThreshold(){calls.push(['hideThreshold']);return true;},
      restore(){calls.push(['restore']);return true;},
    },
    setQuality(){},setPaused(){},setMotion(){},setGuide(){},
    setCustomCameraDriver(driver){world.driver=driver;},
    clearCameraLane(){return true;},
  };
  return world;
}

async function withPage(run,{url='https://example.test/cinematic.html?cinematic=editor'}={}){
  const dom=new JSDOM(`<!doctype html><html><body>
    <div id="mode-chooser"><button data-mode="free-roam">Roam</button></div>
    <div id="world"><canvas></canvas></div>
    <div id="experience"><header class="world-header">Header</header></div>
  </body></html>`,{url,pretendToBeVisual:true});
  const {window}=dom;
  const previous={
    window:globalThis.window,document:globalThis.document,
    requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame,
    localStorage:globalThis.localStorage,location:globalThis.location,
  };
  globalThis.window=window;globalThis.document=window.document;
  globalThis.requestAnimationFrame=window.requestAnimationFrame.bind(window);
  globalThis.cancelAnimationFrame=window.cancelAnimationFrame.bind(window);
  try{
    const {createCinematicMode}=await import(await sourceURL(path.resolve('src/cinematic-mode.ts')));
    const editor=await import(await sourceURL(path.resolve('src/cinematic-editor.ts')));
    return await run({dom,window,createCinematicMode,editor});
  }finally{
    for(const [key,value] of Object.entries(previous)){
      if(value===undefined)delete globalThis[key];else globalThis[key]=value;
    }
    dom.window.close();
  }
}

const key=(window,key,extra={})=>window.document.dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...extra}));

/** A world already framing a pose, so a record has something real to record. */
async function openScene(createCinematicMode,window,search='?cinematic=editor'){
  const world=createFakeWorld();
  const mode=createCinematicMode({world:()=>world},search);
  mode.start();
  mode.frame(1/60);
  return {world,mode};
}

const lookAtSomething=(world,position,look,fov=56)=>{
  world.camera.position={x:position[0],y:position[1],z:position[2]};
  world.camera.look=[...look];
  world.camera.fov=fov;
};

test('the editor is inert unless the hidden page asks for it',async()=>{
  await withPage(async({window,editor})=>{
    assert.equal(editor.editorRequested(''),false);
    assert.equal(editor.editorRequested('?mode=free-roam'),false);
    assert.equal(editor.editorRequested('?cinematic=1'),false);
    assert.equal(editor.editorRequested('?cinematic=editor'),true);
    assert.equal(editor.editorRequested('?cinematic=1&editor=1'),true);
    assert.equal(editor.editorRequested('?cinematic=1&editor=0'),false);
    assert.equal(editor.installCameraPathEditor({},'?cinematic=1'),undefined,'the flag is the only way in');
    assert.equal(window.document.querySelector('.cinematic-editor'),null);
  });
});

test('the flag mounts the panel, and E toggles it without touching the world',async()=>{
  await withPage(async({window,createCinematicMode,editor})=>{
    const {world}=await openScene(createCinematicMode,window);
    const instance=editor.installCameraPathEditor({mode:()=>modeRef.current},'?cinematic=editor');
    const {document}=window;
    const panel=document.querySelector('.cinematic-editor');
    assert.ok(panel,'the panel exists');
    assert.equal(panel.hasAttribute('hidden'),false,'the flag opens it');
    assert.equal(document.body.classList.contains('cinematic-editor-open'),true);
    key(window,'e');
    assert.equal(instance.isOpen,false);
    assert.equal(document.body.classList.contains('cinematic-editor-open'),false);
    assert.equal(panel.hasAttribute('hidden'),true,'E closes it');
    key(window,'e');
    assert.equal(instance.isOpen,true,'E opens it again');
    // Typing an `e` in the JSON box is not a toggle.
    instance.closePanel();
    const textarea=document.querySelector('#cinematic-editor-json');
    textarea.focus();
    const event=new window.KeyboardEvent('keydown',{key:'e',bubbles:true,cancelable:true});
    Object.defineProperty(event,'target',{value:textarea});
    document.dispatchEvent(event);
    assert.equal(instance.isOpen,false,'typing in the JSON box does not toggle the panel');
    assert.equal(world.calls.filter(([name])=>name==='restore').length,0,'the panel never restores the town');
  });
});

test('R records the pose the lens is actually holding, and the list shows it',async()=>{
  await withPage(async({window,createCinematicMode,editor})=>{
    const {world,mode}=await openScene(createCinematicMode,window);
    const instance=editor.installCameraPathEditor({mode:()=>mode},'?cinematic=editor');
    const {document}=window;

    lookAtSomething(world,[0,2.4,6.2],[0,2.35,-.1],44);
    key(window,'r');
    assert.equal(instance.path.waypoints.length,1,'the first waypoint is recorded');
    assert.deepEqual(instance.path.waypoints[0].position,[0,2.4,6.2]);
    assert.deepEqual(instance.path.waypoints[0].look,[0,2.35,-.1]);
    assert.equal(instance.path.waypoints[0].fov,44);

    world.camera.position={x:12,y:2.6,z:-10};
    world.camera.look=[6,2.4,-20];world.camera.fov=61;
    key(window,'r');
    assert.equal(instance.path.waypoints.length,2);
    assert.deepEqual(instance.path.waypoints[1].position,[12,2.6,-10]);

    const rows=document.querySelectorAll('.cinematic-editor-row');
    assert.equal(rows.length,2,'one row per waypoint');
    assert.ok(rows[1].classList.contains('is-selected'),'the new waypoint is selected');
    assert.match(rows[1].textContent,/12,/);
    const info=document.querySelector('.cinematic-editor-info').textContent;
    assert.match(info,/2\/\d+ waypoints/);
    assert.match(info,/s at 2\.6 m\/s/);

    const json=JSON.parse(document.querySelector('#cinematic-editor-json').value);
    assert.equal(json.version,1);
    assert.equal(json.waypoints.length,2);
    assert.equal(JSON.parse(window.localStorage.getItem('dotd:camera-path')).waypoints.length,2,'the working path is kept for the next visit');
    instance.detach();
  });
});

test('selecting a waypoint frames it, so the group can check a shot before flying it',async()=>{
  await withPage(async({window,createCinematicMode,editor})=>{
    const {world,mode}=await openScene(createCinematicMode,window);
    const instance=editor.installCameraPathEditor({mode:()=>mode},'?cinematic=editor');
    const {document}=window;
    for(const [position,look] of [[[0,2.4,6.2],[0,2.35,-.1]],[[12,2.6,-10],[6,2.4,-20]]]){
      lookAtSomething(world,position,look);
      key(window,'r');
    }
    const before=world.calls.filter(([name])=>name==='render').length;
    instance.select(0);
    const renders=world.calls.filter(([name])=>name==='render');
    assert.equal(renders.length,before+1,'selecting writes the pose to the real camera');
    assert.deepEqual(renders.at(-1)[1],[0,2.4,6.2]);
    assert.equal(instance.selected,0);
    key(window,']');
    assert.equal(instance.selected,1,'the bracket keys move the selection');
    key(window,'[');
    assert.equal(instance.selected,0);
    instance.detach();
  });
});

test('P previews the recorded path through the mode’s own loop, and Stop hands the film back',async()=>{
  await withPage(async({window,createCinematicMode,editor})=>{
    const {world,mode}=await openScene(createCinematicMode,window);
    const instance=editor.installCameraPathEditor({mode:()=>mode},'?cinematic=editor');
    // A small S through the town, recorded the way the group would.
    for(const [position,look] of [
      [[0,2.4,6.2],[0,2.35,-.1]],
      [[-2.2,2.1,-4],[4,2,-12]],
      [[12,2.6,-10],[6,2.4,-20]],
    ]){
      lookAtSomething(world,position,look);
      key(window,'r');
    }
    const builtIn=mode.path.duration;
    key(window,'p');
    assert.equal(instance.previewing,true,'P starts the preview');
    assert.equal(mode.path.duration,instance.path.duration,'the mode is flying the recorded path');
    assert.notEqual(mode.path.duration,builtIn,'and not the built-in film');

    const seen=[];
    for(let i=0;i<400;i++){
      mode.frame(1/60);
      seen.push([world.camera.position.x,world.camera.position.y,world.camera.position.z]);
    }
    const travelled=seen.reduce((sum,pose,index)=>index?sum+Math.hypot(pose[0]-seen[index-1][0],pose[1]-seen[index-1][1],pose[2]-seen[index-1][2]):0,0);
    assert.ok(travelled>1,'the preview actually flies');
    assert.equal(seen.every(pose=>pose.every(Number.isFinite)),true,'and never produces a broken pose');

    key(window,' ');
    assert.equal(instance.path.paused,true,'Space pauses the preview');
    const held=world.camera.position;
    mode.frame(1/60);
    assert.deepEqual([world.camera.position.x,world.camera.position.y,world.camera.position.z],[held.x,held.y,held.z],'a paused preview holds one frame');
    key(window,' ');
    assert.equal(instance.path.paused,false,'and Space resumes it');

    instance.stopPreview();
    assert.equal(instance.previewing,false);
    assert.equal(mode.path.duration,builtIn,'the built-in film is back');
    instance.detach();
  });
});

test('JSON export and import round-trip, and a hostile file is refused without losing the path',async()=>{
  await withPage(async({window,createCinematicMode,editor})=>{
    const {world,mode}=await openScene(createCinematicMode,window);
    const instance=editor.installCameraPathEditor({mode:()=>mode},'?cinematic=editor');
    const {document}=window;
    for(const [position,look] of [[[0,2.4,6.2],[0,2.35,-.1]],[[12,2.6,-10],[6,2.4,-20]]]){
      lookAtSomething(world,position,look);
      key(window,'r');
    }
    const exported=instance.export();
    assert.equal(exported,document.querySelector('#cinematic-editor-json').value,'the box always shows the real path');

    // Clear, then import the same file back.
    document.querySelector('[data-action="clear"]').click();
    assert.equal(instance.path.waypoints.length,1,'a new path starts from one waypoint');
    document.querySelector('#cinematic-editor-json').value=exported;
    document.querySelector('[data-action="import"]').click();
    assert.equal(instance.path.waypoints.length,2,'the imported file is the path again');
    assert.equal(instance.export(),exported,'import → export is byte-identical');

    const status=document.querySelector('.cinematic-editor-status');
    assert.equal(status.dataset.state,'good');

    const kept=instance.export();
    // A path whose first waypoint has no usable position is refused: a camera needs a place.
    document.querySelector('#cinematic-editor-json').value='{"waypoints":[{"position":"nope"}]}';
    document.querySelector('[data-action="import"]').click();
    assert.equal(instance.path.waypoints.length,2,'a broken import does not destroy the working path');
    assert.equal(status.dataset.state,'bad');
    assert.match(status.textContent,/no usable position/i);

    // A *usable* but sloppy file is repaired instead, and says what it repaired.
    document.querySelector('#cinematic-editor-json').value=JSON.stringify({name:'Hand edited',speed:999,waypoints:[
      {position:[0,2.4,6.2],look:[0,2.35,-.1],fov:5,hold:-3},
      {position:[9,2.6,-6],look:[3,2.4,-14],timeOfDay:'midnight'},
    ]});
    document.querySelector('[data-action="import"]').click();
    assert.equal(instance.path.waypoints.length,2,'a sloppy file is imported');
    assert.equal(instance.path.name,'Hand edited');
    assert.equal(instance.path.speed,WAYPOINT_LIMITS.speed.max,'an absurd speed is clamped');
    assert.equal(instance.path.waypoints[0].fov,WAYPOINT_LIMITS.fov.min);
    assert.equal(status.dataset.state,'info','a repaired import is reported, not celebrated');
    assert.match(status.textContent,/fixed/i,'and it says what it fixed');

    const keptSloppy=instance.export();
    document.querySelector('#cinematic-editor-json').value='{not json';
    document.querySelector('[data-action="import"]').click();
    assert.equal(status.dataset.state,'bad','a broken file is a visible failure');
    assert.match(status.textContent,/not valid JSON/i);
    assert.equal(instance.export(),keptSloppy,'and the working path is untouched');
    instance.detach();
  });
});

test('a path survives a reload of the panel, so a session is not lost to a stray key',async()=>{
  await withPage(async({window,createCinematicMode,editor})=>{
    const {world,mode}=await openScene(createCinematicMode,window);
    const first=editor.installCameraPathEditor({mode:()=>mode},'?cinematic=editor');
    lookAtSomething(world,[3,2.2,1],[3,2.2,-7]);
    key(window,'r');
    const exported=first.export();
    first.detach();
    assert.equal(window.document.querySelector('.cinematic-editor'),null,'the panel is gone');

    const second=editor.createCameraPathEditor({mode:()=>mode},'?cinematic=editor');
    second.attach();
    assert.equal(second.export(),exported,'the recovered path is the one that was recorded');
    assert.match(window.document.querySelector('.cinematic-editor-status').textContent,/record|waypoint/i);
    second.detach();
  });
});

test('deleting and seeding behave, and the path can never be emptied',async()=>{
  await withPage(async({window,createCinematicMode,editor})=>{
    const {world,mode}=await openScene(createCinematicMode,window);
    const instance=editor.installCameraPathEditor({mode:()=>mode},'?cinematic=editor');
    lookAtSomething(world,[0,2.4,6.2],[0,2.35,-.1]);
    key(window,'r');
    key(window,'Delete');
    assert.equal(instance.path.waypoints.length,1,'the last waypoint is never removed');
    assert.match(window.document.querySelector('.cinematic-editor-status').textContent,/at least one/i);

    window.document.querySelector('[data-action="seed"]').click();
    assert.equal(instance.path.waypoints.length,5,'the five landmarks seed a path');
    assert.deepEqual(instance.path.waypoints.map(w=>w.id),['threshold','calle','market','cemetery','garden']);
    key(window,'Delete');
    assert.equal(instance.path.waypoints.length,4,'and a seeded waypoint can be removed');

    window.document.querySelector('[data-action="loop"]').click();
    assert.equal(instance.path.loop,true,'the loop toggle reaches the model');
    window.document.querySelector('[data-action="loop"]').click();
    assert.equal(instance.path.loop,false);
    instance.detach();
  });
});

test('the panel is a real dialog, and Escape closes it rather than dropping the mode',async()=>{
  await withPage(async({window,createCinematicMode,editor})=>{
    const {mode}=await openScene(createCinematicMode,window);
    const instance=editor.installCameraPathEditor({mode:()=>mode},'?cinematic=editor');
    const panel=window.document.querySelector('.cinematic-editor');
    assert.equal(panel.getAttribute('role'),'dialog');
    assert.equal(panel.getAttribute('aria-label'),'Camera path editor');
    assert.ok(panel.querySelector('[aria-live="polite"]'),'the status line is announced');
    assert.ok(panel.querySelector('textarea#cinematic-editor-json'),'the JSON box is labelled');
    assert.match(panel.textContent,/nothing here records video or gameplay/i);
    key(window,'Escape');
    assert.equal(instance.isOpen,false,'Escape closes the panel');
    assert.equal(mode.active,true,'but the mode keeps running');
    instance.detach();
  });
});

test('the speed slider rescales the film without breaking the path',async()=>{
  await withPage(async({window,createCinematicMode,editor})=>{
    const {world,mode}=await openScene(createCinematicMode,window);
    const instance=editor.installCameraPathEditor({mode:()=>mode},'?cinematic=editor');
    for(const [position,look] of [[[0,2.4,6.2],[0,2.35,-.1]],[[30,2.6,-10],[24,2.4,-20]]]){
      lookAtSomething(world,position,look);
      key(window,'r');
    }
    const slow=instance.path.duration;
    const slider=window.document.querySelector('[data-field="speed"]');
    slider.value='8';
    slider.dispatchEvent(new window.Event('input',{bubbles:true}));
    assert.equal(instance.path.speed,8,'the slider sets the speed');
    assert.ok(instance.path.duration<slow,'a faster camera takes less time');
    for(const value of [instance.seek?0:0,instance.path.duration/2,instance.path.duration]){
      for(const coordinate of instance.path.seek(value).position)assert.ok(Number.isFinite(coordinate));
    }
    instance.detach();
  });
});

test('the editor is tooling only: no capture API anywhere in the path-editor code',async()=>{
  const {readFile}=await import('node:fs/promises');
  const sources={
    'src/cinematic-editor.ts':await readFile('src/cinematic-editor.ts','utf8'),
    'src/camera/waypoint-path.mjs':await readFile('src/camera/waypoint-path.mjs','utf8'),
    'src/cinematic-mode.css':await readFile('src/cinematic-mode.css','utf8'),
  };
  for(const [file,text] of Object.entries(sources)){
    assert.doesNotMatch(text,/getDisplayMedia|captureStream|MediaRecorder|new\s+WebMWriter|toDataURL/,`${file} records nothing`);
    assert.doesNotMatch(text,/https?:\/\//,`${file} reaches for no external service`);
  }
  const css=sources['src/cinematic-mode.css'];
  assert.match(css,/\.cinematic-editor\[hidden\]\s*\{[^}]*display:\s*none/,'the panel is really hidden when shut');
  assert.doesNotMatch(css,/backdrop-filter|filter:\s*blur/,'the panel adds no expensive compositing');
  const editor=sources['src/cinematic-editor.ts'];
  // The panel has to be reachable by keyboard, not only by pointer.
  for(const key of ["'e'","'r'","'p'","'['","']'","'Delete'","' '","'Escape'"])assert.ok(editor.includes(key),`the ${key} key is bound`);
  assert.match(editor,/aria-live/,'the status line is announced');
  assert.match(editor,/setAttribute\('role','dialog'\)/,'the panel is a dialog');
});

test('the hidden page installs the editor only from its own entry, never from the town’s flow',async()=>{
  const {readFile}=await import('node:fs/promises');
  const [auto,main]=await Promise.all([readFile('src/cinematic-auto.ts','utf8'),readFile('src/main.ts','utf8')]);
  assert.match(auto,/installCameraPathEditor/,'the hidden page mounts the editor');
  assert.doesNotMatch(main,/camera-path-editor|cinematic-editor|waypoint-path/,'the entry flow is untouched');
});
