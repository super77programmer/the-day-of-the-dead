import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {ball,batchRigid,bouquet,box,cylinder,flower,mesh,sign} from './objects';
import {archFrameGeo,archWallGeo,createArchitectureKit} from './architecture';
import {furnishAfterlife} from './afterlife-craft';
import {createSpiritNeighbor} from './spirit-neighbor';
import {buildLane16Exterior} from './afterlife-exterior-remaster';
import {afterlifeDistrictLandmarks,afterlifeDistrictProfiles} from './afterlife-landmark-data.mjs';
export {afterlifeDistrictLandmarks,afterlifeDistrictProfiles} from './afterlife-landmark-data.mjs';

export type DistrictRect={x0:number;x1:number;z0:number;z1:number;name?:string};
export type ResidentRole=
 |'baker'|'florist'|'painter'|'archivist'|'guitarist'|'maskmaker'
 |'musician-violin'|'musician-accordion'|'dancer'
 |'stroll-lantern'|'stroll-basket'|'converse'|'stargazer';

export type SpiritResident={
 id:string;
 name:string;
 role:ResidentRole;
 group:T.Group;
 head:T.Group;
 torso:T.Group;
 arms:T.Group[];
 elbows:T.Group[];
 legs:T.Group[];
 knees:T.Group[];
 homeX:number;
 homeY?:number;
 homeZ:number;
 baseYaw:number;
 patrolAxis?:'x'|'z';
 patrolSpan?:number;
 phase:number;
 shopkeeper?:boolean;
};

const UNDERWORLD_Y=82;
const FLOOR_TOP=UNDERWORLD_Y+0.055;

function addRectSolid(solids:DistrictRect[],x0:number,x1:number,z0:number,z1:number,name:string){
 solids.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),name});
}

function mergeSubtree(container:T.Object3D,skip?:Set<T.Object3D>,own?:<T extends T.BufferGeometry|T.Material>(x:T)=>T){
 container.updateMatrixWorld(true);
 const inv=new T.Matrix4().copy(container.matrixWorld).invert();
 const batches=new Map<T.Material,{geos:T.BufferGeometry[];meshes:T.Mesh[]}>();
 const visit=(node:T.Object3D)=>{
  for(const ch of [...node.children]){
   if(skip?.has(ch))continue;
   if(ch instanceof T.Mesh&&!(ch instanceof T.InstancedMesh)&&!Array.isArray(ch.material)){
    let entry=batches.get(ch.material);if(!entry){entry={geos:[],meshes:[]};batches.set(ch.material,entry);}
    const localM=new T.Matrix4().multiplyMatrices(inv,ch.matrixWorld);
    let g=ch.geometry.clone().applyMatrix4(localM);
    if(g.index)g=g.toNonIndexed();
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')g.deleteAttribute(k);
    if(!g.attributes.normal)g.computeVertexNormals();
    if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    entry.geos.push(g);entry.meshes.push(ch);
   }else if(ch.children.length)visit(ch);
  }
 };
 visit(container);
 for(const [mat,entry] of batches){
  if(entry.meshes.length<2){entry.geos.forEach(g=>g.dispose());continue;}
  const merged=mergeGeometries(entry.geos,false);entry.geos.forEach(g=>g.dispose());
  if(!merged)continue;
  entry.meshes.forEach(m=>m.removeFromParent());
  const m=new T.Mesh(own?own(merged):merged,mat);m.castShadow=false;m.receiveShadow=false;container.add(m);
 }
}

function compactResident(npc:SpiritResident,own:<T extends T.BufferGeometry|T.Material>(x:T)=>T){
 if(npc.shopkeeper&&npc.role!=='dancer'){
  if(npc.role==='converse'||npc.role==='stargazer'||npc.role==='stroll-basket'||npc.role==='stroll-lantern'){
   npc.arms[0].rotation.set(-0.32,0.08,0.12);npc.elbows[0].rotation.x=-0.55;
   npc.arms[1].rotation.set(npc.role==='stargazer'?-0.72:-0.52,0.10,-0.12);
   npc.elbows[1].rotation.x=npc.role==='stroll-basket'?-0.82:npc.role==='stroll-lantern'?-0.35:-0.60;
   mergeSubtree(npc.head,undefined,own);
   mergeSubtree(npc.group,new Set<T.Object3D>([npc.head]),own);
   return;
  }
  mergeSubtree(npc.arms[0],undefined,own);
  mergeSubtree(npc.arms[1],undefined,own);
  mergeSubtree(npc.head,undefined,own);
  mergeSubtree(npc.torso,new Set<T.Object3D>([npc.head,...npc.arms]),own);
  mergeSubtree(npc.group,new Set<T.Object3D>([npc.torso,npc.head]),own);
  return;
 }
 for(const e of npc.elbows)mergeSubtree(e,undefined,own);
 mergeSubtree(npc.head,undefined,own);
 mergeSubtree(npc.torso,new Set<T.Object3D>([npc.head,...npc.arms]),own);
}

/**
 * Multi-district World of the Dead exterior city surrounding the Arrival Terrace & Grand Opera:
 * 1) El Mirador · Sky Overlook (x: 34..49.1, z: -108..-93)
 * 2) Mirador de las Cascadas & Close-up Cascadas de Cempasúchil (x: 19..34, z: -152..-134)
 * 3) Calle de los Espíritus, Plaza de los Talleres & 6 Enlarged Complete 2-Storey Open Workshops (x: 68.2..106.5, z: -163.5..-96.5)
 */
export function createAfterlifeDistricts(
 root:T.Group,
 p:Palette,
 own:<T extends T.BufferGeometry|T.Material>(x:T)=>T,
){
 const staticGroup=new T.Group();staticGroup.name='Afterlife exterior districts static';root.add(staticGroup);
 const dynamicGroup=new T.Group();dynamicGroup.name='Afterlife exterior districts dynamic';root.add(dynamicGroup);
 const lane16Exterior=buildLane16Exterior(staticGroup,p,own);

 const kit=createArchitectureKit(p);
 const stone=own(new T.MeshStandardMaterial({color:'#3e335c',roughness:.74,metalness:.08}));
 const darkCobble=own(new T.MeshStandardMaterial({color:'#2c2246',roughness:.84}));
 const gold=p.gold;
 const marigoldGlow=own(new T.MeshBasicMaterial({color:'#ffaa33',toneMapped:false}));
 const emberGlow=own(new T.MeshBasicMaterial({color:'#ffd378',toneMapped:false}));
 const waterGlow=own(new T.MeshBasicMaterial({color:'#ff9922',transparent:true,opacity:.86,toneMapped:false}));
 const memoryBeamMat=own(new T.MeshBasicMaterial({color:'#ffd584',transparent:true,opacity:.32,toneMapped:false}));
 const shopPlasterColors=['#d97a4a','#d4557a','#3d9a8c','#9b5ab8','#e09b3d','#c45a82'] as const;

 const floorRects:DistrictRect[]=[];
 const solids:DistrictRect[]=[];
 const residents:SpiritResident[]=[];

 const addFloor=(name:string,x0:number,x1:number,z0:number,z1:number,mat:T.Material=darkCobble,recordWalk=true)=>{
  const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
  box(staticGroup,mat,cx,FLOOR_TOP-0.21,cz,w,0.42,d).name=name;
  if(recordWalk)floorRects.push({x0,x1,z0,z1,name});
 };

 // A small authored identity set, collocated on parapet footprints already outside the walking line.
 // These are source metadata plus real geometry; the world integrator may consume the manifest without
 // taking ownership of these meshes or wiring a new scene registry.
 type LandmarkProfile={id:string;accent:string};
 type LandmarkSpec={id:string;district:string;name:string;detail:string;kind:string;x:number;z:number;solids:{x0:number;x1:number;z0:number;z1:number;name?:string}[]};
 const landmarkAccents=[p.orange,p.rose,p.paperTeal,p.purple];
 const landmarkProfiles=afterlifeDistrictProfiles as unknown as LandmarkProfile[];
 const landmarkSpecs=afterlifeDistrictLandmarks as unknown as LandmarkSpec[];
 const landmarkPomGeo=own(new T.SphereGeometry(1,6,4));
 const landmarkPomDummy=new T.Object3D();
 const landmarks=landmarkSpecs.map(spec=>{
  const group=new T.Group();group.name=`Landmark · ${spec.name}`;group.position.set(spec.x,FLOOR_TOP,spec.z);
  group.userData.landmarkId=spec.id;group.userData.district=spec.district;staticGroup.add(group);
  const accent=landmarkAccents[landmarkProfiles.findIndex(profile=>profile.id===spec.district)];
  box(group,stone,0,.10,0,.56,.20,.56).name=`${spec.id} carved foot`;
  cylinder(group,gold,0,.22,0,.30,.06).name=`${spec.id} brass reveal`;
  box(group,stone,0,.74,0,.32,.96,.32).name=`${spec.id} upright stone`;
  box(group,accent,0,.88,.18,.20,.46,.055).name=`${spec.id} enamel inset`;
  box(group,gold,0,1.28,0,.50,.12,.50).name=`${spec.id} capital band`;
  box(group,stone,0,1.52,0,.38,.34,.38).name=`${spec.id} capstone`;
  ball(group,accent,0,1.79,0,.11,.11,.11).name=`${spec.id} crown bead`;
  for(const side of [-1,1])for(const front of [-1,1])
   box(group,gold,side*.205,.25,front*.205,.07,.10,.07).name=`${spec.id} corner stud`;
  for(const solid of spec.solids??[])addRectSolid(solids,solid.x0,solid.x1,solid.z0,solid.z1,solid.name??`${spec.id} footprint`);
  return {spec,group};
 });
 // Four InstancedMesh batches (one per district) keep the repeat flower detail at four draws, not one
 // per marker. The carrier group is the first declared landmark in that district.
 for(const profile of landmarkProfiles){
  const members=landmarks.filter(item=>item.spec.district===profile.id);
  const carrier=members[0];
  const batch=new T.InstancedMesh(landmarkPomGeo,p.orange,members.length*3);batch.name=`${profile.id} marigold landmark relief batch`;batch.castShadow=false;batch.receiveShadow=false;
  let instance=0;
  for(const member of members)for(let i=0;i<3;i++){
   batch.userData.lane16LandmarkBatch=profile.id;
   landmarkPomDummy.position.set(member.spec.x-carrier.spec.x+(i-1)*.18,1.95,member.spec.z-carrier.spec.z);
   landmarkPomDummy.scale.setScalar(.105);landmarkPomDummy.updateMatrix();batch.setMatrixAt(instance++,landmarkPomDummy.matrix);
  }
  batch.instanceMatrix.needsUpdate=true;carrier.group.add(batch);
 }

 // ── 1. EL MIRADOR · SKY OVERLOOK (x: 34..49.1, z: -108..-93) ──
 const mirador=new T.Group();mirador.name='El Mirador · Sky Overlook';staticGroup.add(mirador);
 addFloor('El Mirador west viewing terrace',34.0,44.0,-108.0,-93.0,stone);
 addFloor('El Mirador east bridge to terrace',44.0,49.1,-108.0,-100.0,stone,false);
 floorRects.push({x0:43.4,x1:49.1,z0:-108.0,z1:-100.0,name:'El Mirador east bridge walkable'});
 box(mirador,p.orange,41.5,FLOOR_TOP+0.01,-104.0,14.2,0.02,1.6);
 box(mirador,p.orange,39.0,FLOOR_TOP+0.01,-98.6,1.6,0.02,9.4);
 kit.rail(mirador,34.15,FLOOR_TOP,-100.5,14.8,0.95,true);
 kit.rail(mirador,39.0,FLOOR_TOP,-93.15,9.7,0.95,false);
 kit.rail(mirador,43.85,FLOOR_TOP,-96.5,6.7,0.95,true);
 kit.rail(mirador,41.45,FLOOR_TOP,-107.85,14.6,0.95,false);
 kit.rail(mirador,46.45,FLOOR_TOP,-100.15,4.9,0.95,false);
 addRectSolid(solids,33.7,34.3,-108.2,-92.8,'Mirador west rail');
 addRectSolid(solids,33.7,44.3,-93.3,-92.7,'Mirador south rail');
 addRectSolid(solids,43.7,44.3,-100.3,-92.7,'Mirador east-balcony rail');
 addRectSolid(solids,33.7,48.8,-108.3,-107.7,'Mirador north rail');
 addRectSolid(solids,43.8,48.8,-100.3,-99.7,'Mirador inner corner rail');

 for(const px of [36.8,41.2]){
  kit.column(mirador,px,FLOOR_TOP,-96.5,3.6,0.24,stone);
  kit.wallLamp(mirador,px,FLOOR_TOP+2.5,-96.5,0.45);
 }
 const miradorArch=mesh(mirador,archWallGeo(4.8,1.5,3.8,1.1,0.42),stone,39.0,FLOOR_TOP+3.3,-96.5);
 miradorArch.name='Mirador cantera memory arch';
 if(typeof document!=='undefined')sign(mirador,'EL MIRADOR\nRecuerdos del Mundo Vivo',39.0,FLOOR_TOP+4.3,-96.22,3.8,0.68);
 cylinder(mirador,stone,38.8,FLOOR_TOP+0.55,-94.0,0.22,1.1);
 const scopePivot=new T.Group();scopePivot.name='Mirador brass spyglass';scopePivot.position.set(38.8,FLOOR_TOP+1.16,-94.0);dynamicGroup.add(scopePivot);
 const scope=cylinder(scopePivot,gold,0,0.06,0.15,0.06,0.75);
 scope.rotation.x=Math.PI/2+0.34;
 ball(scopePivot,emberGlow,0,-0.06,0.48,0.048);
 addRectSolid(solids,38.35,39.25,-94.45,-93.55,'Mirador spyglass pedestal');
 box(mirador,stone,41.6,FLOOR_TOP+0.45,-94.4,1.6,0.9,0.8);
 for(let c=0;c<5;c++){
  const cx=41.0+c*0.3;
  cylinder(mirador,p.cream,cx,FLOOR_TOP+1.04,-94.4,0.045,0.28);
  ball(mirador,emberGlow,cx,FLOOR_TOP+1.22,-94.4,0.055);
 }
 bouquet(mirador,p,42.1,FLOOR_TOP+1.02,-94.4,0.34);
 addRectSolid(solids,40.7,42.5,-94.9,-93.9,'Mirador memory candle altar');
 cylinder(mirador,gold,38.8,FLOOR_TOP+0.02,-98.8,1.35,0.025);
 cylinder(mirador,darkCobble,38.8,FLOOR_TOP+0.036,-98.8,1.05,0.014);
 for(const bz of [-99.6,-105.0]){
  box(mirador,stone,35.4,FLOOR_TOP+0.24,bz,0.68,0.48,1.95);
  box(mirador,gold,35.4,FLOOR_TOP+0.50,bz,0.74,0.06,2.02);
  addRectSolid(solids,34.95,35.85,bz-1.02,bz+1.02,'Mirador stone viewing bench');
 }
 for(const [ux,uz] of [[35.1,-94.2],[43.1,-94.2],[35.1,-106.8],[43.1,-106.8]] as const){
  cylinder(mirador,stone,ux,FLOOR_TOP+0.36,uz,0.34,0.72);
  bouquet(mirador,p,ux,FLOOR_TOP+0.82,uz,0.44);
  addRectSolid(solids,ux-0.42,ux+0.42,uz-0.42,uz+0.42,'Mirador marigold urn');
 }
 for(let i=0;i<5;i++){
  const tx=35.5+i*1.75;
  const thread=cylinder(dynamicGroup,memoryBeamMat,tx,UNDERWORLD_Y-18,-92.4,0.06,36);
  thread.userData.memoryThread=i;
 }
 const miradorMoteCount=36,miradorMotePos=new Float32Array(miradorMoteCount*3);
 const fillMiradorMotes=(time:number)=>{
  for(let i=0;i<miradorMoteCount;i++){
   const ph=((i/miradorMoteCount)+time*.14)%1;
   miradorMotePos[i*3]=35.2+(i%6)*1.4+Math.sin(time*1.3+i)*.25;
   miradorMotePos[i*3+1]=UNDERWORLD_Y+0.5+ph*11.5;
   miradorMotePos[i*3+2]=-92.4+Math.cos(time*1.1+i)*.22;
  }
 };
 fillMiradorMotes(0);
 const miradorMoteGeo=own(new T.BufferGeometry());miradorMoteGeo.setAttribute('position',new T.BufferAttribute(miradorMotePos,3).setUsage(T.DynamicDrawUsage));
 const miradorMotes=new T.Points(miradorMoteGeo,own(new T.PointsMaterial({color:'#ffe294',size:.28,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
 miradorMotes.name='El Mirador rising memory motes';miradorMotes.frustumCulled=false;dynamicGroup.add(miradorMotes);

 // ── 2. MIRADOR DE LAS CASCADAS & CLOSE-UP MARIGOLD WATERFALLS (x: 19..34, z: -152..-134) ──
 const cascades=new T.Group();cascades.name='Mirador de las Cascadas';staticGroup.add(cascades);
 addFloor('Cascade overlook stone terrace',19.0,34.0,-152.0,-134.0,stone);
 box(cascades,p.orange,26.5,FLOOR_TOP+0.01,-143.0,1.8,0.02,16.5);
 kit.rail(cascades,19.15,FLOOR_TOP,-143.0,17.7,0.95,true);
 kit.rail(cascades,26.5,FLOOR_TOP,-151.85,14.7,0.95,false);
 kit.rail(cascades,33.85,FLOOR_TOP,-143.0,17.7,0.95,true);
 kit.streetLamp(cascades,20.8,FLOOR_TOP,-150.2,3.1,[-1,1]);
 kit.streetLamp(cascades,32.2,FLOOR_TOP,-150.2,3.1,[-1,1]);
 addRectSolid(solids,18.7,19.3,-152.2,-133.8,'Cascade overlook west rail');
 addRectSolid(solids,18.7,34.3,-152.3,-151.7,'Cascade overlook north rail');
 addRectSolid(solids,33.7,34.3,-152.2,-133.8,'Cascade overlook east rail');
 if(typeof document!=='undefined')sign(cascades,'CASCADAS DE CEMPASÚCHIL\nRío de Luz y Memoria',26.5,FLOOR_TOP+2.9,-151.6,4.2,0.72);
 for(const px of [22.2,30.8])for(const pz of [-150.4,-145.6]){
  kit.column(cascades,px,FLOOR_TOP,pz,3.5,0.22,stone);
  addRectSolid(solids,px-0.30,px+0.30,pz-0.30,pz+0.30,'Cascade pergola column');
 }
 for(const pz of [-150.4,-148.0,-145.6]){
  box(cascades,kit.wood,26.5,FLOOR_TOP+3.6,pz,9.4,0.18,0.20);
  for(let k=0;k<7;k++)flower(cascades,p,22.9+k*1.2,FLOOR_TOP+3.46,pz,0.14,k%2?p.orange:p.pink);
 }
 for(const [bx,bz] of [[21.0,-141.0],[32.0,-141.0]] as const){
  box(cascades,stone,bx,FLOOR_TOP+0.24,bz,0.72,0.48,2.1);
  box(cascades,gold,bx,FLOOR_TOP+0.50,bz,0.78,0.06,2.16);
  addRectSolid(solids,bx-0.44,bx+0.44,bz-1.12,bz+1.12,'Cascade viewing bench');
 }
 box(cascades,stone,26.5,FLOOR_TOP+0.44,-149.8,2.2,0.88,0.85);
 for(let c=0;c<5;c++){
  const cx=25.8+c*0.35;
  cylinder(cascades,p.cream,cx,FLOOR_TOP+1.02,-149.8,0.045,0.26);
  ball(cascades,emberGlow,cx,FLOOR_TOP+1.20,-149.8,0.055);
 }
 bouquet(cascades,p,26.5,FLOOR_TOP+1.05,-149.8,0.38);
 addRectSolid(solids,25.3,27.7,-150.3,-149.3,'Cascade offering altar');
 for(const [ux,uz] of [[20.5,-135.8],[32.5,-135.8],[20.5,-147.6],[32.5,-147.6]] as const){
  cylinder(cascades,stone,ux,FLOOR_TOP+0.36,uz,0.34,0.72);
  bouquet(cascades,p,ux,FLOOR_TOP+0.82,uz,0.44);
  addRectSolid(solids,ux-0.42,ux+0.42,uz-0.42,uz+0.42,'Cascade marigold urn');
 }

 const cliff=new T.Group();cliff.name='Close-up Cascadas de Cempasúchil';staticGroup.add(cliff);
 box(cliff,stone,9.2,UNDERWORLD_Y-2.4,-149.5,11.8,16.2,23.0);
 box(cliff,darkCobble,12.2,UNDERWORLD_Y-0.8,-147.5,7.4,7.2,19.0);
 box(cliff,stone,10.6,UNDERWORLD_Y+6.8,-155.5,9.6,12.5,11.0);
 box(cliff,darkCobble,13.6,UNDERWORLD_Y+3.6,-151.0,4.8,6.5,12.0);
 box(cliff,waterGlow,14.2,UNDERWORLD_Y-1.2,-146.5,6.8,0.3,16.0);
 box(cliff,waterGlow,13.4,UNDERWORLD_Y+4.2,-151.2,3.6,0.28,11.0);
 for(const [lx,ly,lz] of [[15.6,UNDERWORLD_Y+0.4,-138.8],[15.2,UNDERWORLD_Y+4.4,-145.8]] as const){
  cylinder(cliff,stone,lx,ly,lz,0.35,0.7);
  ball(cliff,emberGlow,lx,ly+0.55,lz,0.18);
 }
 const fallsGroup=new T.Group();fallsGroup.name='Animated close-up marigold falls';dynamicGroup.add(fallsGroup);
 for(let i=0;i<6;i++){
  const fz=-154.0+i*2.6;
  const stream=box(fallsGroup,marigoldGlow,13.6,UNDERWORLD_Y+6.2,fz,0.75,15.0,1.45);
  stream.userData.fallIdx=i;
  const splash=ball(fallsGroup,emberGlow,14.5,UNDERWORLD_Y-0.8,fz,1.0,0.45,1.0);
  splash.userData.splashIdx=i;
 }
 for(let k=0;k<12;k++){
  flower(cliff,p,15.5+(k%2)*0.8,UNDERWORLD_Y+0.3,-154.5+k*1.5,0.28,k%3===0?p.pink:p.orange);
 }

 // ── 3. EXPANDED CALLE DE LOS ESPÍRITUS & PLAZA DE LOS TALLERES (x: 68.2..106.5, z: -163.5..-96.5) ──
 const street=new T.Group();street.name='Calle de los Espíritus';staticGroup.add(street);
 addFloor('Opera east gateway bridge',68.2,70.0,-121.0,-117.8,stone,false);
 floorRects.push({x0:68.0,x1:70.6,z0:-121.0,z1:-117.8,name:'Opera east gateway bridge walkable'});
 // Open the eastern parapet to the existing Patio de los Faroles destination;
 // the threshold and courtyard are level with the artisan street and do not clip shop doors.
 addFloor('Lantern Court east-gateway threshold',105.9,110.5,-123.6,-121.4,stone);
 addFloor('Patio de los Faroles walkable court',110.0,116.5,-125.5,-119.5,stone);

 // Non-overlapping cobble plaza + building subfloors across x = 70.0..106.5, z = -163.5..-96.5
 addFloor('Spirit Street central artisan boulevard',70.0,93.5,-152.5,-107.5,darkCobble,false);
 addFloor('Spirit Street south-west court',70.0,74.5,-107.5,-96.5,darkCobble,false);
 addFloor('Shop customs subfloor',74.5,88.5,-107.5,-96.5,darkCobble,false);
 addFloor('Spirit Street south-east court',88.5,93.5,-107.5,-96.5,darkCobble,false);
 addFloor('Shop cafe subfloor',72.2,86.8,-163.5,-152.5,darkCobble,false);
 addFloor('North-west artisan corner',70.0,72.2,-163.5,-152.5,darkCobble,false);
 addFloor('North alley between cafe and workshop',86.8,89.5,-163.5,-152.5,darkCobble,false);
 addFloor('Shop workshop subfloor',89.5,102.5,-163.5,-152.5,darkCobble,false);
 addFloor('North-east plaza terrace',102.5,106.5,-163.5,-152.5,darkCobble,false);
 // East row workshop subfloors + sunlit alley floors (x = 93.5..106.5, z = -152.5..-107.5)
 addFloor('East south terrace',93.5,106.5,-108.8,-107.5,darkCobble,false);
 addFloor('Shop bakery subfloor',93.5,106.5,-121.2,-108.8,darkCobble,false);
 addFloor('Alley bakery to florist',93.5,106.5,-123.8,-121.2,darkCobble,false);
 addFloor('Shop flower-shop subfloor',93.5,106.5,-136.2,-123.8,darkCobble,false);
 addFloor('Alley florist to alebrije',93.5,106.5,-138.8,-136.2,darkCobble,false);
 addFloor('Shop alebrije subfloor',93.5,106.5,-151.2,-138.8,darkCobble,false);
 addFloor('East north terrace',93.5,106.5,-152.5,-151.2,darkCobble,false);

 // Continuous walkable rects covering the boulevard, alleys, and all 6 open workshops (0.6 m overlap absorbs the 0.25 m step inset)
 floorRects.push(
  {x0:70.0,x1:94.2,z0:-153.2,z1:-106.8,name:'Calle de los Espíritus walkable plaza'},
  {x0:70.0,x1:94.2,z0:-108.2,z1:-96.5,name:'Spirit Street south plaza walkable'},
  {x0:70.0,x1:94.2,z0:-163.5,z1:-151.8,name:'Spirit Street north artisan plaza walkable'},
  {x0:92.8,x1:106.5,z0:-163.5,z1:-106.8,name:'East workshops walkable row'},
 );

 // Marigold petal boulevard runners & Central Plaza Fountain / Bandstand Medallion
 box(street,p.orange,81.5,FLOOR_TOP+0.01,-130.0,2.4,0.02,42.0);
 box(street,p.orange,75.8,FLOOR_TOP+0.01,-119.4,11.6,0.02,1.6);
 cylinder(street,gold,81.5,FLOOR_TOP+0.02,-130.0,3.2,0.03);
 cylinder(street,stone,81.5,FLOOR_TOP+0.04,-130.0,2.6,0.03);
 cylinder(street,stone,81.5,FLOOR_TOP+0.42,-130.0,1.15,0.72);
 bouquet(street,p,81.5,FLOOR_TOP+0.96,-130.0,0.85);
 addRectSolid(solids,80.1,82.9,-131.4,-128.6,'Plaza de los Talleres marigold centerpiece');

 for(const lz of [-111.0,-121.0,-131.0,-141.0,-150.0]){
  kit.streetLamp(street,71.4,FLOOR_TOP,lz,3.4,[-1,1]);
  kit.streetLamp(street,91.8,FLOOR_TOP,lz,3.4,[-1,1]);
  addRectSolid(solids,71.05,71.75,lz-0.35,lz+0.35,'Spirit Street west lamp');
  addRectSolid(solids,91.45,92.15,lz-0.35,lz+0.35,'Spirit Street east lamp');
 }
 const bannerColors=[p.pink,p.paperTeal,p.orange,p.yellow,p.purple];
 for(const [bi,bz] of [-112.0,-120.0,-128.0,-136.0,-144.0,-150.5].entries()){
  box(street,p.dark,81.5,FLOOR_TOP+5.2,bz,21.0,0.03,0.03);
  for(let k=0;k<13;k++){
   const bx=72.2+k*1.55;
   const sag=Math.sin((k/12)*Math.PI)*0.48;
   box(street,bannerColors[(k+bi)%bannerColors.length],bx,FLOOR_TOP+4.92-sag,bz,0.68,0.56,0.04);
  }
 }
 // Perimeter wrought-iron guard rails around the expanded district edges
 kit.rail(street,70.15,FLOOR_TOP,-107.1,21.0,0.9,true);
 kit.rail(street,70.15,FLOOR_TOP,-142.2,42.4,0.9,true);
 kit.rail(street,81.75,FLOOR_TOP,-96.65,23.2,0.9,false);
 kit.rail(street,88.25,FLOOR_TOP,-163.35,36.2,0.9,false);
 // Paired parapet runs leave a 14 m unobstructed portal into the Lantern Court.
 kit.rail(street,106.35,FLOOR_TOP,-147.5,31.8,0.9,true);
 kit.rail(street,106.35,FLOOR_TOP,-112.5,9.8,0.9,true);
 kit.rail(street,100.0,FLOOR_TOP,-107.65,12.8,0.9,false);
 addRectSolid(solids,69.8,70.4,-117.8,-96.3,'Spirit Street west rail south');
 addRectSolid(solids,69.8,70.4,-163.7,-121.0,'Spirit Street west rail north');
 addRectSolid(solids,69.8,93.7,-96.8,-96.2,'Spirit Street south perimeter rail');
 addRectSolid(solids,69.8,106.7,-163.8,-163.2,'Spirit Street north perimeter rail');
 addRectSolid(solids,106.1,106.7,-163.7,-131.4,'Spirit Street east perimeter rail north run');
 addRectSolid(solids,106.1,106.7,-117.6,-107.3,'Spirit Street east perimeter rail south run');
 addRectSolid(solids,93.3,106.7,-107.8,-107.2,'Spirit Street south-east terrace rail');

 for(const bz of [-112.0,-125.0,-138.0,-148.0]){
  box(street,kit.wood,71.2,FLOOR_TOP+0.26,bz,0.68,0.48,1.9);
  box(street,gold,71.2,FLOOR_TOP+0.52,bz,0.74,0.05,1.96);
  addRectSolid(solids,70.75,71.65,bz-1.0,bz+1.0,'Spirit Street bench');
 }
 for(const pz of [-115.2,-129.5,-143.0]){
  cylinder(street,stone,71.2,FLOOR_TOP+0.36,pz,0.38,0.72);
  bouquet(street,p,71.2,FLOOR_TOP+0.84,pz,0.48);
  addRectSolid(solids,70.72,71.68,pz-0.48,pz+0.48,'Spirit Street marigold urn');
 }

 // ── 4. SIX RECREATED GRAND TWO-STOREY OPEN COLONIAL WORKSHOPS & HALLS ──
 type ShopSpec={
  id:'customs'|'bakery'|'flower-shop'|'alebrije-gallery'|'cafe'|'workshop';
  title:string;
  cx:number;
  cz:number;
  rotY:number;
  w:number;
  d:number;
  color:string;
  keeperColor:T.Material;
  keeperVariant:number;
  role:ResidentRole;
  isCafe?:boolean;
 };
 const shops:ShopSpec[]=[
  {id:'customs',title:'PABELLÓN DE RECUERDOS\nAduana de la Memoria',cx:81.5,cz:-102.0,rotY:Math.PI,w:14.0,d:11.0,color:shopPlasterColors[3],keeperColor:p.purple,keeperVariant:1,role:'archivist'},
  {id:'bakery',title:'PANADERÍA DE RECUERDOS\nPan de Muerto y Horno',cx:100.0,cz:-115.0,rotY:-Math.PI/2,w:12.4,d:13.0,color:shopPlasterColors[0],keeperColor:p.ochre,keeperVariant:0,role:'baker'},
  {id:'flower-shop',title:'FLORERÍA DEL CEMPASÚCHIL\nOfrendas y Ramilletes',cx:100.0,cz:-130.0,rotY:-Math.PI/2,w:12.4,d:13.0,color:shopPlasterColors[1],keeperColor:p.rose,keeperVariant:4,role:'florist'},
  {id:'alebrije-gallery',title:'GALERÍA DE ALEBRIJES\nTaller de Espíritus Pintados',cx:100.0,cz:-145.0,rotY:-Math.PI/2,w:12.4,d:13.0,color:shopPlasterColors[2],keeperColor:p.teal,keeperVariant:2,role:'painter'},
  {id:'cafe',title:'CAFÉ DEL REENCUENTRO\nChocolate, Guitarra y Canto',cx:79.5,cz:-158.0,rotY:0,w:14.6,d:11.0,color:shopPlasterColors[4],keeperColor:p.rose,keeperVariant:7,role:'guitarist',isCafe:true},
  {id:'workshop',title:'TALLER DE MÁSCARAS Y VELAS\nArtesanía del Mictlán',cx:100.0,cz:-157.8,rotY:-Math.PI/2,w:11.4,d:13.0,color:shopPlasterColors[5],keeperColor:p.teal,keeperVariant:3,role:'maskmaker'},
 ];

 const toWorld=(cx:number,cz:number,rotY:number,lx:number,lz:number):[number,number]=>{
  const c=Math.cos(rotY),s=Math.sin(rotY);
  return [cx+lx*c+lz*s,cz-lx*s+lz*c];
 };
 const addLocalSolid=(cx:number,cz:number,rotY:number,lx0:number,lx1:number,lz0:number,lz1:number,label:string)=>{
  const pts=[
   toWorld(cx,cz,rotY,lx0,lz0),
   toWorld(cx,cz,rotY,lx1,lz0),
   toWorld(cx,cz,rotY,lx0,lz1),
   toWorld(cx,cz,rotY,lx1,lz1),
  ];
  const xs=pts.map(pt=>pt[0]),zs=pts.map(pt=>pt[1]);
  addRectSolid(solids,Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),label);
 };

 const addPropForRole=(parent:T.Group,role:ResidentRole)=>{
  if(role==='baker'){
   box(parent,p.wood,0,-.22,.22,.16,.56,.03);
   ball(parent,p.ochre,0,-.22,.32,.14,.07,.14);
  }else if(role==='florist'){
   bouquet(parent,p,0,-.20,.14,.28);
  }else if(role==='painter'){
   cylinder(parent,p.woodLight,0,-.22,.08,.16,.025);
   ball(parent,p.pink,.05,-.20,.12,.04,.02,.04);
   ball(parent,p.paperTeal,-.05,-.20,.10,.04,.02,.04);
  }else if(role==='archivist'){
   box(parent,p.gold,0,-.22,.14,.26,.32,.04);
   box(parent,p.cream,0,-.22,.16,.22,.26,.02);
  }else if(role==='guitarist'){
   ball(parent,p.woodLight,0,-.12,.22,.16,.20,.05);
   ball(parent,p.woodLight,0,.04,.22,.12,.14,.05);
   box(parent,p.wood,-.14,.18,.22,.04,.34,.03).rotation.z=.58;
  }else if(role==='maskmaker'){
   ball(parent,p.rose,0,-.22,.12,.11,.14,.05);
   ball(parent,p.gold,0,-.22,.16,.04,.04,.02);
  }else if(role==='musician-violin'){
   ball(parent,p.woodLight,-.06,-.02,.18,.09,.14,.04);
   box(parent,p.wood,-.12,.14,.18,.03,.24,.025).rotation.z=.45;
  }else if(role==='musician-accordion'){
   box(parent,p.rose,0,-.06,.20,.24,.20,.12);
   box(parent,p.cream,0,-.06,.26,.16,.16,.02);
  }else if(role==='stroll-lantern'){
   cylinder(parent,p.gold,0,-.24,.10,.08,.18);
   ball(parent,emberGlow,0,-.24,.10,.06,.09,.06);
  }else if(role==='stroll-basket'){
   cylinder(parent,p.ochre,0,-.22,.08,.14,.16);
   bouquet(parent,p,0,-.12,.08,.18);
  }
 };

 for(const [idx,s] of shops.entries()){
  const hw=s.w/2,hd=s.d/2,hallH=8.8; // True soaring double-height 2-storey open interior!
  const shell=new T.Group();shell.name=`Colonial shop ${s.id}`;
  shell.position.set(s.cx,FLOOR_TOP,s.cz);shell.rotation.y=s.rotY;
  staticGroup.add(shell);

  // Raised timber floor inside the entire big building
  box(shell,kit.wood,0,0.0125,0,s.w-0.4,0.025,s.d-0.4).name=`Shop timber floor ${s.id}`;
  box(shell,p.orange,0,0.035,1.2,2.8,0.02,s.d-3.2);

  const wallMat=kit.plaster(s.color),florist=s.id==='flower-shop';
  const doorW=5.2,doorH=4.2,wingW=(s.w-doorW)/2;
  // Double-height 8.8 m perimeter walls (NO sealed dummy box on top — real open 2-storey hall!)
  box(shell,wallMat,0,hallH/2,-hd+0.15,s.w,hallH,0.30);
  box(shell,wallMat,-hw+0.15,hallH/2,0,0.30,hallH,s.d);
  box(shell,wallMat,hw-0.15,hallH/2,0,0.30,hallH,s.d);
  box(shell,wallMat,-hw+wingW/2,hallH/2,hd-0.15,wingW,hallH,0.30);
  box(shell,wallMat,hw-wingW/2,hallH/2,hd-0.15,wingW,hallH,0.30);
  const frontArch=mesh(shell,archWallGeo(doorW,hallH,doorW,doorH,.30),wallMat,0,0,hd-.30);
  frontArch.name=`Shop entrance arch ${s.id}`;
  mesh(shell,archFrameGeo(doorW,doorH,0.22,0.16),kit.stone,0,0,hd+0.04);
  kit.wallLamp(shell,-doorW/2-0.7,3.1,hd+0.04,0.48);
  kit.wallLamp(shell,doorW/2+0.7,3.1,hd+0.04,0.48);
  if(typeof document!=='undefined')sign(shell,s.title,0,4.85,hd+0.12,4.8,0.88);

  // Real Upper Interior Gallery Mezzanine (y = 4.6 m along back & side walls) overlooking the workshop floor!
  box(shell,kit.wood,0,4.6,-hd+1.5,s.w-0.8,0.18,2.6).name=`Shop upper mezzanine ${s.id}`;
  box(shell,gold,0,5.25,-hd+2.7,s.w-0.9,0.08,0.08);
  for(let rx=-hw+1.0;rx<=hw-1.0;rx+=0.9)cylinder(shell,p.iron,rx,4.95,-hd+2.7,0.025,0.65);
  for(const side of [-1,1]){
   box(shell,kit.wood,side*(hw-1.35),4.6,0.4,2.2,0.18,s.d-2.8);
   box(shell,gold,side*(hw-2.4),5.25,0.4,0.08,0.08,s.d-2.8);
   for(let rz=-hd+3.0;rz<=hd-1.4;rz+=1.0)cylinder(shell,p.iron,side*(hw-2.4),4.95,rz,0.025,0.65);
  }
  // Open-beam timber ceiling + Pitched Colonial Barrel-Tile Roof & Rooftop Lantern Cupola
  box(shell,p.cream,0,hallH-0.10,0,s.w-0.4,0.16,s.d-0.4);
  for(let bz=-hd+1.8;bz<=hd-1.8;bz+=2.2)box(shell,kit.wood,0,hallH-0.28,bz,s.w-0.5,0.22,0.28);
  box(shell,kit.roof,0,hallH+0.16,0,s.w+0.5,0.22,s.d+0.5);
  kit.eave(shell,0,hallH+0.10,hd+0.25,s.w+0.8,0,0.85);
  kit.dome(shell,0,hallH+0.3,0,1.45,idx%2?p.orange:p.teal,kit.stone);
  // Varied roof crowns keep the artisan row from reading as six copies of one kit.
  if(idx%3===0){
   for(const signX of [-hw*.3,hw*.3]){
    box(shell,kit.stone,signX,hallH+.52,0,1.35,.42,.72);
    box(shell,idx%2?p.orange:p.teal,signX,hallH+.78,0,.92,.12,.40);
   }
  }else if(idx%3===1){
   box(shell,kit.stone,0,hallH+.56,0,s.w*.56,.30,.48);
   for(let fin=0;fin<5;fin++)cylinder(shell,gold,-s.w*.22+fin*s.w*.11,hallH+.83,0,.045,.34);
  }else{
   box(shell,kit.stone,0,hallH+.48,0,.72,.58,.72);
   box(shell,idx%2?p.teal:p.orange,0,hallH+.82,0,.92,.12,.92);
  }

  // Tall glowing upper-storey arched windows on front & side walls + lower facade colonnade portales
  for(const wx of [-hw+2.2,0,hw-2.2])if(!florist||wx!==0)kit.window(shell,wx,5.9,hd+0.04,1.25,1.95,{balcony:true,shutters:wx!==0});
  for(const side of [-1,1]){
   for(const wz of [-hd*0.42,0,hd*0.42]){
    box(shell,kit.wood,side*(hw-0.32),2.45,wz,0.08,1.55,1.35);
    box(shell,emberGlow,side*(hw-0.29),2.45,wz,0.04,1.35,1.15);
    box(shell,kit.wood,side*(hw-0.32),6.2,wz,0.08,1.75,1.35);
    box(shell,emberGlow,side*(hw-0.29),6.2,wz,0.04,1.55,1.15);
   }
  }
  // Front colonnaded veranda & striped awning + flanking marigold urns
  const awningColor=idx%2===0?p.rose:p.teal;
  if(!florist){
   const awning=box(shell,awningColor,0,3.85,hd+0.85,doorW+1.6,0.12,1.65);awning.rotation.x=0.22;
  }
  for(const side of [-1,1]){
   if(!florist)kit.column(shell,side*(doorW/2+0.6),0,hd+1.25,3.9,0.22,kit.stone);
   cylinder(shell,stone,side*(doorW/2+1.45),0.36,hd+0.85,0.30,0.72);
   bouquet(shell,p,side*(doorW/2+1.45),0.82,hd+0.85,0.42);
  }
  if(florist){
   // A dedicated Florería portal: paired carved pilasters, flower-pot capitals and a high petal crest.
   for(const side of [-1,1]){
    box(shell,kit.stone,side*3.02,2.18,hd+0.23,.24,4.36,.24);
    box(shell,gold,side*3.02,.22,hd+0.23,.48,.22,.40);
    box(shell,gold,side*3.02,4.20,hd+0.23,.48,.20,.40);
    for(let k=0;k<4;k++)box(shell,k%2?p.orange:p.rose,side*3.02,1.05+k*.78,hd+.37,.34,.16,.035);
     bouquet(shell,p,side*3.02,4.30,hd+.23,.30);
   }
   box(shell,kit.stone,0,4.50,hd+.23,5.9,.25,.32);
   box(shell,gold,0,4.68,hd+.25,5.55,.07,.34);
    box(shell,kit.stone,0,6.71,hd+.13,2.9,.78,.32).name='Florería petal crest backing';
    for(let k=-3;k<=3;k++)flower(shell,p,k*.43,6.52+Math.max(0,2-Math.abs(k))*.18,hd+.32,.18,k%2?p.pink:p.orange);
   box(shell,kit.stone,0,7.10,hd+.20,2.55,.26,.40);
   box(shell,p.rose,0,7.29,hd+.22,1.72,.12,.36);
  }
  // Double-height suspended wrought-iron & marigold chandelier (y = 6.2 m)
  cylinder(shell,p.iron,0,7.4,0.4,0.035,2.4);
  const ring=mesh(shell,new T.TorusGeometry(1.15,0.045,5,20),gold,0,6.15,0.4);ring.rotation.x=Math.PI/2;
  for(let ci=0;ci<8;ci++){
   const ca=ci*Math.PI/4,lx=Math.cos(ca)*1.15,lz=0.4+Math.sin(ca)*1.15;
   cylinder(shell,p.cream,lx,6.32,lz,0.05,0.24);
   ball(shell,emberGlow,lx,6.48,lz,0.075);
  }

  // Interior craft counters & furnishings
  if(s.isCafe){
   box(shell,kit.wood,0,0.46,-3.65,7.2,0.92,0.88);
   for(const tx of [-2.4,2.4])for(const tz of [-0.4,2.0])cylinder(shell,kit.wood,tx,0.44,tz,0.52,0.88);
  }else if(s.id!=='workshop'){
   box(shell,kit.wood,0,0.46,-1.7,6.8,0.92,0.96);
   box(shell,kit.stone,0,0.94,-1.7,6.9,0.06,1.02);
  }
  furnishAfterlife(shell,p,s.id);

  // Local-space walls & interior obstacle colliders rotated into world XZ
  addLocalSolid(s.cx,s.cz,s.rotY,-hw,hw,-hd,-hd+0.45,`${s.id} back wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,-hw,-hw+0.45,-hd,hd,`${s.id} west wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,hw-0.45,hw,-hd,hd,`${s.id} east wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,-hw,-doorW/2,hd-0.45,hd+0.3,`${s.id} front left wing`);
  addLocalSolid(s.cx,s.cz,s.rotY,doorW/2,hw,hd-0.45,hd+0.3,`${s.id} front right wing`);
   for(const side of [-1,1]){
    const pier=side*(florist?3.02:doorW/2+.6),base=florist?hd+.23:hd+1.25,half=florist?.24:.297;
    addLocalSolid(s.cx,s.cz,s.rotY,pier-half,pier+half,base-half,base+half,`${s.id} veranda pier`);
    const urn=side*(doorW/2+1.45);
    addLocalSolid(s.cx,s.cz,s.rotY,urn-.30,urn+.30,hd+.55,hd+1.15,`${s.id} veranda urn`);
   }
  if(s.isCafe){
   addLocalSolid(s.cx,s.cz,s.rotY,-3.7,3.7,-4.2,-3.1,`${s.id} bar counter`);
   for(const tx of [-2.4,2.4])for(const tz of [-0.4,2.0])
    addLocalSolid(s.cx,s.cz,s.rotY,tx-0.95,tx+0.95,tz-0.95,tz+0.95,`${s.id} bistro table`);
  }else{
    if(s.id==='workshop')addLocalSolid(s.cx,s.cz,s.rotY,-2.85,2.85,-2.66,-.94,`${s.id} counter`);
    else addLocalSolid(s.cx,s.cz,s.rotY,-3.5,3.5,-2.3,-1.15,`${s.id} counter`);
   if(s.id==='bakery'){
    addLocalSolid(s.cx,s.cz,s.rotY,-5.3,-4.45,-4.0,2.2,`${s.id} bread shelves`);
    addLocalSolid(s.cx,s.cz,s.rotY,3.75,5.15,-0.9,2.1,`${s.id} dough table`);
    // The rebuilt adobe horno stands on its own hearth pad at the east end of the bakehouse, so it gets
    // a footprint here like the shelves and the dough table do — the runtime walker and the drawn
    // geometry audit both read this list, and a kiln nobody collides with is a kiln walked through.
    addLocalSolid(s.cx,s.cz,s.rotY,1.67,4.03,-4.11,-2.25,`${s.id} horno`);
   }else if(s.id==='flower-shop'){
    addLocalSolid(s.cx,s.cz,s.rotY,-5.2,-3.7,-2.7,2.4,`${s.id} west flower rack`);
    addLocalSolid(s.cx,s.cz,s.rotY,3.7,5.2,-2.7,2.4,`${s.id} east flower rack`);
   }else if(s.id==='alebrije-gallery'){
    addLocalSolid(s.cx,s.cz,s.rotY,-5.2,-4.1,-2.3,2.3,`${s.id} west pedestals`);
    addLocalSolid(s.cx,s.cz,s.rotY,4.1,5.2,-2.3,2.3,`${s.id} east pedestals`);
   }else if(s.id==='customs'){
    addLocalSolid(s.cx,s.cz,s.rotY,-4.3,-3.3,0.4,2.8,`${s.id} waiting bench`);
   }else if(s.id==='workshop'){
    // The new clay positive wheel stands on the workshop floor at the west end of the bench run, so it
    // gets a footprint here exactly like the counter and the bread shelves do: the runtime walker and
    // the drawn-geometry audit both read this list, and a wheel nobody collides with is a wheel walked
    // straight through.
    addLocalSolid(s.cx,s.cz,s.rotY,-4.35,-2.45,-4.45,-2.75,`${s.id} clay wheel`);
   }
  }

  // Distinct role-equipped Calavera artisan/shopkeeper tending the workshop
  const [kx,kz]=toWorld(s.cx,s.cz,s.rotY,0,s.isCafe?-2.65:s.id==='workshop'?-3.05:-2.75);
  const keeper=createSpiritNeighbor(p,s.keeperColor,s.keeperVariant);
  keeper.group.name=`Shopkeeper · ${s.id}`;
  keeper.group.position.set(kx,FLOOR_TOP,kz);
  keeper.group.rotation.y=s.rotY;
  addPropForRole(s.role==='guitarist'?keeper.torso:keeper.elbows[1],s.role);
  dynamicGroup.add(keeper.group);
  residents.push({
   id:`keeper-${s.id}`,
   name:keeper.group.name,
   role:s.role,
   ...keeper,
   homeX:kx,
   homeZ:kz,
   baseYaw:s.rotY,
   phase:idx*1.3,
   shopkeeper:true,
  });
 }

 // ── 5. CHARACTERISTIC EXPRESSIVE RESIDENTS, MUSICIANS, DANCERS & STROLLERS ──
 const strollers:[number,number,number,T.Material,number,'x'|'z',number,ResidentRole][]=[
  [75.2,-115.0,0.4,p.teal,3,'z',5.0,'stroll-lantern'],
  [85.4,-121.0,-0.6,p.rose,1,'z',5.5,'stroll-basket'],
  [76.0,-131.5,0.2,p.ochre,6,'z',5.2,'stroll-lantern'],
  [86.2,-139.0,-2.4,p.purple,4,'z',5.4,'stroll-basket'],
  [78.0,-146.5,1.2,p.pink,7,'x',4.4,'stroll-lantern'],
  [82.8,-110.0,-1.6,p.teal,2,'x',3.6,'stroll-basket'],
 ];
 for(const [i,[sx,sz,yaw,col,variant,axis,span,role]] of strollers.entries()){
  const npc=createSpiritNeighbor(p,col,variant);
  npc.group.name=`Spirit Street citizen ${i+1}`;
  npc.group.position.set(sx,FLOOR_TOP,sz);
  npc.group.rotation.y=yaw;
  addPropForRole(npc.elbows[1],role);
  dynamicGroup.add(npc.group);
  residents.push({
   id:`spirit-citizen-${i+1}`,
   name:npc.group.name,
   role,
   ...npc,
   homeX:sx,
   homeZ:sz,
   baseYaw:yaw,
   patrolAxis:axis,
   patrolSpan:span,
   phase:i*1.15,
  });
 }

 const stationGuests:[string,number,number,number,T.Material,number,ResidentRole][]=[
  ['Customs visitor',79.8,-102.8,0.15,p.ochre,5,'converse'],
  ['Bakery patron',94.8,-114.2,-Math.PI/2,p.purple,2,'converse'],
  ['Cafe guest',76.2,-154.0,0.5,p.ochre,1,'converse'],
  ['Workshop apprentice',94.8,-157.0,-Math.PI/2,p.purple,5,'maskmaker'],
  ['Plaza violinist',78.5,-128.5,0.55,p.dark,0,'musician-violin'],
  ['Plaza accordionist',84.5,-128.5,-0.55,p.rose,3,'musician-accordion'],
  ['Plaza folkloric dancer 1',80.0,-133.2,0.15,p.pink,1,'dancer'],
  ['El Mirador stargazer 1',36.8,-95.5,Math.PI,p.teal,3,'stargazer'],
  ['Cascade overlook guest 1',23.8,-150.0,Math.PI,p.purple,2,'stargazer'],
  // Spirited waiting lines outside the Afterlife workshops
  ['Bakery queue citizen 1',92.4,-116.5,Math.PI/2,p.teal,1,'stroll-basket'],
  ['Bakery queue citizen 2',91.4,-116.5,Math.PI/2,p.rose,4,'stroll-lantern'],
  ['Flower shop queue citizen 1',92.4,-131.5,Math.PI/2,p.pink,2,'stroll-basket'],
  ['Flower shop queue citizen 2',91.4,-131.5,Math.PI/2,p.purple,5,'stroll-lantern'],
  ['Cafe queue citizen 1',77.6,-151.4,Math.PI,p.rose,3,'stroll-lantern'],
 ];
 for(const [i,[label,gx,gz,yaw,col,variant,role]] of stationGuests.entries()){
  const npc=createSpiritNeighbor(p,col,variant);
  npc.group.name=label;
  npc.group.position.set(gx,FLOOR_TOP,gz);
  npc.group.rotation.y=yaw;
  if(role==='musician-violin'||role==='musician-accordion')addPropForRole(npc.torso,role);
  else if(role==='maskmaker'||role==='stroll-lantern'||role==='stroll-basket')addPropForRole(npc.elbows[1],role);
  dynamicGroup.add(npc.group);
  addRectSolid(solids,gx-0.44,gx+0.44,gz-0.44,gz+0.44,label);
  residents.push({
   id:`guest-${i+1}`,
   name:label,
   role,
   ...npc,
   homeX:gx,
   homeY:FLOOR_TOP,
   homeZ:gz,
   baseYaw:yaw,
   phase:i*1.45,
   shopkeeper:true,
  });
 }
 // Upper-storey mezzanine balcony citizens & musicians overlooking the 2-storey workshops (y = FLOOR_TOP + 4.7)
 for(const [bi,[label,bx,bz,yaw,col,variant,role]] of ([
  ['Workshop mezzanine musician citizen 1',104.2,-115.0,-Math.PI/2,p.ochre,2,'musician-violin'],
  ['Workshop mezzanine musician citizen 2',104.2,-145.0,-Math.PI/2,p.teal,6,'guitarist'],
 ] as [string,number,number,number,T.Material,number,ResidentRole][]).entries()){
  const npc=createSpiritNeighbor(p,col,variant);
  const by=FLOOR_TOP+4.70;
  npc.group.name=label;
  npc.group.position.set(bx,by,bz);
  npc.group.rotation.y=yaw;
  addPropForRole(role==='guitarist'||role==='musician-violin'?npc.torso:npc.elbows[1],role);
  dynamicGroup.add(npc.group);
  residents.push({
   id:`mezzanine-${bi+1}`,
   name:label,
   role,
   ...npc,
   homeX:bx,
   homeY:by,
   homeZ:bz,
   baseYaw:yaw,
   phase:bi*1.9,
   shopkeeper:true,
  });
 }
 for(const r of residents)compactResident(r,own);

// ── Lightweight customer activity: enter → approach counter → receive item → leave carrying it ──
type CustomerState='outside'|'entering'|'at-counter'|'leaving'|'done';
type CustomerNPC={npc:ReturnType<typeof createSpiritNeighbor>;shopId:string;state:CustomerState;phase:number;timer:number;item?:T.Mesh};
const customerActivity:CustomerNPC[]=[];

const shopItems:{id:string;color:T.Material;make:(parent:T.Group)=>void}[]=[
 {id:'bakery',color:p.ochre,make:(parent)=>{box(parent,p.ochre,0,0,0,.18,.06,.18);ball(parent,p.gold,0,.07,0,.04);}},
 {id:'flower-shop',color:p.pink,make:(parent)=>{bouquet(parent,p,0,0,0,.25);}},
 {id:'alebrije-gallery',color:p.teal,make:(parent)=>{ball(parent,p.teal,0,0,0,.11,.08,.11);box(parent,p.gold,.03,.06,.01,.02,.03,.01);}},
 {id:'cafe',color:p.rose,make:(parent)=>{cylinder(parent,p.cream,0,0,0,.07,.14);ball(parent,p.woodLight,0,.15,0,.03);}},
 {id:'customs',color:p.purple,make:(parent)=>{box(parent,p.cream,0,0,0,.14,.09,.02);box(parent,p.gold,.02,.04,.01,.01,.02,.01);}},
 {id:'workshop',color:p.teal,make:(parent)=>{ball(parent,p.rose,0,0,0,.08,.05,.08);box(parent,p.gold,-.02,.03,.01,.02,.02,.01);}},
];

function spawnCustomer(shopId:string,cx:number,cz:number,rotY:number){
 const s=shops.find(x=>x.id===shopId);if(!s)return;
 const hw=s.w/2,hd=s.d/2;
 const [wx,wz]=toWorld(s.cx,s.cz,s.rotY,-hw-3,0);
 const npc=createSpiritNeighbor(p,p.dark,2);
 npc.group.name=`Spirit Street citizen shopping at ${shopId}`;
 npc.group.position.set(wx,FLOOR_TOP,wz);
 npc.group.rotation.y=rotY;
 dynamicGroup.add(npc.group);
 customerActivity.push({npc,shopId,state:'outside' as CustomerState,phase:customerActivity.length*1.3,timer:0});
}

function updateCustomers(time:number,motion:number){
 if(!motion)return;
 for(const c of customerActivity){
  c.timer+=time*0.05*motion;
  const s=shops.find(x=>x.id===c.shopId)!;
  const hw=s.w/2,hd=s.d/2;
  const [cw,cz]=toWorld(s.cx,s.cz,s.rotY,0,0);
  const [entX,entZ]=toWorld(s.cx,s.cz,s.rotY,0,hd+1.2);
  const [cntX,cntZ]=toWorld(s.cx,s.cz,s.rotY,-3.5,-1.7);
  const [exitX,exitZ]=toWorld(s.cx,s.cz,s.rotY,0,-hd-3);
  const {npc,state}=c;
  const speed=1.6*motion;
  let targetX=npc.group.position.x,targetZ=npc.group.position.z,targetYaw=npc.group.rotation.y;
  if(state==='outside'){
   if(c.timer>3+c.phase){c.state='entering';c.timer=0;}
  }else if(state==='entering'){
   const dx=entX-npc.group.position.x,dz=entZ-npc.group.position.z;
   const d=Math.hypot(dx,dz);
   if(d<.4){c.state='at-counter';c.timer=0;const item=shopItems.find(x=>x.id===c.shopId)!;const attach=npc.elbows[1];item.make(attach);c.item=attach.children[attach.children.length-1] as T.Mesh;}
   else{targetX=npc.group.position.x+dx/d*speed*0.05;targetZ=npc.group.position.z+dz/d*speed*0.05;targetYaw=Math.atan2(dx,dz);}
  }else if(state==='at-counter'){
   const dx=cntX-npc.group.position.x,dz=cntZ-npc.group.position.z;
   const d=Math.hypot(dx,dz);
   if(d<.4){c.state='leaving';c.timer=0;}
   else{targetX=npc.group.position.x+dx/d*speed*0.05;targetZ=npc.group.position.z+dz/d*speed*0.05;targetYaw=Math.atan2(dx,dz);}
  }else if(state==='leaving'){
   const dx=exitX-npc.group.position.x,dz=exitZ-npc.group.position.z;
   const d=Math.hypot(dx,dz);
   if(d<.4){c.state='done';}
   else{targetX=npc.group.position.x+dx/d*speed*0.05;targetZ=npc.group.position.z+dz/d*speed*0.05;targetYaw=Math.atan2(dx,dz);}
  }
  npc.group.position.set(targetX,FLOOR_TOP,targetZ);
  npc.group.rotation.y=targetYaw;
  // Walking leg animation
  const stride=Math.sin(time*3.1+c.phase)*0.28*motion;
  npc.legs[0].rotation.x=stride;npc.legs[1].rotation.x=-stride;
  npc.knees[0].rotation.x=Math.max(0,-stride*0.6);npc.knees[1].rotation.x=Math.max(0,stride*0.6);
  // Remove done customers (respawn later)
  if(c.state==='done'){npc.group.removeFromParent();c.state='outside';c.timer=-5+c.phase;npc.group.position.set(exitX,FLOOR_TOP,exitZ);dynamicGroup.add(npc.group);c.timer=0;c.state='entering';}
 }
}

// Spawn one customer per shop
for(const s of shops){
 const hw=s.w/2,hd=s.d/2;
 const [entX,entZ]=toWorld(s.cx,s.cz,s.rotY,0,hd+3);
 spawnCustomer(s.id,entX,entZ,s.rotY);
}

 function update(time:number,motion:number,cameraPos?:T.Vector3,frustum?:any){
  updateCustomers(time,motion);
  if(motion>0){fillMiradorMotes(time);miradorMoteGeo.attributes.position.needsUpdate=true;scopePivot.rotation.y=Math.sin(time*0.35)*0.18*motion;}
  for(const ch of fallsGroup.children){
   if(typeof ch.userData.fallIdx==='number'){
    const f=ch.userData.fallIdx;
    ch.position.y=UNDERWORLD_Y+6.2-Math.sin(time*1.6+f*0.9)*0.35*motion;
   }else if(typeof ch.userData.splashIdx==='number'){
    const s=ch.userData.splashIdx;
    const pulse=1+Math.sin(time*3.2+s*1.1)*0.16*motion;
    ch.scale.set(pulse,1+0.2*Math.cos(time*3.2+s),pulse);
   }
  }
  for(const r of residents){
   const baseY=r.homeY??FLOOR_TOP;
   let wx=r.homeX,wz=r.homeZ,yaw=r.baseYaw;
   const t=time*motion+r.phase;
   if(!r.shopkeeper&&r.patrolAxis&&r.patrolSpan){
    const walkPhase=time*0.42*motion+r.phase;
    const offset=Math.sin(walkPhase)*r.patrolSpan*0.5;
    const dir=Math.cos(walkPhase)>=0?1:-1;
    if(r.patrolAxis==='z'){wz+=offset;yaw=dir>0?0:Math.PI;}
    else{wx+=offset;yaw=dir>0?Math.PI/2:-Math.PI/2;}
    const stride=Math.sin(time*3.1*motion+r.phase)*0.28*motion;
    r.legs[0].rotation.x=stride;r.legs[1].rotation.x=-stride;
    r.knees[0].rotation.x=Math.max(0,-stride*0.6);r.knees[1].rotation.x=Math.max(0,stride*0.6);
   }
   if(cameraPos){
    const dist=Math.hypot(cameraPos.x-wx,cameraPos.z-wz);
    if(dist<5.5&&Math.abs(cameraPos.y-baseY)<5)yaw=Math.atan2(cameraPos.x-wx,cameraPos.z-wz);
   }
   r.group.position.set(wx,baseY,wz);
   r.group.rotation.y=yaw;

   // Role-authentic expressive animations (zero robotic identical arm swinging!)
   if(r.role==='guitarist'){
    r.arms[0].rotation.set(-0.78,-0.25,0.18);r.elbows[0].rotation.x=-0.52;
    r.arms[1].rotation.set(-0.82+Math.sin(t*7.2)*0.14*motion,0.18,-0.12);r.elbows[1].rotation.x=-0.55+Math.cos(t*7.2)*0.16*motion;
    r.torso.rotation.z=Math.sin(t*1.8)*0.05*motion;r.head.rotation.x=Math.sin(t*3.6)*0.08*motion;
   }else if(r.role==='musician-violin'){
    r.arms[0].rotation.set(-1.12,0.28,0.18);r.elbows[0].rotation.x=-0.70;
    r.arms[1].rotation.set(-0.85+Math.sin(t*6.4)*0.18*motion,-0.15,-0.25);r.elbows[1].rotation.x=-0.65+Math.sin(t*6.4)*0.25*motion;
    r.head.rotation.z=0.14+Math.sin(t*2.1)*0.06*motion;r.torso.rotation.y=Math.sin(t*1.6)*0.10*motion;
   }else if(r.role==='musician-accordion'){
    const squeeze=Math.sin(t*4.2)*0.16*motion;
    r.arms[0].rotation.set(-0.75,-0.18,0.22+squeeze);r.arms[1].rotation.set(-0.75,0.18,-0.22-squeeze);
    r.elbows[0].rotation.x=-0.75;r.elbows[1].rotation.x=-0.75;
    r.torso.rotation.z=Math.sin(t*2.1)*0.06*motion;
   }else if(r.role==='baker'){
    r.arms[0].rotation.set(-0.62+Math.sin(t*3.0)*0.14*motion,0,0.08);
    r.arms[1].rotation.set(-0.75+Math.cos(t*3.0)*0.18*motion,0,-0.08);
    r.elbows[0].rotation.x=-0.65;r.elbows[1].rotation.x=-0.65;
    r.head.rotation.y=Math.sin(t*1.3)*0.18*motion;
   }else if(r.role==='florist'){
    r.arms[0].rotation.set(-0.55+Math.sin(t*2.2)*0.12*motion,-0.15,0.14);
    r.arms[1].rotation.set(-0.88,0.18,-0.12);r.elbows[1].rotation.x=-0.55+Math.sin(t*1.9)*0.10*motion;
    r.head.rotation.z=Math.sin(t*1.4)*0.07*motion;
   }else if(r.role==='painter'||r.role==='maskmaker'){
    r.arms[0].rotation.set(-0.65,-0.22,0.14);r.elbows[0].rotation.x=-0.58;
    r.arms[1].rotation.set(-0.92+Math.sin(t*4.8)*0.12*motion,0.18+Math.cos(t*3.2)*0.10*motion,-0.14);
    r.elbows[1].rotation.x=-0.52+Math.sin(t*4.8)*0.14*motion;
    r.head.rotation.x=0.10+Math.sin(t*1.6)*0.06*motion;
   }else if(r.role==='archivist'){
    r.arms[0].rotation.set(-0.52+Math.sin(t*1.7)*0.12*motion,-0.1,0.1);
    r.arms[1].rotation.set(-0.78,0.15,-0.12);r.elbows[1].rotation.x=-0.62;
    r.head.rotation.y=Math.sin(t*1.1)*0.22*motion;
   }else if(r.role==='dancer'){
    const bounce=Math.abs(Math.sin(t*4.6))*0.05*motion;
    r.group.position.y=FLOOR_TOP+bounce;
    r.legs[0].rotation.x=Math.sin(t*4.6)*0.22*motion;r.legs[1].rotation.x=-Math.sin(t*4.6)*0.22*motion;
    r.arms[0].rotation.set(-0.55,0,0.45+Math.sin(t*2.3)*0.22*motion);
    r.arms[1].rotation.set(-0.55,0,-0.45-Math.cos(t*2.3)*0.22*motion);
    r.torso.rotation.y=Math.sin(t*2.3)*0.16*motion;
   }else if(r.role==='stroll-lantern'){
    r.arms[0].rotation.x=Math.sin(time*3.1*motion+r.phase)*0.22*motion;
    r.arms[1].rotation.set(-0.95,0.08,-0.10);r.elbows[1].rotation.x=-0.35;
    r.head.rotation.y=Math.sin(t*1.1)*0.16*motion;
   }else if(r.role==='stroll-basket'){
    r.arms[0].rotation.x=Math.sin(time*3.1*motion+r.phase)*0.20*motion;
    r.arms[1].rotation.set(-0.58,0.12,-0.15);r.elbows[1].rotation.x=-0.82;
    r.head.rotation.y=Math.sin(t*1.4)*0.18*motion;
   }else if(r.role==='stargazer'){
    r.torso.rotation.x=0.06;
    r.arms[0].rotation.set(-0.22,0,0.08);
    r.arms[1].rotation.set(-0.72+Math.sin(t*1.2)*0.12*motion,0.10,-0.12);
    r.head.rotation.set(-0.10,Math.sin(t*0.8)*0.20*motion,0);
   }else{
    // Expressive conversational guest
    r.arms[0].rotation.set(-0.35+Math.sin(t*2.4)*0.14*motion,0.08,0.12);r.elbows[0].rotation.x=-0.55+Math.cos(t*2.4)*0.12*motion;
    r.arms[1].rotation.set(-0.42+Math.cos(t*2.1)*0.16*motion,-0.08,-0.12);r.elbows[1].rotation.x=-0.62+Math.sin(t*2.1)*0.14*motion;
    r.head.rotation.y=Math.sin(t*1.5)*0.22*motion;r.torso.rotation.y=Math.sin(t*0.9)*0.08*motion;
   }
  }
 }

 return {
  staticGroup,
  dynamicGroup,
  floorRects,
  solids,
  residents,
  landmarks,
  lane16Exterior,
  update,
  dispose(){},
 };
}
