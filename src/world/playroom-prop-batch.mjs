import {Mesh, InstancedMesh, SkinnedMesh} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Bake opaque decorations into the coordinate system of the moving prop.
 * Keep the same material, UVs, normals, shadow flags and rigid parent. Do not
 * touch named/interactive pieces, grip transforms, or transparent sort order. */
export function mergePlayroomPropPaint(prop){
 const batches=new Map();
 for(const mesh of prop.children){
  if(!(mesh instanceof Mesh)||mesh instanceof InstancedMesh||mesh instanceof SkinnedMesh||
    mesh.name||mesh.children.length||Object.keys(mesh.userData).length||!mesh.visible||
    Array.isArray(mesh.material)||mesh.material.transparent||mesh.material.opacity!==1||
    mesh.customDepthMaterial||mesh.customDistanceMaterial||mesh.geometry.drawRange.count!==Infinity||
    Object.keys(mesh.geometry.morphAttributes).length||!mesh.geometry.attributes.position||
    Object.values(mesh.geometry.attributes).some(a=>a.isInterleavedBufferAttribute))continue;
  const attributes=Object.entries(mesh.geometry.attributes).sort(([a],[b])=>a.localeCompare(b)).map(([name,a])=>[name,a.itemSize,a.normalized,a.array?.constructor.name]);
  const key=JSON.stringify([mesh.material.uuid,mesh.castShadow,mesh.receiveShadow,mesh.frustumCulled,mesh.renderOrder,mesh.layers.mask,attributes]);
  const list=batches.get(key)??[];list.push(mesh);batches.set(key,list);
 }
 for(const list of batches.values()){
  if(list.length<2)continue;
  const parts=list.map(mesh=>{
   mesh.updateMatrix();
   const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrix);
   if(!geometry.index)geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i));
   return geometry;
  });
  const geometry=mergeGeometries(parts,false);
  parts.forEach(part=>part.dispose());
  if(!geometry)continue;
  const ref=list[0],batch=new Mesh(geometry,ref.material);
  batch.name='Baked Playroom prop paint';
  batch.castShadow=ref.castShadow;batch.receiveShadow=ref.receiveShadow;
  batch.frustumCulled=ref.frustumCulled;batch.renderOrder=ref.renderOrder;batch.layers.mask=ref.layers.mask;
  prop.remove(...list);prop.add(batch);
 }
}
