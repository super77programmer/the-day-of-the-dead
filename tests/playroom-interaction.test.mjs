import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import * as T from 'three';
import {journeyPose} from '../src/world/journey.mjs';
import {sourceURL} from './helpers/source-loader.mjs';

// The Playroom is built without a renderer in geometry tests. Texture creation is
// stubbed, while Three.js meshes and Raycaster stay real.
const canvasContext=new Proxy({measureText:value=>({width:String(value).length*12}),createLinearGradient:()=>({addColorStop(){}})}, {
  get:(target,key)=>target[key]??(()=>{}),
  set:(target,key,value)=>(target[key]=value,true),
});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>canvasContext}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {buildUpperHome}=await import(await sourceURL(new URL('../src/world/upper-home.ts',import.meta.url).pathname));
const palette=createPalette(),staticRoot=new T.Group(),dynamicRoot=new T.Group();
buildUpperHome(staticRoot,dynamicRoot,palette);
staticRoot.updateMatrixWorld(true);dynamicRoot.updateMatrixWorld(true);

test('Playroom CD and PS5 ray targets survive static-world batching',async()=>{
  const [neighborhoodSource,runtimeSource]=await Promise.all([
    readFile(new URL('../src/world/neighborhood.ts',import.meta.url),'utf8'),
    readFile(new URL('../src/world/runtime.ts',import.meta.url),'utf8'),
  ]);
  assert.match(neighborhoodSource,/staticRoot\.clear\(\)/,'the regression check covers the static bake that removes source meshes');
  assert.match(runtimeSource,/pickPlayroomAction[\s\S]*?intersectObjects\(scene\.children,true\)/,'the live pointer picker raycasts the built scene');
  const actions=[];
  dynamicRoot.traverse(object=>{if(object.userData.playroomAction)actions.push(object);});
  assert.deepEqual(actions.map(object=>object.userData.playroomAction).sort(),['cd','ps5'],
    'interactive hit targets live on the dynamic root, not the static geometry that is batched away');
  assert.ok(actions.every(object=>object.visible===false),'hit targets do not add visible geometry or draw calls');

  const pose=journeyPose(.64),camera=new T.PerspectiveCamera(pose.fov,1366/768,.045,950);
  camera.position.fromArray(pose.position);camera.lookAt(...pose.target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  const raycaster=new T.Raycaster();raycaster.far=12;
  for(const target of actions){
    const center=target.getWorldPosition(new T.Vector3());
    const ndc=center.clone().project(camera);
    raycaster.setFromCamera(new T.Vector2(ndc.x,ndc.y),camera);
    const taggedHits=raycaster.intersectObject(dynamicRoot,true).flatMap(intersection=>{
      let ancestor=intersection.object;
      while(ancestor&&!ancestor.userData.playroomAction)ancestor=ancestor.parent;
      return ancestor?[{action:ancestor.userData.playroomAction,distance:intersection.distance}]:[];
    });
    const hit=taggedHits[0];
    assert.ok(hit,`${target.userData.playroomAction} remains ray-pickable from the Academic Tour arrival pose`);
    assert.equal(hit.action,target.userData.playroomAction,'the CD and PS5 targets do not steal each other’s center click');
    assert.ok(hit.distance<12,`${target.userData.playroomAction} remains within the runtime picker's range`);
  }
});

test('Academic Tour Playroom CD buttons retain the click route to the maths rally',async()=>{
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/\$\('#playroom-cd-chip'\)\.onclick=\(\)=>openCdModal\(\);/,
    'the visible Playroom CD chip opens the inspection dialog');
  assert.match(main,/if\(act==='cd'\)openCdModal\(\$\('#playroom-cd-chip'\)\);/,
    'a ray-picked 3D CD opens the same inspection dialog');
  assert.match(main,/id="cd-insert-ps5"/,'the inspection dialog provides the Insert CD action');
  assert.match(main,/openAcademicRallyModal\(\)/,'Academic Tour Insert CD continues to the maths rally');

  const chipHandler=main.match(/\$\('#playroom-cd-chip'\)\.onclick=(\(\)=>openCdModal\(\));/);
  const insertHandler=main.match(/cdMount\.querySelector<HTMLButtonElement>\('#cd-insert-ps5'\)!\.onclick=(\(\)=>\{cdModal\.close\(\);if\(tourMode==='academic-tour'\)\{openAcademicRallyModal\(\);\}else openPs5Game\(\);\});/);
  assert.ok(chipHandler&&insertHandler,'source handlers are available for the jsdom click-path check');

  const {window}=new JSDOM('<main id="experience"><button id="playroom-cd-chip" type="button">Inspect game disc</button></main><dialog id="cd-inspect-modal"><button id="cd-insert-ps5" type="button">Insert CD</button></dialog>',{url:'https://school.test'});
  try{
    const document=window.document,chip=document.querySelector('#playroom-cd-chip'),insert=document.querySelector('#cd-insert-ps5');
    let cdOpen=false,rallyOpen=false,ps5Open=false;
    chip.onclick=new Function('openCdModal',`return ${chipHandler[1]};`)(()=>{cdOpen=true;});
    chip.click();
    assert.equal(cdOpen,true,'a DOM click on the Playroom CD control opens inspection');
    insert.onclick=new Function('cdModal','tourMode','openAcademicRallyModal','openPs5Game',`return ${insertHandler[1]};`)({close(){cdOpen=false;}},'academic-tour',()=>{rallyOpen=true;},()=>{ps5Open=true;});
    insert.click();
    assert.equal(cdOpen,false,'inserting the CD closes its inspection dialog');
    assert.equal(rallyOpen,true,'inserting the CD in Academic Tour opens the maths rally');
    assert.equal(ps5Open,false,'Academic Tour does not divert to the separate PS5 game');
  }finally{window.close();}
});
