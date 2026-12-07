import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as T from 'three';
import {journeyPose} from '../src/world/journey.mjs';
import {townGate} from '../src/world/town-gate.mjs';

const source=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
const declaration=name=>{const start=source.indexOf('function '+name+'(');return source.slice(start,source.indexOf('\n}',start)+2);};
const keys=['cancelTownEntry','beginTownEntry','reachTownGate','openTownGate','activateTownEntry','advanceTownEntry','finishTownEntry','hideTownTitle','showTownTitle'];
const code=ts.transpileModule(keys.map(declaration).join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
function harness(motion){
  let position=0,finished=0,now=0;
  const elements=new Map();
  const context=vm.createContext({
   $:id=>{if(!elements.has(id)){const classes=new Set();elements.set(id,{hidden:false,focus(){},classList:{contains:n=>classes.has(n),add:n=>classes.add(n),remove:n=>classes.delete(n)},addEventListener(event,run){this[event]=run;},removeEventListener(event){delete this[event];}});}return elements.get(id);},
   world:{exploringUnderworld:false,setMode(){},setPaused(){},setProgress:p=>position=p},
   inputObserver:{disable(){}},visitControls:{close(){}},ending:false,exploring:false,detachMusicTour(){},pauseTour(){},stopTravel(){},
   townEntry:undefined,lanternRaceBusy:false,experience:{dataset:{}},ambient:motion,reduced:{matches:!motion},townGate,
   performance:{now:()=>now},progress:0,placeAt:p=>position=p,finish:()=>finished++,
  });
  vm.runInContext(code+'\nbeginTownEntry(finish);',context);
  return {get position(){return position;},get finished(){return finished;},get phase(){return context.experience.dataset.townEntry;},elements,
    run:code=>vm.runInContext(code,context),tick(ms){now+=ms;vm.runInContext('advanceTownEntry(50)',context);}};
}
test('normal and reduced motion gate visits hold for one explicit activation and complete once',()=>{
 for(const motion of [true,false]){
  const visit=harness(motion);
  for(let i=0;i<100;i++)visit.tick(50);
  assert.equal(visit.position,townGate.approach);
  assert.equal(visit.phase,'gate');
  assert.equal(visit.finished,0);
  visit.run('openTownGate();openTownGate()');
  for(let i=0;i<100;i++)visit.tick(50);
  assert.equal(visit.position,townGate.exit);
  assert.equal(visit.finished,1);
  assert.equal(visit.elements.get('#town-gate').hidden,true);
  const title=visit.elements.get('#town-title-card');
  assert.equal(title.classList.contains('is-visible'),true);
  title.animationend();
  assert.equal(title.classList.contains('is-visible'),false);
 }
});

test('the visible entrance shortcut works immediately during approach and crossing',()=>{
 for(const phase of ['approach','cross']){
  const visit=harness(true);
  if(phase==='cross'){for(let i=0;i<51;i++)visit.tick(50);visit.run('openTownGate()');}
  assert.equal(visit.phase,phase);
  assert.equal(visit.elements.get('#town-gate-open').hidden,false);
  assert.match(visit.elements.get('#town-gate-open').textContent,/now/);
  visit.run('activateTownEntry();activateTownEntry()');
  assert.equal(visit.position,townGate.exit);assert.equal(visit.finished,1);
 }
});

test('one FPS approaches the explicit gate in five active seconds; paused time does not count',()=>{
 const visit=harness(true);
 visit.tick(1000);visit.tick(1000);
 visit.run('townEntry.lastTick=undefined');visit.tick(60_000);
 assert.equal(visit.phase,'approach');
 for(let i=0;i<3;i++)visit.tick(1000);
 assert.equal(visit.phase,'gate');
 assert.equal(visit.finished,0);
 visit.run('activateTownEntry()');
 assert.equal(visit.position,townGate.exit);
 assert.equal(visit.finished,1);
 const cross=harness(true);
 for(let i=0;i<51;i++)cross.tick(50);
 cross.run('openTownGate()');
 for(let i=0;i<5;i++)cross.tick(1000);
 assert.equal(cross.position,townGate.exit);assert.equal(cross.finished,1);
});

test('the calavera at the gate fits above the visitor on desktop and portrait',()=>{
 const {position,target,fov}=journeyPose(townGate.approach);
 for(const aspect of [390/844,640/480,1280/800]){
  const view=new T.PerspectiveCamera(fov+(aspect<.8?7:0),aspect,.08,110);
  view.position.fromArray(position);if(aspect<.8)view.position.z+=(.8-aspect)*5;
  view.lookAt(...target);view.updateMatrixWorld(true);
  for(const dy of [-.53,.65]){
   const mark=new T.Vector3(...townGate.crest);mark.y+=dy;mark.project(view);
   assert.ok(Math.abs(mark.x)<.92&&Math.abs(mark.y)<.95&&mark.z<1,mark.toArray().join(','));
  }
 }
});

test('the built crest is selectable through its holes and the arch is clear at eye level',async()=>{
 const {sourceURL}=await import('./helpers/source-loader.mjs');
 const context=new Proxy({measureText:text=>({width:text.length*12})},{get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context})};
 const load=async name=>import(await sourceURL(new URL('../src/world/'+name+'.ts',import.meta.url).pathname));
 const [{buildTownGateway},{createPalette}]=await Promise.all([load('town-gateway'),load('materials')]);
 const stone=new T.Group(),decor=new T.Group();
 const crest=buildTownGateway(stone,decor,createPalette());
 stone.updateMatrixWorld();decor.updateMatrixWorld();
 const eye=new T.Vector3(...journeyPose(townGate.approach).position);
 for(const x of [-.28,0,.28]){
  const through=new T.Raycaster(eye.clone().setX(x),new T.Vector3(0,0,-1),0,9);
  assert.equal(through.intersectObject(stone,true).length,0);
 }
 const centre=new T.Vector3(...townGate.crest).sub(eye).normalize();
 const hit=new T.Box3().setFromObject(crest).expandByScalar(.075);
 assert.ok(new T.Ray(eye,centre).intersectsBox(hit));
 const rim=new T.Vector3(townGate.crest[0],townGate.crest[1]+.2,townGate.crest[2]).sub(eye).normalize();
 assert.equal(new T.Raycaster(eye,rim,0,8).intersectObjects([stone,decor],true)[0].object.parent,crest);
 assert.ok(readFileSync(new URL('../src/world/runtime.ts',import.meta.url),'utf8').includes('ray.ray.intersectsBox(gateHitBounds)'));
 delete globalThis.document;
});

test('hoisting a nested prop batch preserves its rendered world position',async()=>{
 const {mountStaticBatch}=await import('../src/world/instance-placement.mjs');
 const scene=new T.Scene(),root=new T.Group(),room=new T.Group();
 scene.add(root);root.position.set(2,0,-3);root.add(room);
 room.position.set(-9,.3,-14);room.rotation.y=Math.PI*.5;
 const props=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),1);
 room.add(props);props.position.set(.5,1.2,.2);
 const local=new T.Matrix4().makeTranslation(.25,0,0);props.setMatrixAt(0,local);
 scene.updateMatrixWorld(true);
 const original=props.matrixWorld.clone(),placement=root.matrixWorld.clone().invert().multiply(original);
 room.removeFromParent();
 mountStaticBatch(root,props,placement);scene.updateMatrixWorld(true);
 const distance=new T.Vector3().setFromMatrixPosition(original.clone().multiply(local)).distanceTo(
  new T.Vector3().setFromMatrixPosition(props.matrixWorld.clone().multiply(local)));
 assert.ok(distance<1e-7,'room props must never snap toward the entrance when batched');
 assert.match(readFileSync(new URL('../src/world/neighborhood.ts',import.meta.url),'utf8'),/mountStaticBatch\(staticRoot,o,attachedInstances\.get\(o\)\)/);
});

test('the gate title cannot linger into a race or start while the race owns the screen',()=>{
 const visit=harness(false);
 visit.run('finishTownEntry()');
 const title=visit.elements.get('#town-title-card');
 assert.equal(title.classList.contains('is-visible'),true);
 visit.run('hideTownTitle();lanternRaceBusy=true;showTownTitle()');
 assert.equal(title.classList.contains('is-visible'),false);
 assert.equal(title.animationend,undefined);
 assert.match(source,/hideTownTitle\(\);\s*lanternRaceOwnsPause=true;cdModal.close\(\)/);
});
