import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {box,mesh,cloneGeometry} from './objects';
import {addHead,torsoGeo,neckGeo,sleeveGeo,shortSleeveGeo,upperArmGeo,cuffSleeveGeo,forearmGeo,handGeo,thighGeo,shinGeo,trouserThighGeo,trouserShinGeo,shoeGeo,skirtGeo,skirtBandGeo,shawlGeo,pelvisGeo} from './anatomy';

export type EverydayResident={group:T.Group;head:T.Group;torso:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};
const roundGeometry=new T.SphereGeometry(1,10,7),limbGeometry=new T.CylinderGeometry(1,1,1,8);
const skinCache=new WeakMap<Palette,T.MeshStandardMaterial[]>();

// Identical immutable bone shapes share their GPU buffers across residents.
const rigidByPalette=new WeakMap<Palette,Map<string,T.BufferGeometry>>();
function bakeRigidBone(list:T.Mesh[],rigidGeometry:Map<string,T.BufferGeometry>){
  list.forEach(object=>object.updateMatrix());
  const key=list.map(object=>[object.geometry.uuid,...object.matrix.elements].join(':')).join('|');
  const hit=rigidGeometry.get(key);
  if(hit)return hit;
  const parts=list.map(object=>cloneGeometry(object.geometry).applyMatrix4(object.matrix));
  const geometry=mergeGeometries(parts,false);
  parts.forEach(part=>part.dispose());
  // The palette owns one build's cache, so separate worlds can dispose safely.
  if(geometry)rigidGeometry.set(key,geometry);
  return geometry;
}

/** Merge only within a rigid bone, retaining shoulder/elbow/hip/knee articulation. */
function batchBone(group:T.Group,rigidGeometry:Map<string,T.BufferGeometry>) {
  for(const child of [...group.children])if(child instanceof T.Group)batchBone(child,rigidGeometry);
  const batches=new Map<T.Material,T.Mesh[]>();
  for(const child of group.children)if(child instanceof T.Mesh&&!Array.isArray(child.material)){
    const list=batches.get(child.material)??[];list.push(child);batches.set(child.material,list);
  }
  for(const [material,list] of batches)if(list.length>1){
    const geometry=bakeRigidBone(list,rigidGeometry);
    if(geometry){list.forEach(object=>group.remove(object));group.add(new T.Mesh(geometry,material));}
  }
}

/** Human neighbours in everyday clothes: sculpted heads, tapered limbs, hands, shoes and varied dress. */
export function createEverydayResident(p:Palette,color:T.Material,variant=0,options:{skirt?:boolean}={}):EverydayResident {
  let skins=skinCache.get(p);
  if(!skins){skins=[0xa66b49,0xc18a61,0x89583f,0xd3a079].map(color=>new T.MeshStandardMaterial({color,roughness:.74}));skinCache.set(p,skins);}
  const v=Math.abs(variant),skin=skins[v%skins.length],hair=v%3===0?p.iron:p.wood,feminine=v%2===0,lower=v%2?p.blue:p.dark,skirted=feminine&&v%4===0&&options.skirt!==false;
  const group=new T.Group(),torso=new T.Group(),head=new T.Group();group.add(torso);torso.add(head);head.position.y=1.53;
  mesh(torso,torsoGeo(1.25,feminine),color,0,0,0);mesh(torso,neckGeo,skin,0,1.305,0);
  mesh(torso,limbGeometry,p.wood,0,.875,0,.148,.04,.097);mesh(torso,roundGeometry,p.gold,0,.875,.097,.016,.016,.008);
  addHead(head,{skin,hair},{feminine,variant:v,moustache:!feminine&&v%4===3,smile:.55});
  // Collar, and for some a buttoned placket or an embroidered neckline.
  for(const side of [-1,1]){const collar=mesh(torso,roundGeometry,feminine?color:p.cream,side*.04,1.325,.058,.038,.016,.018);collar.rotation.z=side*.45;}
  if(!feminine&&v%2){box(torso,p.cream,0,1.12,.099,.034,.32,.008);for(const yy of [1.02,1.10,1.18,1.26])mesh(torso,roundGeometry,p.terra,0,yy,.105,.008,.008,.004);}
  if(feminine)for(let i=0;i<5;i++)mesh(torso,roundGeometry,i%2?p.gold:p.cream,(i-2)*.035,1.285-Math.abs(i-2)*.012,.094,.012,.012,.006);
  if(!skirted)mesh(torso,pelvisGeo,lower,0,.875,0);
  if(skirted){mesh(torso,skirtGeo(.50,.25,.148,7),lower,0,.86,0);mesh(torso,skirtBandGeo(.50,.25,.88,.97,.148,7),p.cream,0,.86,0);}
  if(feminine&&v%6===2)mesh(torso,shawlGeo(1.25),p.ochre,0,0,0);
  const arms:T.Group[]=[],elbows:T.Group[]=[],legs:T.Group[]=[],knees:T.Group[]=[];
  for(const side of [-1,1]){
    const arm=new T.Group();arm.position.set(side*.22,1.25,0);torso.add(arm);
    const longSleeve=v%4===1||v%6===2;
    mesh(arm,longSleeve?sleeveGeo:shortSleeveGeo,color,0,0,0);if(!longSleeve)mesh(arm,upperArmGeo,skin,0,0,0);
    const elbow=new T.Group();elbow.position.y=-.27;arm.add(elbow);
    mesh(elbow,longSleeve?cuffSleeveGeo:forearmGeo,longSleeve?color:skin,0,0,0);
    mesh(elbow,side<0?handGeo.left:handGeo.right,skin,0,-.232,0);
    arm.rotation.z=side*.12;elbow.rotation.x=-.18;arms.push(arm);elbows.push(elbow);
    const leg=new T.Group();leg.position.set(side*.095,.86,0);group.add(leg);
    mesh(leg,skirted?thighGeo:trouserThighGeo,skirted?skin:lower,0,0,0);
    const knee=new T.Group();knee.position.y=-.4;leg.add(knee);
    mesh(knee,skirted?shinGeo:trouserShinGeo,skirted?skin:lower,0,0,0);
    mesh(knee,shoeGeo,p.wood,0,-.425,0);legs.push(leg);knees.push(knee);
  }
  const rigidGeometry=rigidByPalette.get(p)??new Map<string,T.BufferGeometry>();
  rigidByPalette.set(p,rigidGeometry);
  batchBone(group,rigidGeometry);group.traverse(object=>{if(object instanceof T.Mesh){object.castShadow=false;object.receiveShadow=true;}});
  return {group,head,torso,arms,elbows,legs,knees};
}
