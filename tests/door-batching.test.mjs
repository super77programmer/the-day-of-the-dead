import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const load=file=>sourceURL(path.join(root,file)).then(url=>import(url));
function summary(group){
  const result={meshes:0,triangles:0};
  group.traverseVisible(o=>{if(o instanceof T.Mesh){
    result.meshes++;
    result.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
  }});
  return result;
}
test('door panels share draws without changing ornament geometry or hinge collision',async()=>{
  const {buildHomeDoor}=await load('src/world/home-door.ts');
  const palette={wood:new T.MeshStandardMaterial(),woodLight:new T.MeshStandardMaterial(),gold:new T.MeshStandardMaterial()};
  const reference=buildHomeDoor(new T.Group(),palette,{batch:false});
  const batched=buildHomeDoor(new T.Group(),palette);
  const arrival=new T.Vector3(0,2.65,7.9),street=new T.Vector3(0,1.75,-9.5);
  reference.update(arrival);batched.update(arrival);
  assert.deepEqual(summary(batched.group),summary(reference.group));
  assert.equal(summary(reference.group).meshes,26);
  reference.update(street);batched.update(street);
  assert.equal(summary(batched.group).meshes,12);
  assert.equal(summary(batched.group).triangles,summary(reference.group).triangles);
  for(const position of [[0,1.75,-9.5],[-.4,1.75,-21],[-3.85,1.75,-21],[-7,1.75,-20],[-15,1.75,-21]]){
    const camera=new T.Vector3(...position);
    reference.update(camera);batched.update(camera);
    assert.deepEqual(batched.bounds,reference.bounds);
    for(let i=0;i<2;i++){
      const truthful=new T.Box3().setFromObject(reference.group.children[i]);
      assert.deepEqual([batched.bounds[i].minX,batched.bounds[i].maxX,batched.bounds[i].minZ,batched.bounds[i].maxZ],
        [truthful.min.x,truthful.max.x,truthful.min.z,truthful.max.z]);
    }
  }
});
