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
