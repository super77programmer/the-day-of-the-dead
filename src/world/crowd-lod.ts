import * as T from 'three';
import {compactCrowdPart,proxyTriangles,CROWD_PROXY_TARGET_TRIANGLES} from './crowd-proxy-geometry';

/**
 * Distance level-of-detail for articulated figures and small props.
 *
 * Residents are assembled from 20–80 separate meshes so that limbs, faces and
 * instruments can move. Up close that detail is worth its cost; across a plaza
 * it is hundreds of draw calls for figures a few dozen pixels tall. For every
 * figure-sized subtree this module bakes one vertex-coloured proxy mesh of the
 * rest pose. Beyond the switch distance the proxy is drawn instead of the
 * parts. The proxy is parented to the figure's root, so walking, turning and
 * dancing in place continue; only limb articulation pauses at range.
 */
const MIN_PARTS=8,MAX_FOOTPRINT=3.2,MAX_HEIGHT=3.6,MIN_PART_SIZE=.04;
export const CROWD_LOD_DISTANCE=30,CROWD_LOD_HYSTERESIS=4;

type Entry={root:T.Object3D;parts:T.Object3D[];shown:boolean[];proxies:T.Mesh[];far:boolean;near:boolean};
type Info={meshes:number;box:T.Box3;supported:boolean};

const litMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0});litMaterial.name='Crowd distance proxy';
const glowMaterial=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});glowMaterial.name='Crowd distance proxy glow';
const scratchBox=new T.Box3(),scratchSize=new T.Vector3(),scratchMatrix=new T.Matrix4(),scratchNormal=new T.Matrix3(),scratchColor=new T.Color(),v=new T.Vector3();

function colored(material:T.Material):material is T.Material&{color:T.Color}{return (material as {color?:unknown}).color instanceof T.Color;}
function supportedMesh(o:T.Mesh){
  if(o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh||Array.isArray(o.material))return false;
  const m=o.material;
  return colored(m)&&!m.transparent&&m.opacity===1&&!m.alphaTest&&!(m as T.MeshStandardMaterial).alphaMap&&!!o.geometry.attributes.position&&!o.geometry.morphAttributes.position;
}
/** A glowing part (flame, bulb, lit lantern) keeps its unlit brightness in the proxy. */
function glowColor(m:T.Material&{color:T.Color}){
  if(m instanceof T.MeshBasicMaterial)return m.toneMapped===false?scratchColor.copy(m.color):null;
  const s=m as T.MeshStandardMaterial;
  if(s.emissive&&s.emissiveIntensity>0){const e=Math.max(s.emissive.r,s.emissive.g,s.emissive.b)*s.emissiveIntensity;if(e>.45)return scratchColor.copy(s.emissive).multiplyScalar(s.emissiveIntensity).add(s.color);}
  return null;
}

function measure(o:T.Object3D,infos:Map<T.Object3D,Info>):Info{
  const info:Info={meshes:0,box:new T.Box3(),supported:true};
  if(o instanceof T.Mesh){
    if(supportedMesh(o)){
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      info.meshes=1;info.box.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld);
    }else info.supported=false;
  }else if((o as T.Light).isLight||(o as T.Sprite).isSprite||(o as T.Line).isLine||(o as T.Points).isPoints)info.supported=false;
  for(const child of o.children){const c=measure(child,infos);info.meshes+=c.meshes;info.supported&&=c.supported;if(!c.box.isEmpty())info.box.union(c.box);}
  infos.set(o,info);return info;
}

function bake(root:T.Object3D,parts:T.Mesh[]){
  const inverse=new T.Matrix4().copy(root.matrixWorld).invert();
  const budgetRatio=Math.min(1,CROWD_PROXY_TARGET_TRIANGLES/Math.max(1,parts.reduce((n,mesh)=>n+proxyTriangles(mesh.geometry),0)));
  const buckets={lit:{parts:[] as {mesh:T.Mesh;geometry:T.BufferGeometry;color:T.Color}[],vertices:0,indices:0},glow:{parts:[] as {mesh:T.Mesh;geometry:T.BufferGeometry;color:T.Color}[],vertices:0,indices:0}};
  for(const mesh of parts){
    const g=mesh.geometry;scratchBox.copy(g.boundingBox!).applyMatrix4(mesh.matrixWorld).getSize(scratchSize);
    if(Math.max(scratchSize.x,scratchSize.y,scratchSize.z)<MIN_PART_SIZE)continue;
    const material=mesh.material as T.Material&{color:T.Color},glow=glowColor(material);
    // Painted eyes, lips and teeth are a few pixels at this range and would bake as white: leave them out.
    if(material.name==='Character fine detail')continue;
    const bucket=glow?buckets.glow:buckets.lit;
    // Emissive silhouettes, fine props and all near meshes keep their original geometry.
    const geometry=glow?g:compactCrowdPart(g,Math.max(16,Math.round(proxyTriangles(g)*budgetRatio)));
    bucket.parts.push({mesh,geometry,color:(glow??material.color).clone()});
    bucket.vertices+=geometry.attributes.position.count;bucket.indices+=geometry.index?geometry.index.count:geometry.attributes.position.count;
  }
  const out:T.Mesh[]=[];
  for(const [kind,bucket] of Object.entries(buckets)){
    if(!bucket.vertices)continue;
    const position=new Float32Array(bucket.vertices*3),normal=new Float32Array(bucket.vertices*3),color=new Float32Array(bucket.vertices*3);
    const index=bucket.vertices>65535?new Uint32Array(bucket.indices):new Uint16Array(bucket.indices);
    let vo=0,io=0;
    for(const {mesh,geometry:g,color:c} of bucket.parts){
      const pos=g.attributes.position,nor=g.attributes.normal;
      scratchMatrix.multiplyMatrices(inverse,mesh.matrixWorld);scratchNormal.getNormalMatrix(scratchMatrix);
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i).applyMatrix4(scratchMatrix);position[(vo+i)*3]=v.x;position[(vo+i)*3+1]=v.y;position[(vo+i)*3+2]=v.z;
        if(nor)v.fromBufferAttribute(nor,i).applyMatrix3(scratchNormal).normalize();else v.set(0,1,0);
        normal[(vo+i)*3]=v.x;normal[(vo+i)*3+1]=v.y;normal[(vo+i)*3+2]=v.z;
        color[(vo+i)*3]=c.r;color[(vo+i)*3+1]=c.g;color[(vo+i)*3+2]=c.b;
      }
      if(g.index)for(let i=0;i<g.index.count;i++)index[io++]=g.index.getX(i)+vo;
      else for(let i=0;i<pos.count;i++)index[io++]=i+vo;
      vo+=pos.count;
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(position,3));geometry.setAttribute('normal',new T.BufferAttribute(normal,3));geometry.setAttribute('color',new T.BufferAttribute(color,3));
    geometry.setIndex(new T.BufferAttribute(index,1));geometry.computeBoundingSphere();
    // Limbs keep moving on the hidden parts, so leave generous room around the rest pose.
    if(geometry.boundingSphere)geometry.boundingSphere.radius+=.6;
    const proxy=new T.Mesh(geometry,kind==='glow'?glowMaterial:litMaterial);
    proxy.name='Distance proxy';proxy.userData.crowdProxy=true;proxy.castShadow=false;proxy.receiveShadow=false;proxy.visible=false;proxy.matrixAutoUpdate=false;
    out.push(proxy);
  }
  return out;
}

type FoldNear=(root:T.Object3D)=>(()=>void)|undefined;
export function createCrowdLod(container:T.Object3D,exclude?:(o:T.Object3D)=>boolean,foldNear?:FoldNear){
  const build=buildCrowdLod(container,exclude,foldNear);
  for(;;){const step=build.next();if(step.done)return step.value;}
}
export function* buildCrowdLod(container:T.Object3D,exclude:(o:T.Object3D)=>boolean=()=>false,foldNear?:FoldNear){
  container.updateMatrixWorld(true);
  const infos=new Map<T.Object3D,Info>(),entries:Entry[]=[];
  measure(container,infos);
  let parts=0;
  const cleanups:(()=>void)[]=[];
  function* visit(o:T.Object3D):Generator<void>{
    if(o instanceof T.Mesh||exclude(o))return;
    const info=infos.get(o)!;
    if(info.meshes<MIN_PARTS)return;
    info.box.getSize(scratchSize);
    if(o!==container&&info.supported&&Math.max(scratchSize.x,scratchSize.z)<=MAX_FOOTPRINT&&scratchSize.y<=MAX_HEIGHT){
      const meshes:T.Mesh[]=[];
      // Parts hidden at build time (alternate props) stay out of the proxy.
      const collect=(c:T.Object3D)=>{if(!c.visible)return;if(c instanceof T.Mesh)meshes.push(c);c.children.forEach(collect);};
      o.children.forEach(collect);
      const proxies=bake(o,meshes);
      if(!proxies.length)return;
      // The figure's own children keep their order and parent, so code that addresses limbs by position still works.
      const cleanup=foldNear?.(o);
      if(cleanup)cleanups.push(cleanup);
      const own=[...o.children];
      o.add(...proxies);
      entries.push({root:o,parts:own,shown:own.map(c=>c.visible),proxies,far:false,near:false});parts+=info.meshes;
      yield;
      return;
    }
    for(const child of [...o.children])yield* visit(child);
  }
  yield* visit(container);
  let resync=false;
  const apply=(e:Entry,far:boolean)=>{
    if(far&&!e.far)for(let i=0;i<e.parts.length;i++)e.shown[i]=e.parts[i].visible;
    for(let i=0;i<e.parts.length;i++)e.parts[i].visible=far?false:e.shown[i];
    for(const p of e.proxies)p.visible=far;e.far=far;
  };
  return {
    count:entries.length,parts,
    /** Shows both representations so every shader variant is compiled before the first visit. */
    setPrewarm(active:boolean){for(const e of entries){if(e.far)apply(e,false);for(const p of e.proxies)p.visible=active;}resync=true;},
    /** Constrained profiles may switch earlier; the authored close-detail range is the cap. */
    // Nearness must not hide people: visitors should be able to approach them.
    update(camera:T.Vector3|undefined,scale=1,_near=0){
      const force=resync;resync=false;
      if(!camera){for(const e of entries)if(e.far||force)apply(e,false);return;}
      const rangeScale=T.MathUtils.clamp(Number.isFinite(scale)?scale:1,.1,1);
      const out=(CROWD_LOD_DISTANCE*rangeScale)**2,back=((CROWD_LOD_DISTANCE-CROWD_LOD_HYSTERESIS)*rangeScale)**2;
      for(const e of entries){
        const m=e.root.matrixWorld.elements,dx=m[12]-camera.x,dy=m[13]-camera.y,dz=m[14]-camera.z,d=dx*dx+dy*dy+dz*dz;
        const far=e.far?d>back:d>out;
        if(far!==e.far||force)apply(e,far);
      }
    },
    dispose(){for(const e of entries)for(const p of e.proxies)p.geometry.dispose();for(const cleanup of cleanups)cleanup();},
  };
}
