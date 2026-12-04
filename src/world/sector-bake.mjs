/**
 * Sector bake: one draw per sector for every untextured mesh in it.
 *
 * The town's static pass already merges per 32 m cell *and material*, which still
 * leaves ~450 draws in the cell/material pairs. A school machine is bound by
 * submissions, and most of those pairs share everything that matters: they are
 * untextured, front-side, opaque and non-emissive. Only the colour differs, and a
 * colour per vertex costs nothing at draw time.
 *
 * So this pass folds every bakeable mesh in a sector into one geometry with the
 * material colour written into a vertex-colour attribute, drawn with a single
 * shared material. Five properties make a mesh bakeable, and all five are checked
 * rather than assumed:
 *
 *  1. `MeshStandardMaterial` — other types have incompatible shader inputs.
 *  2. No maps of any kind (colour, normal, roughness, alpha, emissive, env).
 *  3. No emissive colour: an emissive surface is a light source, not a surface.
 *  4. Not transparent: merged alpha would need per-mesh sorting.
 *  5. Front-side only, and the *same* attribute layout as its sector peers.
 *
 * Nothing about the scene changes when a mesh is left out: it simply keeps its own
 * draw. That is what keeps this safe — a bake that bails leaves the scene exactly
 * as it was.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const MAP_KEYS=['map','normalMap','roughnessMap','metalnessMap','alphaMap','emissiveMap','aoMap','bumpMap','displacementMap','lightMap','envMap','specularMap','sheenColorMap','clearcoatMap','transmissionMap'];

/** Every reason a mesh may not be baked, in the order they are cheapest to test. */
export function bakeable(mesh){
 if(!(mesh instanceof T.Mesh))return false;
 if(mesh instanceof T.InstancedMesh)return false;
 if(Array.isArray(mesh.material))return false;
 const material=mesh.material;
 if(!material||material.type!=='MeshStandardMaterial')return false;
 if(material.transparent||material.opacity<1)return false;
 if(material.side!==T.FrontSide)return false;
 if(material.vertexColors)return false;
 if(material.emissive&&material.emissive.getHex()!==0)return false;
 if((material.emissiveIntensity??1)!==1)return false;
 for(const key of MAP_KEYS)if(material[key])return false;
 if(!mesh.geometry?.attributes?.position)return false;
 return true;
}

/**
 * A mesh that shares one texture with its sector peers can be folded just as safely.
 *
 * Vertex colours multiply the map in a standard material, so writing each mesh's own
 * `material.color` into its vertices keeps the exact appearance while collapsing a whole
 * sector's timber (or weave, or plaster) into one draw that still carries its map. The
 * map instance must be *the same object* — the palette builds one per kind — because the
 * merged mesh can only sample one.
 */
export function bakeableMapped(mesh){
 if(!(mesh instanceof T.Mesh))return false;
 if(mesh instanceof T.InstancedMesh)return false;
 if(Array.isArray(mesh.material))return false;
 const material=mesh.material;
 if(!material||material.type!=='MeshStandardMaterial')return false;
 if(material.transparent||material.opacity<1)return false;
 if(material.side!==T.FrontSide)return false;
 if(material.vertexColors)return false;
 if(material.emissive&&material.emissive.getHex()!==0)return false;
 if((material.emissiveIntensity??1)!==1)return false;
 if(!material.map)return false;
 for(const key of MAP_KEYS)if(key!=='map'&&material[key])return false;
 if(!mesh.geometry?.attributes?.position)return false;
 return true;
}

/** The sector a draw belongs to: the batch name's zone prefix, or 'dynamic'. */
export function sectorKeyOf(mesh){
 const name=typeof mesh.name==='string'?mesh.name:'';
 const zone=name.split(':')[0];
 return zone||'dynamic';
}

/**
 * The attribute layout a geometry must share to merge. Mixing layouts would either
 * throw inside `mergeGeometries` or silently produce garbage, so the bake groups
 * by this key and only merges identical ones.
 */
function layoutKey(geometry){
 const parts=Object.keys(geometry.attributes).sort().map(name=>{
  const attribute=geometry.attributes[name];
  const type=attribute.isFloat16BufferAttribute?'half':attribute.array.constructor.name;
  return `${name}:${attribute.itemSize}:${type}:${attribute.normalized}:${attribute.gpuType}`;
 });
 if(geometry.index)parts.push('indexed');
 return parts.join('|');
}

/**
 * Bake one sector's meshes into a single mesh.
 * Returns `undefined` when the sector cannot be baked (nothing to gain, or no
 * shared layout), which leaves the caller's scene untouched.
 */
export function bakeSector(meshes,{name='baked',colorOf=mesh=>mesh.material.color}={}){
 const usable=meshes.filter(mesh=>bakeable(mesh)||bakeableMapped(mesh));
 if(usable.length<2)return undefined;
 // Group by layout *and* by the texture the merged draw will sample. Untextured meshes
 // share the synthetic 'baked' group; textured ones each join their own map's group.
 const groups=new Map();
 for(const mesh of usable){
  const map=mesh.material.map;
  const key=`${layoutKey(mesh.geometry)}::${map?map.uuid:'baked'}`;
  const group=groups.get(key)??[];
  group.push(mesh);groups.set(key,group);
 }
 const merged=[];
 for(const [layout,group] of groups){
  if(group.length<2)continue;
  const geos=[];
  for(const mesh of group){
   const geometry=mesh.geometry.clone();
   // Bake the world transform, then the colour.
   mesh.updateWorldMatrix(true,false);
   geometry.applyMatrix4(mesh.matrixWorld);
   // mergeGeometries needs the same attributes on every input, including index-ness.
   if(!geometry.index&&group.some(other=>other.geometry.index))continue;
   const count=geometry.attributes.position.count;
   const color=colorOf(mesh)??new T.Color(1,1,1);
   const colors=new Float32Array(count*3);
   for(let i=0;i<count;i++){colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b;}
   geometry.setAttribute('color',new T.BufferAttribute(colors,3));
   geos.push(geometry);
  }
  if(geos.length<2){geos.forEach(geo=>geo.dispose());continue;}
  const geometry=mergeGeometries(geos,false);
  geos.forEach(geo=>geo.dispose());
  if(!geometry)continue;
  // Three's merge preserves the bytes but drops the half-float marker.
  for(const [name,attribute] of Object.entries(group[0].geometry.attributes)){
   if(!attribute.isFloat16BufferAttribute)continue;
   const packed=geometry.getAttribute(name);
   geometry.setAttribute(name,new T.Float16BufferAttribute(packed.array,packed.itemSize,packed.normalized));
  }
  merged.push({geometry,layout,map:group[0].material.map??null,sources:group});
 }
 if(!merged.length)return undefined;
 const sourceVisibility=new Map(merged.flatMap(entry=>entry.sources.map(source=>[source,source.visible])));
 // One material per distinct texture: vertex colours carry the tint, so a whole sector's
 // timber still samples its grain while costing a single draw.
 const materials=new Map();
 const materialFor=map=>{
  const key=map?map.uuid:'baked';
  let material=materials.get(key);
  if(!material){
   material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:.02,side:T.FrontSide,...(map?{map}:{})});
   material.name=map?'Sector bake (mapped)':'Sector bake';
   materials.set(key,material);
  }
  return material;
 };
 const material=materialFor(null);
 return {
  mesh:null,
  merged,
  material,
  /** Place the baked meshes under `parent` and hide the originals. */
  apply(parent){
   const created=[];
   for(const [index,entry] of merged.entries()){
    const mesh=new T.Mesh(entry.geometry,materialFor(entry.map));
    mesh.name=`${name} baked ${index+1}`;
    mesh.castShadow=false;mesh.receiveShadow=true;
    mesh.matrixAutoUpdate=false;mesh.updateMatrix();
    parent.add(mesh);created.push(mesh);
   }
   for(const source of sourceVisibility.keys()){
    // Hide, do not remove: the originals stay available for raycasts, colliders
    // and the geometry audit, and `restore` is then a visibility flag.
    source.visible=false;
   }
   return created;
  },
  restore(){
   for(const [source,visible] of sourceVisibility)source.visible=visible;
  },
  get result(){
   const before=sourceVisibility.size;
   return {baked:merged.length,sources:before,removed:before-merged.length};
  },
 };
}

/**
 * Bake every eligible sector of a root. Returns a report; nothing is added unless
 * a sector genuinely folded at least two meshes together.
 */
export function bakeSectors(root,{minSectorSize=2,visibleOnly=false}={}){
 root.updateMatrixWorld(true);
 const sectors=new Map();
 const visit=object=>{
  const isDraw=object instanceof T.Mesh||object instanceof T.Points||object instanceof T.Line;
  if(isDraw){
   if(!bakeable(object)&&!bakeableMapped(object))return;
   if(visibleOnly&&!object.visible)return;
   const key=sectorKeyOf(object);
   const list=sectors.get(key)??[];
   list.push(object);sectors.set(key,list);
   return;
  }
  for(const child of object.children)visit(child);
 };
 visit(root);
 const applied=[];
 let sources=0,drawnBefore=0;
 for(const [key,meshes] of sectors){
  if(meshes.length<minSectorSize)continue;
  const baked=bakeSector(meshes,{name:key});
  if(!baked)continue;
  const created=baked.apply(root.parent??root);
  const folded=baked.result.sources;
  applied.push({key,baked:created.length,sources:folded});
  sources+=folded;drawnBefore+=folded;
 }
 return {applied,sources,drawsBefore:drawnBefore,drawsAfter:applied.reduce((sum,entry)=>sum+entry.baked,0),saved:drawnBefore-applied.reduce((sum,entry)=>sum+entry.baked,0)};
}
