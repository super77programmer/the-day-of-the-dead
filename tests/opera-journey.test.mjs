import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';
import {escortFollowPose,operaSeatReveal,operaSeatRevealDuration} from '../src/world/afterlife-layout.mjs';
import {concertPosition} from '../src/world/afterlife-concert.mjs';
import {afterlifeFlightPose} from '../src/world/afterlife-flight.mjs';
import {afterlifeWalkable,afterlifeRegion} from './helpers/afterlife-walkable.mjs';
import {createAfterlifeJourney} from '../src/afterlife-journey.mjs';

const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=()=>new T.Texture();
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
const world=createWorldOfTheDead(new T.Scene(),createPalette());world.setVisible(true);

test('the named recipient receives the lantern and sits beside the visitor in the opera house',()=>{
 const model=createAfterlifeJourney(null);model.beginLantern('Elena');
 const welcome=model.activity('terrace');assert.ok(welcome.prompt.includes('Elena'));
 assert.equal(model.act('terrace','give:Elena').done,true);
 world.setLanternName('Elena');world.setActivities(model.activities);world.setEscortProgress(1);
 world.update(0,false,1,1,0,1,new T.Vector3(...concertPosition),1);
 const companion=world.root.getObjectByName('Remembered loved one receiving the lantern');
 assert.equal(companion.userData.dedication,'Elena');assert.equal(companion.userData.seated,true);
 assert.ok(companion.getObjectByName('Carried remembered lantern').visible);
 const position=world.recipientWorldPosition();assert.ok(Math.abs(position[0]-56.2)<1e-8&&Math.abs(position[2]+188.0)<1e-8);
 assert.ok(new T.Vector3(...position).distanceTo(new T.Vector3(...concertPosition))<2.4,'the companion must sit beside the viewer');
 world.setEscortProgress(0);world.update(0,false,1,1,0,1,new T.Vector3(58,83.75,-99.6),0);
 assert.equal(companion.userData.seated,false,'replaying reception restores the standing character');
});

test('the companion and visitor enter through the actual doorway before approaching their seats',()=>{
 // The walk used to be a straight line down x=58, so "stays in the central aisle" held for the whole
 // route. It is now a procession through the arch and the cross street, so it deliberately leaves the
 // aisle and the opera's x-range for most of its length; what must still hold is that she is on ground
 // the runtime accepts, that she enters the opera through the doorway in its north wall rather than
 // through a wall, and that from the doorway to the seat she uses the central aisle.
 let entered=null;
 for(let i=0;i<=2000;i++){
  const p=i/2000,person=underworldRecipientWalk(p),view=escortFollowPose(p);
  assert.ok(afterlifeWalkable(person.x,person.z),'recipient crosses a wall or unsupported floor at '+p);
  const region=afterlifeRegion(view.position[0],view.position[2]);
  assert.ok(!/interior|furniture/.test(region),
   `visitor is carried inside ${region} at (${view.position[0].toFixed(2)},${view.position[2].toFixed(2)}) p=${p}`);
  // Crossing the opera's north wall plane (local z 11.5 -> world z -114.5) counts as entering, and it
  // must happen inside the 4.4 m doorway, whose jambs leave x 55.8..60.2 open.
  if(entered===null&&person.z<-114.5){
   entered=p;
   assert.ok(person.x>55.8&&person.x<60.2,`she enters the opera at x ${person.x.toFixed(2)}, not through the doorway`);
  }
  if(entered!==null)assert.ok(person.x>=56.2-1e-9&&person.x<=59.8+1e-9,
   `after entering she leaves the central aisle at x ${person.x.toFixed(3)}, p=${p}`);
 }
 assert.ok(entered!==null&&entered>0.8,'she must reach the opera at the end of the procession, not early');
 const end=underworldRecipientWalk(1);
 assert.ok(Math.abs(end.x-56.2)<1e-9&&Math.abs(end.z+119.4)<1e-9,'she must end in the reserved seat');
 assert.deepEqual(escortFollowPose(1).position,concertPosition);
});

test('singers, dancers and pianist perform on the indoor stage, and the flight clears its roof',()=>{
 world.update(8,true,1,1,0,1,new T.Vector3(...concertPosition),1);world.root.updateMatrixWorld(true);
 const dancers=[];world.root.traverse(o=>{if(o.name==='Afterlife plaza dancer')dancers.push(o);});
 assert.equal(dancers.length,4);assert.ok(world.root.getObjectByName('Afterlife opera singer'));
 const pianist=world.root.getObjectByName('Opera pianist');assert.ok(pianist);
 for(const actor of [...dancers,pianist]){
  const p=actor.getWorldPosition(new T.Vector3());
  assert.ok(p.x>48&&p.x<68&&p.y>=84.0&&p.z>=-240&&p.z<=-230,actor.name+' left the supported stage');
 }
 for(let time=0;time<=70;time+=.1){const [x,y,z]=afterlifeFlightPose(time).position;if(x>=18&&x<=98&&z>=-268&&z<=-162)assert.ok(y>136.0,'flight clips the 10x opera-house dome');}
});

test('the seated reveal holds the companion in frame on desktop and portrait before returning to the stage',()=>{
 world.setEscortProgress(1);
 world.update(0,false,1,1,0,1,new T.Vector3(...concertPosition),1);
 world.root.updateMatrixWorld(true);
 const reveal=operaSeatReveal(2);
 const companion=world.root.getObjectByName('Remembered loved one receiving the lantern');
 const lantern=companion.getObjectByName('Carried remembered lantern').getWorldPosition(new T.Vector3());
 for(const aspect of [16/9,390/844]){
  const camera=new T.PerspectiveCamera(reveal.fov,aspect,.08,950);
  camera.position.fromArray(concertPosition);camera.lookAt(...reveal.look);camera.updateMatrixWorld();
  const projection=lantern.clone().project(camera);
  assert.ok(Math.abs(projection.x)<.85&&Math.abs(projection.y)<.85&&projection.z<1);
  const ray=new T.Raycaster(camera.position,lantern.clone().sub(camera.position).normalize(),.08,lantern.distanceTo(camera.position)+.2);
  const meshes=[];world.root.traverseVisible(mesh=>{if(mesh.isMesh&&mesh.material.visible&&!mesh.material.transparent)meshes.push(mesh);});
  const hit=ray.intersectObjects(meshes,false)[0];
  let parent=hit?.object;
  while(parent&&parent!==companion)parent=parent.parent;
  assert.equal(parent?.name,companion.name,'the visible lantern should be in front of other geometry');
 }
 const performance=operaSeatReveal(operaSeatRevealDuration);
 assert.equal(performance.look[0],concertPosition[0]);
 assert.ok(performance.look[2]<concertPosition[2]&&performance.fov<reveal.fov);
});
