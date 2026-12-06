import {packStaticPositions} from './pack-static-positions';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {random} from './materials';

/** A cempasúchil bloom: a ruffled pom rather than a daisy. One small shared geometry. */
export const pomGeo=(()=>{
  const geo=new T.SphereGeometry(1,10,7),pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.atan2(z,x),ruffle=1+.13*Math.sin(a*9+y*7)+.07*Math.sin(a*17-y*11);
    pos.setXYZ(i,x*ruffle,Math.max(-.35,y)*.62,z*ruffle);
  }
  geo.computeVertexNormals();return geo;
})();
// Eight triangles per petal: thousands lie on the ground, so each one has to be nearly free.
const petalGeo=(()=>{const g=new T.OctahedronGeometry(1,0);g.scale(1,.2,.62);return g;})();
// Use the existing eight faces, widened back into a bloom instead of a flat petal.
export const farPomGeometry=petalGeo.clone().scale(1,3.1,1.6);
const matrix=new T.Matrix4(),quat=new T.Quaternion(),euler=new T.Euler(),at=new T.Vector3(),size=new T.Vector3();

/** Loose petals lying where `place` puts them. One instanced draw, no shadows. */
export function petalCarpet(parent:T.Object3D,material:T.Material,count:number,place:(rng:()=>number,index:number)=>[number,number,number],seed=91){
  const rng=random(seed),mesh=new T.InstancedMesh(petalGeo,material,count);mesh.name='Marigold petal carpet';
  for(let i=0;i<count;i++){
    at.fromArray(place(rng,i));euler.set((rng()-.5)*.5,rng()*6.283,(rng()-.5)*.4);quat.setFromEuler(euler);const s=.03+rng()*.03;size.set(s,s,s);
    matrix.compose(at,quat,size);mesh.setMatrixAt(i,matrix);
  }
  mesh.castShadow=false;mesh.receiveShadow=false;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();parent.add(mesh);return mesh;
}
/** Marigold blooms at the given points; alternates between the supplied materials. */
export function pomScatter(parent:T.Object3D,materials:T.Material[],points:[number,number,number][],radius=.11,seed=37){
  const rng=random(seed);
  return materials.map((material,slot)=>{
    const mine=points.filter((_,i)=>i%materials.length===slot),mesh=new T.InstancedMesh(pomGeo,material,Math.max(1,mine.length));mesh.name='Cempasúchil blooms';
    mine.forEach((point,i)=>{at.fromArray(point);euler.set((rng()-.5)*.5,rng()*6.283,(rng()-.5)*.5);quat.setFromEuler(euler);const s=radius*(.75+rng()*.5);size.set(s,s,s);matrix.compose(at,quat,size);mesh.setMatrixAt(i,matrix);});
    mesh.count=mine.length;mesh.castShadow=false;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();parent.add(mesh);return mesh;
  });
}

/** Four original petals with one transform. The blossom's yellow eye still
 * uses its original position, scale and material in the caller. */
export function createBlossomCorolla(petal:T.BufferGeometry){
  const parts=Array.from({length:4},(_,i)=>{
    const angle=i*Math.PI*.5;
    return new T.BufferGeometry().copy(petal).scale(.64,.48,.64).translate(Math.cos(angle)*.4,0,Math.sin(angle)*.4);
  });
  const geometry=mergeGeometries(parts,false);
  parts.forEach(part=>part.dispose());
  if(!geometry)throw new Error('Could not bake the blossom petal template');
  return geometry;
}

/** Bake finished, non-moving ground scatter, retaining every triangle and its
 * existing shading. The saved instance slots are traded for fixed vertices.
 * Kept separate from live particles/foliage with animated instance matrices. */
export function bakeStaticPetalTail(source:T.InstancedMesh,count:number){
  const geo=source.geometry,parent=source.parent;
  const position=geo.getAttribute('position'),normal=geo.getAttribute('normal'),uv=geo.getAttribute('uv');
  const start=source.count-count;
  if(!parent||!position||!normal||!uv||count<1||start<0||!Number.isInteger(count)||
    source.morphTexture||Array.isArray(source.material)||source.material.transparent||
    geo.getAttribute('color')||source.material.vertexColors||source.customDepthMaterial||source.customDistanceMaterial||
    source.material.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
    source.instanceMatrix.usage!==T.StaticDrawUsage)return null;
  const n=position.count,vertices=n*count,pc=new Float32Array(vertices*3),nc=new Float32Array(vertices*3),uc=new Float32Array(vertices*2);
  const color=source.instanceColor?new Float32Array(vertices*3):null,tint=new T.Color();
  const sourceIndex=geo.index;
  const indices=sourceIndex?(vertices<=65536?new Uint16Array(sourceIndex.count*count):new Uint32Array(sourceIndex.count*count)):null;
  const instance=new T.Matrix4(),normalMatrix=new T.Matrix3(),p=new T.Vector3(),v=new T.Vector3();
  source.updateMatrix();
  for(let i=0;i<count;i++){
    source.getMatrixAt(start+i,instance);instance.premultiply(source.matrix);
    normalMatrix.getNormalMatrix(instance);
    if(color)source.getColorAt(start+i,tint);
    for(let j=0;j<n;j++){
      const k=i*n+j;
      p.fromBufferAttribute(position,j).applyMatrix4(instance).toArray(pc,k*3);
      v.fromBufferAttribute(normal,j).applyNormalMatrix(normalMatrix).toArray(nc,k*3);
      uc[k*2]=uv.getX(j);uc[k*2+1]=uv.getY(j);
      if(color)tint.toArray(color,k*3);
    }
    if(indices&&sourceIndex)for(let j=0;j<sourceIndex.count;j++)indices[i*sourceIndex.count+j]=i*n+sourceIndex.getX(j);
  }
  const baked=new T.BufferGeometry();
  baked.setAttribute('position',new T.BufferAttribute(pc,3));
  baked.setAttribute('normal',new T.BufferAttribute(nc,3));
  baked.setAttribute('uv',new T.BufferAttribute(uc,2));
  if(indices)baked.setIndex(new T.BufferAttribute(indices,1));
  const material=color?source.material.clone():source.material;
  // Coloured trails use the same material multiplier as instance colours.
  // Their polygon positions stay within the same sub-millimetre pack bound.
  const packing=color?packStaticPositions(baked):null;
  if(color){
    const normals=new T.Int16BufferAttribute(new Int16Array(vertices*3),3,true);
    const colors=new T.Uint16BufferAttribute(new Uint16Array(vertices*3),3,true);
    const uvs=new T.Float16BufferAttribute(new Uint16Array(vertices*2),2);
    for(let i=0;i<vertices;i++){
      normals.setXYZ(i,nc[i*3],nc[i*3+1],nc[i*3+2]);
      colors.setXYZ(i,color[i*3],color[i*3+1],color[i*3+2]);
      uvs.setXY(i,uc[i*2],uc[i*2+1]);
    }
    baked.setAttribute('normal',normals);
    baked.setAttribute('uv',uvs);
    baked.setAttribute('color',colors);
    material.vertexColors=true;
  }
  const result=new T.Mesh(baked,material);
  if(packing){result.position.copy(packing.center);result.scale.setScalar(packing.scale);}
  result.name=source.name+' fixed scatter';
  result.userData={...source.userData};
  result.castShadow=source.castShadow;result.receiveShadow=source.receiveShadow;
  result.layers.mask=source.layers.mask;result.renderOrder=source.renderOrder;
  result.frustumCulled=source.frustumCulled;result.visible=source.visible;
  parent.add(result);
  if(start){
    source.count=start;
    // The tail no longer occupies the GPU attribute or its CPU array.
    source.instanceMatrix=new T.InstancedBufferAttribute(
      (source.instanceMatrix.array as Float32Array).slice(0,start*16),16);
    source.instanceMatrix.needsUpdate=true;
    if(source.instanceColor){
      source.instanceColor=new T.InstancedBufferAttribute((source.instanceColor.array as Float32Array).slice(0,start*3),3);
      source.instanceColor.needsUpdate=true;
    }
    source.computeBoundingBox();source.computeBoundingSphere();
  }else{parent.remove(source);source.dispose();}
  return result;
}
