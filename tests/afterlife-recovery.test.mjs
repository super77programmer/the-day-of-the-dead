import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import ts from 'typescript';
import {checkpointForPosition,readVisit,writeVisit} from '../src/visit-checkpoint.mjs';
import {concertPosition} from '../src/world/afterlife-concert.mjs';

const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8'),runtime=await readFile(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
const getter=runtime.match(/get isReleasing\(\)\{([^}]+)\}/)[1];
const releasing=new Function('lantern','underworldExplore',getter);
const persistStart=main.indexOf('function persistVisit(');
assert.ok(persistStart>=0,'the recovery check must execute the current save controller');
const body=main.slice(persistStart,main.indexOf("let clueQuestion='';"));
const capture=new Function('world','storage','checkpointForPosition','readVisit','writeVisit','scoreTourEnabled','afterlifeAutoTour',`let visitSaveAt=0,savedVisit=null,exploring=false,tourPlaying=false,ending=false,readingMode=false,dialog={open:false},performance={now:()=>3000},quality='auto',ambient=true,studyGameMode=false;const saveCurrentVisit=value=>writeVisit(storage,value);${body};persistVisit();return readVisit(storage);`);
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};

test('retained welcome lantern does not block saving after the player gains Afterlife control',()=>{
 const [cx,cy,cz]=concertPosition;
 const world={camera:{position:{x:cx,y:cy,z:cz}},underworldPlaces:[{id:'concert',position:concertPosition}],exploringUnderworld:true,studying:false,get isReleasing(){return releasing({},this.exploringUnderworld);}};
 const result=capture(world,memory(),checkpointForPosition,readVisit,writeVisit,false);
 assert.equal(result.world,'afterlife');assert.equal(result.checkpoint,'concert');assert.deepEqual(result.discovered,['afterlife:concert']);
 assert.equal(capture(world,memory(),checkpointForPosition,readVisit,writeVisit,true),null,'guided score still cannot capture movement');
 assert.equal(capture(world,memory(),checkpointForPosition,readVisit,writeVisit,false,true),null,'sightseeing cannot overwrite the last visited place');
 world.followingEscort=true;assert.equal(capture(world,memory(),checkpointForPosition,readVisit,writeVisit,false),null,'the lantern escort cannot save a waypoint midway');
 assert.equal(releasing({},false),true,'an actual Living World release remains blocking');assert.equal(releasing(undefined,false),false);
});

test('entering the Afterlife cancels a pending Living World placement before it can run',()=>{
 const enter=main.slice(main.indexOf('function enterOtherWorld('),main.indexOf('function syncConcertUI('));
 const stop=main.slice(main.indexOf('function stopTravel(){'),main.indexOf('function placeAt('));
 const cancel=main.match(/function cancelDirectVisit\(\)\{[^\n]+/)[0];
 const gate=main.match(/function academicPlayroomPending\(\)\{[^\n]+/)[0];
 const noop=()=>{},node={style:{},classList:{add:noop,remove:noop},setAttribute:noop,toggleAttribute:noop};let pending=()=>{realm='living';},realm='living';
 const env={tourMode:'free-roam',afterlifeStoryUI:{close:noop},hostStories:{},fieldQuestions:{close:noop},world:{setLanternName:noop,visitUnderworldPlace:()=>{realm='afterlife';}},detachMusicTour:noop,dialog:{open:false},checkpoint:{open:false},readingMode:false,exploring:false,pauseTour:noop,cancelHostStory:noop,heldTravel:new Set(),ending:false,progress:1,memory:null,syncWorldSoundtrack:noop,document:{body:node},$:()=>node,syncOtherWorldButton:noop,syncConcertUI:noop,syncCheckpointHud:noop,syncEscortTracker:noop,persistVisitCheckpoint:noop,stopAfterlifeAutoTour:noop,underworldStoryId:()=>null,presenterOpen:false,announce:noop,underworldLabels:{terrace:'Terrace'},underworldShort:{terrace:'Terrace'},underworldOrder:['terrace'],typedAfterlifeStops:[{id:'terrace',progress:0}],afterlifeRoute:{distanceAt:()=>0},renderFooterStops:noop,syncFooterStopHighlight:noop,gsap:{killTweensOf:noop},window:{},scrollWindowTo:noop,scrollForDistance:()=>0,ScrollTrigger:{update:noop},clearTimeout:()=>{pending=null;}};
 const code=ts.transpileModule(gate+'\n'+cancel+'\n'+stop+'\n'+enter,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 new Function(...Object.keys(env),`let directVisitTimer=1,arrival,desiredDistance,manualUntil,underworldDest,hotspotLayoutAt,walkedPlaceSignature,travel={distance:0,velocity:2},afterlifeTravel={distance:0,velocity:0},afterlifeDesiredDistance=0,afterlifeAutoProgress=0,timeline,narrative={};${code};enterOtherWorld();`)(...Object.values(env));
 pending?.();assert.equal(realm,'afterlife');assert.equal(node.style.opacity,'1');
});

test('production runtime exposes setMode through the public world API and the entry flow binding',()=>{
 const apiStart=runtime.indexOf('  return {\n    ready,');
 const apiEnd=runtime.indexOf('\n  };',apiStart);
 const api=runtime.slice(apiStart,apiEnd);
 assert.ok(apiStart>=0&&apiEnd>apiStart,'createWorld returns its public world API');
 assert.match(api,/setMode\(value:'guided'\|'explore',\{glide=true\}:/,'the production API binds setMode on the returned world');
 assert.match(main,/world\?\.setMode\(value\?'explore':'guided',\{glide\}\)/,'the entry flow invokes the bound production setMode');
});

test('direct checkpoint handoff applies the guided destination before adopting walking mode',()=>{
 const method=runtime.slice(runtime.indexOf("    setMode(value:"),runtime.indexOf("    setPaused(value:"));
 const code=ts.transpileModule('const api={'+method+'};api.setMode("explore");',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 for(const initial of ['guided','explore']){
  let applied=0,escortStopped=0;const camera={fov:53,position:{z:10},updateProjectionMatrix(){},getWorldDirection(f){Object.assign(f,{x:0,y:0,z:-1});}},noop=()=>{};
  const env={applyPose:()=>{applied++;camera.position.z=-55;},stopSkyFlight:noop,stopEscortWalk:()=>escortStopped++,clearInput:noop,padHostSetMode:noop,worldOfTheDead:{setVisible:noop},scene:{fog:{color:{copy:noop}}},streetFogColor:{},host:{dataset:{}},camera,scheduleTick:noop,clearCinematic:()=>false,currentPose:()=>({position:[0,0,0],target:[0,0,-1],fov:53}),glideToAuthoredPose:()=>false,modeGlide:{cancel:noop,interrupt:noop,active:false},stopVistaFlyOver:noop,stopVistaOrbit:noop,noteCameraReset:noop,CAMERA_RESET_REASONS:{MODE:"mode"}};
  const state="let dirty=false,underworldExplore=false,lanternFinale=false,lantern,mode='"+initial+"',yaw=0,pitch=0,forward={},lookOffset={},pendingArrival=false;";
  new Function(...Object.keys(env),state+code)(...Object.values(env));
  assert.equal(applied,initial==='guided'?1:0);assert.equal(camera.position.z,initial==='guided'?-55:10);
  assert.equal(escortStopped,1,'changing walking mode releases the previous companion tour');
 }
});
