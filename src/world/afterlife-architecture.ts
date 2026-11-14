import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';
import type {Palette} from './materials';
import {box,cylinder,mesh,cloneGeometry,ensureIndexed} from './objects';
import {buildHomeRoof} from './entrance-home';
import {createTownMaterials} from './town-materials';
import {createDomesticSurfaces} from './domestic-surfaces';
import {isSpiritStreetPrototype} from './spirit-street-facades';
/** Finished elevations around open, walkable interiors; all details stay inside existing wall buffers. */
export function detailAfterlifeArchitecture(g:T.Group,p:Palette,id:string,batch=true){
 const town=createTownMaterials(p),domestic=createDomesticSurfaces(p),details=new T.Group();details.name=id+' · finished Mexican courtyard elevations';g.add(details);
 for(const side of [-1,1]){
  box(details,town.limestone,side*4,.28,0,.33,.54,8);box(details,town.wood,side*3.78,4.3,0,.18,.18,7.9);
  box(details,town.limestone,side*3.72,.28,3.9,.50,.55,.50);box(details,town.limestone,side*3.72,4.3,3.9,.5,.18,.5);
  // Window recess, timber shutters, stone sill and iron glazing bars on each side elevation.
  for(const z of [-1.7,1.7]){const window=new T.Group();window.name='Recessed shuttered side window';window.position.set(side*4.16,2.55,z);window.rotation.y=side*Math.PI/2;details.add(window);
   box(window,p.dark,0,0,0,1.35,1.65,.025);box(window,town.window,0,0,.016,1.13,1.43,.018);
   for(const x of [-.69,.69])box(window,town.limestone,x,0,.015,.11,1.82,.06);
   for(const y of [-.86,.86])box(window,town.limestone,0,y,.018,1.48,.10,.07);
   for(const x of [-.4,0,.4])box(window,town.iron,x,0,.045,.018,1.48,.025);
   box(window,town.wood,0,0,.05,1.17,.045,.028);
   for(const side of [-1,1]){const shutter=box(window,town.wood,side*.87,0,-.03,.29,1.63,.065);shutter.rotation.y=side*.18;}
  }
 }
 box(details,town.limestone,0,.28,-4,8,.54,.33);box(details,domestic.talavera,0,4.48,4.15,7.4,.19,.04);
 if(id==='bakery'||id==='cafe'){
  buildHomeRoof(details,p,0,0,8.9,8.9,5.05,id==='bakery'?.82:.62,'afterlife-'+id);
 }else if(id==='flower-shop'){
  // A flat azotea with curved clay coping, leaving the florist's pergola open below.
  const caps=new T.Group();caps.name='Florist azotea · curved clay coping';details.add(caps);
  for(const side of [-1,1])for(let i=0;i<20;i++){const tile=cylinder(caps,town.roof,side*4.12,5.48,-3.8+i*.4,.13,.44);tile.rotation.z=Math.PI/2;}
 }else if(id==='alebrije-gallery'){
  const cornice=new T.Group();cornice.name='Gallery · Talavera cornice and carved timber';details.add(cornice);
  box(cornice,domestic.talavera,0,5.17,3.83,7.4,.28,.07);for(const x of [-3.3,-2.2,-1.1,0,1.1,2.2,3.3])box(cornice,town.wood,x,4.82,3.5,.14,.22,1.1);
 }else if(!isSpiritStreetPrototype(id)){
  // The prototype shops have no dome, and this drum would sit unseen inside their upper storey.
  const drum=new T.Group();drum.name='Remembrance pavilion · stone drum below the tiled dome';details.add(drum);
  const ring=mesh(drum,new T.TorusGeometry(2.43,.10,5,36),town.limestone,0,5.03,0);ring.rotation.x=Math.PI/2;
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;box(drum,domestic.talavera,Math.cos(a)*2.35,5.18,Math.sin(a)*2.35,.22,.24,.22);}
 }
 if(batch)batchStaticElevation(details);
 return details;
}
/** A bounded, rigid district batch. Actor subtrees and instanced vegetation stay independent. */
export function batchStaticElevation(root:T.Object3D,exclude=new Set<T.Object3D>()){
 root.updateMatrixWorld(true);const inverse=new T.Matrix4().copy(root.matrixWorld).invert(),buckets=new Map<string,{material:T.Material;meshes:T.Mesh[];geometries:T.BufferGeometry[]}>();
 const visit=(o:T.Object3D)=>{
  if(exclude.has(o))return;
  if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&!Array.isArray(o.material)){
   const geometry=o.geometry as T.BufferGeometry,material=o.material as T.Material;
   const schema=Object.keys(geometry.attributes).sort().map(key=>key+':'+geometry.getAttribute(key).itemSize).join(','),key=material.uuid+'|'+schema;
   let bucket=buckets.get(key);if(!bucket){bucket={material,meshes:[],geometries:[]};buckets.set(key,bucket);}
   bucket.meshes.push(o);bucket.geometries.push(ensureIndexed(cloneGeometry(geometry).applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))));
  }else for(const child of [...o.children])visit(child);
 };visit(root);
 for(const bucket of buckets.values()){const geometry=mergeGeometries(bucket.geometries,false);bucket.geometries.forEach(g=>g.dispose());if(geometry){bucket.meshes.forEach(m=>m.removeFromParent());const combined=new T.Mesh(geometry,bucket.material);combined.castShadow=false;combined.receiveShadow=false;root.add(combined);}}
}
