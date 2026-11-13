import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

test('small flames across a grid boundary receive one centered halo per instance',async()=>{
 const {createFlameHalos}=await import(await sourceURL(new URL('../src/world/glow.ts',import.meta.url).pathname));
 const root=new T.Group(),flame=new T.MeshBasicMaterial(),geometry=new T.BoxGeometry(.12,.24,.12);
 const group=new T.Group();group.position.set(3,2,-4);root.add(group);
 const batch=new T.InstancedMesh(geometry,flame,2),matrix=new T.Matrix4();
 matrix.makeTranslation(.15,.15,.15);batch.setMatrixAt(0,matrix);
 matrix.makeTranslation(1.15,.15,.15);batch.setMatrixAt(1,matrix);group.add(batch);
 const ring=new T.RingGeometry(2,2.3,24);root.add(new T.Mesh(ring,flame));
 const halos=createFlameHalos(root,flame);assert.equal(halos.count,2);
 const a=halos.points.geometry.getAttribute('position');
 for(let i=0;i<2;i++){
  assert.ok(Math.abs(a.getX(i)-(3.15+i))<1e-5);
  assert.ok(Math.abs(a.getY(i)-2.15)<1e-5);
  assert.ok(Math.abs(a.getZ(i)-(-3.85))<1e-5);
 }
 halos.dispose();geometry.dispose();ring.dispose();flame.dispose();batch.dispose();
});
