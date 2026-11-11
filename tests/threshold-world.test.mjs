import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {sourceURL} from './helpers/source-loader.mjs';
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createNeighborhood}=await import(await sourceURL(new URL('../src/world/neighborhood.ts',import.meta.url).pathname));
test('opening deferral restores every object on repeated street visits and preserves collision geometry',()=>{
 const scene=new T.Scene(),world=createNeighborhood(scene),camera=new T.Vector3(0,1.75,-9.5),flags=()=>{const a=[];scene.traverse(o=>{if(o.isMesh)a.push([o.id,o.visible]);});return a;};
 world.update(12,.27,true,true,camera);const before=flags(),colliders=JSON.stringify(world.colliders);
 for(let i=0;i<3;i++){world.update(12,0,true,true,new T.Vector3(0,2.65,7.9));assert.ok(flags().filter(x=>!x[1]).length>before.filter(x=>!x[1]).length+450);world.update(12,.27,true,true,camera);assert.deepEqual(flags(),before);assert.equal(JSON.stringify(world.colliders),colliders);}
 world.update(12,0,false,true,new T.Vector3(0,2.65,7.9));world.update(12,.27,false,true,camera);assert.deepEqual(flags(),before);
});

test('baked static zone transforms remain fixed while the dynamic world continues to animate',()=>{
 const scene=new T.Scene(),world=createNeighborhood(scene),root=scene.children[0];scene.updateMatrixWorld(true);
 const matrices=root.children.map(o=>o.matrixWorld.toArray());assert.ok(root.children.length>100);
 for(const o of root.children){assert.equal(o.matrixAutoUpdate,false);assert.equal(o.matrixWorldAutoUpdate,false);}
 for(const [t,p,camera] of [[1,0,[0,2.65,7.9]],[12,.27,[0,1.75,-9.5]],[30,.54,[-10.5,1.75,-13.8]]]){world.update(t,p,true,true,new T.Vector3(...camera));scene.updateMatrixWorld(true);assert.deepEqual(root.children.map(o=>o.matrixWorld.toArray()),matrices);}
});
