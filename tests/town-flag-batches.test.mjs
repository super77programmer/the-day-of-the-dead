import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
test('each banner zone keeps its geometry, tint, cutout shader and motion state in one draw',async()=>{
  const {buildTownFlagBatches}=await import(await sourceURL(path.join(root,'src/world/town-flag-batches.ts')));
  const mask=new T.Texture(),parent=new T.Group();
  const red=new T.MeshStandardMaterial({color:'#e63980',alphaMap:mask,alphaTest:.5,side:T.DoubleSide,roughness:.85});
  const teal=red.clone();teal.color.set('#39afab');
  const spots=[[0,3,-8],[1,3,-8],[0,4,-30],[-8,2.5,-20]];
  const flags=spots.map(([x,y,z],i)=>{
    const material=i%2?teal:red;
    const flag=new T.Mesh(new T.PlaneGeometry(.62,.8,3,6),material);
    flag.position.set(x,y,z);parent.add(flag);return flag;
  });
  const {batches,sway}=buildTownFlagBatches(parent,flags,red);
  assert.deepEqual(batches.map(({batch})=>[batch.name,batch.count]),[['Town papel picado S',2],['Town papel picado N',1],['Town papel picado H',1]]);
  assert.equal(parent.children.length,3);
  const {batch,source}=batches[0];
  assert.deepEqual(source,flags.slice(0,2));
  assert.equal(batch.material.alphaMap,mask);
  assert.equal(batch.material.alphaTest,.5);
  assert.equal(batch.material.side,T.DoubleSide);
  assert.equal(batch.material.roughness,.85);
  assert.equal(batch.material.color.getHex(),0xffffff);
  const tint=new T.Color(),matrix=new T.Matrix4();
  for(let i=0;i<batch.count;i++){
    batch.getColorAt(i,tint);
    assert.ok(tint.toArray().every((value,j)=>Math.abs(value-source[i].material.color.toArray()[j])<1e-6));
    batch.getMatrixAt(i,matrix);
    assert.ok(matrix.elements.every((value,j)=>Math.abs(value-source[i].matrix.elements[j])<1e-6));
  }
  const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>'};
  batch.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.uPaperTime,sway);
  assert.match(shader.vertexShader,/transformed\.x.*sin\(uPaperTime/);
});
