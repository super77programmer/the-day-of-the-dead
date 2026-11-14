#!/usr/bin/env node
/**
 * CPU inventory of the Spirit Street shop buildings: what each one submits, how far its geometry
 * reaches inside its culling sphere, and what it occupies at walking height.
 *
 *   node tools/spirit-street-facade-audit.mjs [repo-root] [--json]
 *
 * Pass another checkout as repo-root to measure a different commit with the same tool. This counts
 * meshes, triangles and materials and runs the same frustum tests the app runs. It does not start a
 * renderer, so it is not a GPU benchmark and says nothing about how the buildings look.
 */
import path from 'node:path';import * as T from 'three';import {pathToFileURL} from 'node:url';import {sourceURL} from '../tests/helpers/source-loader.mjs';
const args=process.argv.slice(2),root=path.resolve(args.find(a=>!a.startsWith('--'))||'.'),json=args.includes('--json');
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=()=>new T.Texture();
const {createPalette}=await import(await sourceURL(path.join(root,'src/world/materials.ts')));
const {createAfterlifeDistricts}=await import(await sourceURL(path.join(root,'src/world/afterlife-districts.ts')));
const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));
const {afterlifeDistricts}=await import(pathToFileURL(path.join(root,'src/world/afterlife-layout.mjs')).href);
const round=v=>Math.round(v*1000)/1000,triangles=o=>(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3*(o instanceof T.InstancedMesh?o.count:1);

// ---- Per building: submissions, triangles, culling reach and walking-height envelope ----
const districtRoot=new T.Group(),districts=createAfterlifeDistricts(districtRoot,createPalette()),spheres=[];
districtRoot.updateMatrixWorld(true);
districts.update(0,false,new T.Vector3(86,84,-125),{intersectsSphere:s=>{spheres.push(s.clone());return true;}});
const WALKING_HEAD=2.2,point=new T.Vector3(),buildings=afterlifeDistricts.map(d=>{
 const group=districtRoot.getObjectByName(d.name+' · open interior'),sphere=spheres.find(s=>s.center.x===d.x&&s.center.z===d.z);
 let meshes=0,tris=0,reach=0;const materials=new Set(),all=new T.Box3(),low=new T.Box3();
 group.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  // Residents are articulated rigs with their own submissions; count them, but keep the wall envelope to the building.
  let actor=false;for(let n=o;n&&n!==group;n=n.parent)if(/neighbor$/.test(n.name))actor=true;
  meshes++;tris+=triangles(o);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
  if(o instanceof T.InstancedMesh||actor)return;
  const position=o.geometry.attributes.position;
  for(let i=0;i<position.count;i++){
   point.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);all.expandByPoint(point);reach=Math.max(reach,point.distanceTo(sphere.center));
   if(point.y-82<WALKING_HEAD)low.expandByPoint(point);
  }
 });
 const corner=Math.max(...[all.min.x,all.max.x].flatMap(x=>[all.min.y,all.max.y].flatMap(y=>[all.min.z,all.max.z].map(z=>new T.Vector3(x,y,z).distanceTo(sphere.center)))));
 const local=b=>({x:[round(b.min.x-d.x),round(b.max.x-d.x)],y:[round(b.min.y-82),round(b.max.y-82)],z:[round(b.min.z-d.z),round(b.max.z-d.z)]});
 return {id:d.id,name:d.name,meshSubmissions:meshes,triangles:Math.round(tris),materials:materials.size,bounds:local(all),belowWalkingHead:local(low),
  culling:{sphereRadius:sphere.radius,farthestVertex:round(reach),farthestBoxCorner:round(corner),cornerMargin:round(sphere.radius-corner)}};
});
districts.dispose();

// ---- Whole realm, from where a visitor stands: what the frustum admits ----
const scene=new T.Scene(),dead=createWorldOfTheDead(scene,createPalette()),camera=new T.PerspectiveCamera(62,16/9,.08,950),frustum=new T.Frustum(),matrix=new T.Matrix4();
const views=[
 ['spirit-street checkpoint',[86,83.75,-117],[86,85,-138]],
 ['cantina from the avenue',[86,83.75,-106.5],[78,86.2,-109.5]],
 ['workshop from the avenue',[86,83.75,-139.5],[94,86.2,-142.5]],
 ['avenue looking north',[86,83.75,-152],[86,85.2,-120]],
 ['arrival terrace',[58,83.75,-98],[58,85,-110]],
];
dead.setVisible(true);
const viewResults=views.map(([name,position,look])=>{
 camera.position.fromArray(position);camera.lookAt(...look);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 dead.update(12,true,1,1,0,1,camera.position,1,frustum);scene.updateMatrixWorld(true);
 let meshes=0,tris=0;const materials=new Set(),shops={};
 (function walk(o,shop){
  if(!o.visible)return;const owner=shop||(/ · open interior$/.test(o.name)?o.name.replace(' · open interior',''):undefined);
  if(o instanceof T.Mesh&&(!o.frustumCulled||frustum.intersectsObject(o))){
   const count=triangles(o);meshes++;tris+=count;for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
   if(owner){const row=shops[owner]??={meshSubmissions:0,triangles:0};row.meshSubmissions++;row.triangles+=Math.round(count);}
  }
  for(const child of o.children)walk(child,owner);
 })(scene);
 return {name,position,look,meshSubmissions:meshes,triangles:Math.round(tris),materials:materials.size,visibleShops:shops};
});
dead.dispose();
const report={method:'CPU mesh inventory with the app\'s own frustum and distance tests; texture loads stubbed; no renderer, no GPU timing, no visual check',fov:62,aspect:'16:9',walkingHeadHeight:WALKING_HEAD,buildings,views:viewResults};
if(json)console.log(JSON.stringify(report,null,2));
else{
 console.log('Building                      draws   tris  mats  top(m)  corner/radius  margin   low x              low z');
 for(const b of buildings)console.log(b.id.padEnd(18),String(b.meshSubmissions).padStart(16),String(b.triangles).padStart(6),String(b.materials).padStart(5),String(b.bounds.y[1]).padStart(7),`${b.culling.farthestBoxCorner}/${b.culling.sphereRadius}`.padStart(14),String(b.culling.cornerMargin).padStart(7),'  ',JSON.stringify(b.belowWalkingHead.x).padEnd(18),JSON.stringify(b.belowWalkingHead.z));
 console.log('\nView                          draws      tris  mats');
 for(const v of viewResults)console.log(v.name.padEnd(26),String(v.meshSubmissions).padStart(8),String(v.triangles).padStart(9),String(v.materials).padStart(5));
}
