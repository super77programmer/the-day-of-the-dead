import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {cloneGeometry,ensureIndexed} from './objects';

/**
 * Static, instanced detail props.
 *
 * Round 20 keeps the town's draw budget: nothing here creates a per-prop mesh, a
 * particle system or a second material. Every prop template is one merged,
 * vertex-coloured low-poly geometry; everything placed from it becomes ONE
 * InstancedMesh per template, with static draw usage, no shadow casting and a
 * precomputed bounding sphere so the existing frustum/distance culling and the
 * `scene-stability` visibility guarantees keep working unchanged.
 *
 * Placements are converted into the builder root's local space at build time, so
 * the neighborhood's material/zone batching pass (which re-parents InstancedMesh
 * with baked matrices) leaves them exactly where they were authored.
 */
export type PropPlacement={
  x:number;y:number;z:number;
  ry?:number;rx?:number;rz?:number;
  s?:number;sx?:number;sy?:number;sz?:number;
};

/** One material for every prop in the lane: art-directed colours ride on the vertices. */
const propColourMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:.02,side:T.DoubleSide});
propColourMaterial.name='Detail lane instanced prop colour';

export function tintGeometry(geometry:T.BufferGeometry,color:T.ColorRepresentation){
  const tint=new T.Color(color),count=geometry.attributes.position.count,existing=geometry.getAttribute('color') as T.BufferAttribute|undefined;
  if(existing){
    // Already-coloured source (e.g. the shared pan de muerto bake): the tint multiplies,
    // so '#ffffff' keeps the authored crust and icing instead of flattening them.
    for(let i=0;i<count;i++){existing.setXYZ(i,existing.getX(i)*tint.r,existing.getY(i)*tint.g,existing.getZ(i)*tint.b);}
    existing.needsUpdate=true;
    return geometry;
  }
  const colors=new Float32Array(count*3);
  for(let i=0;i<count;i++){colors[i*3]=tint.r;colors[i*3+1]=tint.g;colors[i*3+2]=tint.b;}
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  return geometry;
}

/** A tinted, transformed copy of a primitive, ready to merge into a template. */
export function propPiece(geometry:T.BufferGeometry,color:T.ColorRepresentation,x:number,y:number,z:number,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0){
  const piece=ensureIndexed(cloneGeometry(geometry));
  if(rx)piece.rotateX(rx);if(ry)piece.rotateY(ry);if(rz)piece.rotateZ(rz);
  piece.scale(sx,sy,sz);piece.translate(x,y,z);
  return tintGeometry(piece,color);
}

const templates=new Map<string,T.BufferGeometry>();
/** Register an already-baked vertex-coloured geometry (e.g. the shared sugar skull). */
export function defineProp(key:string,geometry:T.BufferGeometry){templates.set(key,geometry);return key;}
export function propTemplate(key:string,build:()=>T.BufferGeometry[]){
  let geometry=templates.get(key);
  if(!geometry){
    const parts=build().map(part=>{ensureIndexed(part);part.deleteAttribute('uv');return part;});
    const merged=mergeGeometries(parts,false);
    parts.forEach(part=>part.dispose());
    if(!merged)throw new Error(`prop template ${key} did not merge`);
    geometry=mergeVertices(merged,1e-7);
    merged.dispose();
    // A template is shared by every placement. Pack only non-transformed
    // attributes; positions and index topology retain full precision.
    const normal=geometry.getAttribute('normal'),color=geometry.getAttribute('color');
    if(normal?.itemSize===3){
      const packed=new T.Int16BufferAttribute(new Int16Array(normal.count*3),3,true);
      for(let i=0;i<normal.count;i++)packed.setXYZ(i,normal.getX(i),normal.getY(i),normal.getZ(i));
      geometry.setAttribute('normal',packed);
    }
    if(color?.itemSize===3&&color.array.every(v=>v>=0&&v<=1)){
      const packed=new T.Uint16BufferAttribute(new Uint16Array(color.count*3),3,true);
      for(let i=0;i<color.count;i++)packed.setXYZ(i,color.getX(i),color.getY(i),color.getZ(i));
      geometry.setAttribute('color',packed);
    }
    templates.set(key,geometry);
  }
  return geometry;
}
export function propGeometry(key:string){
  const geometry=templates.get(key);
  if(!geometry)throw new Error(`prop template ${key} was never defined`);
  return geometry;
}

export class InstancedProps{
  private root:T.Object3D;
  private batches=new Map<string,T.Matrix4[]>();
  constructor(root:T.Object3D){this.root=root;}
  /** The builder root these placements are baked into (for district-wide props). */
  get rootGroup(){return this.root;}
  private localMatrix(spot:PropPlacement){
    const euler=new T.Euler(spot.rx??0,spot.ry??0,spot.rz??0,'YXZ');
    const quaternion=new T.Quaternion().setFromEuler(euler),scale=spot.s??1;
    return new T.Matrix4().compose(
      new T.Vector3(spot.x,spot.y,spot.z),
      quaternion,
      new T.Vector3(spot.sx??scale,spot.sy??scale,spot.sz??scale),
    );
  }
  private toRoot(world:T.Matrix4){
    this.root.updateWorldMatrix(true,false);
    const inverse=new T.Matrix4().copy(this.root.matrixWorld).invert();
    return world.clone().premultiply(inverse);
  }
  /** A placement already expressed in the builder root's local space. */
  addWorld(key:string,spot:PropPlacement){
    const list=this.batches.get(key)??[];list.push(this.toRoot(this.localMatrix(spot)));this.batches.set(key,list);
    return this;
  }
  /** A placement in `parent`'s local space, baked through its current world transform. */
  addOn(parent:T.Object3D,key:string,spot:PropPlacement){
    parent.updateWorldMatrix(true,false);
    const world=parent.matrixWorld.clone().multiply(this.localMatrix(spot));
    const list=this.batches.get(key)??[];list.push(this.toRoot(world));this.batches.set(key,list);
    return this;
  }
  get instanceCount(){let total=0;for(const list of this.batches.values())total+=list.length;return total;}
  get templateCount(){return this.batches.size;}
  /**
   * One InstancedMesh per template. Static draw usage means the GPU buffer is
   * uploaded once and never re-written: these props do not sway, flicker or
   * breathe, by design (those systems belong to other lanes).
   */
  flush():T.InstancedMesh[]{
    const batches:T.InstancedMesh[]=[];
    for(const [key,matrices] of this.batches){
      if(!matrices.length)continue;
      const geometry=propGeometry(key);
      const mesh=new T.InstancedMesh(geometry,propColourMaterial,matrices.length);
      mesh.name=`Detail lane ${key}`;
      mesh.instanceMatrix.setUsage(T.StaticDrawUsage);
      mesh.castShadow=false;mesh.receiveShadow=true;
      matrices.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();mesh.computeBoundingBox();
      this.root.add(mesh);
      batches.push(mesh);
    }
    this.batches.clear();
    return batches;
  }
}

/** Consolidate baked, opaque props with the same geometry and material. Keep
 * different render state separate and carry across every authored placement. */
function consolidateOpaqueInstances(root:T.Object3D,ownerOf:(mesh:T.InstancedMesh)=>string|undefined){
  const sets=new Map<string,T.InstancedMesh[]>(),matrix=new T.Matrix4();
  for(const mesh of root.children){
    if(!(mesh instanceof T.InstancedMesh)||Array.isArray(mesh.material)||mesh.material.transparent||
      mesh.morphTexture||!mesh.visible||!mesh.count)continue;
    const owner=ownerOf(mesh);
    if(owner===undefined)continue;
    if(!mesh.boundingSphere)mesh.computeBoundingSphere();
    const key=[owner,mesh.geometry.uuid,mesh.material.uuid,!!mesh.instanceColor,mesh.castShadow,mesh.receiveShadow,
      mesh.renderOrder,mesh.frustumCulled,mesh.layers.mask].join(':');
    const set=sets.get(key)??[];
    set.push(mesh);sets.set(key,set);
  }
  for(const set of sets.values()){
    if(set.length<2)continue;
    const first=set[0];
    const mesh=new T.InstancedMesh(first.geometry,first.material,set.reduce((n,b)=>n+b.count,0));
    mesh.name=first.name;mesh.userData={...first.userData};mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
    mesh.renderOrder=first.renderOrder;mesh.frustumCulled=first.frustumCulled;mesh.layers.mask=first.layers.mask;
    let i=0;
    const color=new T.Color();
    for(const source of set){
      for(let j=0;j<source.count;j++){
        source.getMatrixAt(j,matrix);
        matrix.premultiply(source.matrix);
        mesh.setMatrixAt(i,matrix);
        if(source.instanceColor){source.getColorAt(j,color);mesh.setColorAt(i,color);}
        i++;
      }
      root.remove(source);
      source.dispose();
    }
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();mesh.computeBoundingBox();
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    root.add(mesh);
  }
}

export function consolidateDetailProps(root:T.Object3D){
  consolidateOpaqueInstances(root,mesh=>mesh.name.startsWith('Detail lane ')&&mesh.material===propColourMaterial?'detail':undefined);
}
export function consolidateHomeFurniture(root:T.Object3D){
  const furniture=new Set(['bookcase volumes','chair stretchers','chair back slats','equipale leather thongs','curtain tie bands']);
  consolidateOpaqueInstances(root,mesh=>furniture.has(mesh.name)&&['home','upper-home'].includes(mesh.userData.cityZone)?
    mesh.userData.cityZone+':'+mesh.name:undefined);
}
