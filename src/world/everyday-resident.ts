import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {box,cylinder,mesh} from './objects';
import {residentTorsoGeometry,residentLimbGeometry} from './character-geometry.mjs';

export type EverydayResident={group:T.Group;head:T.Group;torso:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};
const roundGeometry=new T.SphereGeometry(1,16,10),limbGeometry=residentLimbGeometry(),torsoGeometry=residentTorsoGeometry();
const skinCache=new WeakMap<Palette,T.MeshStandardMaterial[]>();

/** Merge only within a rigid bone, retaining shoulder/elbow/hip/knee articulation. */
function batchBone(group:T.Group) {
  for(const child of [...group.children])if(child instanceof T.Group)batchBone(child);
  const batches=new Map<T.Material,T.Mesh[]>();
  for(const child of group.children)if(child instanceof T.Mesh&&!Array.isArray(child.material)){
    const list=batches.get(child.material)??[];list.push(child);batches.set(child.material,list);
  }
  for(const [material,list] of batches)if(list.length>1){
    const geometries=list.map(object=>{object.updateMatrix();return object.geometry.clone().applyMatrix4(object.matrix);});
    const geometry=mergeGeometries(geometries,false);
    if(geometry){list.forEach(object=>group.remove(object));group.add(new T.Mesh(geometry,material));}
    geometries.forEach(geometry=>geometry.dispose());
  }
}

/** Human neighbors in everyday clothes; shared geometry and one skin palette per scene. */
export function createEverydayResident(p:Palette,color:T.Material,variant=0):EverydayResident {
  let skins=skinCache.get(p);
  if(!skins){skins=[0xa66b49,0xc18a61,0x89583f,0xd3a079].map(color=>new T.MeshStandardMaterial({color,roughness:.86}));skinCache.set(p,skins);}
  const skin=skins[Math.abs(variant)%skins.length],hair=variant%3===0?p.iron:p.wood;
  const group=new T.Group(),torso=new T.Group(),head=new T.Group();group.add(torso);torso.add(head);head.position.y=1.53;
  mesh(torso,torsoGeometry,color,0,0,0);
  mesh(torso,roundGeometry,variant%2?p.blue:p.dark,0,.86,0,.175,.10,.135);
  cylinder(torso,skin,0,1.37,0,.064,.12);
  mesh(head,roundGeometry,skin,0,0,0,.133,.18,.13);
  mesh(head,roundGeometry,skin,0,-.105,.018,.092,.073,.092);
  mesh(head,roundGeometry,hair,0,.073,-.036,.139,.13,.12);
  if(variant%3===1)mesh(head,roundGeometry,hair,0,.035,-.145,.085,.095,.075);
  for(const side of [-1,1]){
    mesh(head,roundGeometry,skin,side*.135,-.005,0,.021,.04,.022);
    mesh(head,roundGeometry,p.white,side*.046,.014,.122,.023,.018,.009);
    mesh(head,roundGeometry,p.dark,side*.046,.014,.131,.011,.014,.005);
    mesh(head,roundGeometry,p.woodLight,side*.046,.014,.136,.008,.010,.003);
    mesh(head,roundGeometry,p.dark,side*.046,.014,.139,.0045,.007,.002);
    mesh(head,roundGeometry,p.white,side*.042,.019,.141,.0028,.0035,.0015);
    mesh(head,roundGeometry,skin,side*.066,-.035,.102,.042,.032,.027);
    mesh(head,roundGeometry,skin,side*.046,.038,.119,.029,.010,.014);
    box(head,hair,side*.048,.057,.12,.042,.009,.009);
  }
  mesh(head,roundGeometry,skin,0,-.025,.137,.024,.033,.025);
  mesh(head,roundGeometry,skin,0,.013,.125,.015,.039,.021);
  mesh(head,roundGeometry,p.rose,0,-.085,.115,.026,.008,.009);
  if(variant%4===2)mesh(head,roundGeometry,hair,0,-.062,.125,.037,.013,.009);
  for(let i=0;i<4;i++){
    const lock=mesh(head,roundGeometry,hair,-.082+i*.052,.115-Math.sin(i*.9+variant)*.018,.022,.048,.047,.077);lock.rotation.z=(i-1.5)*-.22;
  }
  for(const side of [-1,1]){const collar=box(torso,p.cream,side*.058,1.302,.115,.075,.035,.035);collar.rotation.z=side*.4;}
  for(const yy of [1.04,1.13,1.22])mesh(torso,roundGeometry,p.gold,0,yy,.137,.009,.010,.004);
  if(variant%2){box(torso,p.cream,0,1.13,.142,.08,.28,.012);for(const yy of [1.04,1.12,1.20])box(torso,p.terra,0,yy,.152,.055,.018,.009);}
  const arms:T.Group[]=[],elbows:T.Group[]=[],legs:T.Group[]=[],knees:T.Group[]=[];
  for(const side of [-1,1]){
    const arm=new T.Group();arm.position.set(side*.22,1.25,0);torso.add(arm);
    mesh(arm,limbGeometry,color,0,-.135,0,.061,.27,.061);
    const elbow=new T.Group();elbow.position.y=-.27;arm.add(elbow);
    mesh(elbow,limbGeometry,skin,0,-.115,0,.044,.23,.044);
    mesh(elbow,roundGeometry,skin,0,-.258,.012,.044,.061,.031);
    mesh(elbow,roundGeometry,skin,side*.035,-.244,.027,.017,.029,.018);
    for(let finger=0;finger<3;finger++)mesh(elbow,roundGeometry,skin,(finger-1)*.018,-.291,.021,.010,.025,.012);
    mesh(arm,roundGeometry,color,0,-.245,0,.063,.027,.063);
    arm.rotation.z=side*.12;elbow.rotation.x=-.18;arms.push(arm);elbows.push(elbow);
    const leg=new T.Group();leg.position.set(side*.095,.86,0);group.add(leg);
    const trousers=variant%2?p.blue:p.dark;
    mesh(leg,limbGeometry,trousers,0,-.2,0,.073,.4,.073);
    const knee=new T.Group();knee.position.y=-.4;leg.add(knee);
    mesh(knee,limbGeometry,trousers,0,-.18,0,.059,.36,.059);
    mesh(knee,roundGeometry,p.wood,0,-.37,.05,.078,.055,.135);legs.push(leg);knees.push(knee);
  }
  batchBone(group);group.traverse(object=>{if(object instanceof T.Mesh){object.castShadow=false;object.receiveShadow=true;}});
  return {group,head,torso,arms,elbows,legs,knees};
}
