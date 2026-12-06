import * as T from 'three';

/** The flags share an alpha mask and wind; only their per-instance tint differs. */
export function buildTownFlagBatches(parent:T.Object3D,flags:T.Mesh[],base:T.MeshStandardMaterial){
  const material=base.clone();
  material.color.set(0xffffff);
  const sway={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.uPaperTime=sway;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uPaperTime;');
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += sin(uPaperTime * 1.35 + position.y * 2.4 + position.x * 1.7) * max(0.0, position.y + 0.5) * 0.075;\ntransformed.z += cos(uPaperTime * 0.9 + position.x * 2.1) * max(0.0, position.y + 0.5) * 0.035;');
  };
  material.customProgramCacheKey=()=> 'papel-picado-sway-instanced-colour';
  const batches:{batch:T.InstancedMesh;source:T.Mesh[];sphere:T.Sphere}[]=[];
  for(const zone of ['S','N','H'] as const){
    const source=flags.filter(f=>(f.position.x<-4.2?'H':f.position.z<-26?'N':'S')===zone);
    if(!source.length)continue;
    const batch=new T.InstancedMesh(new T.PlaneGeometry(1,1,3,6),material,source.length);
    batch.name=`Town papel picado ${zone}`;
    const bounds=new T.Box3();
    source.forEach((flag,i)=>{
      const {width,height}=(flag.geometry as T.PlaneGeometry).parameters;
      flag.scale.set(width,height,1);
      flag.updateMatrix();
      batch.setMatrixAt(i,flag.matrix);
      batch.setColorAt(i,(flag.material as T.MeshStandardMaterial).color);
      bounds.expandByPoint(flag.position);
      parent.remove(flag);
      flag.geometry.dispose();
    });
    const sphere=bounds.getBoundingSphere(new T.Sphere());sphere.radius+=1.5;
    batch.boundingSphere=sphere;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.frustumCulled=true;parent.add(batch);
    batches.push({batch,source,sphere});
  }
  return {batches,sway};
}
