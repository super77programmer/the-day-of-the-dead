import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const {buildCourtyardMercado}=await import(await sourceURL(new URL('../src/world/courtyard-mercado.ts',import.meta.url).pathname));
const scene=new T.Scene(),staticRoot=new T.Group(),dynamicRoot=new T.Group();
scene.add(staticRoot,dynamicRoot);
const courtyard=new T.Group();courtyard.position.set(80.8,0,-78);staticRoot.add(courtyard);
const mercado=buildCourtyardMercado(courtyard,dynamicRoot);
scene.updateMatrixWorld(true);

const detailBatches=()=>{
 const batches=[];
 mercado.root.traverse(object=>{
  if(object instanceof T.InstancedMesh&&object.name.startsWith('Detail lane '))batches.push(object);
 });
 return batches;
};
const named=(name)=>{
 let result;
 mercado.root.traverse(object=>{if(!result&&object.name===name)result=object;});
 return result;
};
const matrixAt=(batch,index)=>{const matrix=new T.Matrix4();batch.getMatrixAt(index,matrix);return matrix;};


test('the Catrina Mercado row has three low-poly stalls, striped canopies, cut-paper flags, bread baskets and skull shelves',()=>{
 for(const name of ['Catrina Mercado Pan de Muerto stall','Catrina Mercado Calaveritas stall','Catrina Mercado Ofrendas stall'])assert.ok(named(name),`${name} is present`);
 assert.equal(mercado.root.userData.propsOnly,true,'the row adds props, not walkable architecture');
 assert.equal(mercado.awnings.count,3,'each stall gets one striped canopy instance');
 assert.ok(mercado.awnings.geometry.attributes.color,'awnings use vertex-coloured stripes');
 assert.ok(mercado.awnings.geometry.attributes.position.count<200,'the scalloped awning mesh stays low-poly');
 assert.equal(mercado.awnings.instanceMatrix.usage,T.DynamicDrawUsage,'only the cloth pose is dynamic');
 assert.ok(named('Detail lane catrina mercado papel picado flag')?.count===15,'five cut-paper flags hang from each stall');
 assert.equal(named('Detail lane pan de muerto pyramid')?.count,3,'three low-poly baskets of pan de muerto are instanced');
 assert.equal(named('Detail lane sugar skull riser')?.count,5,'sugar-skull risers stock the display shelves');

 const stalls=[];mercado.root.traverse(object=>{if(object.userData.marketStall)stalls.push(object);});
 assert.equal(stalls.length,3);
 const rowCenters=stalls.map(stall=>stall.getWorldPosition(new T.Vector3()));
 assert.ok(rowCenters.every(point=>point.x>85&&point.x<88&&point.z>-84&&point.z<-72),'the row sits on the east edge of the existing courtyard floor');
 const rowBounds=new T.Box3(),instance=new T.Matrix4(),worldMatrix=new T.Matrix4();
 mercado.root.traverse(object=>{
  if(!(object instanceof T.InstancedMesh))return;
  if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
  for(let i=0;i<object.count;i++){
   object.getMatrixAt(i,instance);
   worldMatrix.multiplyMatrices(object.matrixWorld,instance);
   rowBounds.union(new T.Box3().copy(object.geometry.boundingBox).applyMatrix4(worldMatrix));
  }
 });
 assert.ok(rowBounds.min.x>73&&rowBounds.max.x<88.6&&rowBounds.min.z>-84.25&&rowBounds.max.z<-71.75,'all stall props fit on the existing flagstone court');
});

test('merchandise and decorations stay static and inside the row draw-call and instance budgets',context=>{
 const batches=detailBatches();
 assert.ok(batches.length<12,`the props consume ${batches.length} static draws`);
 for(const batch of batches){
  assert.ok(batch.count>0,`${batch.name} has instances`);
  assert.equal(batch.instanceMatrix.usage,T.StaticDrawUsage,`${batch.name} remains static`);
  assert.equal(batch.castShadow,false,`${batch.name} adds no shadow casters`);
  assert.equal(batch.material.vertexColors,true,`${batch.name} carries low-poly art direction in vertex colours`);
  assert.ok(batch.boundingSphere?.radius>0,`${batch.name} has bounds for culling`);
 }
 assert.equal(mercado.budget.staticDrawCalls,batches.length);
 assert.ok(mercado.budget.drawCalls<=10,`static props plus the shared awning batch use ${mercado.budget.drawCalls} draws`);
 assert.ok(mercado.budget.instances<=40,`all merchandise, flags, stall frames and awnings use ${mercado.budget.instances} instances`);
 assert.equal(mercado.budget.instances,mercado.budget.staticInstances+mercado.awnings.count);
 context.diagnostic(`${mercado.budget.drawCalls} Mercado draws / ${mercado.budget.instances} instances (${mercado.budget.staticDrawCalls} static prop batches + one dynamic awning batch).`);
});

test('the awnings sway subtly only while motion is active and the row distance-culls',()=>{
 const near=new T.Vector3(86.8,2,-78);
 mercado.update(0,true,near);
 const initial=matrixAt(mercado.awnings,0),initialPosition=new T.Vector3(),initialRotation=new T.Quaternion(),initialScale=new T.Vector3();
 initial.decompose(initialPosition,initialRotation,initialScale);
 mercado.update(1.4,true,near);
 const moved=matrixAt(mercado.awnings,0),movedPosition=new T.Vector3(),movedRotation=new T.Quaternion(),movedScale=new T.Vector3();
 moved.decompose(movedPosition,movedRotation,movedScale);
 const sway=initialRotation.angleTo(movedRotation);
 assert.ok(sway>.001&&sway<.06,`the awning moves gently (${sway.toFixed(4)} radians)`);
 assert.ok(initialPosition.distanceTo(movedPosition)<1e-9,'the cloth pivots from its fixed support beam');
 const paused=matrixAt(mercado.awnings,0);
 mercado.update(3.1,false,near);
 assert.ok(paused.equals(matrixAt(mercado.awnings,0)),'paused motion leaves the awning matrix unchanged');
 mercado.update(3.2,true,new T.Vector3(500,4,500));
 assert.equal(mercado.root.visible,false,'the market row sleeps at a distance');
 mercado.update(3.2,false,near);
 assert.equal(mercado.root.visible,true,'nearby stalls return even when motion is paused');
});
