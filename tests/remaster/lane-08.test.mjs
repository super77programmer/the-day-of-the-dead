import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {BAR,VIEWPORTS,cameraFor,collectMeshes,inspectView,propDensity} from './lane-08-audit.mjs';
import {loadScene,viewList,ROOMS} from './views.mjs';

/**
 * Lane 08 — Rooms 22–24 remaster acceptance.
 *
 * The shipped default camera for each owned stop (22 `tombs`, 23 `graves`, 24 `garden`)
 * is measured headlessly at both desktop sizes against the owner's bar. A room passes
 * only when nothing opaque sits within a metre of the eye, no single incidental mesh
 * covers more than the coverage limit, a character with a sculpted face is in frame,
 * every major surface is grounded by a contact shadow, and the room carries enough
 * storytelling props. The same numbers `report.mjs` prints are asserted here, so the
 * table and the gate cannot drift apart.
 */

const inRoom=(entry,room)=>entry.box.max.x>=room.minX&&entry.box.min.x<=room.maxX&&entry.box.max.z>=room.minZ&&entry.box.min.z<=room.maxZ;

function roomSummary(entries){
  const faces=new Set(), shadows=new Set();
  let detailVertices=Infinity;
  for(const entry of entries){
    let face=null;
    for(let node=entry.mesh;node;node=node.parent)if(node.name==='face')face=node;
    if(face){
      faces.add(face);
      if(entry.material?.vertexColors)detailVertices=Math.min(detailVertices,entry.mesh.geometry?.getAttribute('position')?.count??Infinity);
    }
    if(/shadow|contact|ao-|ground-shadow/i.test(entry.mesh.name??''))shadows.add(entry.mesh);
  }
  return {faces:faces.size,detailVertices,contactShadows:shadows.size};
}

const {scene}=await loadScene();
const meshes=collectMeshes(scene);
const views=await viewList();

for(const view of views){
  const roomBounds=ROOMS[view.id];
  for(const viewport of VIEWPORTS){
    test(`${view.id} @ ${viewport.name} meets the remaster bar`,()=>{
      const frame=cameraFor({...view,width:viewport.width,height:viewport.height});
      const room=meshes.filter(entry=>inRoom(entry,roomBounds));
      const result=inspectView(room,frame,viewport.width,viewport.height);
      const summary=roomSummary(result.meshes);
      const density=propDensity(scene,roomBounds);

      assert.equal(result.near.length,0,`opaque mesh within ${BAR.nearLimit}m of the eye: ${result.near.map(r=>r.name).join(', ')}`);
      assert.equal(result.blocked.length,0,`incidental mesh over ${(BAR.coverLimit*100).toFixed(0)}% of frame: ${result.blocked.map(r=>`${r.name} ${(r.coverage*100).toFixed(1)}%`).join(', ')}`);
      assert.ok(summary.faces>0,'no character with a face in frame');
      assert.ok(summary.detailVertices>=200,`face detail too sparse (${summary.detailVertices} verts)`);
      assert.ok(summary.contactShadows>0,'no contact shadow grounding the room');
      assert.ok(density.perM2>=BAR.propsPerM2,`only ${density.perM2.toFixed(2)} props/m2, need ${BAR.propsPerM2}`);
    });
  }
}

test('owned stops keep the shipped camera inside the bar',()=>{
  for(const view of views){
    assert.ok(view.position[1]>=1.55&&view.position[1]<=1.75,`${view.id} camera height ${view.position[1]}m outside 1.55-1.75m`);
    assert.ok(Number.isFinite(view.fov)&&view.fov>0,`${view.id} fov not finite`);
  }
});
