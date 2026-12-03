import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {journeyPose,blockedAt} from '../src/world/journey.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const load=file=>sourceURL(new URL('../'+file,import.meta.url).pathname).then(u=>import(u));
const {sampleArrival,ARRIVAL_DURATION,ARRIVAL_GUIDE_SPOT,arrivalShots,CAPTION_FADE}=await load('src/tour2/arrival.ts');
const {createNeighborhood}=await load('src/world/neighborhood.ts');

const scene=new T.Scene(),world=createNeighborhood(scene);
const colliders=world.colliders;
const NO_ARABIC=/[\u0600-\u06FF\u0750-\u077F]/;

test('the arrival is a three-shot film that ends exactly on the guided tour start',()=>{
  const shots=arrivalShots();
  assert.equal(shots.length,3,'gate, bridge, street');
  assert.deepEqual(shots.map(s=>s.id),['gate','bridge','street']);
  // Shots chain: each shot resumes from the previous one's end pose.
  for(let i=1;i<shots.length;i++)assert.equal(shots[i].from,shots[i-1].to,'shot '+shots[i].id+' resumes the previous end pose');
  // The last frame is the guided tour's own first pose — no new camera path after the cut.
  const handoff=journeyPose(0),end=shots[shots.length-1].to;
  assert.deepEqual(end.position,[...handoff.position]);
  assert.deepEqual(end.look,[...handoff.target]);
  assert.equal(end.fov,handoff.fov);
  assert.equal(ARRIVAL_DURATION,22+2.5,'22 s of moves plus a settle hold');
});

test('sampled poses stay monotonic, grounded and inside the approach corridor',()=>{
  let previousZ=Infinity,previousProgress=-1;
  for(let t=0;t<=ARRIVAL_DURATION+1e-6;t+=.25){
    const sample=sampleArrival(t);
    const [x,y,z]=sample.position;
    for(const v of [...sample.position,...sample.look,sample.fov])assert.ok(Number.isFinite(v),'finite pose at t='+t);
    assert.ok(z<=previousZ+1e-9,'the camera never walks back north: z '+z+' after '+previousZ);
    previousZ=z;
    assert.ok(y>=1.9&&y<=6.6,'height band at t='+t+': '+y);
    assert.ok(Math.abs(x)<=.6,'stays over the approach centreline at t='+t+': '+x);
    assert.ok(sample.fov>=34&&sample.fov<=50,'fov band at t='+t+': '+sample.fov);
    assert.ok(sample.progress>=previousProgress-1e-9&&sample.progress<=1,'progress monotonic');
    previousProgress=sample.progress;
    assert.ok(sample.captionAlpha>=0&&sample.captionAlpha<=1,'caption alpha band');
  }
  const start=sampleArrival(0),end=sampleArrival(ARRIVAL_DURATION);
  assert.equal(start.shot,'gate');
  assert.equal(start.position[2],20.5,'opens high on the approach road');
  assert.equal(end.done,true);
  assert.deepEqual(end.position,[...journeyPose(0).position]);
});

test('captions appear per shot, fade at both ends, and are bilingual without Arabic script',()=>{
  const shots=arrivalShots();
  for(const shot of shots){
    for(const lang of ['en','es'])assert.ok(shot.caption[lang].length>=12,'shot '+shot.id+' has a '+lang+' caption');
    assert.equal(NO_ARABIC.test(shot.caption.en+shot.caption.es),false,'no Arabic script in captions');
  }
  const mid=sampleArrival(4);
  assert.equal(mid.caption,shots[0].caption,'mid-shot caption shown');
  assert.equal(mid.captionAlpha,1,'held caption fully visible');
  const early=sampleArrival(.2);
  assert.ok(early.captionAlpha>0&&early.captionAlpha<1,'caption fades in');
  const boundary=sampleArrival(8.05);
  assert.equal(boundary.shot,'bridge','second shot begins at 8 s');
  const settle=sampleArrival(23);
  assert.equal(settle.caption,null,'settle hold clears the caption for the handoff');
});

test('every sampled arrival position is clear of the built world',()=>{
  let checked=0;
  for(let t=0;t<=ARRIVAL_DURATION;t+=.25){
    const {position}=sampleArrival(t);
    assert.equal(blockedAt(position[0],position[2],colliders,.3,position[1]),false,'arrival camera blocked at t='+t+' '+position.map(v=>v.toFixed(2)));
    checked++;
  }
  assert.ok(checked>=95,'the whole film is swept: '+checked+' samples');
});

test('the guide has a clear roadside spot for the whole arrival',()=>{
  assert.equal(blockedAt(ARRIVAL_GUIDE_SPOT[0],ARRIVAL_GUIDE_SPOT[1],colliders,.34,1.75),false,'arrival guide spot is clear');
});
