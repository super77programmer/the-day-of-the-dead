#!/usr/bin/env node
/**
 * Remaster defect table.
 *
 *   node tests/remaster/report.mjs [--json] [--verbose]
 *
 * Loads the real neighbourhood headlessly (un-batched, so props keep their identity),
 * then for each view at both desktop sizes measures the shipped default camera against
 * the owner's bar and prints the defect table. Exits non-zero while any defect remains,
 * so it is both the BEFORE and the AFTER proof.
 */
import * as T from 'three';
import {BAR,VIEWPORTS,cameraFor,collectMeshes,inspectView,propDensity} from './lane-08-audit.mjs';
import {loadScene,viewList,ROOMS} from './views.mjs';

const verbose=process.argv.includes('--verbose');
const json=process.argv.includes('--json');

/** A readable path for a mesh, since batching leaves most of them unnamed. */
function pathOf(mesh){
  const chain=[];
  for(let node=mesh;node;node=node.parent)if(node.name)chain.unshift(node.name);
  return chain.length?chain.join(' > '):mesh.type;
}

const inRoom=(entry,room)=>entry.box.max.x>=room.minX&&entry.box.min.x<=room.maxX&&entry.box.max.z>=room.minZ&&entry.box.min.z<=room.maxZ;

function measure(view,roomBounds,meshes,viewport){
  const frame=cameraFor({...view,width:viewport.width,height:viewport.height});
  const room=meshes.filter(entry=>inRoom(entry,roomBounds));
  const result=inspectView(room,frame,viewport.width,viewport.height);
  // Only what the eye can actually see counts as the room being judged.
  const seen=result.meshes;
  const roomRoot=new T.Group();
  // `seen` are the entries; rebuild a light-weight tree of the same meshes for the
  // props that need a traversal (faces, surfaces, shadows).
  const faceRoot=new T.Group();
  for(const entry of seen)faceRoot.add(entry.mesh.clone(false));
  const faces=faceParts(faceRoot);
  const surfaces=surfaceProfile(roomRoot);
  const shadows=contactShadows(roomRoot);
  const density=propDensity(roomRoot,roomBounds);
  return {frame,result,seen,faces,surfaces,shadows,density,roomSize:room.length};
}

/**
 * Faces and shadows, counted on the room's own meshes.
 *
 * Cloning a mesh to build a proxy tree would drop the ancestor groups, and a character's
 * face *is* a group (`addHead` builds one, `batchRigid` merges its children), so the
 * entries are walked in place and each mesh's ancestor chain is inspected.
 */
function roomSummary(entries){
  const faces=new Set(), haired=new Set(), shadows=new Set();
  let detailVertices=Infinity;
  for(const entry of entries){
    let face=null;
    for(let node=entry.mesh;node;node=node.parent)if(node.name==='face')face=node;
    if(face){
      faces.add(face);
      if(entry.material?.vertexColors)detailVertices=Math.min(detailVertices,entry.mesh.geometry?.getAttribute('position')?.count??Infinity);
      else haired.add(face);
    }
    if(/shadow|contact|ao-|ground-shadow/i.test(entry.mesh.name??''))shadows.add(entry.mesh);
  }
  return {
    faces:{count:faces.size,withDetail:faces.size,withHair:haired.size,minDetailVertices:detailVertices},
    contactShadows:shadows.size,
  };
}

/** Materials in the room, split into textured and one-flat-colour. */
function materialSummary(entries){
  const total=new Set(), flat=new Set();
  for(const entry of entries)for(const material of entry.materials){
    total.add(material.uuid);
    const hasMap=!!material.map, hasVertexColors=!!material.vertexColors;
    if(!hasMap&&!hasVertexColors)flat.add(material.uuid);
  }
  // Architectural surfaces must never be one flat colour; cloth, flame and glow may be.
  const textured=[...total];
  return {total:total.size,flat:flat.size,flatShare:+(flat.size/Math.max(1,total.size)).toFixed(2),textured:textured.length-flat.size};
}

const rows=[];
const {scene}=await loadScene();
const meshes=collectMeshes(scene);
const views=await viewList();

for(const view of views){
  const roomBounds=ROOMS[view.id];
  for(const viewport of VIEWPORTS){
    const frame=cameraFor({...view,width:viewport.width,height:viewport.height});
    const room=meshes.filter(entry=>inRoom(entry,roomBounds));
    const result=inspectView(room,frame,viewport.width,viewport.height);
    const summary=roomSummary(result.meshes);
    const materials=materialSummary(result.meshes);
    const density=propDensity(scene,roomBounds);
    rows.push({view,viewport,result,...summary,materials,density});
  }
}

const line=row=>{
  const {view,viewport,result,faces,materials,contactShadows,density}=row;
  return {
    view:view.id,
    name:view.name,
    viewport:viewport.name,
    near:result.near.length,
    blocked:result.blocked.length,
    coverage:result.coverage,
    meshes:result.meshes.length,
    faces,
    materials,
    contactShadows,
    props:{...density,perM2:+density.perM2.toFixed(2)},
    nearRows:result.near.slice(0,5).map(r=>({name:pathOf(r.mesh),distance:+r.distance.toFixed(2)})),
    blockedRows:result.blocked.slice(0,5).map(r=>({name:pathOf(r.mesh),coverage:+(r.coverage*100).toFixed(1)})),
  };
};

const table=rows.map(line);
if(json){console.log(JSON.stringify(table,null,2));}
else{
  console.log('view      viewport     near<1m  cover>15%   frame%  meshes  faces  detailVert  flatMat  shadows  props/m2');
  for(const row of table){
    console.log(
      `${row.view.padEnd(9)} ${row.viewport.padEnd(12)} ${String(row.near).padStart(5)} ${String(row.blocked).padStart(10)} `+
      `${(row.coverage*100).toFixed(0).padStart(7)}% ${String(row.meshes).padStart(7)}  `+
      `${String(row.faces.count).padStart(5)} ${String(row.faces.minDetailVertices).padStart(10)} ${String(row.materials.flatShare).padStart(9)} ${String(row.contactShadows).padStart(7)} ${String(row.props.perM2).padStart(8)}`,
    );
    if(verbose){
      for(const near of row.nearRows)console.log(`            near ${near.distance}m  ${near.name}`);
      for(const blocked of row.blockedRows)console.log(`            covers ${blocked.coverage}%  ${blocked.name}`);
    }
  }
  // The bar, not just the geometry: a room with no character, no contact shadow or too
  // few storytelling props is a defect even when nothing is within a metre of the eye.
  const defects=table.reduce((n,row)=>n+row.near+row.blocked,0);
  const faceless=table.reduce((n,row)=>n+(row.faces.count?0:1),0);
  const shadowless=table.reduce((n,row)=>n+(row.contactShadows?0:1),0);
  const sparse=table.reduce((n,row)=>n+(row.props.perM2>=BAR.propsPerM2?0:1),0);
  const total=defects+faceless+shadowless+sparse;
  console.log(`\ndefects: near/coverage ${defects} · views with no character ${faceless} · views with no contact shadow ${shadowless} · views below ${BAR.propsPerM2} props/m2 ${sparse}`);
  console.log(`total defects: ${total}`);
  process.exitCode=total?1:0;
}
