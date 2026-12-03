import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {stops as journeyStops,blockedAt} from '../src/world/journey.mjs';

const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const load=file=>sourceURL(new URL('../'+file,import.meta.url).pathname).then(u=>import(u));
const {tour2Stops,tour2StopPose,tour2StopById}=await load('src/tour2/stops.ts');
const {checkpoints}=await load('src/world/checkpoints.ts');
const {createNeighborhood}=await load('src/world/neighborhood.ts');

const scene=new T.Scene(),world=createNeighborhood(scene);
const colliders=world.colliders;
const NO_ARABIC=/[\u0600-\u06FF\u0750-\u077F]/;
const copyOf=stop=>[stop.title.en,stop.title.es,stop.objective.en,stop.objective.es,stop.guideLine.en,stop.guideLine.es];

test('the tour plan is twelve ordered stops, each with a clear single objective',()=>{
  const stops=tour2Stops();
  assert.equal(stops.length,12);
  const numbers=stops.map(s=>s.number);
  assert.deepEqual(numbers,Array.from({length:12},(_,i)=>i+1),'numbered 1..12');
  assert.equal(new Set(stops.map(s=>s.id)).size,12,'unique stop ids');
  for(let i=1;i<stops.length;i++)assert.ok(stops[i].progress>stops[i-1].progress,'progress ascends between '+stops[i-1].id+' and '+stops[i].id);
  assert.equal(stops[0].id,'gate','the tour starts at the calavera gate');
  assert.equal(stops[stops.length-1].id,'garden');
  assert.equal(stops[stops.length-1].finish,true,'the last stop completes the tour');
  for(const stop of stops){
    assert.ok(stop.radius>=1.5&&stop.radius<=5,'sane arrival radius for '+stop.id);
    for(const text of copyOf(stop)){
      assert.ok(text.length>=10,'bilingual copy present for '+stop.id);
      assert.equal(NO_ARABIC.test(text),false,'no Arabic script in stop copy');
    }
  }
  assert.ok(tour2StopById('plaza'),'lookup helper works');
  assert.equal(tour2StopById('no-such-stop'),undefined);
});

test('every stop rides the existing guided route, and checkpoint copy keeps its sources',()=>{
  for(const stop of tour2Stops()){
    if(stop.journeyStopId){
      const journey=journeyStops.find(s=>s.id===stop.journeyStopId);
      assert.ok(journey,'tour2 stop '+stop.id+' maps to journey stop '+stop.journeyStopId);
      assert.equal(stop.progress,journey.progress,'progress stays pinned to the existing tour for '+stop.id);
    }else{
      // The two new entrance stops sit on existing route frames between real stops.
      assert.ok([.188,.215].includes(stop.progress),'frame progress for '+stop.id);
    }
    if(stop.checkpointId)assert.ok(checkpoints[stop.checkpointId],'checkpoint copy exists for '+stop.id);
    else assert.ok(['gate','bridge'].includes(stop.id),'only the new entrance stops lack sourced checkpoint copy');
    const pose=tour2StopPose(stop);
    for(const v of [...pose.position,...pose.target])assert.ok(Number.isFinite(v),'finite pose for '+stop.id);
    assert.ok(pose.fov>30&&pose.fov<95,'sane fov for '+stop.id);
  }
});

test('stop poses and guide spots are clear of the built world',()=>{
  for(const stop of tour2Stops()){
    const pose=tour2StopPose(stop);
    assert.equal(blockedAt(pose.position[0],pose.position[2],colliders,.24,pose.position[1]),false,'stop pose blocked: '+stop.id);
    const [gx,gz]=stop.guideAt;
    assert.equal(blockedAt(gx,gz,colliders,.34,1.75),false,'guide spot blocked at '+stop.id+' ('+gx+','+gz+')');
    const d=Math.hypot(gx-pose.position[0],gz-pose.position[2]);
    assert.ok(d>=.65&&d<=4.2,'guide stands beside, never on, the walking line at '+stop.id+': '+d.toFixed(2));
  }
});
