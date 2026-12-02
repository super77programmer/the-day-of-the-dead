import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {blockedAt,journeyPose,stops} from '../src/world/journey.mjs';

const ctx2d=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={hidden:false,createElement:()=>({width:256,height:256,getContext:()=>ctx2d}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const load=f=>sourceURL(new URL('../'+f,import.meta.url).pathname).then(u=>import(u));
const {createNeighborhood:buildNeighborhood}=await load('src/world/neighborhood.ts');
const {releaseCharacterLife}=await load('src/world/anatomy.ts');
// anatomy keeps every sculpted head in a module-level `lives` list, so a dropped
// scene graph stays reachable (about 190 MB per build). The app releases these
// from runtime dispose; this file builds eight worlds in one process, so release
// the previous scene before building the next or the worker exhausts the heap.
const builtScenes=[];
const createNeighborhood=scene=>{
  for(const previous of builtScenes)releaseCharacterLife(previous);
  builtScenes.length=0;
  builtScenes.push(scene);
  return buildNeighborhood(scene);
};
const {publishSiteMusicClock,siteMusicClock}=await load('src/site-music-clock.ts');
const {getPlazaBandSettings,setPlazaBandSettings,plazaBandSound}=await load('src/world/plaza-band-settings.ts');

/** Fallback animation clock: 108 BPM, so one beat is 60/108 s. */
const BPM=108;
const timeAt=beats=>beats*60/BPM;

const MUSICIAN=/^Plaza band (trumpet|violin|guitarron|vihuela) \d$/;
const COUPLE=/^Plaza couple \d (dancer|partner)$/;
const CLAPPER=/^Plaza clapping spectator \d$/;

function collectFigures(scene){
  const figures={band:[],couple:[],clapper:[],coupleGroups:{}};
  scene.traverse(o=>{
    if(!(o instanceof T.Group))return;
    if(MUSICIAN.test(o.name))figures.band.push(o);
    else if(COUPLE.test(o.name))figures.couple.push(o);
    else if(CLAPPER.test(o.name))figures.clapper.push(o);
    else if(/^Plaza couple \d$/.test(o.name))figures.coupleGroups[o.name]=o;
  });
  return figures;
}

function boneSnapshot(group){
  const out=[];
  group.traverse(o=>{if(o instanceof T.Bone)out.push(o.rotation.x,o.rotation.y,o.rotation.z,o.position.y);});
  return out;
}

function expectSame(a,b,message){
  assert.equal(a.length,b.length,message);
  for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<1e-6,`${message} (index ${i}: ${a[i]} vs ${b[i]})`);
}

function differs(a,b){
  return a.some((v,i)=>Math.abs(v-b[i])>1e-4);
}

test('the Procession Plaza band has six musicians with the four instruments, two dancing couples and four clapping spectators', () => {
  const scene=new T.Scene();
  createNeighborhood(scene);
  const f=collectFigures(scene);
  assert.equal(f.band.length,6);
  const roles=f.band.map(g=>g.name.match(MUSICIAN)[1]).sort();
  assert.deepEqual(roles,['guitarron','trumpet','trumpet','vihuela','violin','violin']);
  assert.equal(f.couple.length,4);
  assert.equal(f.clapper.length,4);
  for(const g of [...f.band,...f.couple,...f.clapper]){
    const skinned=[];g.traverse(o=>{if(o instanceof T.SkinnedMesh)skinned.push(o);});
    assert.equal(skinned.length,1,g.name+' has one skinned body');
    assert.ok(skinned[0].skeleton.bones.length===9,g.name+' has a nine-bone rig');
    assert.ok(g.children.some(c=>c instanceof T.Mesh&&!(c instanceof T.SkinnedMesh)),g.name+' has a far proxy');
  }
});

test('band, couples and spectators stand clear of solids, the stage, and the guided camera corridor', () => {
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  const f=collectFigures(scene);
  const all=[...f.band,...f.couple,...f.clapper];
  scene.updateMatrixWorld(true);
  const stage={x0:-4.4,x1:4.4,z0:-49.2,z1:-45.8};
  for(const g of all){
    assert.equal(blockedAt(g.position.x,g.position.z,world.colliders,.3),false,g.name+' inside a solid');
    const inStage=g.position.x>stage.x0-.3&&g.position.x<stage.x1+.3&&g.position.z>stage.z0-.3&&g.position.z<stage.z1+.3;
    assert.equal(inStage,false,g.name+' stands on the bandstand');
  }
  const index=stops.findIndex(s=>s.id==='plaza');
  const routeCameras=Array.from({length:65},(_,i)=>new T.Vector3(...journeyPose(stops[index].start+(stops[index+1].start-stops[index].start)*i/64).position));
  for(const g of all){
    const bounds=new T.Box3().setFromObject(g);
    for(const v of routeCameras)assert.ok(bounds.distanceToPoint(v)>.6,g.name+' fills the guided viewing corridor');
  }
});

test('each couple has its own loop: the jarabe repeats every two beats, the waltz every three, and they differ', () => {
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  const f=collectFigures(scene);
  const camera=new T.Vector3(-6.9,1.6,-30);
  scene.updateMatrixWorld(true);
  publishSiteMusicClock({playing:false});
  const jarabe=f.coupleGroups['Plaza couple 1'],waltz=f.coupleGroups['Plaza couple 2'];
  assert.ok(jarabe&&waltz,'both couple groups exist');
  const snap=couple=>[couple.rotation.y,...boneSnapshot(couple)];
  const at=beats=>{world.update(timeAt(beats),.915,true,false,camera,undefined,timeAt(beats));scene.updateMatrixWorld(true);};
  const start=.72;
  at(start);const j0=snap(jarabe),w0=snap(waltz);
  at(start+2);expectSame(j0,snap(jarabe),'jarabe repeats every two beats');
  at(start+1);assert.ok(differs(j0,snap(jarabe)),'jarabe is not a one-beat loop');
  at(start+3);expectSame(w0,snap(waltz),'waltz repeats every three beats (one bar)');
  at(start+2);assert.ok(differs(w0,snap(waltz)),'waltz is not a two-beat loop');
  at(start);assert.ok(differs(j0,w0),'the two couples do not dance the same choreography');
});

test('musicians play on the beat: every instrument repeats on the beat grid, with its stroke landing on the downbeat', () => {
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  const f=collectFigures(scene);
  const camera=new T.Vector3(-6.9,1.6,-30);
  scene.updateMatrixWorld(true);
  publishSiteMusicClock({playing:false});
  const at=beats=>{world.update(timeAt(beats),.915,true,false,camera,undefined,timeAt(beats));scene.updateMatrixWorld(true);};
  const start=.4;
  for(const g of f.band){
    at(start+3);const onBeat=boneSnapshot(g);
    at(start+5);expectSame(onBeat,boneSnapshot(g),g.name+' repeats every two beats');
    at(start+3.5);assert.ok(differs(onBeat,boneSnapshot(g)),g.name+' moves through the beat, not only on it');
  }
  // The trumpet's valve attack is strongest on the downbeat and dies away before the next beat.
  const trumpet=f.band.find(g=>/trumpet 1$/.test(g.name));
  at(4);const downbeat=boneSnapshot(trumpet);
  at(4.9);const late=boneSnapshot(trumpet);
  assert.ok(differs(downbeat,late),'the trumpet attack lands on the downbeat');
});

test('visual beats follow the published site clock, not the fallback timer', () => {
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  const f=collectFigures(scene);
  const camera=new T.Vector3(-6.9,1.6,-30);
  scene.updateMatrixWorld(true);
  const origin=1000;
  // Site clock at beat 2.0 (two beats after the origin at 108 BPM).
  publishSiteMusicClock({playing:true,origin,bpm:BPM,trackId:'marigold',level:0,chords:[[48,55,60,64]],harmony:[0],clockTime:()=>origin+timeAt(2)});
  world.update(0,.915,true,false,camera,undefined,0);
  scene.updateMatrixWorld(true);
  const viaClock=f.band.map(boneSnapshot);
  publishSiteMusicClock({playing:false,level:0,clockTime:null});
  world.update(timeAt(2),.915,true,false,camera,undefined,timeAt(2));
  scene.updateMatrixWorld(true);
  f.band.forEach((g,i)=>expectSame(viaClock[i],boneSnapshot(g),g.name+' should match the fallback at the same beat'));
});

test('band freezes when far from the camera or the document is hidden, and swaps to proxies', () => {
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  const f=collectFigures(scene);
  scene.updateMatrixWorld(true);
  publishSiteMusicClock({playing:false});
  const band=f.band[0];
  const skinned=band.children.find(c=>c instanceof T.SkinnedMesh);
  const proxy=band.children.find(c=>c instanceof T.Mesh&&!(c instanceof T.SkinnedMesh));
  const near=new T.Vector3(-6.9,1.6,-30);
  const far=new T.Vector3(-6.9,1.6,-80);
  world.update(0.5,.915,true,false,near,undefined,0.5);
  assert.equal(skinned.visible,true);
  assert.equal(proxy.visible,false);
  const beforeFar=boneSnapshot(band);
  world.update(1.2,.915,true,false,far,undefined,1.2);
  assert.equal(skinned.visible,false,'far figures should show the proxy');
  assert.equal(proxy.visible,true);
  assert.deepEqual(boneSnapshot(band),beforeFar,'far figures should not pose');
  world.update(1.6,.915,true,false,near,undefined,1.6);
  assert.equal(skinned.visible,true);
  assert.notDeepEqual(boneSnapshot(band),beforeFar);
  const beforeHidden=boneSnapshot(band);
  globalThis.document.hidden=true;
  try{world.update(3.1,.915,true,false,near,undefined,3.1);}finally{globalThis.document.hidden=false;}
  assert.deepEqual(boneSnapshot(band),beforeHidden,'hidden page should not pose');
});

test('site music clock publishes a new beat grid only when the origin, tempo or track changes', () => {
  publishSiteMusicClock({playing:false});
  const e0=siteMusicClock().epoch;
  publishSiteMusicClock({level:.4});
  assert.equal(siteMusicClock().epoch,e0,'level changes must not retime the band');
  publishSiteMusicClock({origin:2,bpm:108,trackId:'marigold',playing:true});
  const e1=siteMusicClock().epoch;
  assert.ok(e1>e0);
  publishSiteMusicClock({origin:2,bpm:108,trackId:'marigold'});
  assert.equal(siteMusicClock().epoch,e1);
  publishSiteMusicClock({origin:2.5});
  assert.ok(siteMusicClock().epoch>e1);
});

// One mock AudioContext for the audio tests. The shared audio manager keeps the first context it creates.
const created={oscillators:0,started:[],gainTargets:[]};
class Param{constructor(){this.value=0;}setValueAtTime(v){this.value=v;}linearRampToValueAtTime(){}exponentialRampToValueAtTime(){}setTargetAtTime(v){created.gainTargets.push(v);this.value=v;}}
class Node{connect(n){return n;}disconnect(){}}
class Osc extends Node{constructor(){super();created.oscillators++;this.frequency=new Param();this.onended=null;}start(t){created.started.push(t);}stop(){}}
class Gain extends Node{constructor(){super();this.gain=new Param();}}
class Filter extends Node{constructor(){super();this.frequency=new Param();this.Q=new Param();this.type='';}}
class AudioContextMock{
  constructor(){this.state='running';this.currentTime=10;this.sampleRate=48000;this.destination=new Node();}
  createOscillator(){return new Osc();}
  createGain(){return new Gain();}
  createBiquadFilter(){return new Filter();}
  createDynamicsCompressor(){const n=new Node();Object.assign(n,{threshold:new Param(),knee:new Param(),ratio:new Param(),attack:new Param(),release:new Param()});return n;}
  resume(){return Promise.resolve();}
}
globalThis.AudioContext=AudioContextMock;
const {getSharedAudioContext}=await load('src/audio-manager.ts');

const GRID={playing:true,origin:9.9,bpm:108,trackId:'marigold',level:.6,chords:[[48,55,60,64],[45,57,60,64],[41,53,57,60],[43,55,59,62]],harmony:[0,1,2,3]};

test('plaza band audio is scheduled on the shared context from the site beat grid, and silenced when far', () => {
  setPlazaBandSettings({volume:1,muted:false});
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  scene.updateMatrixWorld(true);
  const ctx=getSharedAudioContext();
  assert.ok(ctx instanceof AudioContextMock);
  // Beat 1 of the grid falls at 10.456 s; a clock at 10.35 s puts it inside the 160 ms lookahead.
  ctx.currentTime=10.35;
  publishSiteMusicClock({...GRID,clockTime:()=>ctx.currentTime});
  const near=new T.Vector3(-6.9,1.6,-30);
  world.update(0.5,.915,true,false,near,undefined,0.5);
  assert.ok(created.oscillators>0,'band should schedule notes while the site music plays');
  for(const t of created.started)assert.ok(t>=10.35,'notes must not start in the past');
  const before=created.gainTargets.length;
  // 57 m from the band anchor: beyond the 40 m audio radius.
  world.update(0.6,.915,true,false,new T.Vector3(-6.9,1.6,-100),undefined,0.6);
  assert.equal(created.gainTargets.at(-1),0,'band bus should fade out when far');
  assert.ok(created.gainTargets.length>before);
});

test('the Menu sound setting mutes the band at once and scales it by volume', () => {
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  scene.updateMatrixWorld(true);
  const ctx=getSharedAudioContext();
  ctx.currentTime=20.35;
  publishSiteMusicClock({...GRID,origin:19.9,clockTime:()=>ctx.currentTime});
  const near=new T.Vector3(-6.9,1.6,-30);
  setPlazaBandSettings({volume:1,muted:false});
  world.update(0.5,.915,true,false,near,undefined,0.5);
  const audibleBefore=created.oscillators;
  assert.ok(audibleBefore>0);
  // Mute: the bus drops to zero immediately, even if the world is not updating.
  setPlazaBandSettings({muted:true});
  assert.equal(created.gainTargets.at(-1),0,'mute should zero the band bus at once');
  const afterMute=created.oscillators;
  world.update(0.7,.915,true,false,near,undefined,0.7);
  assert.equal(created.oscillators,afterMute,'no new band notes while muted');
  // Unmute at half volume: the bus target is the capped band level times 0.5 (0.42 cap x 0.5).
  setPlazaBandSettings({muted:false,volume:.5});
  assert.ok(Math.abs(created.gainTargets.at(-1)-.21)<1e-9,'volume scales the band bus target');
  // Beat 1 of this grid is at 20.456 s; 20.40 s puts it inside the lookahead after the band resyncs.
  ctx.currentTime=20.40;
  world.update(0.9,.915,true,false,near,undefined,0.9);
  assert.ok(created.oscillators>afterMute,'band resumes after unmuting');
  setPlazaBandSettings({volume:1,muted:false});
  publishSiteMusicClock({playing:false,level:0,clockTime:null});
});

test('plaza band settings clamp, persist through the store, and expose the Menu sound control', () => {
  setPlazaBandSettings({volume:1,muted:false});
  setPlazaBandSettings({volume:3});
  assert.equal(getPlazaBandSettings().volume,1,'volume clamps to 1');
  setPlazaBandSettings({volume:-2});
  assert.equal(getPlazaBandSettings().volume,0,'volume clamps to 0');
  setPlazaBandSettings({volume:.4,muted:true});
  assert.deepEqual(plazaBandSound.get(),{volume:.4,muted:true});
  plazaBandSound.set({muted:false});
  assert.deepEqual(getPlazaBandSettings(),{volume:.4,muted:false});
  setPlazaBandSettings({volume:1,muted:false});
});

test('the Menu offers a Sound section for the band and the foreign-language station points to it', async () => {
  const siteMenu=await readFile(new URL('../src/academics/site-menu.ts',import.meta.url),'utf8');
  assert.match(siteMenu,/export type SoundControl=/);
  assert.match(siteMenu,/data-sound-mute/);
  assert.match(siteMenu,/data-sound-volume/);
  assert.match(siteMenu,/\$\{host\.sound\?soundSection\(host\.sound\):''\}/);
  assert.match(siteMenu,/menu\.addEventListener\('change'.*host\.sound\.set\(\{muted:t\.checked\}\)/s);
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/import \{plazaBandSound\} from '\.\/world\/plaza-band-settings';/);
  assert.match(main,/\n sound:plazaBandSound,\n/);
  const css=await readFile(new URL('../src/academics/hub.css',import.meta.url),'utf8');
  assert.match(css,/\.sm-sound-volume input\{/);
});

test('discovery: the plaza is reachable from the shared district bar in both modes and the plaza concert plays marigold', async () => {
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/\['plaza','Plaza & band'\]/);
  assert.match(main,/currentChapter==='plaza'\)return \{label:'🎺 Hear the Plaza Band'/);
  // The district jump bar syncs for every mode; it is not gated on tourMode.
  assert.doesNotMatch(main.slice(main.indexOf('function syncDistrictJumpBar'),main.indexOf('function syncDistrictJumpBar')+400),/tourMode/);
  const {townConcerts,buildMusicScore}=await import('../src/music-scores.mjs');
  const plaza=townConcerts.find(c=>c.id==='concert');
  assert.equal(plaza.trackId,'marigold');
  assert.ok(buildMusicScore(plaza.trackId).score.length>0);
});

test('academic tour: the foreign-language station points students to the plaza band in the world', async () => {
  const lessons=await readFile(new URL('../src/academics/classroom.lessons.ts',import.meta.url),'utf8');
  assert.match(lessons,/Procession Plaza bandstand\. Open <strong>Plaza &amp; band<\/strong> on the district bar/);
});
