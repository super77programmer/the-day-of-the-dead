import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import ts from 'typescript';
import {createScenicSoundtrack,scenicRecordings} from '../src/scenic-soundtrack.mjs';

test('one Scenic click starts the two existing media recordings, with no playback while paused',async()=>{
 let plays=0,pauses=0,blocked=0;
 const player={play(){plays++;return Promise.resolve();},pause(){pauses++;},removeAttribute(){},load(){}};
 const sound=createScenicSoundtrack({create:()=>player,blocked:()=>blocked++});
 sound.start(false);assert.equal(plays,0);
 sound.start();assert.equal(plays,1,'media is requested synchronously from the launch gesture');
 assert.equal(player.src,scenicRecordings[0]);
 sound.setPaused(true);assert.equal(pauses,1);
 sound.setRealm(true);assert.equal(player.src,scenicRecordings[1]);assert.equal(plays,1);
 sound.setPaused(false);assert.equal(plays,2);
 sound.stop();assert.equal(sound.active,false);assert.equal(pauses,2);assert.equal(blocked,0);
});

test('Scenic Pause freezes both the world and audio without restarting the route',async()=>{
 const text=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
 const start=text.indexOf('function syncScenicSessionControls('),end=text.indexOf('function stopScenicSession()',start);
 const body=ts.transpileModule(text.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 const calls=[];
 const {window}=new JSDOM('<button id="scenic-crossing-pause" hidden></button><div id="farewell" hidden></div><button id="tour-play"></button>');
 const $=sel=>window.document.querySelector(sel);
 const callback=new Function('$','calls',`
  let scenicSession=true,scenicSessionPaused=false,ending=true,scenicStory='crossing';
  let manualUntil=80,cursorHoldUntil=60,pointerIsDown=true;
  const heldTravel=new Set(['ArrowDown']);
  const world={setPaused(v){calls.push(['camera',v]);}};
  const scenicSoundtrack={setPaused(v){calls.push(['music',v]);}},cityAudio={silenceScenicCue(){}};
  const announce=()=>{},clearTouch=()=>{},stopTravel=()=>calls.push(['clear route momentum']);
  ${body}
  return setScenicSessionPause;
 `)($,calls);
 callback(true);
 assert.deepEqual(calls,[['clear route momentum'],['camera',true],['music',true]]);
 assert.equal($('#scenic-crossing-pause').textContent,'Resume');
 callback(true);assert.equal(calls.length,3);
 callback(false);assert.deepEqual(calls.slice(-2),[['camera',false],['music',false]]);
 assert.equal($('#tour-play').textContent,'Pause');
 assert.match(text,/function advanceJourney[^\n]*\n if\(scenicSessionPaused\|\|/);
 window.close();
});

test('a mounted Scenic player reports real playback and cleans up on stop',async()=>{
 const {window}=new JSDOM('<div id="audio" hidden></div>');
 const mount=window.document.querySelector('#audio');
 const player=window.document.createElement('audio'),states=[];
 player.play=()=>{assert.equal(player.parentElement,mount);return Promise.resolve();};
 player.pause=()=>{};player.load=()=>{};
 const sound=createScenicSoundtrack({create:()=>player,mount:media=>mount.append(media),status:state=>states.push(state)});
 sound.start();assert.equal(mount.querySelector('audio'),player);assert.deepEqual(states,['loading']);
 await Promise.resolve();assert.deepEqual(states,['loading','playing']);
 sound.setPaused(true);assert.equal(states.at(-1),'paused');
 sound.setPaused(false);assert.equal(states.at(-1),'loading');
 await Promise.resolve();assert.equal(states.at(-1),'playing');
 sound.stop();assert.equal(mount.querySelector('audio'),null);assert.equal(states.at(-1),'off');
 window.close();
});
test('rejected playback resets active state instead of masquerading as music on',async()=>{
 const states=[],errors=[],failure=new Error('Media could not load');
 const player={play:()=>Promise.reject(failure),pause(){},removeAttribute(){},load(){},remove(){}};
 const sound=createScenicSoundtrack({create:()=>player,status:state=>states.push(state),blocked:error=>errors.push(error)});
 sound.start();
 await Promise.resolve();
 assert.equal(sound.active,false);assert.deepEqual(states,['loading','off','unavailable']);assert.deepEqual(errors,[failure]);
 sound.setPaused(true);sound.setPaused(false);
 assert.deepEqual(errors,[failure]);
});

test('unsupported primary media retries the same recording in AAC on one mounted player',async()=>{
 const states=[],errors=[],requests=[];
 const unsupported=Object.assign(new Error('Unsupported'),{name:'NotSupportedError'});
 const player={src:'',play(){requests.push(this.src);return this.src.endsWith('.mp3')?Promise.reject(unsupported):Promise.resolve();},pause(){},removeAttribute(){},load(){}};
 let mounts=0;
 const audio=createScenicSoundtrack({create:()=>player,mount:()=>mounts++,status:s=>states.push(s),blocked:error=>errors.push(error)});
 audio.start();await Promise.resolve();await Promise.resolve();
 assert.deepEqual(requests,[scenicRecordings[0],scenicRecordings[0].replace(/\.mp3$/,'.m4a')]);
 assert.equal(mounts,1);assert.equal(states.at(-1),'playing');assert.equal(errors.length,0);
});

test('the entry speaker starts the same recorded tour soundtrack and journal opens independently of WebGL',async()=>{
 const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
 const start=main.indexOf("$('#entry-music').onclick=()=>{"),end=main.indexOf('\n};',start);
 assert.notEqual(start,-1);assert.match(main.slice(start,end),/requestAudioPlayback\(\);scenicSoundtrack\.start\(\)/);
 const hint=main.match(/entryParams\.get\('dde'\)==='journal'\)queueMicrotask\(\(\)=>openDetail\('invitation-brochure'\)\)/);
 assert.ok(hint);
 const inspect=main.slice(main.indexOf("Object.defineProperty(window,'tourStatus'"),main.indexOf('const entryParams='));
 assert.match(inspect,/scenePaused:world\?host.dataset.paused==='true'/);
 assert.match(inspect,/camera:world\?\.camera\.position\.toArray\(\)/);
});
