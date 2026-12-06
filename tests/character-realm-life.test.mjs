import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {sourceURL} from './helpers/source-loader.mjs';
const {addHead,addSkull,updateCharacterLife,releaseCharacterLife}=await import(await sourceURL(new URL('../src/world/anatomy.ts',import.meta.url).pathname));
const mat=new T.MeshStandardMaterial({color:'#ab795c'}),hair=new T.MeshStandardMaterial({color:'#353045'});
function realm(count){const scene=new T.Scene(),heads=[];for(let i=0;i<count;i++){const torso=new T.Group(),head=new T.Group();scene.add(torso);torso.add(head);heads.push(i%2?addSkull(head,mat):addHead(head,{skin:mat,hair},{variant:i}));}return {scene,heads};}
const poses=heads=>heads.map(h=>h.rotation.toArray());
test('idle sculpted heads update only in the active realm and skip hidden distance-proxy parts',()=>{const living=realm(10),dead=realm(10),before=poses(dead.heads);assert.equal(updateCharacterLife(1,true,living.scene),10);assert.deepEqual(poses(dead.heads),before);const livingPose=poses(living.heads);assert.equal(updateCharacterLife(2,true,dead.scene),10);assert.deepEqual(poses(living.heads),livingPose);assert.notDeepEqual(poses(dead.heads),before);dead.heads[0].parent.visible=false;const hidden=poses([dead.heads[0]]);assert.equal(updateCharacterLife(3,true,dead.scene),9);assert.deepEqual(poses([dead.heads[0]]),hidden);assert.equal(updateCharacterLife(4,false,dead.scene),0);assert.equal(releaseCharacterLife(living.scene),10);assert.equal(releaseCharacterLife(dead.scene),10);assert.equal(updateCharacterLife(5),0);});
test('releasing a realm unregisters nested heads before the retained scene tree is detached',()=>{const living=realm(2),dead=realm(3);assert.equal(releaseCharacterLife(dead.scene),3);assert.equal(releaseCharacterLife(dead.scene),0);assert.equal(updateCharacterLife(1,true,dead.scene),0);assert.equal(updateCharacterLife(1,true,living.scene),2);assert.equal(releaseCharacterLife(living.scene),2);});
test('head updates follow realm reparenting and respect ancestors above the active root',()=>{
 const living=realm(1),dead=realm(0),head=living.heads[0],torso=head.parent.parent;
 const stage=new T.Group();stage.add(dead.scene);
 try{
  assert.equal(updateCharacterLife(1,true,living.scene),1);
  const firstPose=poses([head]);
  dead.scene.add(torso);
  assert.equal(updateCharacterLife(2,true,living.scene),0);
  assert.deepEqual(poses([head]),firstPose);
  assert.equal(updateCharacterLife(2,true,dead.scene),1);
  const movedPose=poses([head]);
  assert.notDeepEqual(movedPose,firstPose);
  stage.visible=false;
  assert.equal(updateCharacterLife(3,true,dead.scene),0);
  assert.deepEqual(poses([head]),movedPose);
  stage.visible=true;
  assert.equal(updateCharacterLife(3,true,dead.scene),1);
  assert.notDeepEqual(poses([head]),movedPose);
 }finally{
  releaseCharacterLife(living.scene);releaseCharacterLife(dead.scene);
 }
});
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};T.TextureLoader.prototype.load=function(){return new T.Texture();};
test('actual Afterlife disposal releases every registered sculpted face over repeated construction',async()=>{const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname)),{createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));for(let i=0;i<3;i++){const scene=new T.Scene(),w=createWorldOfTheDead(scene,createPalette());w.setVisible(true);assert.ok(updateCharacterLife(1,true,scene)>10);w.dispose();assert.equal(updateCharacterLife(2),0,'disposed scene is not retained in the animation registry');}});
