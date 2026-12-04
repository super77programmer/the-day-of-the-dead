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
const {createNeighborhood}=await import(await sourceURL(new URL('../src/world/neighborhood.ts',import.meta.url).pathname));
const scene=new T.Scene();
createNeighborhood(scene);
scene.updateMatrixWorld(true);
const [staticRoot,dynamicRoot]=scene.children;

test('Playroom CD and PS5 ray targets survive static-world batching',async()=>{
  const runtimeSource=await readFile(new URL('../src/world/runtime.ts',import.meta.url),'utf8');
  assert.ok(staticRoot.children.length>0,'the actual neighborhood contains its baked static-world batches');
  assert.match(runtimeSource,/pickPlayroomAction[\s\S]*?intersectObjects\(scene\.children,true\)/,'the live pointer picker raycasts the built scene');
  const staticActions=[];
  staticRoot.traverse(object=>{if(object.userData.playroomAction)staticActions.push(object);});
  assert.deepEqual(staticActions,[],'the static bake does not retain the source meshes action tags');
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
    const taggedHits=raycaster.intersectObjects(scene.children,true).flatMap(intersection=>{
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

test('Academic Tour Playroom CD buttons start DDE 6 and preserve the regular PS5 path elsewhere',async()=>{
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/\$\('#playroom-cd-chip'\)\.onclick=\(\)=>openCdModal\(\);/,
    'the visible Playroom CD chip opens the inspection dialog');
  assert.match(main,/if\(act==='cd'\)openCdModal\(\$\('#playroom-cd-chip'\)\);/,
    'a ray-picked 3D CD opens the same inspection dialog');
  assert.match(main,/id="cd-insert-ps5"/,'the inspection dialog provides the Insert CD action');
  assert.match(main,/Insert CD &amp; open DDE 6/,'the insert action names the intended game');
  assert.match(main,/void openPs5Game\(opener,true,/,'the Academic Tour launches DDE 6 Teacher Mode with its completion gate');
  assert.match(main,/closed:\(\)=>\{[\s\S]*?if\(!completed\)[\s\S]*?advanceAcademicTour\(\);/,'only a completed drive advances the Academic Tour');

  const chipHandler=main.match(/\$\('#playroom-cd-chip'\)\.onclick=(\(\)=>openCdModal\(\));/);
  const insertHandler=main.match(/cdMount\.querySelector<HTMLButtonElement>\('#cd-insert-ps5'\)!\.onclick=(\(\)=>\{cdModal\.close\(\);if\(tourMode==='academic-tour'\)\{openAcademicTourDde6\(\$\('#playroom-cd-chip'\)\);\}else openPs5Game\(\);\});/);
  assert.ok(chipHandler&&insertHandler,'source handlers are available for the jsdom click-path check');

  const {window}=new JSDOM('<main id="experience"><button id="playroom-cd-chip" type="button">Inspect game disc</button></main><dialog id="cd-inspect-modal"><button id="cd-insert-ps5" type="button">Insert CD</button></dialog>',{url:'https://school.test'});
  try{
    const document=window.document,chip=document.querySelector('#playroom-cd-chip'),insert=document.querySelector('#cd-insert-ps5');
    let cdOpen=false,dde6Open=false,ps5Open=false;
    chip.onclick=new Function('openCdModal',`return ${chipHandler[1]};`)(()=>{cdOpen=true;});
    chip.click();
    assert.equal(cdOpen,true,'a DOM click on the Playroom CD control opens inspection');
    const close={close(){cdOpen=false;}};
    insert.onclick=new Function('cdModal','tourMode','openAcademicTourDde6','$','openPs5Game',`return ${insertHandler[1]};`)(close,'academic-tour',()=>{dde6Open=true;},()=>chip,()=>{ps5Open=true;});
    insert.click();
    assert.equal(cdOpen,false,'inserting the CD closes its inspection dialog');
    assert.equal(dde6Open,true,'inserting the CD in Academic Tour opens DDE 6 Teacher Mode');
    assert.equal(ps5Open,false,'Academic Tour does not divert to the generic PS5 race');
  }finally{window.close();}
});
