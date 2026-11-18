import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {operaParterreFloorAt} from '../src/world/opera-layout.mjs';
import {afterlifeWalkable,afterlifeRegion} from './helpers/afterlife-walkable.mjs';

const context=new Proxy(
 {createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)},
);
if(!globalThis.document){
 globalThis.document={
  createElement:()=>({width:512,height:512,getContext:()=>context}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}}),
 };
 T.TextureLoader.prototype.load=function(){return new T.Texture();};
}

const FLOOR=82.0;
const CELL=0.5;
const FLAT=0.7;

test('every walkable step in the World of the Dead has floor drawn beneath it',async()=>{
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
 const scene=new T.Scene();
 createWorldOfTheDead(scene,createPalette());
 scene.traverse(object=>{if(!object.visible)object.visible=true;});
 scene.updateMatrixWorld(true);

 const DECAL=/Marigold petal carpet|Cempasúchil blooms/i;
 const bounds=new T.Box3(),local=new T.Box3();
 const triangles=[];
 const cells=new Map();
 const vA=new T.Vector3(),vB=new T.Vector3(),vC=new T.Vector3();
 const e1=new T.Vector3(),e2=new T.Vector3();
 const instance=new T.Matrix4(),matrix=new T.Matrix4();
 let flat=0;

 scene.traverse(object=>{
  if(!(object instanceof T.Mesh))return;
  const geometry=object.geometry,position=geometry.attributes?.position;
  if(!position)return;
  if(object.isInstancedMesh){
   if(DECAL.test(object.name))return;
   local.setFromBufferAttribute(position);
  }else{
   bounds.setFromObject(object);
  }
  const index=geometry.index,count=index?index.count:position.count;
  const instances=object.isInstancedMesh?object.count:1;
  for(let n=0;n<instances;n++){
   if(object.isInstancedMesh){
    object.getMatrixAt(n,instance);
    matrix.multiplyMatrices(object.matrixWorld,instance);
    bounds.copy(local).applyMatrix4(instance).applyMatrix4(object.matrixWorld);
   }else{
    matrix.copy(object.matrixWorld);
   }
   if(bounds.isEmpty()||bounds.max.y<FLOOR-0.35||bounds.min.y>FLOOR+2.2)continue;
   for(let i=0;i+2<count;i+=3){
    vA.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(matrix);
    vB.fromBufferAttribute(position,index?index.getX(i+1):i+1).applyMatrix4(matrix);
    vC.fromBufferAttribute(position,index?index.getX(i+2):i+2).applyMatrix4(matrix);
    const cx=(vA.x+vB.x+vC.x)/3,cz=(vA.z+vB.z+vC.z)/3,y=(vA.y+vB.y+vC.y)/3;
    const expected=FLOOR+operaParterreFloorAt(cx,cz);
    if(y<FLOOR-0.35||y>Math.max(FLOOR+0.35,expected+0.45))continue;
    e1.subVectors(vC,vB);e2.subVectors(vA,vB);e1.cross(e2);
    const length=e1.length();
    if(!length||Math.abs(e1.y/length)<FLAT)continue;
    flat++;
    const id=triangles.length/6;
    triangles.push(vA.x,vA.z,vB.x,vB.z,vC.x,vC.z);
    const minX=Math.min(vA.x,vB.x,vC.x),maxX=Math.max(vA.x,vB.x,vC.x);
    const minZ=Math.min(vA.z,vB.z,vC.z),maxZ=Math.max(vA.z,vB.z,vC.z);
    for(let gx=Math.floor(minX/CELL);gx<=Math.floor(maxX/CELL);gx++){
     for(let gz=Math.floor(minZ/CELL);gz<=Math.floor(maxZ/CELL);gz++){
      const key=`${gx}:${gz}`;
      let bucket=cells.get(key);
      if(!bucket){bucket=[];cells.set(key,bucket);}
      bucket.push(id);
     }
    }
   }
  }
 });
 assert.ok(flat>300,`only ${flat} near-horizontal floor triangles were rasterised`);

 const inside=(px,pz,id)=>{
  const t=id*6;
  const ax=triangles[t],az=triangles[t+1],bx=triangles[t+2],bz=triangles[t+3],cx=triangles[t+4],cz=triangles[t+5];
  const d1=(px-bx)*(az-bz)-(ax-bx)*(pz-bz);
  const d2=(px-cx)*(bz-cz)-(bx-cx)*(pz-cz);
  const d3=(px-ax)*(cz-az)-(cx-ax)*(pz-az);
  return !((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0));
 };

 const gaps=[];let walkable=0;
 for(let x=16;x<=100;x+=CELL){
  for(let z=-245;z<=-92;z+=CELL){
   if(!afterlifeWalkable(x,z))continue;
   walkable++;
   const bucket=cells.get(`${Math.floor(x/CELL)}:${Math.floor(z/CELL)}`);
   if(!bucket||!bucket.some(id=>inside(x,z,id)))gaps.push({x,z,candidates:bucket?bucket.length:0});
  }
 }
 assert.ok(walkable>15000,`only ${walkable} walkable samples; scan would be vacuous`);
 assert.equal(gaps.length,0,
  `${gaps.length} of ${walkable} walkable samples in the World of the Dead have no floor drawn beneath them. First: `
  +gaps.slice(0,12).map(g=>`(${g.x.toFixed(2)},${g.z.toFixed(2)}) in ${afterlifeRegion(g.x,g.z)}`).join('; '));
});
