import * as T from 'three';
import type {Palette} from './materials';
import {ball,bouquet,box,cylinder,flower,mesh,sign} from './objects';
import {archFrameGeo,archWallGeo,createArchitectureKit} from './architecture';
import {furnishAfterlife} from './afterlife-craft';
import {createSpiritNeighbor} from './spirit-neighbor';

export type DistrictRect={x0:number;x1:number;z0:number;z1:number;name?:string};
export type SpiritResident={
 id:string;
 name:string;
 group:T.Group;
 head:T.Group;
 torso:T.Group;
 arms:T.Group[];
 elbows:T.Group[];
 legs:T.Group[];
 knees:T.Group[];
 homeX:number;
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

/**
 * Multi-district World of the Dead exterior city surrounding the Arrival Terrace & Grand Opera:
 * 1) El Mirador · Sky Overlook (x: 34..48.3, z: -108..-93)
 * 2) Mirador de las Cascadas & Close-up Cascadas de Cempasúchil (x: 19..34, z: -152..-134)
 * 3) Calle de los Espíritus & 5 Open Walk-In Furnished Colonial Shops (x: 68.2..98, z: -157..-101)
 */
export function createAfterlifeDistricts(
 root:T.Group,
 p:Palette,
 own:<T extends T.BufferGeometry|T.Material>(x:T)=>T,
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
 const shopPlasterColors=['#d97a4a','#d4557a','#3d9a8c','#9b5ab8','#e09b3d'] as const;

 const floorRects:DistrictRect[]=[];
 const solids:DistrictRect[]=[];
 const residents:SpiritResident[]=[];

 const addFloor=(name:string,x0:number,x1:number,z0:number,z1:number,mat:T.Material=darkCobble,recordWalk=true)=>{
  const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
  // Thickness 0.42 m sits outside the thin-slab (<0.25 m) coplanar checker while forming solid stone terraces.
  box(staticGroup,mat,cx,FLOOR_TOP-0.21,cz,w,0.42,d).name=name;
  if(recordWalk)floorRects.push({x0,x1,z0,z1,name});
 };

 // ── 1. EL MIRADOR · SKY OVERLOOK (x: 34..49.1, z: -108..-93) ──
 const mirador=new T.Group();mirador.name='El Mirador · Sky Overlook';staticGroup.add(mirador);
 // Continuous 3D stone slabs (34..44 full depth + 44..49.1 bridge) and matching continuous walkable floorRects
 addFloor('El Mirador west viewing terrace',34.0,44.0,-108.0,-93.0,stone);
 addFloor('El Mirador east bridge to terrace',44.0,49.1,-108.0,-100.0,stone,false);
 floorRects.push({x0:43.4,x1:49.1,z0:-108.0,z1:-100.0,name:'El Mirador east bridge walkable'});
 // Marigold petal runner leading from Arrival Terrace onto El Mirador
 box(mirador,p.orange,41.5,FLOOR_TOP+0.01,-104.0,14.2,0.02,1.6);
 box(mirador,p.orange,39.0,FLOOR_TOP+0.01,-98.6,1.6,0.02,9.4);
 // Wrought-iron railings along the abyss edges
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

 // Cantera Memory Gazebo Arch + Brass Viewfinder + Living World Memory Shrine
 for(const px of [36.8,41.2]){
  kit.column(mirador,px,FLOOR_TOP,-96.5,3.6,0.24,stone);
  kit.wallLamp(mirador,px,FLOOR_TOP+2.5,-96.5,0.45);
 }
 const miradorArch=mesh(mirador,archWallGeo(4.8,1.5,3.8,1.1,0.42),stone,39.0,FLOOR_TOP+3.3,-96.5);
 miradorArch.name='Mirador cantera memory arch';
 if(typeof document!=='undefined')sign(mirador,'EL MIRADOR\nRecuerdos del Mundo Vivo',39.0,FLOOR_TOP+4.3,-96.22,3.8,0.68);
 // Brass spyglass pedestal at south overlook rail
 cylinder(mirador,stone,38.8,FLOOR_TOP+0.55,-94.0,0.22,1.1);
 const scope=cylinder(mirador,gold,38.8,FLOOR_TOP+1.22,-93.85,0.06,0.75);
 scope.rotation.x=Math.PI/2+0.34;
 addRectSolid(solids,38.35,39.25,-94.45,-93.55,'Mirador spyglass pedestal');
 // Glowing Memory Candle Altar & Descending Golden Memory Threads toward the Living World
 box(mirador,stone,41.6,FLOOR_TOP+0.45,-94.4,1.6,0.9,0.8);
 for(let c=0;c<5;c++){
  const cx=41.0+c*0.3;
  cylinder(mirador,p.cream,cx,FLOOR_TOP+1.04,-94.4,0.045,0.28);
  ball(mirador,emberGlow,cx,FLOOR_TOP+1.22,-94.4,0.055);
 }
 bouquet(mirador,p,42.1,FLOOR_TOP+1.02,-94.4,0.34);
 addRectSolid(solids,40.7,42.5,-94.9,-93.9,'Mirador memory candle altar');
 // Celestial compass rose inlay, twin carved stone benches, corner marigold urns & festoon lights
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
 // Colonial Viewing Pergola, Carved Stone Benches, Cascade Candle Shrine & Corner Marigold Urns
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

 // Close-up terraced basalt cliffs, mossy ledges & cascading marigold waterfall streams (x: 4..17.5, z: -162..-136)
 const cliff=new T.Group();cliff.name='Close-up Cascadas de Cempasúchil';staticGroup.add(cliff);
 box(cliff,stone,9.2,UNDERWORLD_Y-2.4,-149.5,11.8,16.2,23.0);
 box(cliff,darkCobble,12.2,UNDERWORLD_Y-0.8,-147.5,7.4,7.2,19.0);
 box(cliff,stone,10.6,UNDERWORLD_Y+6.8,-155.5,9.6,12.5,11.0);
 box(cliff,darkCobble,13.6,UNDERWORLD_Y+3.6,-151.0,4.8,6.5,12.0);
 // Tiered glowing plunge pools & rock outcrop lantern shrines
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

 // ── 3. CALLE DE LOS ESPÍRITUS & 5 OPEN FURNISHED COLONIAL SHOPS (x: 68.2..98.0, z: -157..-101) ──
 const street=new T.Group();street.name='Calle de los Espíritus';staticGroup.add(street);
 // East foyer gateway bridge (x: 68.2..70.0, z: -121.0..-117.8)
 addFloor('Opera east gateway bridge',68.2,70.0,-121.0,-117.8,stone,false);
 floorRects.push({x0:68.0,x1:70.6,z0:-121.0,z1:-117.8,name:'Opera east gateway bridge walkable'});
 // Main avenue slabs (abutting cleanly without XZ overlap!)
 addFloor('Spirit Street north-central avenue',70.0,88.4,-148.4,-109.1,darkCobble,false);
 addFloor('Spirit Street south-west court',70.0,72.8,-109.1,-100.9,darkCobble,false);
 addFloor('Spirit Street south-east court',81.2,88.4,-109.1,-100.9,darkCobble,false);
 addFloor('Spirit Street north-west corner',70.0,74.3,-156.6,-148.4,darkCobble,false);
 addFloor('Spirit Street north-east corner',82.7,88.4,-156.6,-148.4,darkCobble,false);
 addFloor('Shop customs subfloor',72.8,81.2,-109.1,-100.9,darkCobble,false);
 addFloor('Shop cafe subfloor',74.3,82.7,-156.6,-148.4,darkCobble,false);
 floorRects.push({x0:70.0,x1:88.4,z0:-156.6,z1:-100.9,name:'Calle de los Espíritus walkable plaza'});

 // Marigold petal boulevard runner & street lamps along x = 78.5
 box(street,p.orange,78.5,FLOOR_TOP+0.01,-128.5,2.2,0.02,38.0);
 box(street,p.orange,73.5,FLOOR_TOP+0.01,-119.4,8.6,0.02,1.6);
 for(const lz of [-112.0,-122.0,-132.0,-147.0]){
  kit.streetLamp(street,71.4,FLOOR_TOP,lz,3.2,[-1,1]);
  kit.streetLamp(street,86.2,FLOOR_TOP,lz,3.2,[-1,1]);
  addRectSolid(solids,71.05,71.75,lz-0.35,lz+0.35,'Spirit Street west lamp');
  addRectSolid(solids,85.85,86.55,lz-0.35,lz+0.35,'Spirit Street east lamp');
 }
 // Overhead glowing papel picado festoon strings across the avenue
 const bannerColors=[p.pink,p.paperTeal,p.orange,p.yellow,p.purple];
 for(const [bi,bz] of [-114.0,-121.0,-128.0,-135.0,-142.0,-146.5].entries()){
  box(street,p.dark,79.0,FLOOR_TOP+4.9,bz,16.8,0.03,0.03);
  for(let k=0;k<11;k++){
   const bx=71.8+k*1.44;
   const sag=Math.sin((k/10)*Math.PI)*0.45;
   box(street,bannerColors[(k+bi)%bannerColors.length],bx,FLOOR_TOP+4.65-sag,bz,0.62,0.52,0.04);
  }
 }
 // Curbside perimeter guard rails at open south/north boulevard edges (x = 70..88.4)
 kit.rail(street,71.4,FLOOR_TOP,-101.05,2.7,0.9,false);
 kit.rail(street,84.8,FLOOR_TOP,-101.05,7.0,0.9,false);
 kit.rail(street,72.15,FLOOR_TOP,-156.45,4.1,0.9,false);
 kit.rail(street,85.55,FLOOR_TOP,-156.45,5.5,0.9,false);
 kit.rail(street,70.15,FLOOR_TOP,-113.4,8.6,0.9,true);
 kit.rail(street,70.15,FLOOR_TOP,-138.8,35.4,0.9,true);
 kit.rail(street,70.15,FLOOR_TOP,-105.0,8.1,0.9,true);
 addRectSolid(solids,69.8,70.4,-117.8,-100.8,'Spirit Street west rail south');
 addRectSolid(solids,69.8,70.4,-156.8,-121.0,'Spirit Street west rail north');
 addRectSolid(solids,69.8,72.9,-101.3,-100.7,'Spirit Street south-west rail');
 addRectSolid(solids,81.1,88.6,-101.3,-100.7,'Spirit Street south-east rail');
 addRectSolid(solids,69.8,74.4,-156.9,-156.3,'Spirit Street north-west rail');
 addRectSolid(solids,82.6,88.6,-156.9,-156.3,'Spirit Street north-east rail');

 // Curbside benches & marigold tree planters along Spirit Street west edge (clear of Opera gateway z=-121..-117.8)
 for(const bz of [-112.0,-126.5,-138.5]){
  box(street,kit.wood,71.2,FLOOR_TOP+0.26,bz,0.68,0.48,1.9);
  box(street,gold,71.2,FLOOR_TOP+0.52,bz,0.74,0.05,1.96);
  addRectSolid(solids,70.75,71.65,bz-1.0,bz+1.0,'Spirit Street bench');
 }
 for(const pz of [-115.2,-129.5,-142.0]){
  cylinder(street,stone,71.2,FLOOR_TOP+0.36,pz,0.38,0.72);
  bouquet(street,p,71.2,FLOOR_TOP+0.84,pz,0.48);
  addRectSolid(solids,70.72,71.68,pz-0.48,pz+0.48,'Spirit Street marigold urn');
 }

 // Decorative Colonial Townhouses along the outer flanks (adding vertical depth & colour without blocking paths)
 kit.rowHouse(street,{x:88.4,y:FLOOR_TOP,z:-105.2,width:7.2,height:9.2,depth:4.6,color:'#9b5ab8',rotation:-Math.PI/2,variant:1});
 kit.rowHouse(street,{x:88.4,y:FLOOR_TOP,z:-121.0,width:5.4,height:8.8,depth:4.8,color:'#3d9a8c',rotation:-Math.PI/2,variant:2});
 kit.rowHouse(street,{x:88.4,y:FLOOR_TOP,z:-135.0,width:5.4,height:9.6,depth:4.8,color:'#d97a4a',rotation:-Math.PI/2,variant:0});
 kit.rowHouse(street,{x:88.4,y:FLOOR_TOP,z:-152.2,width:7.2,height:8.6,depth:4.6,color:'#d4557a',rotation:-Math.PI/2,variant:3});
 addRectSolid(solids,88.2,93.2,-109.0,-101.0,'Decorative south townhouse');
 addRectSolid(solids,88.2,93.2,-123.7,-118.3,'Decorative mid-south townhouse');
 addRectSolid(solids,88.2,93.2,-137.7,-132.3,'Decorative mid-north townhouse');
 addRectSolid(solids,88.2,93.2,-156.6,-148.4,'Decorative north townhouse');
 // Tiled colonial domes crowning the corner buildings
 kit.dome(street,90.8,FLOOR_TOP+9.3,-105.2,1.6,p.teal,kit.stone);
 kit.dome(street,90.8,FLOOR_TOP+8.7,-152.2,1.5,p.orange,kit.stone);

 // ── 4. FIVE OPEN WALK-IN COLONIAL SHOPS FURNISHED WITH AFTERLIFE-CRAFT.TS ──
 type ShopSpec={
  id:'customs'|'bakery'|'flower-shop'|'alebrije-gallery'|'cafe';
  title:string;
  cx:number;
  cz:number;
  rotY:number;
  color:string;
  keeperColor:T.Material;
  keeperVariant:number;
  isCafe?:boolean;
 };
 const shops:ShopSpec[]=[
  {id:'customs',title:'PABELLÓN DE RECUERDOS\nAduana de la Memoria',cx:77.0,cz:-105.0,rotY:Math.PI,color:shopPlasterColors[3],keeperColor:p.purple,keeperVariant:1},
  {id:'bakery',title:'PANADERÍA DE RECUERDOS\nPan de Muerto y Horno',cx:92.5,cz:-114.0,rotY:-Math.PI/2,color:shopPlasterColors[0],keeperColor:p.ochre,keeperVariant:0},
  {id:'flower-shop',title:'FLORERÍA DEL CEMPASÚCHIL\nOfrendas y Ramilletes',cx:92.5,cz:-128.0,rotY:-Math.PI/2,color:shopPlasterColors[1],keeperColor:p.rose,keeperVariant:4},
  {id:'alebrije-gallery',title:'GALERÍA DE ALEBRIJES\nTaller de Espíritus Pintados',cx:92.5,cz:-142.0,rotY:-Math.PI/2,color:shopPlasterColors[2],keeperColor:p.teal,keeperVariant:2},
  {id:'cafe',title:'CAFÉ DEL REENCUENTRO\nChocolate, Guitarra y Canto',cx:78.5,cz:-152.5,rotY:0,color:shopPlasterColors[4],keeperColor:p.rose,keeperVariant:7,isCafe:true},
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

 for(const [idx,s] of shops.entries()){
  const shopW=8.4,shopD=8.2,shopH=4.6;
  const floorX0=s.cx-(Math.abs(Math.sin(s.rotY))>0.5?shopD/2:shopW/2);
  const floorX1=s.cx+(Math.abs(Math.sin(s.rotY))>0.5?shopD/2:shopW/2);
  const floorZ0=s.cz-(Math.abs(Math.sin(s.rotY))>0.5?shopW/2:shopD/2);
  const floorZ1=s.cz+(Math.abs(Math.sin(s.rotY))>0.5?shopW/2:shopD/2);
  // East shops extend past Spirit Street (x=88.4); add stone subfloor only for the eastern overhang (no coplanar overlap)
  if(floorX1>88.4){
   addFloor(`Shop floor ${s.id}`,88.4,floorX1,floorZ0,floorZ1,kit.stone,false);
   floorRects.push({x0:87.8,x1:floorX1,z0:floorZ0,z1:floorZ1,name:`Shop walkable ${s.id}`});
  }else{
   floorRects.push({x0:floorX0,x1:floorX1,z0:floorZ0,z1:floorZ1,name:`Shop walkable ${s.id}`});
  }

  const shell=new T.Group();shell.name=`Colonial shop ${s.id}`;
  shell.position.set(s.cx,FLOOR_TOP,s.cz);shell.rotation.y=s.rotY;
  staticGroup.add(shell);

  // Raised 0.025 m interior timber flooring inside each shop (avoids coplanar overlap with cobble boulevard)
  box(shell,kit.wood,0,0.0125,0,shopW-0.3,0.025,shopD-0.3).name=`Shop timber floor ${s.id}`;

  const wallMat=kit.plaster(s.color);
  // Open-front shop enclosure (4.0 m wide center entrance at z = +4.0, height 3.4 m)
  box(shell,wallMat,0,shopH/2,-3.98,shopW,shopH,0.24);
  box(shell,wallMat,-4.08,shopH/2,0,0.24,shopH,shopD);
  box(shell,wallMat,4.08,shopH/2,0,0.24,shopH,shopD);
  box(shell,wallMat,-3.05,shopH/2,3.98,2.3,shopH,0.24);
  box(shell,wallMat,3.05,shopH/2,3.98,2.3,shopH,0.24);
  const frontArch=mesh(shell,archWallGeo(4.2,shopH,3.8,3.3,0.26),wallMat,0,0,3.98);
  frontArch.name=`Shop entrance arch ${s.id}`;
  mesh(shell,archFrameGeo(3.8,3.3,0.18,0.14),kit.stone,0,0,4.12);
  kit.wallLamp(shell,-2.45,2.75,4.12,0.42);
  kit.wallLamp(shell,2.45,2.75,4.12,0.42);
  if(typeof document!=='undefined')sign(shell,s.title,0,4.15,4.18,3.8,0.74);

  // Upper 2nd storey colonial facade + balconies + barrel-tile eaves crowning the shop
  box(shell,wallMat,0,shopH+1.7,0,shopW,3.4,shopD);
  box(shell,kit.roof,0,shopH+3.45,0,shopW+0.3,0.14,shopD+0.3);
  kit.eave(shell,0,shopH+3.42,shopD/2+0.12,shopW+0.6,0,0.65);
  for(const wx of [-2.4,0,2.4])kit.window(shell,wx,shopH+0.75,shopD/2+0.02,0.95,1.55,{balcony:true,shutters:wx!==0});
  // Interior warm ceiling, heavy timber beams, dado wainscoting, glowing side windows & brass chandelier
  box(shell,p.cream,0,shopH-0.08,0,shopW-0.3,0.12,shopD-0.3);
  for(const bz of [-2.4,0,2.4])box(shell,kit.wood,0,shopH-0.22,bz,shopW-0.35,0.16,0.22);
  box(shell,p.orange,0,0.035,1.4,2.2,0.02,5.0);
  // Interior perimeter wood & Talavera dado wainscoting + warm wall sconces
  box(shell,kit.wood,0,0.52,-3.84,shopW-0.5,1.02,0.05);
  box(shell,gold,0,1.04,-3.83,shopW-0.5,0.06,0.07);
  for(const side of [-1,1]){
   box(shell,kit.wood,side*3.94,0.52,0,0.05,1.02,shopD-0.5);
   box(shell,gold,side*3.93,1.04,0,0.07,0.06,shopD-0.5);
   // Recessed glowing leaded-glass interior wall windows & sconces
   for(const wz of [-1.8,1.8]){
    box(shell,kit.wood,side*3.93,2.25,wz,0.06,1.35,1.15);
    box(shell,emberGlow,side*3.90,2.25,wz,0.03,1.16,0.96);
    box(shell,kit.wood,side*3.88,2.25,wz,0.04,0.06,1.0);
   }
   for(const sz of [-2.8,0.2]){
    box(shell,p.iron,side*3.88,2.45,sz,0.12,0.06,0.06);
    ball(shell,emberGlow,side*3.78,2.56,sz,0.09,0.13,0.09);
   }
  }
  // Central suspended wrought-iron & marigold chandelier anchored to ceiling (y = 4.46 -> 3.55 m)
  cylinder(shell,p.iron,0,4.00,0.4,0.025,0.92);
  const ring=mesh(shell,new T.TorusGeometry(0.75,0.032,5,18),gold,0,3.54,0.4);ring.rotation.x=Math.PI/2;
  for(let ci=0;ci<6;ci++){
   const ca=ci*Math.PI/3,lx=Math.cos(ca)*0.75,lz=0.4+Math.sin(ca)*0.75;
   cylinder(shell,p.cream,lx,3.68,lz,0.045,0.20);
   ball(shell,emberGlow,lx,3.82,lz,0.065);
  }
  // Exterior storefront striped awning & flanking potted marigold urns
  const awningColor=idx%2===0?p.rose:p.teal;
  const awning=box(shell,awningColor,0,3.38,4.68,4.4,0.10,1.25);awning.rotation.x=0.22;
  for(const side of [-1,1]){
   box(shell,p.iron,side*2.15,3.25,4.40,0.06,0.06,0.75);
   cylinder(shell,stone,side*2.85,0.34,4.55,0.28,0.68);
   bouquet(shell,p,side*2.85,0.78,4.55,0.38);
  }

  // Furnished interior craft from afterlife-craft.ts (counters, ovens, alebrijes, coffee tables, portrait)
  if(s.isCafe){
   box(shell,kit.wood,0,0.46,-3.45,5.4,0.92,0.8);
   for(const tx of [-1.8,1.8]){
    cylinder(shell,kit.wood,tx,0.44,1.2,0.52,0.88);
   }
  }else{
   box(shell,kit.wood,0,0.46,-1.7,5.2,0.92,0.88);
   box(shell,kit.stone,0,0.94,-1.7,5.3,0.06,0.94);
  }
  furnishAfterlife(shell,p,s.id);

  // Local-space walls & furniture colliders rotated into world XZ
  addLocalSolid(s.cx,s.cz,s.rotY,-4.2,4.2,-4.1,-3.75,`${s.id} back wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,-4.2,-3.85,-4.1,4.1,`${s.id} west wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,3.85,4.2,-4.1,4.1,`${s.id} east wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,-4.2,-1.9,3.75,4.15,`${s.id} front left wing`);
  addLocalSolid(s.cx,s.cz,s.rotY,1.9,4.2,3.75,4.15,`${s.id} front right wing`);
  addLocalSolid(s.cx,s.cz,s.rotY,-3.20,-2.50,4.20,4.90,`${s.id} left entrance urn`);
  addLocalSolid(s.cx,s.cz,s.rotY,2.50,3.20,4.20,4.90,`${s.id} right entrance urn`);
  if(s.isCafe){
   addLocalSolid(s.cx,s.cz,s.rotY,-2.8,2.8,-3.95,-2.95,`${s.id} bar counter`);
   addLocalSolid(s.cx,s.cz,s.rotY,-2.75,-0.85,0.25,2.15,`${s.id} west cafe table`);
   addLocalSolid(s.cx,s.cz,s.rotY,0.85,2.75,0.25,2.15,`${s.id} east cafe table`);
  }else{
   addLocalSolid(s.cx,s.cz,s.rotY,-2.7,2.7,-2.25,-1.15,`${s.id} counter`);
   if(s.id==='bakery'){
    addLocalSolid(s.cx,s.cz,s.rotY,-4.10,-3.40,-3.85,1.85,`${s.id} bread shelves`);
    addLocalSolid(s.cx,s.cz,s.rotY,2.65,4.10,-0.65,1.85,`${s.id} dough table`);
   }else if(s.id==='flower-shop'){
    addLocalSolid(s.cx,s.cz,s.rotY,-4.10,-2.75,-2.35,1.95,`${s.id} west flower rack`);
    addLocalSolid(s.cx,s.cz,s.rotY,2.75,4.10,-2.35,1.95,`${s.id} east flower rack`);
    addLocalSolid(s.cx,s.cz,s.rotY,-3.90,3.90,-3.85,-2.20,`${s.id} keeper bay`);
   }else if(s.id==='alebrije-gallery'){
    addLocalSolid(s.cx,s.cz,s.rotY,-4.10,-3.00,-1.95,2.15,`${s.id} west pedestals`);
    addLocalSolid(s.cx,s.cz,s.rotY,3.00,4.10,-1.95,2.15,`${s.id} east pedestals`);
    addLocalSolid(s.cx,s.cz,s.rotY,-3.90,3.90,-3.85,-2.20,`${s.id} keeper bay`);
   }else if(s.id==='customs'){
    addLocalSolid(s.cx,s.cz,s.rotY,-3.20,-2.40,0.65,2.55,`${s.id} waiting bench`);
   }
  }

  // Articulated Calavera shopkeeper tending behind the counter
  const [kx,kz]=toWorld(s.cx,s.cz,s.rotY,0,s.isCafe?-2.55:-2.65);
  const keeper=createSpiritNeighbor(p,s.keeperColor,s.keeperVariant);
  keeper.group.name=`Shopkeeper · ${s.id}`;
  keeper.group.position.set(kx,FLOOR_TOP,kz);
  keeper.group.rotation.y=s.rotY;
  dynamicGroup.add(keeper.group);
  residents.push({
   id:`keeper-${s.id}`,
   name:keeper.group.name,
   ...keeper,
   homeX:kx,
   homeZ:kz,
   baseYaw:s.rotY,
   phase:idx*1.3,
   shopkeeper:true,
  });
 }

 // ── 5. STROLLING SPIRIT STREET RESIDENTS & SHOP/MIRADOR VISITORS ──
 const strollers:[number,number,number,T.Material,number,'x'|'z',number][]=[
  [74.8,-115.0,0.4,p.teal,3,'z',4.2],
  [82.4,-121.0,-0.6,p.rose,1,'z',5.0],
  [75.4,-130.5,0.2,p.ochre,6,'z',4.8],
  [82.8,-138.0,-2.4,p.purple,4,'z',4.6],
  [76.2,-144.8,1.2,p.pink,7,'x',3.2],
  [80.8,-108.5,-1.6,p.teal,2,'x',2.6],
 ];
 for(const [i,[sx,sz,yaw,col,variant,axis,span]] of strollers.entries()){
  const npc=createSpiritNeighbor(p,col,variant);
  npc.group.name=`Spirit Street citizen ${i+1}`;
  npc.group.position.set(sx,FLOOR_TOP,sz);
  npc.group.rotation.y=yaw;
  dynamicGroup.add(npc.group);
  residents.push({
   id:`spirit-citizen-${i+1}`,
   name:npc.group.name,
   ...npc,
   homeX:sx,
   homeZ:sz,
   baseYaw:yaw,
   patrolAxis:axis,
   patrolSpan:span,
   phase:i*1.15,
  });
 }
 // Shop browsers (inside the 5 open shops) & Overlook visitors on El Mirador + Mirador de las Cascadas
 const stationGuests:[string,number,number,number,T.Material,number][]=[
  ['Customs visitor',76.2,-106.1,0.15,p.ochre,5],
  ['Bakery patron',89.9,-113.3,-Math.PI/2,p.purple,2],
  ['Florist browser',89.9,-128.8,-Math.PI/2,p.teal,6],
  ['Alebrije collector',90.0,-141.2,-Math.PI/2,p.pink,4],
  ['Cafe guest',75.6,-150.4,0.5,p.ochre,1],
  ['El Mirador stargazer 1',36.8,-95.5,Math.PI,p.teal,3],
  ['El Mirador stargazer 2',41.2,-96.2,Math.PI*0.85,p.rose,7],
  ['Cascade overlook guest 1',23.8,-150.0,Math.PI,p.purple,2],
  ['Cascade overlook guest 2',29.2,-149.2,Math.PI*0.9,p.ochre,5],
 ];
 for(const [i,[label,gx,gz,yaw,col,variant]] of stationGuests.entries()){
  const npc=createSpiritNeighbor(p,col,variant);
  npc.group.name=label;
  npc.group.position.set(gx,FLOOR_TOP,gz);
  npc.group.rotation.y=yaw;
  dynamicGroup.add(npc.group);
  addRectSolid(solids,gx-0.44,gx+0.44,gz-0.44,gz+0.44,label);
  residents.push({
   id:`guest-${i+1}`,
   name:label,
   ...npc,
   homeX:gx,
   homeZ:gz,
   baseYaw:yaw,
   phase:i*1.45,
   shopkeeper:true,
  });
 }

 function update(time:number,motion:number,cameraPos?:T.Vector3){
  // Animate close-up Cascadas de Cempasúchil streams & glowing splashes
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
  // Animate Spirit Street residents & shopkeepers with gentle welcoming gestures
  for(const r of residents){
   let wx=r.homeX,wz=r.homeZ,yaw=r.baseYaw;
   if(!r.shopkeeper&&r.patrolAxis&&r.patrolSpan){
    const phase=time*0.42*motion+r.phase;
    const offset=Math.sin(phase)*r.patrolSpan*0.5;
    const dir=Math.cos(phase)>=0?1:-1;
    if(r.patrolAxis==='z'){wz+=offset;yaw=dir>0?0:Math.PI;}
    else{wx+=offset;yaw=dir>0?Math.PI/2:-Math.PI/2;}
    const stride=Math.sin(time*3.1*motion+r.phase)*0.28*motion;
    r.legs[0].rotation.x=stride;r.legs[1].rotation.x=-stride;
    r.knees[0].rotation.x=Math.max(0,-stride*0.6);r.knees[1].rotation.x=Math.max(0,stride*0.6);
   }
   if(cameraPos){
    const dist=Math.hypot(cameraPos.x-wx,cameraPos.z-wz);
    if(dist<5.5&&Math.abs(cameraPos.y-UNDERWORLD_Y)<5){
     yaw=Math.atan2(cameraPos.x-wx,cameraPos.z-wz);
    }
   }
   r.group.position.set(wx,FLOOR_TOP,wz);
   r.group.rotation.y=yaw;
   const wave=Math.sin(time*2.0*motion+r.phase)*0.16*motion;
   r.arms[0].rotation.x=-0.18+wave;
   r.arms[1].rotation.x=-0.28-wave*0.8;
   r.head.rotation.y=Math.sin(time*1.1*motion+r.phase)*0.14*motion;
   r.torso.rotation.y=Math.sin(time*0.9*motion+r.phase)*0.05*motion;
  }
 }

 return {
  staticGroup,
  dynamicGroup,
  floorRects,
  solids,
  residents,
  update,
  dispose(){
   // Static/dynamic geometries and custom materials are tracked via `own` in world-of-the-dead.ts.
  },
 };
}
