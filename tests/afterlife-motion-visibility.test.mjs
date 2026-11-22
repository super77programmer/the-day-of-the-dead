import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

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
 const {afterlifePlaces}=await import('../src/world/afterlife-places.mjs');
 const {operaLocalFloorAt}=await import('../src/world/opera-layout.mjs');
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
