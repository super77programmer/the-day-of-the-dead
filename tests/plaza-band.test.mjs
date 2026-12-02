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
const {createNeighborhood}=await load('src/world/neighborhood.ts');
const {publishSiteMusicClock,siteMusicClock}=await load('src/site-music-clock.ts');

const BAND=/^Plaza band (trumpet|violin|guitarron|vihuela) \d$/;
const COUPLE=/^Plaza couple \d (dancer|partner)$/;
const CLAPPER=/^Plaza clapping spectator \d$/;

function collectFigures(scene){
  const figures={band:[],couple:[],clapper:[]};
  scene.traverse(o=>{
    if(!(o instanceof T.Group))return;
    if(BAND.test(o.name))figures.band.push(o);
    else if(COUPLE.test(o.name))figures.couple.push(o);
    else if(CLAPPER.test(o.name))figures.clapper.push(o);
  });
  return figures;
}

function boneSnapshot(group){
  const out=[];
  group.traverse(o=>{if(o instanceof T.Bone)out.push(o.rotation.x,o.rotation.y,o.rotation.z,o.position.y);});
  return out;
}

test('the Procession Plaza band has six musicians with the four instruments, two dancing couples and four clapping spectators', () => {
  const scene=new T.Scene();
  createNeighborhood(scene);
  const f=collectFigures(scene);
  assert.equal(f.band.length,6);
  const roles=f.band.map(g=>g.name.match(BAND)[1]).sort();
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

test('the dance loop repeats every two beats at the fallback tempo and moves between beats', () => {
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  const f=collectFigures(scene);
  const camera=new T.Vector3(-6.9,1.6,-30);
  scene.updateMatrixWorld(true);
  // Clock not running, so the visuals use the fallback tempo of 108 BPM (1.8 beats per second).
  publishSiteMusicClock({playing:false});
  const dancer=f.couple.find(g=>/dancer$/.test(g.name));
  world.update(0.31,.915,true,false,camera,undefined,0.31);
  const a=boneSnapshot(dancer);
  // Two beats later at 1.8 beats per second: 2/1.8 seconds.
  world.update(0.31+2/1.8,.915,true,false,camera,undefined,0.31+2/1.8);
  const b=boneSnapshot(dancer);
  for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<1e-6,'dancer loop mismatch at '+i);
  world.update(0.31+0.37,.915,true,false,camera,undefined,0.31+0.37);
  assert.notDeepEqual(boneSnapshot(dancer),a,'dancer should move between beats');
});

test('band freezes when far from the camera or the document is hidden, and swaps to proxies', () => {
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  const f=collectFigures(scene);
  scene.updateMatrixWorld(true);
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
  // Back near: the skinned body returns and poses resume.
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

test('plaza band audio is scheduled on the shared context from the site beat grid and silenced when far', async () => {
  const created={oscillators:0,started:[],gainTargets:[]};
  class Param{constructor(){this.value=0;}setValueAtTime(v){this.value=v;}linearRampToValueAtTime(){}exponentialRampToValueAtTime(){}setTargetAtTime(v,t,k){created.gainTargets.push(v);this.value=v;}}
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
  const scene=new T.Scene();
  const world=createNeighborhood(scene);
  scene.updateMatrixWorld(true);
  const ctxRef=globalThis.AudioContext;
  const {getSharedAudioContext}=await load('src/audio-manager.ts');
  const ctx=getSharedAudioContext();
  assert.ok(ctx instanceof ctxRef);
  // Beat 1 of the grid falls at 10.456 s; a clock at 10.35 s puts it inside the 160 ms lookahead.
  ctx.currentTime=10.35;
  publishSiteMusicClock({playing:true,origin:9.9,bpm:108,trackId:'marigold',level:.6,chords:[[48,55,60,64],[45,57,60,64],[41,53,57,60],[43,55,59,62]],harmony:[0,1,2,3],clockTime:()=>ctx.currentTime});
  const near=new T.Vector3(-6.9,1.6,-30);
  world.update(0.5,.915,true,false,near,undefined,0.5);
  assert.ok(created.oscillators>0,'band should schedule notes while the site music plays');
  for(const t of created.started)assert.ok(t>=10,'notes must not start in the past');
  const before=created.gainTargets.length;
  // 57 m from the band anchor: beyond the 40 m audio radius.
  world.update(0.6,.915,true,false,new T.Vector3(-6.9,1.6,-100),undefined,0.6);
  assert.equal(created.gainTargets.at(-1),0,'band bus should fade out when far');
  assert.ok(created.gainTargets.length>before);
  publishSiteMusicClock({playing:false,level:0,clockTime:null});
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
