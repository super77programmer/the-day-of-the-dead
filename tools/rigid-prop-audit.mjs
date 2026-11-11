#!/usr/bin/env node
// Compare material/vertex moments across rigid-prop batching, at animated poses.
import path from 'node:path';
import * as T from 'three';
import {sourceURL} from '../tests/helpers/source-loader.mjs';
if(!process.argv[2])throw new Error('Usage: node tools/rigid-prop-audit.mjs <baseline-checkout> [review-checkout]');
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};T.TextureLoader.prototype.load=function(){return new T.Texture();};
const wanted=new Set(['Plaza folklorico dancer','Living town parade marcher','Family toast cup','Brass mariachi trumpet','Courtyard festive accordion','Patio wooden guitarrón','Elder keepsake family portrait','Held wooden acoustic guitar','Held violin','Violin bow held at the frog','Plate of bread being passed','Marigold being arranged']);
const snapshots=[];
for(const root of [path.resolve(process.argv[2]),path.resolve(process.argv[3]||'.')]){
 const {createNeighborhood}=await import(await sourceURL(root+'/src/world/neighborhood.ts'));
 const scene=new T.Scene(),world=createNeighborhood(scene),frames=[];
 for(const t of [0,12,45]){
  world.update(t,.9,true,true,new T.Vector3(-12,1.75,-28),undefined,t);scene.updateMatrixWorld(true);
  const groups=new Map(),v=new T.Vector3();
  scene.traverse(group=>{if(!wanted.has(group.name))return;group.traverse(o=>{if(!o.isMesh)return;
   const mat=o.material,key=group.name+'|'+mat.type+'|'+mat.color?.getHexString()+'|'+mat.opacity;
   const value=groups.get(key)||{n:0,sum:[0,0,0],squares:[0,0,0]};
   const pos=o.geometry.attributes.position,index=o.geometry.index;
   for(let i=0;i<(index?.count??pos.count);i++){v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(o.matrixWorld);value.n++;for(let axis=0;axis<3;axis++){const x=v.getComponent(axis);value.sum[axis]+=x;value.squares[axis]+=x*x;}}
   groups.set(key,value);
  });});frames.push(groups);
 }
 snapshots.push(frames);
}
let maximumRelativeError=0;
for(let f=0;f<3;f++){
 const [a,b]=snapshots.map(s=>s[f]);if(a.size!==b.size)throw Error('Material/group count changed');
 for(const [key,old]of a){const current=b.get(key);if(!current||old.n!==current.n)throw Error('Triangle vertices changed: '+key);
 for(const field of ['sum','squares'])for(let j=0;j<3;j++){const err=Math.abs(old[field][j]-current[field][j])/Math.max(1,Math.abs(old[field][j]));maximumRelativeError=Math.max(err,maximumRelativeError);if(err>1e-6)throw Error('Transformed vertices changed: '+key+' '+err);}}
}
console.log(JSON.stringify({frames:[0,12,45],groupsPerFrame:snapshots[0][0].size,maximumRelativeError,result:'Rigid-prop triangle vertices retain material, world-space moments and animated transforms'},null,2));
