import {journeyPose} from '../src/world/journey.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {sourceURL} from './helpers/source-loader.mjs';
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createNeighborhood}=await import(await sourceURL(new URL('../src/world/neighborhood.ts',import.meta.url).pathname));
test('gate culling restores the same street view on repeated visits and preserves collision geometry',()=>{
 const scene=new T.Scene(),world=createNeighborhood(scene);
 const flags=()=>scene.children[0].children.map(node=>[node.id,node.visible]);
 const update=(progress,motion)=>{
  const pose=journeyPose(progress),camera=new T.PerspectiveCamera(pose.fov,1280/800,.08,110);
  camera.position.fromArray(pose.position);camera.lookAt(...pose.target);camera.updateMatrixWorld();
  const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const frustum=new T.Frustum().setFromProjectionMatrix(matrix);
  world.update(12,progress,motion,true,camera.position,{frustum,far:110});
 };
 assert.ok(world.colliders.filter(c=>c.name==='home door').every(c=>c.maxX< -3));
 for(const motion of [true,false]){
  update(.27,motion);const before=flags(),colliders=JSON.stringify(world.colliders);
  for(let i=0;i<3;i++){
   update(.09,motion);assert.ok(scene.children[0].children.some(child=>!child.visible));
   update(.27,motion);assert.deepEqual(flags(),before);assert.equal(JSON.stringify(world.colliders),colliders);
  }
 }
});

test('baked static zone transforms remain fixed while the dynamic world continues to animate',()=>{
 const scene=new T.Scene(),world=createNeighborhood(scene),root=scene.children[0];scene.updateMatrixWorld(true);
 const matrices=root.children.map(o=>o.matrixWorld.toArray());assert.ok(root.children.length>100);
 for(const o of root.children){assert.equal(o.matrixAutoUpdate,false);assert.equal(o.matrixWorldAutoUpdate,false);}
 for(const [t,p,camera] of [[1,0,[0,2.65,7.9]],[12,.27,[0,1.75,-9.5]],[30,.54,[-10.5,1.75,-13.8]]]){world.update(t,p,true,true,new T.Vector3(...camera));scene.updateMatrixWorld(true);assert.deepEqual(root.children.map(o=>o.matrixWorld.toArray()),matrices);}
});
