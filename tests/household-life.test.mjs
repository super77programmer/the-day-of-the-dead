import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {buildEntranceHome}=await import(await sourceURL(new URL('../src/world/entrance-home.ts',import.meta.url).pathname));
const {buildUpperHome}=await import(await sourceURL(new URL('../src/world/upper-home.ts',import.meta.url).pathname));
const p=createPalette(),fixed=new T.Group(),down=new T.Group(),up=new T.Group();
const entrance=buildEntranceHome(fixed,p,down),upper=buildUpperHome(fixed,up,p);
fixed.updateMatrixWorld(true);down.updateMatrixWorld(true);up.updateMatrixWorld(true);
const actors=[];for(const group of [down,up])group.traverse(o=>{if(o.userData.householdRole)actors.push(o);});
test('the home has eight downstairs guests and distinct upstairs card and vanity activities',()=>{
 assert.equal(down.children.length,8);
 assert.equal(actors.filter(a=>a.userData.householdRole==='cards').length,2);
 assert.equal(actors.filter(a=>a.userData.householdRole==='makeup').length,1);
 assert.ok(actors.some(a=>a.name==='Woman chatting beside the vanity'));
 assert.ok(fixed.getObjectByName('Original sunset driving game on TV'));
});
test('new in-place household activities remain finite, anchored and separated while greeting',()=>{
 const starts=actors.map(a=>a.position.clone());
 for(let step=0;step<120;step++){
  const t=step/20;entrance.update(t,true,new T.Vector3(-19,1.75,-19));upper.update(t,true,new T.Vector3(-25,5.05,-10));
  down.updateMatrixWorld(true);up.updateMatrixWorld(true);
  actors.forEach((a,i)=>{assert.ok(a.position.distanceTo(starts[i])<1e-9);a.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));});
 }
 for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){
  if(actors[i].userData.floorHeight!==actors[j].userData.floorHeight)continue;
  const a=actors[i].position,b=actors[j].position;
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.7,`${actors[i].name} crowds ${actors[j].name}`);
 }
 let lights=0;actors.forEach(a=>a.traverse(o=>{if(o.isLight)lights++;}));assert.equal(lights,0);
});
test('the piano salon doorway has no decorative tile or trim crossing its lower opening',()=>{
 const meshes=[];fixed.traverse(o=>{if(o.isMesh)meshes.push(o);});
 const ray=new T.Raycaster();
 for(let x=-6.65;x<=-5.05;x+=.2)for(let y=.80;y<=1.15;y+=.05){
  ray.set(new T.Vector3(x,y,-17.15),new T.Vector3(0,0,1));ray.near=0;ray.far=.6;
  assert.equal(ray.intersectObjects(meshes,false).length,0,`drawn decoration crosses the opening at ${x},${y}`);
 }
});

test('new guests rest their soles on the authored floor without floating',()=>{
 for(const actor of actors){const shoe=actor.getObjectByName('Left shoe');assert.ok(shoe,actor.name);const b=new T.Box3().setFromObject(shoe);assert.ok(Math.abs(b.min.y-actor.userData.floorHeight)<.025,actor.name+' sole needs floor contact');}
});
