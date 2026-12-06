import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

type Batch={material:T.Material;geos:T.BufferGeometry[];name?:string;shadow?:boolean};
const paletteLimit=16;
const perFinish=new Set(['color','roughness','metalness','emissive','emissiveIntensity']);
const identity=new Set(['id','uuid','name','version','_alphaTest','userData']);

function finishKey(m:T.Material){
  if(Object.getPrototypeOf(m)!==T.MeshStandardMaterial.prototype||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||
    m.customProgramCacheKey!==T.Material.prototype.customProgramCacheKey)return null;
  const p=m as T.MeshStandardMaterial;
  if(p.transparent||!p.visible||p.alphaTest||p.alphaHash||p.opacity!==1||p.vertexColors||p.displacementMap||
    p.emissiveMap||Object.keys(p.userData).length)return null;
  // A headless audit has no procedural canvas for some workshop textures.
  // Keep different authored Foundry surface families separate even then.
  const family=p.name.startsWith('Foundry ')?p.name.split(/[ ·#]/)[1]:'';
  const settings=Object.keys(p).filter(k=>!perFinish.has(k)&&!identity.has(k)).sort().map(key=>{
    const value=(p as unknown as Record<string,unknown>)[key];
    if(value instanceof T.Texture)return [key,value.uuid];
    if(value instanceof T.Vector2)return [key,value.toArray()];
    return [key,value];
  });
  return JSON.stringify([family,settings]);
}

export function staticFinishMaterial(materials:T.MeshStandardMaterial[],finishEnds:number[]){
  const first=materials[0],result=first.clone();
  const colors=materials.map(m=>m.color.clone());
  const surfaces=materials.map(m=>new T.Vector2(m.roughness,m.metalness));
  const glow=materials.map(m=>m.emissive.clone().multiplyScalar(m.emissiveIntensity));
  result.name='Static finish palette';
  result.color.set(0xffffff);
  result.customProgramCacheKey=()=>`static-finish-v2-${materials.length}`;
  result.onBeforeCompile=shader=>{
    shader.uniforms.uFinishColor={value:colors};
    shader.uniforms.uFinishSurface={value:surfaces};
    shader.uniforms.uFinishGlow={value:glow};
    shader.uniforms.uFinishEnds={value:finishEnds};
    shader.vertexShader=`uniform int uFinishEnds[${materials.length}];\nvarying float vStaticFinishSlot;\n`+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vStaticFinishSlot=0.0;
        for(int i=0;i<${materials.length-1};i++){
          if(gl_VertexID<uFinishEnds[i])break;
          vStaticFinishSlot=float(i+1);
        }`);
    shader.fragmentShader=`uniform vec3 uFinishColor[${materials.length}];\nuniform vec2 uFinishSurface[${materials.length}];\nuniform vec3 uFinishGlow[${materials.length}];\nvarying float vStaticFinishSlot;\n`+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=uFinishColor[finishIndex];')
      .replace('vec3 totalEmissiveRadiance = emissive;','int finishIndex=int(vStaticFinishSlot+0.5);\nvec3 totalEmissiveRadiance=uFinishGlow[finishIndex];')
      .replace('#include <roughnessmap_fragment>',T.ShaderChunk.roughnessmap_fragment.replace('= roughness;', '= uFinishSurface[finishIndex].x;'))
      .replace('#include <metalnessmap_fragment>',T.ShaderChunk.metalnessmap_fragment.replace('= metalness;', '= uFinishSurface[finishIndex].y;'));
  };
  return result;
}

/** Join opaque static surfaces that use identical textures and render state.
 * Per-face finish slots preserve their original colour, roughness and glow. */
export function combineStaticFinishes(
  batches:Map<string,Batch>,casts:(name:string,material:T.Material)=>boolean,extraTownFinishes=false,
){
  const steps=combineStaticFinishSteps(batches,casts,extraTownFinishes);
  while(!steps.next().done){/* synchronous tooling */}
}
export function* combineStaticFinishSteps(
  batches:Map<string,Batch>,casts:(name:string,material:T.Material)=>boolean,
  extraTownFinishes=false,
){
  const bins=new Map<string,{key:string;name:string;material:T.MeshStandardMaterial;shadow:boolean;geos:T.BufferGeometry[]}[]>();
  for(const [key,batch] of batches){
    const name=key.slice(0,-batch.material.uuid.length);
    if(!/^(home|upper-home|crossing)(:|$)/.test(name)&&
      !(extraTownFinishes&&/^(?:street-(?:north|south)|plaza|plazuela|family-avenue|lantern-quarter|city-(?:street-blocks|distant-blocks|backlots))(?::|$)/.test(name)))continue;
    const state=finishKey(batch.material);if(!state)continue;
    if(batch.geos.some(g=>Object.keys(g.morphAttributes).length||Object.keys(g.attributes).sort().join(',')!=='normal,position,uv'))continue;
    const shadow=casts(name,batch.material);
    const signature=JSON.stringify([name,shadow,state]);
    const bin=bins.get(signature)??[];
    bin.push({key,name,material:batch.material as T.MeshStandardMaterial,shadow,geos:batch.geos});bins.set(signature,bin);
  }
  for(const entries of bins.values())for(let i=0;i<entries.length;i+=paletteLimit){
    const group=entries.slice(i,i+paletteLimit);
    if(group.length<2)continue;
    // Each material's vertices occupy a contiguous run. The vertex ID
    // selects the finish without allocating a per-vertex palette attribute.
    const first=group[0],geos:T.BufferGeometry[]=[],ends:number[]=[];
    let offset=0;
    for(const entry of group){
      yield;
      const merged=mergeGeometries(entry.geos,false);
      if(!merged)break;
      const welded=mergeVertices(merged,1e-7);
      merged.dispose();geos.push(welded);
      offset+=welded.getAttribute('position').count;
      ends.push(offset);
    }
    if(geos.length!==group.length){geos.forEach(g=>g.dispose());continue;}
    for(const entry of group){batches.delete(entry.key);entry.geos.forEach(g=>g.dispose());}
    const material=staticFinishMaterial(group.map(o=>o.material),ends);
    batches.set(first.name+material.uuid,{material,geos,name:first.name,shadow:first.shadow});
  }
}
