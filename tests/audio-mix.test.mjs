import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {AUDIO_MIX_KEY,getAudioMixSettings,setAudioMixSettings} from '../src/audio-mix-settings.mjs';
import {createFootstepAudio,footstepSurfaceAt,playOfrendaChime,playUiClick} from '../src/audio-cues.ts';
import {closeSharedAudio} from '../src/audio-manager.ts';

const oldStorage=globalThis.localStorage;
const saved=new Map();
globalThis.localStorage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,String(value)),removeItem:key=>saved.delete(key)};

class Param{constructor(){this.value=0;}setValueAtTime(v){this.value=v;}linearRampToValueAtTime(v){this.value=v;}exponentialRampToValueAtTime(v){this.value=v;}setTargetAtTime(v){this.value=v;}}
class Node{connect(target){return target;}disconnect(){}}
const audio={oscillators:0};
class AudioContextMock{
 constructor(){this.state='running';this.currentTime=1;this.sampleRate=8000;this.destination=new Node();}
 createDynamicsCompressor(){return Object.assign(new Node(),{threshold:new Param(),knee:new Param(),ratio:new Param(),attack:new Param(),release:new Param()});}
 createOscillator(){audio.oscillators++;return Object.assign(new Node(),{frequency:new Param(),start(){},stop(){},onended:null});}
 createGain(){return Object.assign(new Node(),{gain:new Param()});}
 createBiquadFilter(){return Object.assign(new Node(),{frequency:new Param(),Q:new Param(),type:'lowpass'});}
}

test('footstep surface selection distinguishes paving, outdoor grass and room carpet',()=>{
 assert.equal(footstepSurfaceAt({x:0,z:-20}), 'cobble');
 assert.equal(footstepSurfaceAt({x:53,z:-31}), 'grass');
 assert.equal(footstepSurfaceAt({x:0,z:-55}), 'grass');
 assert.equal(footstepSurfaceAt({x:0,z:-20},true), 'carpet');
});

test('music, effects and ambience levels clamp and save a shared mute preference',()=>{
 setAudioMixSettings({music:2,effects:-1,ambience:.35,muted:true});
 assert.deepEqual(getAudioMixSettings(),{music:1,effects:0,ambience:.35,muted:true});
 assert.deepEqual(JSON.parse(saved.get(AUDIO_MIX_KEY)),getAudioMixSettings());
 setAudioMixSettings({music:.8,effects:.7,ambience:.45,muted:false});
});

test('Sound menu exposes independently saved music, effects and ambience sliders plus master mute',async()=>{
 const source=await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)),'../src/academics/site-menu.ts'),'utf8');
 assert.match(source,/channel\('music','Music'\)/);assert.match(source,/channel\('effects','Effects'\)/);assert.match(source,/channel\('ambience','Ambience'\)/);
 assert.match(source,/data-audio-muted/);assert.match(source,/host\.sound\.mix\.set\(\{\[channel\]:Number\(t\.value\)\/100\}\)/);
});

test('walking runtime samples surface under actual free-roam movement only',async()=>{
 const runtime=await readFile(path.join(path.dirname(fileURLToPath(import.meta.url)),'../src/world/runtime.ts'),'utf8');
 assert.match(runtime,/const footstepIntent=mode==='explore'.*keys\.has\('w'\)/);
 assert.match(runtime,/if\(distance>\.001\)footsteps\.step\(distance,footstepSurfaceAt\(camera\.position,!!worldCull\.inRoom\)\)/);
 assert.match(runtime,/footsteps\.dispose\(\)/);
});

test('procedural UI, ofrenda and walking cues use effects gain and obey saved mute',()=>{
 const previous=globalThis.AudioContext;globalThis.AudioContext=AudioContextMock;closeSharedAudio();
 try{
  setAudioMixSettings({effects:1,muted:false});
  playUiClick();playOfrendaChime();
  const beforeSteps=audio.oscillators;
  const footsteps=createFootstepAudio();footsteps.step(.8,'cobble');footsteps.step(.9,'cobble');
  assert.ok(audio.oscillators>=beforeSteps+1,'one footfall is synthesized after a stride threshold');
  const beforeMute=audio.oscillators;setAudioMixSettings({muted:true});
  playUiClick();playOfrendaChime();footsteps.step(1,'grass');footsteps.step(1,'grass');
  assert.equal(audio.oscillators,beforeMute,'mute suppresses clicks, chimes and footsteps');
  footsteps.dispose();
 }finally{closeSharedAudio();globalThis.AudioContext=previous;}
});
