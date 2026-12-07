import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import {afterlifeStopFov,concertParadePose} from '../src/world/afterlife-concert.mjs';
import {operaLocalFloorAt,operaCourtWorld} from '../src/world/opera-layout.mjs';

test('Afterlife scenery follows the view even while motion is disabled', async()=>{
 const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},
  {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
 const world=createWorldOfTheDead(new T.Scene(),createPalette());world.setVisible(true);
 const giant=world.root.getObjectByName('Gran Alebrije Guardián');
 const waterfalls=world.root.getObjectByName('Afterlife marigold waterfalls');
 const visible={intersectsSphere:()=>true,intersectsObject:()=>true};
 const hidden={intersectsSphere:()=>false,intersectsObject:()=>true};
 const eye=new T.Vector3(58,83.75,-115.5);
 world.update(2,true,1,1,0,1,eye,1,hidden);
 assert.equal(giant.visible,false);assert.equal(waterfalls.visible,false);
 const frozen=giant.position.clone();
 world.update(8,false,1,1,0,1,eye,1,visible);
 assert.equal(giant.visible,true);assert.equal(waterfalls.visible,true);
 assert.deepEqual(giant.position.toArray(),frozen.toArray());
 world.update(9,false,1,1,0,1,eye,1,hidden);
 assert.equal(giant.visible,false);assert.equal(waterfalls.visible,false);
 let firework;
 for(let time=0;time<20&&!firework;time+=.2){
  world.update(time,true,1,1,0,1,eye,1,visible);
  firework=world.root.getObjectByName('Afterlife firework 1').visible
   ?world.root.getObjectByName('Afterlife firework 1'):undefined;
 }
 assert.ok(firework,'a firework should become visible during its cycle');
 const opacity=firework.material.opacity;
 world.update(21,false,1,1,0,1,eye,1,hidden);assert.equal(firework.visible,false);
 world.update(22,false,1,1,0,1,eye,1,visible);
 assert.equal(firework.visible,true);assert.equal(firework.material.opacity,opacity);
 world.dispose();
});

test('Sky Crown shows the actual guardian from a walkable balcony on desktop and portrait',async()=>{
 const {skyCrownFov}=await import('../src/world/afterlife-concert.mjs');
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
 const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());world.setVisible(true);
 const place=afterlifePlaces.find(place=>place.id==='sky-crown');
 assert.equal(operaLocalFloorAt(place.position[0],place.position[2],40.5),40.5);
 const eye=new T.Vector3(...place.position);
 world.update(0,false,1,1,0,1,eye);
 scene.updateMatrixWorld(true);
 const guardian=world.guardianPosition();
 assert.ok(guardian);
 assert.deepEqual(guardian.toArray(),world.root.getObjectByName('Gran Alebrije Guardián').position.toArray());
 const first=guardian.clone();
 for(const aspect of [1280/800,390/844]){
  const camera=new T.PerspectiveCamera(skyCrownFov,aspect,.1,950);
  camera.position.copy(eye);camera.lookAt(...place.look);camera.updateMatrixWorld(true);
  const screen=first.clone().project(camera);
  assert.ok(Math.abs(screen.x)<.8&&Math.abs(screen.y)<.8&&screen.z<1,`guardian outside primary view: ${screen.toArray()}`);
 }
 const ray=new T.Raycaster(eye,first.clone().sub(eye).normalize(),0,eye.distanceTo(first)-6);
 const stage=world.root.getObjectByName('Opera Sky Crown Belvedere');
 assert.ok(stage);
 assert.equal(ray.intersectObject(stage,true).length,0);
 world.update(1,true,1,1,0,1,eye);
 assert.ok(world.guardianPosition().distanceTo(first)>1);
 world.setVisible(false);assert.equal(world.guardianPosition(),undefined);
 world.dispose();
});


test('Afterlife viewpoints frame the complete float, visible cascades and stage sightline',async()=>{
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
 const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());world.setVisible(true);
 scene.updateMatrixWorld(true);
 const court=afterlifePlaces.find(place=>place.id==='court');
 const float=world.root.getObjectByName('Afterlife marigold parade float');
 const plaza=float.parent;
 float.position.set(0,0,0);float.rotation.set(0,0,0);
 const box=new T.Box3().setFromObject(float).translate(plaza.getWorldPosition(new T.Vector3()).negate());
 const [x0,x1,z0,z1]=operaCourtWorld;
 assert.ok(court.position[0]>x0+.5&&court.position[0]<x1-.5&&court.position[2]>z0+.5&&court.position[2]<z1-.5);
 const corners=[];
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new T.Vector3(x,y,z));
 const axis=new T.Vector3(0,1,0),point=new T.Vector3(),base=new T.Vector3();
 const fall=afterlifePlaces.find(place=>place.id==='waterfalls');
 const ribbons=world.root.getObjectByName('Mirador cascade ribbons');
 assert.ok(ribbons?.isMesh&&ribbons.parent.visible,'there is visible cascade geometry');
 const cascadeBounds=new T.Box3().setFromObject(ribbons);
 const cascadeCenter=cascadeBounds.getCenter(new T.Vector3());
 const cascadeEndpoints=[cascadeCenter.clone(),cascadeCenter.clone()];
 cascadeEndpoints[0].setX(cascadeBounds.min.x).setY(cascadeBounds.max.y);
 cascadeEndpoints[1].setX(cascadeBounds.max.x).setY(cascadeBounds.min.y);
 const gallery=afterlifePlaces.find(place=>place.id==='upper-galleries');
 assert.equal(operaLocalFloorAt(gallery.position[0],gallery.position[2],37.8),37.8);
 for(const [width,height] of [[1280,800],[640,480],[390,844]]){
  const camera=new T.PerspectiveCamera(afterlifeStopFov(court.id,width,height),width/height,.08,950);
  const lookFrom=place=>{camera.position.fromArray(place.position);camera.lookAt(...place.look);camera.updateMatrixWorld(true);};
  lookFrom(court);
  for(let phase=0;phase<256;phase++){
   const pose=concertParadePose(phase/256*2*Math.PI/.24,0,7);
   base.set(58+pose.x,82.06,pose.z-126);
   for(const corner of corners){
    point.copy(corner).applyAxisAngle(axis,pose.rotation).add(base).project(camera);
    assert.ok(Math.abs(point.x)<.96&&Math.abs(point.y)<.96&&point.z>0&&point.z<1,`float clips at ${width}×${height}, phase ${phase}: ${point.toArray()}`);
   }
  }
  camera.fov=afterlifeStopFov(fall.id,width,height);camera.updateProjectionMatrix();lookFrom(fall);
  for(const endpoint of cascadeEndpoints){
   point.copy(endpoint).project(camera);
   assert.ok(Math.abs(point.x)<.90&&Math.abs(point.y)<.98,`cascade clips at ${width}×${height}: ${point.toArray()}`);
  }
 }
 const opaqueMeshes=[];
 scene.traverseVisible(object=>{
  if(object.isMesh&&!object.isInstancedMesh&&!Array.isArray(object.material)&&!object.material.transparent)opaqueMeshes.push(object);
 });
 const sightline=(place,end)=>{
  const eye=new T.Vector3(...place.position),delta=new T.Vector3(...end).sub(eye);
  const ray=new T.Raycaster(eye,delta.clone().normalize(),0,delta.length()-.12);
  return ray.intersectObjects(opaqueMeshes,false)[0];
 };
 for(const target of [[53,87.2,-233],[58,87.2,-234],[65,87.2,-233]]){
  const obstruction=sightline(gallery,target);
  assert.equal(obstruction,undefined,`stage blocked by ${obstruction?.object.name||obstruction?.object.parent?.name}`);
 }
 const cascade=sightline(fall,cascadeCenter.toArray());
 assert.equal(cascade,undefined,`waterfall blocked by ${cascade?.object.name||cascade?.object.parent?.name}`);
 const cascadeRay=new T.Raycaster(new T.Vector3(...fall.position),cascadeCenter.clone().sub(new T.Vector3(...fall.position)).normalize());
 assert.ok(cascadeRay.intersectObject(ribbons).length,'the camera can see an actual cascade ribbon');
 world.dispose();
});

test('the Sky Crown finale stands outside and frames the opera, lit dome and lantern apron',async()=>{
 const {afterlifeSpiritCameraPose,afterlifeSpiritPose,afterlifeSpiritStops}=await import('../src/world/afterlife-layout.mjs');
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
 const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());world.setVisible(true);
 const shot=afterlifeSpiritCameraPose(1);
 const look=new T.Vector3(...shot.target), eye=new T.Vector3(...shot.position);
 assert.notDeepEqual(shot.position,afterlifeSpiritPose(1).position);
 assert.deepEqual(afterlifeSpiritCameraPose(.98),afterlifeSpiritPose(.98));
 assert.ok(afterlifeSpiritStops.at(-1).dwellMs>=6000);
 assert.ok(eye.distanceTo(look)>175&&Math.abs(eye.y-look.y)<15);
 world.update(0,false,1,1,0,1,eye);
 const isolated=['Metropolis waterfall ledges and ribbons','Metropolis elevated transit decks','Metropolis elevated transit piers',
  'Mirador cascade marigold gondola',...Array.from({length:4},(_,i)=>'Metropolis marigold sky-trolley '+(i+1))];
 for(const name of isolated)assert.equal(world.root.getObjectByName(name)?.visible,false,name);
 assert.equal(world.root.getObjectByName('Metropolis grounded skyline').visible,true);
 scene.updateMatrixWorld(true);
 const dome=world.root.getObjectByName('Opera exterior dome · lantern uplight');
 assert.ok(dome?.isMesh&&dome.material.vertexColors);
 const paint=dome.geometry.getAttribute('color');
 assert.ok(paint.getX(0)<Math.max(...paint.array),'the outside has a graded highlight, not a solid fill');
 const silhouette=[
  [17.75,82,-162],[98.25,82,-162],[17.75,122.5,-162],[98.25,122.5,-162],
  [17.75,82,-268.25],[98.25,82,-268.25],[17.75,122.5,-268.25],[98.25,122.5,-268.25],
  [58,136,-204],[20.1,84.7,-118.24],[95,85,-117],[58,82,-110],
 ];
 for(const [w,h] of [[1440,900],[390,844]]){
  const camera=new T.PerspectiveCamera(afterlifeSpiritCameraPose(1,w/h).fov,w/h,.08,950);
  camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld(true);
  for(const point of silhouette){
   const p=new T.Vector3(...point).project(camera);
   assert.ok(Math.abs(p.x)<.92&&Math.abs(p.y)<.92&&p.z<1,`skyline clips at ${w}x${h}: ${point} → ${p.toArray()}`);
  }
 }
 const domeTarget=new T.Vector3(58,131,-189);
 const sightline=new T.Raycaster(eye,domeTarget.clone().sub(eye).normalize(),.08,225);
 const worldMeshes=[];
 scene.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&!o.material.transparent)worldMeshes.push(o);});
 const first=sightline.intersectObjects(worldMeshes,false)[0];
 assert.equal(first?.object,dome,`dome blocked by ${first?.object?.name||first?.object?.parent?.name}`);
 world.update(0,false,1,1,0,1,new T.Vector3(58,136,-164));
 for(const name of isolated)assert.equal(world.root.getObjectByName(name)?.visible,true,name);
 world.dispose();
});
