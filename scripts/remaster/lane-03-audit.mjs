import * as T from 'three';
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {sourceURL} from '../../tests/helpers/source-loader.mjs';
import {stops,journeyPose} from '../../src/world/journey.mjs';

const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const SIZES=[[1366,768],[1920,1080]];
export const ROOM_IDS=['07','08','09'];
export const VIEW_IDS=['playroom','west-study','overlook'];
const SURFACE=/wall|floor|ceiling|roof|partition|facade|frontage|plaster|dado|window|curtain|stair tread|railing|beam|arch|jamb|pier|lintel|sill|column|spandrel|opening stone/i;
const NEAR_METRES=1.0,FOREGROUND_METRES=2.0,FOREGROUND_LIMIT=.15,MAJOR_CLEARANCE=.75,FOCAL_VISIBILITY=.90;

const context=new Proxy({
  createLinearGradient:()=>({addColorStop(){}}),
  createRadialGradient:()=>({addColorStop(){}}),
  measureText:value=>({width:String(value).length*12}),
},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
function installHeadlessCanvas(){
  if(!globalThis.document)globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
  T.TextureLoader.prototype.load=function(){return new T.Texture();};
}

export async function buildBaselineScene(){
  installHeadlessCanvas();
  const [{createPalette},{buildUpperHome}]=await Promise.all([
    import(await sourceURL(path.join(ROOT,'src/world/materials.ts'))),
    import(await sourceURL(path.join(ROOT,'src/world/upper-home.ts'))),
  ]);
  const palette=createPalette(),staticRoot=new T.Group(),dynamicRoot=new T.Group();
  staticRoot.name='Upper home static root';dynamicRoot.name='Upper home dynamic root';
  buildUpperHome(staticRoot,dynamicRoot,palette);
  const scene=new T.Scene();scene.add(staticRoot,dynamicRoot);scene.updateMatrixWorld(true);
  const playroom=staticRoot.getObjectByName('Upstairs playroom');
  const westStudy=staticRoot.getObjectByName('Upstairs west study and craft wing');
  const bedroom=staticRoot.getObjectByName('Upstairs family bedroom');
  const lounge=staticRoot.getObjectByName('Upstairs shared lounge');
  const living=dynamicRoot.getObjectByName('Children playing upstairs');
  if(!playroom||!westStudy||!bedroom||!lounge||!living)throw new Error('Could not resolve all three numbered upper-home rooms from live builders');
  const actors={
    playroom:['Seated child 1 with controller','Seated child 2 with controller'].map(name=>living.getObjectByName(name)).filter(Boolean),
    westStudy:['Family member working at the study craft table','Study companion arranging marigolds and keepsake notes'].map(name=>living.getObjectByName(name)).filter(Boolean),
    overlook:['Woman crying at mother portrait','Upstairs friend holding playing cards west','Upstairs friend holding playing cards east'].map(name=>living.getObjectByName(name)).filter(Boolean),
  };
  return {scene,staticRoot,dynamicRoot,palette,rooms:{playroom,westStudy,bedroom,lounge,living,actors}};
}

function visibleInTree(object){for(let node=object;node;node=node.parent)if(!node.visible)return false;return true;}
function isArchitectural(object){
  for(let node=object;node;node=node.parent){
    if(SURFACE.test(`${node.name||''} ${node.userData?.solid||''} ${node.userData?.remasterRole||''}`))return true;
  }
  return false;
}
function isFeaturedCharacter(object){for(let node=object;node;node=node.parent)if(node.userData?.remasterRole==='featured-character')return true;return false;}
function triangleCount(mesh){
  const geometry=mesh.geometry,position=geometry?.getAttribute?.('position');if(!position)return 0;
  const count=geometry.index?.count??position.count;
  let triangles=0;
  for(const group of geometry.groups?.length?geometry.groups:[{start:0,count,materialIndex:0}])triangles+=Math.floor(group.count/3);
  return triangles*(mesh.isInstancedMesh?mesh.count:1);
}
function materialDrawKey(mesh){
  const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  return mats.map(material=>`${material?.uuid??'none'}:${material?.transparent?'transparent':'opaque'}:${material?.side??0}`).join('|');
}
function cameraFor(view,width,height){
  const stop=stops.find(candidate=>candidate.id===view.id);if(!stop)throw new Error(`Unknown journey view ${view.id}`);
  const pose=journeyPose(stop.progress),camera=new T.PerspectiveCamera(pose.fov,width/height,.05,90);
  camera.position.fromArray(pose.position);camera.lookAt(...pose.target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  return {camera,stop,pose};
}
function groupMeshes(roots){
  const meshes=[];for(const root of roots)root.traverse(object=>{if(object.isMesh&&visibleInTree(object))meshes.push(object);});return meshes;
}
function boundsOf(root){return new T.Box3().setFromObject(root);}
function findNamedOrSolid(roots,name){
  for(const root of roots){let found=root.getObjectByName(name);if(found)return found;root.traverse(object=>{if(!found&&object.userData?.solid===name)found=object;});if(found)return found;}
  return undefined;
}
function projectedRect(box,camera){
  camera.updateMatrixWorld(true);const corners=[];
  for(let mask=0;mask<8;mask++){
    const point=new T.Vector3(mask&1?box.max.x:box.min.x,mask&2?box.max.y:box.min.y,mask&4?box.max.z:box.min.z);
    const view=point.clone().applyMatrix4(camera.matrixWorldInverse);
    if(-view.z<camera.near)continue;
    point.project(camera);corners.push(point);
  }
  if(!corners.length)return null;
  const x0=Math.max(-1,Math.min(...corners.map(p=>p.x))),x1=Math.min(1,Math.max(...corners.map(p=>p.x)));
  const y0=Math.max(-1,Math.min(...corners.map(p=>p.y))),y1=Math.min(1,Math.max(...corners.map(p=>p.y)));
  if(x1<=x0||y1<=y0)return null;
  return {x0:(x0+1)/2,x1:(x1+1)/2,y0:(1-y1)/2,y1:(1-y0)/2,area:((x1-x0)*(y1-y0))/4};
}
function rectUnionArea(rects,grid=96){
  if(!rects.length)return 0;
  const pixels=new Uint8Array(grid*grid);
  for(const r of rects){const x0=Math.max(0,Math.floor(r.x0*grid)),x1=Math.min(grid-1,Math.ceil(r.x1*grid)-1),y0=Math.max(0,Math.floor(r.y0*grid)),y1=Math.min(grid-1,Math.ceil(r.y1*grid)-1);for(let y=y0;y<=y1;y++)pixels.fill(1,y*grid+x0,y*grid+x1+1);}
  let count=0;for(const value of pixels)count+=value;return count/pixels.length;
}
function distanceToBox(point,box){return box.clampPoint(point,new T.Vector3()).distanceTo(point);}
function semanticGroups(roots){
  const found=new Map();
  for(const root of roots)root.traverse(object=>{
    if(object.userData?.remasterSemantic){
      const group=found.get(object.userData.remasterSemantic)??object;found.set(object.userData.remasterSemantic,group);
    }
  });
  return found;
}
function rayVisibility(scene,camera,target,root){
  const targetBox=boundsOf(target),rect=projectedRect(targetBox,camera);if(!rect)return 0;
  const targetObjects=new Set();target.traverse(object=>{if(object.isMesh)targetObjects.add(object);});
  const targetMeshes=[...targetObjects].filter(object=>visibleInTree(object));
  const raycaster=new T.Raycaster(),ndc=new T.Vector2();let total=0,visible=0;
  for(let y=0;y<13;y++)for(let x=0;x<13;x++){
    ndc.set((rect.x0+(x+.5)/13*(rect.x1-rect.x0))*2-1,1-(rect.y0+(y+.5)/13*(rect.y1-rect.y0))*2);
    raycaster.setFromCamera(ndc,camera);
    const intended=raycaster.intersectObjects(targetMeshes,false);if(!intended.length)continue;
    total++;const hits=raycaster.intersectObject(scene,true).filter(hit=>visibleInTree(hit.object));
    if(hits.length&&targetObjects.has(hits[0].object))visible++;
  }
  return total?visible/total:0;
}
const DEFINITIONS=[
  {id:'07',viewId:'playroom',name:'Upstairs, together',roots:r=>[r.playroom,...r.actors.playroom],focalName:'Seated child 1 with controller',major:['Everyday playroom sofa','Children shared playroom footrest','Home game console and television'],walkway:.90,featured:r=>r.actors.playroom[0]},
  {id:'08',viewId:'west-study',name:'West Study & Craft Wing',roots:r=>[r.westStudy,...r.actors.westStudy],focalName:'Room 08 carved embroidery hoop',major:['west study craft table','west study reading loveseat','west study tall bookcase'],walkway:.90,featured:r=>r.actors.westStudy[0]},
  {id:'09',viewId:'overlook',name:'Bedroom & shared lounge',roots:r=>[r.bedroom,r.lounge,...r.actors.overlook],focalName:'Family bedroom bed',major:['Bedroom wardrobe','Family bedroom bed','Bedroom mother portrait altar','Upstairs lounge sofa'],walkway:.85},
];

export function auditView(built,definition,width,height){
  const roots=definition.roots(built.rooms),meshes=groupMeshes(roots),{camera,stop,pose}=cameraFor({id:definition.viewId},width,height);
  built.scene.updateMatrixWorld(true);
  const meshCount=meshes.length,triangles=meshes.reduce((sum,mesh)=>sum+triangleCount(mesh),0),materialKeys=new Set(meshes.map(materialDrawKey));
  // Shared opaque materials are merged by the production neighborhood baker; transparent items
  // remain separate. This is deliberately an estimate, never presented as renderer.info output.
  const opaqueMaterials=new Set(),transparentMeshes=[];
  for(const mesh of meshes){const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];for(const material of mats){if(!material)continue;if(material.transparent)transparentMeshes.push(mesh);else opaqueMaterials.add(material.uuid);}}
  const estimatedDrawCalls=opaqueMaterials.size+transparentMeshes.length;
  const foregroundRects=[],nearRects=[];let nearOpaqueMeshes=0;
  for(const mesh of meshes){
    const materialList=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    if(materialList.every(material=>material?.transparent||material?.opacity===0))continue;
    const box=boundsOf(mesh),clearance=distanceToBox(camera.position,box),rect=projectedRect(box,camera);if(!rect)continue;
    if(!isArchitectural(mesh)){
      if(clearance<FOREGROUND_METRES)foregroundRects.push(rect);
      if(clearance<NEAR_METRES){nearOpaqueMeshes++;nearRects.push(rect);}
    }
  }
  const foregroundCoverage=rectUnionArea(foregroundRects),nearCoverage=rectUnionArea(nearRects);
  const semantic=semanticGroups(roots);
  const majorItems=definition.major.map(name=>{
    const node=findNamedOrSolid(roots,name);
    if(!node)return {name,clearance:null,coverage:0};
    const box=boundsOf(node),rect=projectedRect(box,camera);
    return {name,clearance:Number(distanceToBox(camera.position,box).toFixed(3)),coverage:Number((rect?.area??0).toFixed(4))};
  });
  const closestMajor=majorItems.filter(item=>item.clearance!==null).sort((a,b)=>a.clearance-b.clearance)[0];
  const closestFurniture=closestMajor?.clearance??Infinity,closestObject=closestMajor?.name??'none';
  let target;
  for(const root of roots)root.traverse(object=>{
    if(target||!object.isMesh)return;
    if(definition.focusSolid&&object.userData?.solid===definition.focusSolid)target=object;
    if(definition.viewId==='playroom'&&object.geometry?.type==='PlaneGeometry'&&object.parent?.name==='Original sunset driving game on TV')target=object;
  });
  target??=semantic.get(definition.focalName)||built.scene.getObjectByName(definition.focalName)||roots.map(root=>root.getObjectByName(definition.focalName)).find(Boolean);
  const focalVisibility=target?rayVisibility(built.scene,camera,target,roots[0]):0;
  const texturedMaterials=new Set(),untexturedMaterials=new Set();
  for(const mesh of meshes){for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){if(!material)continue;(material.map||material.normalMap||material.roughnessMap?texturedMaterials:untexturedMaterials).add(material.uuid);}}
  const defs=[];
  if(closestFurniture<MAJOR_CLEARANCE)defs.push('major furniture is closer than 0.75 m');
  if(nearCoverage>.08)defs.push('incidental near-camera coverage exceeds 8%');
  if(foregroundCoverage>FOREGROUND_LIMIT)defs.push('combined foreground coverage exceeds 15%');
  if(focalVisibility<FOCAL_VISIBILITY)defs.push('focal target visibility is below 90%');
  if(definition.walkway<.8)defs.push('primary walkway is narrower than 0.8 m');
  return {
    roomId:definition.id,viewId:definition.viewId,viewName:definition.name,camera:{position:pose.position,target:pose.target,heightAboveFloor:1.75,fov:pose.fov,near:.05,rollDegrees:0},
    viewport:{width,height},estimatedDrawCalls,triangles,meshCount,uniqueMaterialBatches:materialKeys.size,
    closestFurnitureMetres:Number((Number.isFinite(closestFurniture)?closestFurniture:0).toFixed(3)),closestFurniture:closestObject,
    nearOpaqueMeshCount:nearOpaqueMeshes,nearCoverage:Number(nearCoverage.toFixed(4)),foregroundCoverage:Number(foregroundCoverage.toFixed(4)),
    focalTarget:definition.focalName,focalVisibility:Number(focalVisibility.toFixed(4)),majorItems,walkwayMetres:definition.walkway,
    texturedMaterials:texturedMaterials.size,untexturedMaterials:untexturedMaterials.size,windowCount:roots.reduce((sum,root)=>{let count=0;root.traverse(object=>{if(/window/i.test(`${object.name} ${object.userData?.solid||''}`))count++;});return sum+count;},0),
    defects:defs,
  };
}

export function auditAll(built){
  return DEFINITIONS.flatMap(definition=>SIZES.map(([width,height])=>auditView(built,definition,width,height)));
}

const QUALITY={high:{maxDrawCalls:220,maxTriangles:250000},low:{maxDrawCalls:75,maxTriangles:60000}};
// Low uses the same built scene: no tier-specific geometry is authored yet, so the Low row is the
// same measured estimate checked against the Low budget (not a clamped value).
export async function createAuditReport(phase='AFTER',sourceCommit=''){
  const built=await buildBaselineScene();
  const views=auditAll(built).map(view=>{
    const high=view.estimatedDrawCalls,tris=view.triangles;
    const budgetDefects=[];
    for(const [tier,limits] of Object.entries(QUALITY)){
      if(high>limits.maxDrawCalls)budgetDefects.push(tier+' draw-call budget exceeded ('+high+'/'+limits.maxDrawCalls+')');
      if(tris>limits.maxTriangles)budgetDefects.push(tier+' triangle budget exceeded ('+tris+'/'+limits.maxTriangles+')');
    }
    return {...view,estimatedDrawCalls:{high,low:high},triangles:{high:tris,low:tris},defects:[...view.defects,...budgetDefects]};
  });
  const defectCount=views.reduce((sum,v)=>sum+v.defects.length,0);
  return {schemaVersion:1,phase,sourceCommit,seed:'upper-home-fixed-geometry',qualityTiers:QUALITY,visualStatus:'PENDING_VISUAL_QA',defectCount,measurementNotes:['Headless Three.js module-data audit; no WebGL or screenshots, so renderer.info and window.__qaInfo were NOT read.','estimatedDrawCalls counts opaque material batches plus transparent meshes; this is a conservative static estimate, not renderer.info.','Coverage is a projected bounding-box approximation, clipped to the viewport; overlapping projected boxes are unioned on a 96x96 grid.','Focal visibility is a 9x9 camera-ray sample against the built room scene.','Low tier is evaluated on the same scene (no tier-specific geometry exists yet).'],views};
}
export async function writeReport(file,phase,sourceCommit){
  const report=await createAuditReport(phase,sourceCommit);
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');return report;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
  const [,,phase='AFTER',out,commit=''] = process.argv;
  const report=await writeReport(out??path.join(ROOT,'reports/remaster/lane-03-after.json'),phase,commit);
  console.log(JSON.stringify({phase,defectCount:report.defectCount,views:report.views.length}));
}
