import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {operaParterreFloorAt,operaUpperWalkable,operaLocalFloorAt,operaEntranceSurfaces,operaRowHouses} from '../src/world/opera-layout.mjs';
import {afterlifePose} from '../src/world/afterlife-layout.mjs';
import {UNDERWORLD_EYE_Y} from '../src/world/celebration-motion.mjs';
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
 for(let x=16;x<=108;x+=CELL){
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

test('every upper Opera flight, gallery tier, 5th clerestory, and Sky Crown Belvedere step has floor drawn beneath it',async()=>{
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
 const scene=new T.Scene();
 createWorldOfTheDead(scene,createPalette());
 scene.traverse(object=>{if(!object.visible)object.visible=true;});
 scene.updateMatrixWorld(true);

 // Collect all horizontal floor triangles in y = [83 .. 125] (flights, tiers, clerestory, sky crown)
 const bounds=new T.Box3(),local=new T.Box3(),instance=new T.Matrix4(),matrix=new T.Matrix4();
 const vA=new T.Vector3(),vB=new T.Vector3(),vC=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3();
 const upperTris=[];
 scene.traverse(object=>{
  if(!(object instanceof T.Mesh))return;
  const geometry=object.geometry,position=geometry.attributes?.position;
  if(!position)return;
  if(object.isInstancedMesh)local.setFromBufferAttribute(position);else bounds.setFromObject(object);
  const index=geometry.index,count=index?index.count:position.count,instances=object.isInstancedMesh?object.count:1;
  for(let n=0;n<instances;n++){
   if(object.isInstancedMesh){object.getMatrixAt(n,instance);matrix.multiplyMatrices(object.matrixWorld,instance);bounds.copy(local).applyMatrix4(instance).applyMatrix4(object.matrixWorld);}
   else matrix.copy(object.matrixWorld);
   if(bounds.isEmpty()||bounds.max.y<FLOOR+1.5||bounds.min.y>FLOOR+42)continue;
   for(let i=0;i+2<count;i+=3){
    vA.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(matrix);
    vB.fromBufferAttribute(position,index?index.getX(i+1):i+1).applyMatrix4(matrix);
    vC.fromBufferAttribute(position,index?index.getX(i+2):i+2).applyMatrix4(matrix);
    const y=(vA.y+vB.y+vC.y)/3;
    if(y<FLOOR+1.5||y>FLOOR+42)continue;
    e1.subVectors(vC,vB);e2.subVectors(vA,vB);e1.cross(e2);
    const len=e1.length();if(!len||Math.abs(e1.y/len)<0.55)continue;
    upperTris.push([vA.x,vA.z,vB.x,vB.z,vC.x,vC.z,y]);
   }
  }
 });
 assert.ok(upperTris.length>100,`found ${upperTris.length} upper Opera floor/step triangles`);

 const hasFloorAt=(px,pz,worldFloorY)=>{
  for(let k=0;k<upperTris.length;k++){
   const t=upperTris[k];
   if(Math.abs(t[6]-worldFloorY)>0.65)continue;
   const ax=t[0],az=t[1],bx=t[2],bz=t[3],cx=t[4],cz=t[5];
   const d1=(px-bx)*(az-bz)-(ax-bx)*(pz-bz);
   const d2=(px-cx)*(bz-cz)-(bx-cx)*(pz-cz);
   const d3=(px-ax)*(cz-az)-(cx-ax)*(pz-az);
   if(!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0)))return true;
  }
  return false;
 };

 const gaps=[];let checked=0;
 for(let s=0;s<=1;s+=0.002){
  const pose=afterlifePose(s);
  const [px,py,pz]=pose.position;
  const localY=py-UNDERWORLD_EYE_Y;
  if(localY<=2.2)continue;
  checked++;
  assert.ok(operaUpperWalkable(px,pz,localY),`afterlifePose upper step s=${s.toFixed(3)} not walkable (${px.toFixed(2)},${localY.toFixed(2)},${pz.toFixed(2)})`);
  const exactLocal=operaLocalFloorAt(px,pz,localY);
  assert.ok(exactLocal!==null,`no operaLocalFloorAt at s=${s.toFixed(3)}`);
  if(!hasFloorAt(px,pz,FLOOR+exactLocal))gaps.push({s,px,pz,worldY:FLOOR+exactLocal});
 }
 assert.ok(checked>80,`checked ${checked} upper Opera tour samples`);
 assert.equal(gaps.length,0,`Upper Opera tour samples missing drawn floor: ${gaps.slice(0,8).map(g=>`s=${g.s.toFixed(3)}(${g.px.toFixed(2)},${g.worldY.toFixed(2)},${g.pz.toFixed(2)})`).join(', ')}`);
});

test('the drawn opera façade has three open approaches, supported treads, and solid neighboring houses',async()=>{
 const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
 const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
 const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());
 scene.updateMatrixWorld(true);
 const plaza=scene.getObjectByName('Grand Afterlife Plaza');
 assert.ok(plaza.getObjectByName('Gran Teatro de los Recuerdos · exterior'));
 const ray=new T.Raycaster();
 const cast=(from,to)=>{
  const start=new T.Vector3(...from),direction=new T.Vector3(...to).sub(start);
  ray.far=direction.length();ray.set(start,direction.normalize());
  return ray.intersectObject(plaza,true);
 };
 const blocked=(x,z)=>world.theatreSolids.some(([x0,x1,z0,z1])=>x>x0-.30&&x<x1+.30&&z>z0-.30&&z<z1+.30);
 for(const y of [82.45,83.75]){
  for(const [from,to] of [[[58,y,-109.8],[58,y,-121]],[[41,y,-119.4],[46,y,-119.4]],[[66,y,-119.4],[70,y,-119.4]]]){
   const [hit]=cast(from,to);
   assert.ok(!hit,hit&&`doorway blocked at ${hit.point.toArray()} by ${hit.object.name}`);
  }
 }
 for(const [a,b,fixed,alongX] of [[-110,-120,58,false],[41,47,-119.4,true],[66,70,-119.4,true]]){
  for(let i=0;i<=20;i++){
   const axis=a+(b-a)*i/20;
   assert.ok(!blocked(...(alongX?[axis,fixed]:[fixed,axis])));
  }
 }
 for(const {name,z0,z1,y} of operaEntranceSurfaces){
  const z=(z0+z1)/2-126;
  const hits=cast([59.95,83,z],[59.95,81.5,z]);
  assert.ok(hits.some(hit=>Math.abs(hit.point.y-82-y)<1e-6),name);
  assert.equal(operaLocalFloorAt(58,z),y);
 }
 for(const {x,z,depth} of operaRowHouses)assert.ok(blocked(x+58,z-126-depth/2));
});

test('the clerestory bridge beside Flight 6 keeps its own floor height',()=>{
 assert.equal(operaLocalFloorAt(60.4,-160.734,37.8),37.8);
 assert.ok(operaLocalFloorAt(58,-160.734,37.8)>38.3);
});
