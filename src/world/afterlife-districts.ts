import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {ball,batchRigid,bouquet,box,cylinder,flower,mesh,sign} from './objects';
import {archFrameGeo,archWallGeo,createArchitectureKit} from './architecture';
import {furnishAfterlife} from './afterlife-craft';
import {galleryPendant} from './afterlife-concert.mjs';
import {createSpiritNeighbor} from './spirit-neighbor';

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
 edition='original',
){
 const staticGroup=new T.Group();staticGroup.name='Afterlife exterior districts static';root.add(staticGroup);
 const dynamicGroup=new T.Group();dynamicGroup.name='Afterlife exterior districts dynamic';root.add(dynamicGroup);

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
 box(cliff,waterGlow,14.4,UNDERWORLD_Y-1.2,-146.5,7.2,0.3,16.0);
 box(cliff,waterGlow,13.4,UNDERWORLD_Y+4.2,-151.2,3.6,0.28,11.0);
 for(const [lx,ly,lz] of [[15.6,UNDERWORLD_Y+0.4,-138.8],[15.2,UNDERWORLD_Y+4.4,-145.8]] as const){
  cylinder(cliff,stone,lx,ly,lz,0.35,0.7);
  ball(cliff,emberGlow,lx,ly+0.55,lz,0.18);
 }
 const fallsGroup=new T.Group();fallsGroup.name='Animated close-up marigold falls';dynamicGroup.add(fallsGroup);
 // Continuous ribbons make the fall readable against the cliff, including with Motion off.
 const cascadeCentres=[-149.20,-146.65,-144.10];
 const sheetPositions:number[]=[],sheetColours:number[]=[];
 const crest=new T.Color('#ffe2a0'),amber=new T.Color('#f29439'),foam=new T.Color('#ffc577');
 for(const z of cascadeCentres){
  for(let strand=-3;strand<=3;strand++){
   const width=.12+((strand+6)%3)*.03;
   const upper=z+strand*.18,lower=z+strand*.23;
   const top=UNDERWORLD_Y+13.33,bottom=UNDERWORLD_Y-1.04;
   sheetPositions.push(
    16.28,top,upper-width/2,17.42,bottom,lower-width/2,16.28,top,upper+width/2,
    16.28,top,upper+width/2,17.42,bottom,lower-width/2,17.42,bottom,lower+width/2,
   );
   const tint=strand%2===0?crest:amber;
   for(const colour of [tint,foam,tint,tint,foam,foam])sheetColours.push(colour.r,colour.g,colour.b);
  }
 }
 const sheetGeo=own(new T.BufferGeometry());
 sheetGeo.setAttribute('position',new T.Float32BufferAttribute(sheetPositions,3));
 sheetGeo.setAttribute('color',new T.Float32BufferAttribute(sheetColours,3));
 const sheets=new T.Mesh(sheetGeo,own(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})));
 sheets.name='Mirador cascade ribbons';fallsGroup.add(sheets);
 // Falling petals break up the ribbons and carry the motion from the rock lip to the basin.
 const spillCount=220;
 const spill=new Float32Array(spillCount*3);
 const spillGeo=own(new T.BufferGeometry());
 spillGeo.setAttribute('position',new T.BufferAttribute(spill,3).setUsage(T.DynamicDrawUsage));
 const spillMaterial=own(new T.PointsMaterial({color:'#ffd390',size:.23,toneMapped:false}));
 const spillMesh=new T.Points(spillGeo,spillMaterial);spillMesh.name='Cascade petal shower';
 spillMesh.frustumCulled=false;fallsGroup.add(spillMesh);
 const poseCascade=(time:number)=>{
  for(let i=0;i<spillCount;i++){
   const run=(i*.6180339+time*(.12+(i%7)*.011))%1;
   const end=16.75+(i%5)*.13;
   spill[i*3]=16.34+(end-16.34)*run+Math.sin(i*1.7+time*2)*.14;
   spill[i*3+1]=UNDERWORLD_Y+13.45-(14.15+(i%3)*.3)*run*run;
   spill[i*3+2]=-154.3+(i%6)*2.55+Math.sin(i*2.4+time)*.50;
  }
  spillGeo.attributes.position.needsUpdate=true;
 };
 poseCascade(0);
 for(let i=0;i<6;i++){
  const z=-154.3+i*2.55;
  box(cliff,stone,14.9,UNDERWORLD_Y+13.15,z,2.74,.44,1.85);
  const rim=mesh(cliff,new T.RingGeometry(.60,.65,16),emberGlow,16.1,UNDERWORLD_Y-1.025,z,1,1.48,1);
  rim.rotation.x=-Math.PI/2;
 }
 for(let k=0;k<12;k++){
  flower(cliff,p,15.5+(k%2)*0.8,UNDERWORLD_Y+0.3,-154.5+k*1.5,0.28,k%3===0?p.pink:p.orange);
 }

 // ── 3. EXPANDED CALLE DE LOS ESPÍRITUS & PLAZA DE LOS TALLERES (x: 68.2..106.5, z: -163.5..-96.5) ──
 const street=new T.Group();street.name='Calle de los Espíritus';staticGroup.add(street);
 addFloor('Opera east gateway bridge',68.2,70.0,-121.0,-117.8,stone,false);
 floorRects.push({x0:68.0,x1:70.6,z0:-121.0,z1:-117.8,name:'Opera east gateway bridge walkable'});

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
 cylinder(street,stone,90.5,FLOOR_TOP+0.21,-128.9,0.43,0.42);
 bouquet(street,p,90.5,FLOOR_TOP+0.42,-128.9,0.45);
 addRectSolid(solids,89.9,91.1,-129.5,-128.3,'Spirit Street marigold bouquet');

 for(const lz of [-111.0,-121.0,-131.0,-141.0,-150.0]){
  kit.streetLamp(street,71.4,FLOOR_TOP,lz,3.4,[-1,1]);
  kit.streetLamp(street,91.8,FLOOR_TOP,lz,3.4,[-1,1]);
  addRectSolid(solids,71.05,71.75,lz-0.35,lz+0.35,'Spirit Street west lamp');
  addRectSolid(solids,91.45,92.15,lz-0.35,lz+0.35,'Spirit Street east lamp');
 }
 const pennantLines=new T.Group();pennantLines.name='Spirit Street supported pennant lines';street.add(pennantLines);
 const bannerColors=[p.pink,p.paperTeal,p.orange,p.yellow,p.purple];
 for(const [bi,bz] of [-112.0,-120.0,-128.0,-136.0,-144.0,-150.5].entries()){
  // Stone-set posts carry a sagged cable; the paper hangs from that same curve.
  for(const x of [71,92]){
   cylinder(pennantLines,stone,x,FLOOR_TOP+.11,bz,.23,.22);
   cylinder(pennantLines,kit.wood,x,FLOOR_TOP+2.6,bz,.048,5.20);
   ball(pennantLines,gold,x,FLOOR_TOP+5.2,bz,.080);
   addRectSolid(solids,x-.18,x+.18,bz-.18,bz+.18,'Spirit Street pennant mast');
  }
  const cableY=(u:number)=>FLOOR_TOP+5.14-Math.sin(u*Math.PI)*.48;
  for(let j=0;j<12;j++){
   const from=j/12,to=(j+1)/12,a=cableY(from),b=cableY(to);
   const cable=box(pennantLines,p.dark,71+21*(from+to)/2,(a+b)/2,bz,Math.hypot(21/12,b-a)+.02,.025,.025);
   cable.rotation.z=Math.atan2(b-a,21/12);
  }
  for(let k=0;k<13;k++){
   const bx=72.2+k*1.55;
   box(pennantLines,bannerColors[(k+bi)%bannerColors.length],bx,cableY((bx-71)/21)-.267,bz,0.68,0.56,0.04);
  }
 }
 // Perimeter wrought-iron guard rails around the expanded district edges
 kit.rail(street,70.15,FLOOR_TOP,-107.1,21.0,0.9,true);
 kit.rail(street,70.15,FLOOR_TOP,-142.2,42.4,0.9,true);
 kit.rail(street,81.75,FLOOR_TOP,-96.65,23.2,0.9,false);
 kit.rail(street,88.25,FLOOR_TOP,-163.35,36.2,.9,false);
 for(const [low,high] of [[-163.4,-123.65],[-121.35,-107.6]])
  kit.rail(street,106.35,FLOOR_TOP,(low+high)/2,high-low,.9,true);
 kit.rail(street,100.0,FLOOR_TOP,-107.65,12.8,0.9,false);
 addRectSolid(solids,69.8,70.4,-117.8,-96.3,'Spirit Street west rail south');
 addRectSolid(solids,69.8,70.4,-163.7,-121.0,'Spirit Street west rail north');
 addRectSolid(solids,69.8,93.7,-96.8,-96.2,'Spirit Street south perimeter rail');
 addRectSolid(solids,69.8,106.7,-163.8,-162.9,'Spirit Street north perimeter rail');
 addRectSolid(solids,106.1,106.7,-163.7,-123.65,'Spirit Street east rail north of the court');
 addRectSolid(solids,106.1,106.7,-121.35,-107.3,'Spirit Street east rail south of the court');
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

 // Lantern Court joins the east alley between the bakery and florist.
 const lanternCourt=new T.Group();lanternCourt.name='Patio de los Faroles';staticGroup.add(lanternCourt);
 lanternCourt.position.set(106.5,FLOOR_TOP,-122.5);
 lanternCourt.rotation.y=-Math.PI/2;
 addFloor('Lantern Court stone floor',106.5,121,-134.5,-110.5,stone,false);
 floorRects.push({x0:106,x1:121,z0:-134.5,z1:-110.5,name:'Lantern Court walkable terrace'});
 const courtSolid=(x0:number,x1:number,z0:number,z1:number,name:string)=>
  addRectSolid(solids,106.5-z1,106.5-z0,-122.5+x0,-122.5+x1,name);
 box(lanternCourt,p.terra,0,.012,-3.0,1.8,.025,5.98);
 const eastRail:[number,number,number,boolean][]=edition==='original'?[[0,-14.35,23.7,false]]:[[-6.875,-14.35,9.95,false],[6.875,-14.35,9.95,false]];
 for(const [x,z,length,along] of [
  [-11.85,-7.25,14.15,true],[11.85,-7.25,14.15,true],
  [-6.61,-.18,10.45,false],[6.61,-.18,10.45,false],
  ...eastRail,
 ] as const){
  kit.rail(lanternCourt,x,0,z,length,.94,along);
  const halfX=along?.26:length/2,halfZ=along?length/2:.26;
  courtSolid(x-halfX,x+halfX,z-halfZ,z+halfZ,'Lantern Court edge rail');
 }
 for(const [x,z] of [[-9.8,-2],[9.8,-2],[-9.8,-12.5],[9.8,-12.5]]){
  kit.streetLamp(lanternCourt,x,0,z,3.3,[-1,1]);
  courtSolid(x-.24,x+.24,z-.24,z+.24,'Lantern Court lamp footing');
 }
 for(const x of [-5.2,5.2]){
  const z=-9.55;
  for(const side of [-1,1])for(const depth of [0,-1.54]){
   const px=x+side*1.45,pz=z+depth;
   box(lanternCourt,kit.wood,px,1.35,pz,.16,2.70,.16);
   courtSolid(px-.09,px+.09,pz-.09,pz+.09,'Lantern Court canopy post');
  }
  box(lanternCourt,kit.wood,x,2.68,z-.77,3.2,.16,1.85);
  box(lanternCourt,x<0?p.purple:p.paperTeal,x,2.80,z-.77,3.62,.12,2.2);
  box(lanternCourt,kit.wood,x,.53,z-.27,2.6,1.06,.48);
  box(lanternCourt,stone,x,1.07,z-.27,2.73,.09,.55);
  courtSolid(x-1.36,x+1.36,z-.57,z+.02,'Lantern Court food stall counter');
  for(let i=0;i<4;i++)ball(lanternCourt,p.bread,x+(i-1.5)*.46,1.20,z-.28,.16,.11,.14);
  box(lanternCourt,p.iron,x,2.42,z-.18,.03,.48,.03);
  box(lanternCourt,p.flame,x,2.11,z-.18,.13,.20,.13);
  box(lanternCourt,p.iron,x,2.23,z-.18,.20,.07,.20);
  box(lanternCourt,p.iron,x,1.99,z-.18,.20,.07,.20);
  if(typeof document!=='undefined')sign(lanternCourt,x<0?'CHOCOLATE CALIENTE':'PAN DE MUERTO',x,2.20,z+.06,2.4,.36);
 }
 if(typeof document!=='undefined')sign(lanternCourt,'PATIO DE LOS FAROLES',0,2.93,-.74,3.05,.44);
 for(const x of [-1.78,1.78]){
  box(lanternCourt,kit.wood,x,1.48,-.78,.16,2.96,.18);
  courtSolid(x-.1,x+.1,-.87,-.69,'Lantern Court sign post');
 }
 box(lanternCourt,kit.wood,0,2.94,-.78,3.72,.12,.14);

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

  const wallMat=kit.plaster(s.color);
  const doorW=5.2,doorH=4.2,wingW=(s.w-doorW)/2;
  // Double-height 8.8 m perimeter walls (NO sealed dummy box on top — real open 2-storey hall!)
  box(shell,wallMat,0,hallH/2,-hd+0.15,s.w,hallH,0.30);
  box(shell,wallMat,-hw+0.15,hallH/2,0,0.30,hallH,s.d);
  box(shell,wallMat,hw-0.15,hallH/2,0,0.30,hallH,s.d);
  box(shell,wallMat,-hw+wingW/2,hallH/2,hd-0.15,wingW,hallH,0.30);
  box(shell,wallMat,hw-wingW/2,hallH/2,hd-0.15,wingW,hallH,0.30);
  const frontArch=mesh(shell,archWallGeo(doorW+0.4,hallH,doorW,doorH,0.32),wallMat,0,0,hd-0.15);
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
  box(shell,kit.stone,0,8.08,hd+.032,s.w-.2,.22,.27);
  box(shell,p.gold,0,8.22,hd+.058,s.w-.4,.066,.12);
  // The storefronts share local materials and have their own roof silhouettes.
  if(s.id==='customs'||s.id==='alebrije-gallery'){
   kit.dome(shell,0,hallH+.3,0,1.5,s.id==='customs'?p.teal:p.rose,kit.stone);
  }else if(s.id==='bakery'||s.id==='cafe'){
   for(const side of [-1,1]){
    box(shell,wallMat,side*(hw-1.28),hallH+.64,hd-1.04,2.3,.91,2.1);
    box(shell,p.terra,side*(hw-1.28),hallH+1.16,hd-1.04,2.42,.18,2.22);
   }
  }else{
   for(const side of [-1,1])kit.dome(shell,side*(hw-2.05),hallH+.28,-.55,.93,s.id==='flower-shop'?p.orange:p.teal,kit.stone);
  }
  for(const side of [-1,1]){
   const x=side*(hw-.72);
   box(shell,kit.stone,x,4.51,hd+.077,.36,8.70,.21);
   box(shell,p.gold,x,7.88,hd+.163,.48,.18,.10);
   box(shell,p.terra,side*(doorW/2+(wingW-.48)/2),1.12,hd+.018,wingW-.48,.14,.11);
  }
  // Lattice and tile panels sit against a wall, above the aisles.
  for(const side of [-1,1]){
   box(shell,p.terra,side*(hw-.33),1.16,0,.052,.55,s.d-.84);
   box(shell,kit.stone,side*(hw-.305),1.46,0,.036,.10,s.d-.86);
   for(const z of [-hd*.42,0,hd*.42]){
    for(const rib of [-.37,0,.37])box(shell,kit.wood,side*(hw-.26),2.45,z+rib,.04,1.38,.045);
    box(shell,gold,side*(hw-.25),2.45,z,.048,.046,1.17);
   }
  }

  // Tall glowing upper-storey arched windows on front & side walls + lower facade colonnade portales
  for(const wx of [-hw+2.2,0,hw-2.2])kit.window(shell,wx,5.9,hd+0.04,1.25,1.95,{balcony:true,shutters:wx!==0});
  for(const side of [-1,1]){
   for(const wz of [-hd*0.42,0,hd*0.42]){
    box(shell,kit.wood,side*(hw-0.32),2.45,wz,0.08,1.55,1.35);
    box(shell,emberGlow,side*(hw-0.29),2.45,wz,0.04,1.35,1.15);
    box(shell,kit.wood,side*(hw-0.32),6.2,wz,0.08,1.75,1.35);
    box(shell,emberGlow,side*(hw-0.29),6.2,wz,0.04,1.55,1.15);
   }
  }
  // Front colonnaded veranda & striped awning + flanking marigold urns
  const awningColor=[p.teal,p.terra,p.rose,p.purple,p.blue,p.ochre][idx];
  const awning=box(shell,awningColor,0,3.85,hd+0.85,doorW+1.6,0.12,1.65);awning.rotation.x=0.22;
  for(let band=-3;band<=3;band++){
   const stripe=box(shell,band%2?p.gold:awningColor,band*.91,3.69,hd+1.65,.91,.24,.065);
   stripe.rotation.x=.22;
  }
  for(const side of [-1,1]){
   kit.column(shell,side*(doorW/2+0.6),0,hd+1.25,3.9,0.22,kit.stone);
   cylinder(shell,stone,side*(doorW/2+1.45),0.36,hd+0.85,0.30,0.72);
   bouquet(shell,p,side*(doorW/2+1.45),0.82,hd+0.85,0.42);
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
  }else{
   box(shell,kit.wood,0,0.46,-1.7,6.8,0.92,0.96);
   box(shell,kit.stone,0,0.94,-1.7,6.9,0.06,1.02);
  }
  if(s.id==='alebrije-gallery'){
   const socketY=galleryPendant[1]-FLOOR_TOP,lz=s.cx-galleryPendant[0];
   cylinder(shell,p.iron,0,(hallH+socketY+.26)/2,lz,.025,hallH-socketY-.26).name='Gallery pendant ceiling stem';
   cylinder(shell,p.iron,0,socketY+.22,lz,.26,.12).name='Gallery pendant brass shade';
   ball(shell,emberGlow,0,socketY,lz,.105).name='Gallery pendant light';
  }
  furnishAfterlife(shell,p,s.id);

  // Local-space walls & interior obstacle colliders rotated into world XZ
  addLocalSolid(s.cx,s.cz,s.rotY,-hw,hw,-hd,-hd+0.45,`${s.id} back wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,-hw,-hw+0.45,-hd,hd,`${s.id} west wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,hw-0.45,hw,-hd,hd,`${s.id} east wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,-hw,-doorW/2,hd-0.45,hd+0.3,`${s.id} front left wing`);
  addLocalSolid(s.cx,s.cz,s.rotY,doorW/2,hw,hd-0.45,hd+0.3,`${s.id} front right wing`);
  addLocalSolid(s.cx,s.cz,s.rotY,-doorW/2-1.85,-doorW/2-0.25,hd+0.4,hd+1.65,`${s.id} left veranda pier`);
  addLocalSolid(s.cx,s.cz,s.rotY,doorW/2+0.25,doorW/2+1.85,hd+0.4,hd+1.65,`${s.id} right veranda pier`);
  if(s.isCafe){
   addLocalSolid(s.cx,s.cz,s.rotY,-3.7,3.7,-4.2,-3.1,`${s.id} bar counter`);
   for(const tx of [-2.4,2.4])for(const tz of [-0.4,2.0])
    addLocalSolid(s.cx,s.cz,s.rotY,tx-0.95,tx+0.95,tz-0.95,tz+0.95,`${s.id} bistro table`);
  }else{
   addLocalSolid(s.cx,s.cz,s.rotY,-3.5,3.5,-2.3,-1.15,`${s.id} counter`);
   if(s.id==='bakery'){
    addLocalSolid(s.cx,s.cz,s.rotY,-5.3,-4.45,-4.0,2.2,`${s.id} bread shelves`);
    addLocalSolid(s.cx,s.cz,s.rotY,3.75,5.15,-0.9,2.1,`${s.id} dough table`);
   }else if(s.id==='flower-shop'){
    addLocalSolid(s.cx,s.cz,s.rotY,-5.2,-3.7,-2.7,2.4,`${s.id} west flower rack`);
    addLocalSolid(s.cx,s.cz,s.rotY,3.7,5.2,-2.7,2.4,`${s.id} east flower rack`);
   }else if(s.id==='alebrije-gallery'){
    addLocalSolid(s.cx,s.cz,s.rotY,-5.2,-4.1,-2.3,2.3,`${s.id} west pedestals`);
    addLocalSolid(s.cx,s.cz,s.rotY,4.1,5.2,-2.3,2.3,`${s.id} east pedestals`);
   }else if(s.id==='customs'){
    addLocalSolid(s.cx,s.cz,s.rotY,-4.3,-3.3,0.4,2.8,`${s.id} waiting bench`);
   }
  }

  // Distinct role-equipped Calavera artisan/shopkeeper tending the workshop
  const [kx,kz]=toWorld(s.cx,s.cz,s.rotY,0,s.isCafe?-2.65:-2.75);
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
 for(const [id,x,z,role,variant] of [
  ['bread-counter',116.87,-117.30,'baker',4],['chocolate-counter',116.87,-127.7,'baker',1],
  ['came-for-bread',115.0,-117.9,'stargazer',7],['came-for-chocolate',114.85,-127.02,'stargazer',9],
 ] as const){
  const npc=createSpiritNeighbor(p,[p.ochre,p.teal,p.purple,p.rose][variant%4],variant);
  const yaw=role==='baker'?-Math.PI/2:Math.PI/2;
  npc.group.name='Lantern Court '+id;
  npc.group.position.set(x,FLOOR_TOP,z);npc.group.rotation.y=yaw;
  dynamicGroup.add(npc.group);
  residents.push({id,name:npc.group.name,role,...npc,homeX:x,homeZ:z,baseYaw:yaw,phase:variant*.7,shopkeeper:true});
 }
 for(const r of residents)compactResident(r,own);

 function update(time:number,motion:number,cameraPos?:T.Vector3){
  if(motion>0)scopePivot.rotation.y=Math.sin(time*0.35)*0.18*motion;
  const nearFalls=!cameraPos||Math.abs(cameraPos.x-26.5)<95&&Math.abs(cameraPos.z+145)<95;
  fallsGroup.visible=nearFalls;
  if(nearFalls&&motion>0)poseCascade(time);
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
  update,
  dispose(){},
 };
}
