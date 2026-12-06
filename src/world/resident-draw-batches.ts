import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cloneGeometry,ensureIndexed} from './objects';

type Part={mesh:T.Mesh; joint:T.Group};
const authored=new WeakMap<T.Object3D,Part[]>();
/** Only the originally authored clothes and limb meshes can move into a skin.
 * Faces (including blinking lids) and later-added interactions stay separate. */
export function rememberResidentParts(root:T.Group,joints:T.Group[]){
  authored.set(root,joints.flatMap(joint=>joint.children.flatMap(mesh=>
    mesh instanceof T.Mesh&&!mesh.name&&!mesh.children.length?[{mesh,joint}]:[])));
}

export function combineResidentDraws(root:T.Object3D){
  const sources=authored.get(root);
  if(!sources)return;
  authored.delete(root);
  const sets=new Map<string,Part[]>();
  for(const p of sources){
    const {mesh,joint}=p,mat=mesh.material;
    if(mesh.parent!==joint||!mesh.visible||mesh.name||mesh.children.length||Array.isArray(mat)||!mat.visible||
      mat.transparent||mat.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
      mesh instanceof T.SkinnedMesh||mesh instanceof T.InstancedMesh||mesh.customDepthMaterial||mesh.customDistanceMaterial||
      Object.keys(mesh.geometry.morphAttributes).length||mesh.geometry.drawRange.count!==Infinity)continue;
    let valid=true;
    for(let n:T.Object3D|null=mesh;n&&n!==root;n=n.parent){
      if(!n.visible||n.userData.cityZone!==undefined&&n.userData.cityZone!==root.userData.cityZone){valid=false;break;}
    }
    if(!valid)continue;
    const layout=Object.entries((mesh.geometry as T.BufferGeometry).attributes).map(([name,a])=>[name,a.array.constructor.name,a.itemSize,a.normalized]).sort();
    const key=JSON.stringify([mat.uuid,mesh.castShadow,mesh.receiveShadow,mesh.renderOrder,mesh.layers.mask,layout]);
    const set=sets.get(key)??[];set.push(p);sets.set(key,set);
  }
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  const joints=[...new Set(sources.map(p=>p.joint))];
  const bones=joints.map(joint=>{const bone=new T.Bone();joint.add(bone);return bone;});
  root.updateWorldMatrix(true,true);
  const skeleton=new T.Skeleton(bones);
  const created:T.SkinnedMesh[]=[];
  for(const set of sets.values()){
    if(set.length<2||new Set(set.map(p=>p.joint)).size<2)continue;
    const parts=set.map(({mesh,joint})=>{
      const geometry=ensureIndexed(cloneGeometry(mesh.geometry).applyMatrix4(inverse.clone().multiply(mesh.matrixWorld)));
      const count=geometry.getAttribute('position').count;
      const index=new Uint8Array(count*4),weight=new Uint8Array(count*4);
      const bone=joints.indexOf(joint);
      for(let i=0;i<count;i++){index[i*4]=bone;weight[i*4]=255;}
      geometry.setAttribute('skinIndex',new T.Uint8BufferAttribute(index,4));
      geometry.setAttribute('skinWeight',new T.Uint8BufferAttribute(weight,4,true));
      return geometry;
    });
    const combined=mergeGeometries(parts,false);
    parts.forEach(g=>g.dispose());
    if(!combined)continue;
    const reference=set[0].mesh;
    const mesh=new T.SkinnedMesh(combined,reference.material);
    mesh.name='Resident clothing and limbs';
    mesh.castShadow=reference.castShadow;mesh.receiveShadow=reference.receiveShadow;
    mesh.renderOrder=reference.renderOrder;mesh.layers.mask=reference.layers.mask;
    mesh.userData={...reference.userData};
    // Room and crowd culling still run normally. This near-body bound has
    // generous clearance for the independent walk, kneel and gesture poses.
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.8,0),2.1);
    root.add(mesh);
    mesh.bind(skeleton,root.matrixWorld);
    set.forEach(({mesh:original})=>original.removeFromParent());
    created.push(mesh);
  }
  if(!created.length){bones.forEach(b=>b.removeFromParent());skeleton.dispose();return;}
  return ()=>{for(const mesh of created)mesh.geometry.dispose();skeleton.dispose();};
}
