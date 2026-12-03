import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';

// Mock DOM/canvas so Three.js texture loaders work in Node.
const context=new Proxy({measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>{object[key]=value;return true;}});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})} ;
T.TextureLoader.prototype.load=function(){return new T.Texture();};

// Simple palette without textures — enough for geometry tests.
const colors=['cream','ochre','rose','teal','blue','terra','wall','stone','floor','dark','wood','woodLight','gold','iron','green','leaf','orange','yellow','pink','purple','paperTeal','white','bread','icing','cloth','wax','flame','window','water'];
const p=Object.fromEntries(colors.map(color=>[color,new T.MeshStandardMaterial()]));

import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';

const root=fileURLToPath(new URL('../',import.meta.url));
const urls=new Map();
const THREE_URL=await import.meta.resolve('three');
async function sourceURL(file){
  if(urls.has(file))return urls.get(file);
  let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  // Data URLs cannot resolve bare specifiers — rewrite 'three' and 'three/...' to absolute file URLs.
  code=code.replaceAll("from 'three'",`from '${THREE_URL}'`).replaceAll('from "three"',`from "${THREE_URL}"`);
  for(const m of code.matchAll(/from ['"](three\/[^'"]+)['"]/g)){
    const spec=m[1];
    const resolved=await import.meta.resolve(spec);
    code=code.replaceAll(`'${spec}'`,`'${resolved}'`).replaceAll(`"${spec}"`,`"${resolved}"`);
  }
  // Rewrite relative imports to data URLs recursively.
  const relMatches=new Set([...code.matchAll(/from ['"](\.\.?\/[^'"]+)['"]/g)].map(m=>m[1]));
  for(const specifier of relMatches){
    const resolved=path.resolve(path.dirname(file),specifier);
    const target=path.extname(resolved)==='.mjs'?pathToFileURL(resolved).href:await sourceURL(path.extname(resolved)?resolved:resolved+'.ts');
    code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
  }
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');urls.set(file,url);return url;
}

/** Project a world point to screen coordinates [x, y] in pixels, or null if behind camera. */
function projectPoint(point, camera, width, height){
  const v=new T.Vector4(point.x,point.y,point.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  if(!Number.isFinite(v.w)||v.w===0)return null;
  if(v.z<-1||v.z>1)return null;
  const ndcX=v.x/v.w, ndcY=v.y/v.w;
  if(!Number.isFinite(ndcX)||!Number.isFinite(ndcY))return null;
  if(ndcX<-1||ndcX>1||ndcY<-1||ndcY>1)return null;
  return [(ndcX+1)*width/2,(1-(ndcY+1)/2)*height];
}

/** Screen coverage (0..1) of a mesh's world bounding box from a camera. */
function meshScreenCoverage(mesh, camera, width, height){
  if(!(mesh instanceof T.Mesh))return 0;
  const mat=mesh.material;
  if(mat.transparent&&mat.opacity<1)return 0;
  if(mat.opacity<=0)return 0;
  if(mat.side===T.BackSide)return 0;
  mesh.updateMatrixWorld();
  const box=new T.Box3().setFromObject(mesh);
  if(!box.isEmpty()){
    const corners=[
      new T.Vector3(box.min.x,box.min.y,box.min.z),
      new T.Vector3(box.max.x,box.min.y,box.min.z),
      new T.Vector3(box.min.x,box.max.y,box.min.z),
      new T.Vector3(box.max.x,box.max.y,box.min.z),
      new T.Vector3(box.min.x,box.min.y,box.max.z),
      new T.Vector3(box.max.x,box.min.y,box.max.z),
      new T.Vector3(box.min.x,box.max.y,box.max.z),
      new T.Vector3(box.max.x,box.max.y,box.max.z),
    ];
    const projected=corners.map(c=>projectPoint(c,camera,width,height)).filter(p=>p!==null);
    if(projected.length>=2){
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      for(const [x,y] of projected){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
      const bboxArea=(maxX-minX)*(maxY-minY);
      return bboxArea/(width*height);
    }
  }
  return 0;
}

/** Collect all meshes in a group, flattening through children. */
function collectMeshes(object,out=[]){
  object.traverse(child=>{if(child instanceof T.Mesh)out.push(child);});
  return out;
}

/** Build family home + home interior detail scene. */
async function buildFamilyScene(){
  const {buildFamilyHome}=await import(await sourceURL(path.join(root,'src/world/family-home.ts')));
  const {buildHomeInteriorDetail}=await import(await sourceURL(path.join(root,'src/interiors/home/details.ts')));
  const fixed=new T.Group();const dynamic=new T.Group();
  buildFamilyHome(fixed,dynamic,p);
  const detail=buildHomeInteriorDetail('family-house',fixed);
  detail.group.visible=true; // Interior is active when camera is within 6.5m of site
  fixed.updateMatrixWorld(true);dynamic.updateMatrixWorld(true);
  return {fixed,dynamic};
}

/** Camera poses for journey stops: {position, look, fov}. */
const STOP_CAMERAS={
  family:{position:[-10.5,1.75,-13.8],look:[-10.5,1.35,-10.5],fov:55},
};

test('family-house at journey stop camera: no single opaque mesh exceeds 15% viewport, total near meshes under 30%',async()=>{
  const {fixed,dynamic}=await buildFamilyScene();
  const allMeshes=[...collectMeshes(fixed),...collectMeshes(dynamic)];

  for(const [width,height] of [[1366,768],[1920,1080]]){
    const {position,look,fov}=STOP_CAMERAS.family;
    const camera=new T.PerspectiveCamera(fov,width/height,0.1,100);
    camera.position.set(...position);
    camera.lookAt(...look);
    camera.updateMatrixWorld();

    const flagged=[];
    let totalCoverage=0;
    for(const mesh of allMeshes){
      mesh.updateMatrixWorld();
      const center=new T.Vector3();mesh.getWorldPosition(center);
      const dist=center.distanceTo(camera.position);
      if(dist>3)continue;
      const cov=meshScreenCoverage(mesh,camera,width,height);
      const safeCov=Number.isFinite(cov)?cov:0;
      if(safeCov>0)flagged.push({name:mesh.name,dist:dist.toFixed(2),cov:(safeCov*100).toFixed(1)+'%'});
      totalCoverage+=safeCov;
    }
    const worst=flagged.sort((a,b)=>parseFloat(b.cov)-parseFloat(a.cov))[0];
    assert.ok(worst===undefined||parseFloat(worst.cov)<=15,
      `Single mesh ${worst?.name} covers ${worst?.cov} of viewport (>15%) at ${width}x${height}`);
    assert.ok(totalCoverage<=0.30,
      `Total near-mesh coverage ${(totalCoverage*100).toFixed(1)}% > 30% at ${width}x${height}`);
  }
});
