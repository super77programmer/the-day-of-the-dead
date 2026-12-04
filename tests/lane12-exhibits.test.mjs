import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {existsSync,readFileSync} from 'node:fs';
import {exhibits,boneFacts} from '../src/world-learning-data.mjs';
import {academicDisplayAssets,academicPosters,academicRouteGraphs,academicWindowCharts} from '../src/world/academic-display-assets.mjs';
import {sourceURL} from './helpers/source-loader.mjs';

const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*10})},{get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
globalThis.document??={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
globalThis.window??={addEventListener(){},removeEventListener(){}};
const loadedDisplayTextures=[];
T.TextureLoader.prototype.load=function(url,onLoad){const texture=new T.Texture();loadedDisplayTextures.push(url);queueMicrotask(()=>onLoad?.(texture));return texture;};
const {createLearningObjects}=await import(await sourceURL(new URL('../src/world/learning-objects.ts',import.meta.url).pathname));

test('all nine Academic Tour stops have a checked-in display asset and an accessible preview',()=>{
  assert.equal(academicDisplayAssets.length,exhibits.length,'one distinct exhibit record covers each subject stop');
  const byId=new Map(academicDisplayAssets.map(asset=>[asset.id,asset]));
  assert.deepEqual([...byId.keys()].sort(),exhibits.map(ex=>ex.id).sort());
  for(const asset of academicDisplayAssets){
    const source=new URL(`../public/${asset.path.slice(1)}`,import.meta.url);
    const preview=new URL(`../public/${asset.preview.slice(1)}`,import.meta.url);
    assert.ok(existsSync(source),`${asset.id} source asset exists: ${asset.path}`);
    assert.ok(existsSync(preview),`${asset.id} display preview exists: ${asset.preview}`);
    assert.ok(asset.label&&asset.alt,`${asset.id} has a visible label and screen-reader description`);
  }
  assert.equal(academicWindowCharts.length,0,'the source tree does not identify a dedicated classroom window-chart asset');
  assert.equal(academicRouteGraphs.length,1,'the existing six-function plot is registered accurately as a route graph');
  assert.equal(academicRouteGraphs[0].path,'/project/route-graph.pdf');
  assert.deepEqual(academicPosters.map(asset=>asset.id).sort(),['anatomy','chemistry']);
  assert.equal(byId.get('design').role,'game-disc','the ICT stop uses the finished Group 2 disc artwork');
  assert.equal(byId.get('anatomy').preview,'/project/previews/lane-12-science-poster.png');
});

test('the in-world anatomy inventory matches the 18-part poster brief and has a selectable model mesh for each part',()=>{
  assert.equal(boneFacts.length,18);
  assert.equal(new Set(boneFacts.map(([name])=>name)).size,18);
  for(const required of ['Cranium','Mandible','Clavicle','Scapula','Ribs','Sternum','Vertebral column','Humerus','Radius','Ulna','Pelvis','Carpals','Femur','Phalanges','Patella','Tibia','Fibula','Tarsals'])assert.ok(boneFacts.some(([name])=>name===required),`${required} is represented`);
  const {scene,studies}=createScene();
  assert.equal(studies.open('anatomy'),true);
  const selectable=[];scene.traverse(object=>{if(Number.isInteger(object.userData.bone))selectable.push(object.name);});
  assert.deepEqual([...selectable].sort(),boneFacts.map(([name])=>name).sort());
  studies.dispose();
});

function createScene(){

  const scene=new T.Scene();
  const host={clientWidth:1280,clientHeight:720,dataset:{}};
  const listeners=new Map();
  const canvas={
    addEventListener(type,handler){listeners.set(type,handler);},
    removeEventListener(type){listeners.delete(type);},
    getBoundingClientRect(){return {left:0,top:0,width:1280,height:720};},
  };
  let requested='';
  const studies=createLearningObjects(scene,host,canvas,{request:id=>{requested=id;},change(){},piece(){},answer(){return 'inactive';},activityAnswer(){}});
  return {scene,host,canvas,listeners,studies,get requested(){return requested;}};
}

test('Academic Tour can reveal all nine physical exhibits without enabling study-game mode',()=>{
  const {scene,studies}=createScene();
  const collection=scene.getObjectByName('Town learning collection');
  assert.ok(collection);
  assert.equal(studies.enabled,false,'game-mode challenges remain off');
  assert.equal(collection.children.filter(group=>group.visible).length,1,'only the story stand is visible in ordinary world mode');

  studies.setTourExhibits(true);
  assert.equal(studies.tourExhibitsVisible,true);
  assert.equal(studies.enabled,false,'Academic Tour visibility is separate from study-game mode');
  assert.equal(collection.children.filter(group=>group.visible).length,9,'all nine authored boards are visible at their town stops');
  for(const exhibit of exhibits.filter(item=>item.id!=='story')){
    const board=collection.children.find(group=>group.name===exhibit.name);let face;
    board?.traverse(object=>{if(object.userData.exhibit===exhibit.id)face=object;});
    assert.equal(face?.userData.displayAsset,exhibit.id,`${exhibit.id} board is bound to its mapped visual asset`);
  }
  studies.setTourExhibits(false);
  assert.equal(collection.children.filter(group=>group.visible).length,1,'leaving Academic Tour restores ordinary world visibility');
  studies.dispose();
});

test('a visible tour exhibit is ray-pickable and its physical study view restores the tour boards on close',()=>{
  const env=createScene();
  const {scene,listeners,studies}=env;
  studies.setTourExhibits(true);
  const collection=scene.getObjectByName('Town learning collection');
  const mathGroup=collection.children.find(group=>group.children.some(child=>child.userData.exhibit==='math'));
  assert.ok(mathGroup,'the mathematics exhibit is present in the Playroom');
  let mathFace;
  mathGroup.traverse(object=>{if(object.userData.exhibit==='math')mathFace=object;});
  assert.ok(mathFace);

  scene.updateMatrixWorld(true);
  const center=mathFace.getWorldPosition(new T.Vector3());
  const normal=new T.Vector3(0,0,1).applyQuaternion(mathFace.getWorldQuaternion(new T.Quaternion())).normalize();
  const camera=new T.PerspectiveCamera(50,1280/720,.1,80);
  camera.position.copy(center).addScaledVector(normal,3.8);
  camera.lookAt(center);
  camera.updateMatrixWorld(true);
  studies.update(camera,0);
  const point=center.clone().project(camera);
  const clientX=(point.x*.5+.5)*1280,clientY=(-point.y*.5+.5)*720;
  listeners.get('pointerdown')({clientX,clientY});
  listeners.get('pointerup')({clientX,clientY});
  assert.equal(env.requested,'math','the visible math board triggers the same exhibit request as its ray target');

  assert.equal(studies.open('math'),true);
  assert.equal(studies.state().id,'math');
  assert.equal(studies.state().displayAsset.id,'math','the inspected stop exposes its chart source and accessible preview metadata');
  assert.equal(studies.state().displayAsset.role,'route-graph');
  studies.setTourExhibits(false);
  studies.close();
  assert.equal(collection.children.filter(group=>group.visible).length,1,'closing after a mode change restores only ordinary world exhibits');
  studies.dispose();
});

test('Academic Tour routes physical exhibit clicks into the same study view without enabling game challenges',()=>{
  const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
  const runtime=readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
  const ui=readFileSync(new URL('../src/world-study-ui.ts',import.meta.url),'utf8');
  assert.match(runtime,/setTourExhibits\(value:boolean\)\{studies\.setTourExhibits\(value\)/,'World exposes the independent tour-exhibit visibility flag');
  assert.match(main,/function openStudy\(id:string\)\{[\s\S]*?if\(tourMode==='academic-tour'\)\{openLegacyStudy\(id,false\);return;\}/,'Academic Tour exhibit requests open the physical learning object without switching on study-game mode');
  assert.match(main,/else if\(world!\.studying\)\{studyUI\.sync\(\);studyUI\.nearby\(null,true\);\}/,'the physical study controls remain visible while the game mode is off');
  assert.match(ui,/Displayed artwork: \$\{s\.displayAsset\.label\}\. \$\{s\.displayAsset\.alt\}\./,'the selected visual asset gets an accessible live description');
});
