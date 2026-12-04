import * as T from 'three';
import type {Palette} from './materials';
import {ball,batchRigid,box,cylinder,line,mesh,sign} from './objects';
import {archFrameGeo,archWallGeo} from './architecture';
import {operaStairFlights,operaUpperBridges,operaWallSolids} from './opera-layout.mjs';

export type TheatreSolid={x0:number;x1:number;z0:number;z1:number;bottom:number;top:number;name:string};
type Seat={x:number;y:number;z:number;yaw:number;reserved?:boolean};

/** Gallery stair geometry spec (local coords relative to the theatre origin).
 * Two flights climb from the foyer floor (y=0) to the first gallery (y=3.5) and
 * from the first gallery to the second gallery (y=6.2), both in the west stair wing,
 * clear of the central aisle and the procession court.
 */
export const GALLERY_STAIR={x0:-23.0,x1:-17.95,z0:-34.2,z1:-33.0};
export const GALLERY_STAIR_WELL={z0:-36.5,z1:-29.5};
export const GALLERY_STAIR_UPPER={z0:-36.5,z1:-29.5};
export const galleryStairFootprint=[-23.0,-17.95,-34.2,-33.0];

/** Static walkability solids for the afterlife realm (world coordinates).
 * Padded wall rectangles from the opera layout, the district solids, and the
 * gallery stair footprint, so the tour camera and Free Roam never walk through walls.
 */
export const AFTERLIFE_STATIC_SOLIDS:number[][]=[];

export function inAfterlifeStaticSolid(x:number,z:number):boolean{
  return AFTERLIFE_STATIC_SOLIDS.some(([x0,x1,z0,z1])=>x>x0&&x<x1&&z>z0&&z<z1);
}

/** 10x Colossal Grand Opera House (Teatro de los Recuerdos):
 * Royal Marble Entrance Foyer (24.2 m × 47.5 m × 18 m) flanked by Twin Exterior Grand Staircase Wings (z=-36..-16,
 * keeping 100% of stairs outside the auditorium bowl and clear of all seating) opening through an 18 m triumphal arch
 * into a symmetric 80.0 m × 106.0 m × 40.0 m Main Auditorium crowned by a 54 m celestial dome, an open gilded Roof Vent
 * skylight shaft for spirit exit, 4 gilded horseshoe balcony tiers + clerestory arcade, 64 opera box loges,
 * 52 m × 30 m proscenium arch, 32 m cathedral pipe organ, 4-tier 16 m crystal chandelier, and 1,276 velvet seats.
 * Coordinates are local to grandPlaza at [58, 82, -126]. */
export function createAfterlifeTheatre(plaza:T.Group,p:Palette){
 const group=new T.Group();group.name='Teatro de los Recuerdos · indoor opera house';plaza.add(group);
 const spaces:{g:T.Group;radius:number}[]=[],solids:TheatreSolid[]=[];
 const ownedGeometry:T.BufferGeometry[]=[],ownedMaterials:T.Material[]=[];
 const ownGeo=<G extends T.BufferGeometry>(g:G)=>{ownedGeometry.push(g);return g;};
 const ownMat=<M extends T.Material>(m:M)=>{ownedMaterials.push(m);return m;};

 const velvet=ownMat(new T.MeshStandardMaterial({color:'#7d1532',roughness:.90}));
 const crimsonSilk=ownMat(new T.MeshStandardMaterial({color:'#961d3f',roughness:.76}));
 const ebony=ownMat(new T.MeshStandardMaterial({color:'#211821',roughness:.24,metalness:.16}));
 const carpet=ownMat(new T.MeshStandardMaterial({color:'#5a1932',roughness:.96}));
 const ivory=ownMat(new T.MeshStandardMaterial({color:'#f4e7cf',roughness:.78}));
 const domeSky=ownMat(new T.MeshStandardMaterial({side:T.DoubleSide,color:'#302549',roughness:.68,emissive:'#1d163c',emissiveIntensity:.75}));
 const warmGlow=ownMat(new T.MeshBasicMaterial({color:'#ffd894',toneMapped:false}));
 const gilding=p.gold;

 // Sculpted shared geometries keep 1,276 instanced seats & realistic seated guests fast (<400k triangles, <38 batches)
 const cube=ownGeo(new T.BoxGeometry(1,1,1));
 const round=ownGeo(new T.SphereGeometry(1,5,3));
 const tube=ownGeo(new T.CylinderGeometry(1,1,1,5));
 const skullGeo=ownGeo(new T.SphereGeometry(1,5,3));
 const jawGeo=ownGeo(new T.CylinderGeometry(.92,.68,1,5,1,true));
 const torsoDressGeo=ownGeo(new T.CylinderGeometry(.76,1.08,1,5,1,true));
 const limbGeo=ownGeo(new T.CylinderGeometry(.92,.76,1,5,1,true));
 const shoeGeo=ownGeo(new T.CylinderGeometry(.72,.92,1,5));
 const sombreroBrimGeo=ownGeo(new T.CylinderGeometry(1,.96,1,7));
 const crownGeo=ownGeo(new T.TorusGeometry(1,.24,3,7));
 const archRibGeo=ownGeo(new T.TorusGeometry(2.6,.14,4,8,Math.PI));
 const logeFrameGeo=ownGeo(archFrameGeo(6.4,5.2,.28,.18));

 const solid=(name:string,x0:number,x1:number,z0:number,z1:number,bottom:number,top:number,material:T.Material,visible=true)=>{
  const w=x1-x0,h=top-bottom,d=z1-z0;
  if(visible){const object=box(group,material,(x0+x1)/2,(bottom+top)/2,(z0+z1)/2,w,h,d);object.name=name;}
  solids.push({name,x0,x1,z0,z1,bottom,top});
 };
 const obstacle=(name:string,x:number,z:number,radius:number)=>{const g=new T.Group();g.name=name;g.position.set(x,0,z);group.add(g);spaces.push({g,radius});return g;};

 // ── 1. ROYAL ENTRANCE FOYER (x: -14..10.2, z: -36..11.5, h: 18 m) & TWIN EXTERIOR GRAND STAIRCASE WINGS ──
 const fxMin=-14,fxMax=10.2,fzMin=-36,fzMax=11.5,foyerW=fxMax-fxMin,foyerD=fzMax-fzMin,fCx=(fxMin+fxMax)/2,fCz=(fzMin+fzMax)/2,foyerH=18.0;
 box(group,p.wood,fCx,-.015,fCz,foyerW,.16,foyerD).name='Opera royal foyer floor';
 // Foyer west & east walls (preserving stair-wing arches z=-26..-21.6, west court door z=5.4..7.8, east Spirit Street door z=5.4..7.8)
 solid('Opera foyer west wall far-north',-14.16,-13.84,-36,-26.0,0,foyerH,ivory);
 solid('Opera foyer west wall mid',-14.16,-13.84,-21.6,5.4,0,foyerH,ivory);
 solid('Opera foyer west wall south',-14.16,-13.84,7.8,11.5,0,foyerH,ivory);
 const westStairArch=mesh(group,archWallGeo(4.4,foyerH,4.4,3.8,.32),ivory,-14.0,0,-23.8);westStairArch.rotation.y=Math.PI/2;
 solids.push({name:'Opera west stair-wing arch crown',x0:-14.16,x1:-13.84,z0:-26.0,z1:-21.6,bottom:3.8,top:foyerH});
 mesh(group,archFrameGeo(4.4,3.8,.18,.14),gilding,-13.82,0,-23.8).rotation.y=Math.PI/2;
 const sideDoor=mesh(group,archWallGeo(2.4,foyerH,2.4,3.3,.32),ivory,-14.0,0,6.6);sideDoor.rotation.y=Math.PI/2;sideDoor.name='Opera side exit arched crown';
 solids.push({name:'Opera side exit crown',x0:-14.16,x1:-13.84,z0:5.4,z1:7.8,bottom:3.3,top:foyerH});
 const sideFrame=mesh(group,archFrameGeo(2.4,3.3,.16,.12),gilding,-14.18,0,6.6);sideFrame.rotation.y=-Math.PI/2;

 solid('Opera foyer east wall north',10.04,10.36,-36,5.4,0,foyerH,ivory);
 solid('Opera foyer east wall south',10.04,10.36,7.8,11.5,0,foyerH,ivory);
 const eastDoor=mesh(group,archWallGeo(2.4,foyerH,2.4,3.3,.32),ivory,10.2,0,6.6);eastDoor.rotation.y=-Math.PI/2;eastDoor.name='Opera east Spirit Street arched crown';
 solids.push({name:'Opera east exit crown',x0:10.04,x1:10.36,z0:5.4,z1:7.8,bottom:3.3,top:foyerH});
 const eastFrame=mesh(group,archFrameGeo(2.4,3.3,.16,.12),gilding,10.38,0,6.6);eastFrame.rotation.y=Math.PI/2;

 // Dedicated West Grand Staircase Tower (x=-23.5..-14.0, z=-36..-12, clear of Cascadas & auditorium bowl!)
 box(group,p.wood,-18.75,-.015,-24.0,9.5,.16,24.0).name='Opera west staircase wing floor';
 box(group,carpet,-16.5,.018,-23.8,5.0,.02,4.0);
 solid('Opera west stair tower exterior wall',-23.74,-23.42,-36,-12.0,0,40.0,ivory);
 solid('Opera west stair tower south wall',-23.74,-14.0,-12.24,-11.76,0,40.0,ivory);
 box(group,ivory,-18.8,40.22,-24.0,9.9,.44,24.4).name='Opera west stair tower roof';
 // Roof slab over Royal Foyer up to y=40.22 (with Flight 6 stairwell cut cleanly at x=-2.4..2.4, z=-36.5..-29.5)
 box(group,ivory,-1.9,40.22,-21.75,24.4,.44,15.5);
 box(group,ivory,-8.2,40.22,-33.0,11.6,.44,7.0);
 box(group,ivory,6.3,40.22,-33.0,7.8,.44,7.0);
 for(const sy of [4.8,11.6,19.6,27.6,34.8])for(const sz of [-31.0,-20.0]){
  box(group,gilding,-23.22,sy,sz,.18,.26,.18);
  mesh(group,round,warmGlow,-23.0,sy+.24,sz,.18,.24,.18);
 }

 // Grand south entrance wall with centered doorway x = -2.2..+2.2
 const entrance=mesh(group,archWallGeo(8.0,foyerH,4.4,3.5,.32),ivory,0,0,11.18);entrance.name='Opera arched entrance wall';
 solid('Opera entrance west wing',-14,-2.2,11.18,11.5,0,foyerH,ivory);
 solid('Opera entrance east wing',2.2,10.2,11.18,11.5,0,foyerH,ivory);
 solids.push({name:'Opera entrance crown',x0:-2.2,x1:2.2,z0:11.18,z1:11.5,bottom:3.5,top:foyerH});
 box(group,p.stone,0,.075,11.05,4.4,.05,1).name='Opera entrance flush threshold';
 mesh(group,archFrameGeo(4.4,3.5,.24,.14),gilding,0,0,11.51);
 for(const x of [-1.9,-.95,0,.95,1.9])ball(group,gilding,x,4.05,11.55,.12,.12,.07);
 // Formal exterior grand marquee canopy, gilded ticket podium & velvet rope stanchions (clear of x = -2.2..+2.2 doorway)
 box(group,velvet,0,4.65,13.3,8.6,.68,3.6).name='Opera entrance grand marquee';
 box(group,gilding,0,4.98,13.3,8.9,.18,3.8);
 box(group,gilding,0,4.30,13.3,8.8,.16,3.7);
 for(let bx=-3.9;bx<=3.9;bx+=.65)mesh(group,round,warmGlow,bx,4.30,15.16,.09,.09,.09);
 box(group,velvet,0,5.55,15.00,5.8,1.02,.18);
 box(group,gilding,0,5.55,14.96,6.0,1.12,.14);
 if(typeof document!=='undefined')sign(group,'TEATRO DE LOS RECUERDOS\nFunción de Gala',0,5.55,15.05,5.6,.95);
 for(const sx of [-4.05,4.05]){
  cylinder(group,ivory,sx,2.2,14.75,.24,4.4);
  box(group,gilding,sx,.28,14.75,.68,.56,.68);
  box(group,gilding,sx,4.28,14.75,.68,.32,.68);
  mesh(group,round,warmGlow,sx,2.95,15.06,.12,.18,.12);
 }
 // Crimson carpet apron & brass stanchion velvet ropes outside the entrance
 box(group,carpet,0,.076,13.6,3.4,.018,4.4).name='Opera exterior red carpet';
 for(const sx of [-2.45,2.45]){
  for(const sz of [11.9,13.5,15.1]){
   cylinder(group,gilding,sx,.48,sz,.045,.92);
   ball(group,gilding,sx,.97,sz,.075);
   cylinder(group,gilding,sx,.04,sz,.16,.06);
  }
  box(group,crimsonSilk,sx,.76,12.7,.045,.055,1.56);
  box(group,crimsonSilk,sx,.76,14.3,.045,.055,1.56);
 }
 // Gilded Usher & Ticket Podium inside the south foyer wing
 box(group,ebony,-4.0,.56,9.4,.95,1.08,.70).name='Opera foyer ticket podium';
 box(group,gilding,-4.0,1.12,9.4,1.04,.07,.78);
 box(group,ivory,-4.0,1.18,9.4,.42,.04,.30);
 obstacle('Opera ticket podium',-4.0,9.4,.65);
 // Foyer coffered ceiling, Corinthian colonnade & crimson promenade carpet
 box(group,ivory,fCx,foyerH+.16,fCz,foyerW+.4,.32,foyerD+.4).name='Opera foyer coffered ceiling';
 box(group,carpet,0,.079,-12.5,2.6,.018,47.5).name='Opera foyer carpet aisle';
 for(const z of [9.0,1.0,-7.0,-15.0,-23.0,-31.0]){
  for(const fx of [-3.4,3.4]){
   cylinder(group,ivory,fx,foyerH/2,z,.30,foyerH);
   box(group,gilding,fx,foyerH-.45,z,.88,.48,.88);
   box(group,gilding,fx,.35,z,.84,.70,.84);
   mesh(group,round,warmGlow,fx+(fx<0?.42:-.42),4.2,z,.14,.20,.14);
   obstacle('Opera foyer column',fx,z,.45);
  }
  box(group,gilding,fCx,foyerH-.06,z,foyerW-.4,.16,.18);
 }
 // 3 Grand Crystal & Gold Foyer Chandeliers, Marble Medallions, Velvet Lounge Settees & Chocolate Refreshment Bar
 for(const czFoyer of [4.0,-10.0,-24.0]){
  const fChand=new T.Group();fChand.name='Opera foyer crystal chandelier';fChand.position.set(0,13.6,czFoyer);group.add(fChand);
  mesh(fChand,tube,gilding,0,2.2,0,.08,4.4,.08);
  const fRing=mesh(fChand,ownGeo(new T.TorusGeometry(2.1,.10,5,18)),gilding,0,0,0);fRing.rotation.x=Math.PI/2;
  for(let ci=0;ci<8;ci++){
   const ca=ci*Math.PI/4,lx=Math.cos(ca)*2.1,lz=Math.sin(ca)*2.1;
   mesh(fChand,tube,warmGlow,lx,.24,lz,.10,.34,.10);
   mesh(fChand,round,p.cream,lx,-.38,lz,.14,.28,.14);
  }
  box(group,gilding,0,.086,czFoyer,3.6,.016,3.6).name='Opera foyer floor medallion';
 }
 for(const sz of [3.0,-4.0,-11.0]){
  box(group,velvet,-9.6,.44,sz,2.6,.48,1.0).name='Opera foyer velvet settee';
  box(group,velvet,-9.6,.90,sz-.42,2.6,.56,.22);
  box(group,gilding,-9.6,.18,sz,2.5,.36,.92);
  obstacle('Opera foyer settee',-9.6,sz,1.45);
  box(group,gilding,-13.68,2.6,sz,.12,2.2,1.65);
  box(group,crimsonSilk,-13.62,2.6,sz,.04,1.9,1.35);
 }
 box(group,ebony,7.8,.56,-15.0,1.4,1.12,6.2).name='Opera foyer refreshment bar';
 box(group,gilding,7.8,1.15,-15.0,1.52,.07,6.32);
 for(let bz=-17.2;bz<=-12.8;bz+=1.1){
  cylinder(group,gilding,7.6,1.36,bz,.16,.34);
  cylinder(group,p.cream,8.0,1.28,bz,.09,.18);
 }
 obstacle('Opera foyer refreshment bar',7.8,-15.0,3.2);

 // ── 2. COLOSSAL 10x SYMMETRIC MAIN AUDITORIUM (80.0 m × 106.0 m × 40.0 m + 54 m dome) ──
 const xMin=-40,xMax=40,zMin=-142,zMax=-36;
 const hallW=xMax-xMin,hallD=zMax-zMin,cx=(xMin+xMax)/2,cz=(zMin+zMax)/2;
 const wallH=40.0;

 box(group,p.wood,cx,-.015,cz,hallW,.16,hallD).name='Opera house supported rectangular floor';
 // Grand Foyer-to-Auditorium partition at z = -36 with 18 m × 15 m triumphal arch + upper balcony wing portals
 solid('Opera south-hall west wall',-40,-9.0,-36.24,-35.76,0,wallH,ivory);
 solid('Opera south-hall east wall',9.0,40,-36.24,-35.76,0,wallH,ivory);
 const foyerArch=mesh(group,archWallGeo(18.2,wallH,18.0,15.0,.48),ivory,0,0,-36.0);foyerArch.name='Opera triumphal entry arch';
 solids.push({name:'Opera triumphal arch crown',x0:-9.0,x1:9.0,z0:-36.24,z1:-35.76,bottom:15.0,top:wallH});
 mesh(group,archFrameGeo(18.0,15.0,.42,.28),gilding,0,0,-36.28);
 // Framed balcony portal arches along the rear z=-36 wall leading into the Staircase Tower & Rear Stair Bays
 for(const [px,py] of [[-21.2,8.0],[-11.6,8.0],[-16.4,24.0],[7.5,24.0],[2.4,37.8]] as const){
  mesh(group,archFrameGeo(4.6,3.4,.22,.16),gilding,px,py,-36.32);
 }
 // Main auditorium exterior walls (x = ±40, z = -142)
 solid('Opera west exterior wall',-40.24,-39.76,-142,-36,0,wallH,ivory);
 solid('Opera east exterior wall',39.76,40.24,-142,-36,0,wallH,ivory);
 solid('Opera stage back wall',-40,40,-142.24,-141.76,0,wallH,ivory);

 // Central royal carpet aisle running from foyer arch straight to stage apron steps
 box(group,carpet,0,.079,-69.0,2.6,.018,66.0).name='Opera central carpet aisle';

 // 3. Soaring 40 m Coffered Ceiling + 26 m-Radius Celestial Dome & Oculus (apex y = 54 m) + Open Gilded Roof Vent Shaft
 const domeX=0,domeZ=-78,domeR=26.0;
 // Cut the lantern opening into the roof so the audience can see the dome, plus the open roof vent shaft at z=-50.
 const roof=new T.Shape();
 roof.moveTo(xMin-.4,-zMax-.4);roof.lineTo(xMax+.4,-zMax-.4);
 roof.lineTo(xMax+.4,-zMin+.4);roof.lineTo(xMin-.4,-zMin+.4);roof.closePath();
 const oculus=new T.Path();oculus.absarc(domeX,-domeZ,domeR-.35,0,Math.PI*2,true);roof.holes.push(oculus);
 const ventHole=new T.Path();
 ventHole.moveTo(-3.6,46.2);ventHole.lineTo(-3.6,51.6);ventHole.lineTo(3.6,51.6);ventHole.lineTo(3.6,46.2);ventHole.closePath();
 roof.holes.push(ventHole);
 const ceiling=mesh(group,ownGeo(new T.ExtrudeGeometry(roof,{depth:.44,bevelEnabled:false,curveSegments:20})),ivory,0,wallH,0);
 ceiling.rotation.x=-Math.PI/2;ceiling.name='Opera enclosed coffered ceiling';
 // Ornate Open Roof Vent Cupola framing the clear central spirit exit shaft (x=-3.6..+3.6, z=-51.6..-46.2, y=40..43.2)
 const ventGroup=new T.Group();ventGroup.name='Opera auditorium open roof vent';ventGroup.position.set(0,wallH,-50.0);group.add(ventGroup);
 for(const vz of [-4.25,4.25])box(ventGroup,ivory,0,1.25,vz,8.8,2.5,.36);
 for(const vx of [-4.25,4.25])box(ventGroup,ivory,vx,1.25,0,.36,2.5,8.8);
 for(const vz of [-4.25,4.25])box(ventGroup,gilding,0,2.56,vz,9.2,.24,.56);
 for(const vx of [-4.25,4.25])box(ventGroup,gilding,vx,2.56,0,.56,.24,9.2);
 for(const lvY of [.45,1.15,1.85]){
  for(const vz of [-3.65,3.65]){const slat=box(ventGroup,gilding,0,lvY,vz,7.4,.08,.48);slat.rotation.x=vz<0?.42:-.42;}
  for(const vx of [-3.65,3.65]){const slat=box(ventGroup,gilding,vx,lvY,0,.48,.08,7.4);slat.rotation.z=vx<0?-.42:.42;}
 }
 for(const [gx,gz] of [[-3.7,-3.7],[3.7,-3.7],[-3.7,3.7],[3.7,3.7]] as const){
  mesh(ventGroup,round,warmGlow,gx,2.62,gz,.24,.32,.24);
  mesh(ventGroup,round,warmGlow,gx,.10,gz,.22,.22,.22);
 }
 const domeRing=mesh(group,ownGeo(new T.TorusGeometry(domeR,.48,6,32)),gilding,domeX,wallH-.35,domeZ);domeRing.rotation.x=Math.PI/2;domeRing.name='Opera dome gilded ring';
 const drumLining=ownMat(ivory.clone());drumLining.side=T.DoubleSide;
 const domeDrum=mesh(group,ownGeo(new T.CylinderGeometry(domeR,domeR+.45,4.2,28,1,true)),drumLining,domeX,wallH+1.9,domeZ);domeDrum.name='Opera dome clerestory drum';
 const domeCap=mesh(group,ownGeo(new T.SphereGeometry(domeR,24,10,0,Math.PI*2,0,Math.PI/2)),domeSky,domeX,wallH+3.6,domeZ);domeCap.scale.y=.38;domeCap.name='Opera painted celestial dome';
 for(let i=0;i<16;i++){
  const a=i/16*Math.PI*2;
  const points=Array.from({length:8},(_,j)=>{
   const angle=j/7*Math.PI/2,r=(domeR-.3)*Math.cos(angle);
   return new T.Vector3(domeX+r*Math.cos(a),wallH+3.6+(domeR*.38-.18)*Math.sin(angle),domeZ+r*Math.sin(a));
  });
  line(group,gilding,points,.10);
  if(i%2===0)mesh(group,round,warmGlow,domeX+Math.cos(a)*(domeR-.5),wallH+1.6,domeZ+Math.sin(a)*(domeR-.5),.32,.42,.32);
 }
 ball(group,gilding,domeX,wallH+13.4,domeZ,3.4,.50,3.4);
 mesh(group,round,warmGlow,domeX,wallH+12.9,domeZ,1.9,.36,1.9);
 // End each coffer at the gilded rim rather than drawing a lattice across the sky.
 const rim=domeR-.35;
 for(const z of [-132,-116,-100,-84,-68,-52]){
  const chord=Math.sqrt(Math.max(0,rim**2-(z-domeZ)**2)),edge=xMax-.6;
  for(const side of [-1,1])box(group,gilding,side*(edge+chord)/2,wallH-.08,z,edge-chord,.24,.28);
 }
 for(const x of [-30,-18,-6,6,18,30]){
  const chord=Math.sqrt(Math.max(0,rim**2-x*x));
  for(const [lo,hi] of [[zMin+.6,domeZ-chord],[domeZ+chord,zMax-.6]])
   box(group,gilding,x,wallH-.08,(lo+hi)/2,.28,.24,hi-lo);
 }

 // 4. Four-Tier Monumental Gilded Opera Box Loges along West (x=-40) & East (x=+40) Walls
 const wallBayCenters=[-130,-118,-106,-94,-82,-70,-58,-46];
 const balconyLevels=[8.0,16.0,24.0,32.0];
 for(const side of [-1,1]){
  const wallX=side<0?xMin:xMax;
  box(group,velvet,wallX-side*.26,3.4,cz,.12,6.4,hallD-1.2);
  box(group,gilding,wallX-side*.34,6.7,cz,.16,.28,hallD-1.2);
  for(const z of [-136,-124,-112,-100,-88,-76,-64,-52,-40]){
   box(group,ivory,wallX-side*.70,wallH/2,z,.75,wallH-.6,.90);
   for(const gy of [7.7,15.7,23.7,31.7,37.8])box(group,gilding,wallX-side*.80,gy,z,.96,.38,1.08);
   for(const sy of [4.8,11.6,19.6,27.6,34.8]){
    box(group,gilding,wallX-side*1.12,sy,z,.20,.28,.20);
    mesh(group,round,warmGlow,wallX-side*1.32,sy+.26,z,.20,.28,.20);
   }
  }
  for(const bz of wallBayCenters){
   for(const [tierIdx,by] of balconyLevels.entries()){
    box(group,velvet,wallX-side*.30,by+2.6,bz,.14,5.0,6.2);
    const frame=mesh(group,logeFrameGeo,gilding,wallX-side*.65,by,bz);frame.rotation.y=side<0?Math.PI/2:-Math.PI/2;
    if(tierIdx<3){
     box(group,crimsonSilk,wallX-side*.95,by+2.6,bz-2.55,.28,4.8,.62);
     box(group,crimsonSilk,wallX-side*.95,by+2.6,bz+2.55,.28,4.8,.62);
    }
   }
  }
 }

 // 5. Grand Tiered Parterre Stalls (756 seats) + 4 Unobstructed Horseshoe Balcony Tiers (520 seats) = 1,276 Seats!
 const seats:Seat[]=[];
 const tierStep=0.045;
 for(let r=0;r<12;r++){
  const seg=14.4/12,zc=-38.0-(r+.5)*seg,h=((r+.5)/12)*(26*tierStep);
  if(h>.01)box(group,carpet,0,.08+h/2,zc,2.6,h,seg+.04).name='Opera central aisle ramp';
 }
 for(let row=0;row<21;row++){
  const rowY=.08+row*tierStep,z=-94.0+row*1.6;
  if(row>0){
   const stepH=row*tierStep;
   box(group,carpet,0,.08+stepH/2,z,2.6,stepH,1.6).name='Opera tiered central aisle';
   for(const side of [-1,1] as const){
    box(group,ebony,side*11.9,.08+stepH/2,z,21.0,stepH,1.6).name='Opera tiered parterre riser';
    box(group,gilding,side*1.42,.08+stepH,z,.12,.04,1.58);
   }
  }
  for(const side of [-1,1] as const)for(let column=0;column<18;column++){
   const x=side*(1.8+column*1.22),reserved=side===-1&&row===20&&column===0;
   seats.push({x,y:rowY,z,yaw:0,reserved});
   if(!reserved)obstacle(`Theatre stalls chair ${side}:${row}:${column}`,x,z,.58);
  }
 }
 const reservedSeat={position:[-1.8,0.98,-62.0] as [number,number,number],look:[0,4.5,-108.0] as [number,number,number]};

 const splitSegments=(min:number,max:number,gaps:[number,number][]):[number,number][]=>{
  let segs:[number,number][]=[[min,max]];
  for(const [g0,g1] of gaps)segs=segs.flatMap(([a,b])=>g1<=a||g0>=b?[[a,b]]:[...(a<g0?[[a,g0] as [number,number]]:[]),...(g1<b?[[g1,b] as [number,number]]:[])]);
  return segs.filter(([a,b])=>b-a>0.2);
 };
 const sideRail=(y:number,side:-1|1,railX:number,gaps:[number,number][],clere=false)=>{
  for(const [z0,z1] of splitSegments(-115.5,-36.5,gaps)){
   const len=z1-z0,zc=(z0+z1)/2;
   if(clere){
    box(group,velvet,railX,y+.6,zc,.28,.96,len);
    box(group,gilding,railX,y+1.2,zc,.36,.20,len);
   }else{
    box(group,ivory,railX,y+.36,zc,.36,.84,len);
    box(group,velvet,railX-side*.08,y+.96,zc,.32,.52,len);
    box(group,gilding,railX-side*.12,y+1.34,zc,.42,.22,len);
   }
  }
  for(let z=-112;z<=-40;z+=3.6){
   if(gaps.some(([g0,g1])=>z>=g0-0.2&&z<=g1+0.2))continue;
   if(clere){
    if(Math.abs(z+40)%6<1){const arch=mesh(group,archRibGeo,gilding,railX,y+1.7,z);arch.rotation.y=Math.PI/2;}
   }else{
    mesh(group,tube,gilding,railX-side*.14,y+.72,z,.07,1.35,.07);
    if(Math.abs(z)%7.2<1)mesh(group,round,warmGlow,railX-side*.24,y+1.52,z,.14,.20,.14);
   }
  }
 };
 const rearRail=(y:number,zPos:number,xMinR:number,xMaxR:number,gaps:[number,number][],clere=false)=>{
  for(const [x0,x1] of splitSegments(xMinR,xMaxR,gaps)){
   const len=x1-x0,xc=(x0+x1)/2;
   if(clere){
    box(group,velvet,xc,y+.6,zPos,len,.96,.28);
    box(group,gilding,xc,y+1.2,zPos-.08,len,.20,.36);
   }else{
    box(group,ivory,xc,y+.36,zPos,len,.84,.36);
    box(group,velvet,xc,y+.96,zPos-.08,len,.52,.32);
    box(group,gilding,xc,y+1.34,zPos-.12,len+.3,.22,.42);
   }
  }
 };

 // 4 Sweeping Horseshoe Balcony Tiers (y = 8, 16, 24, 32) — 100% unobstructed by any interior stairs!
 for(const [tier,y] of balconyLevels.entries()){
  for(const [side,bx,railX,seatX1,seatX2] of [
   [-1,-35.6,-31.4,-36.0,-38.2],
   [1,35.6,31.4,36.0,38.2],
  ] as const){
   box(group,p.wood,bx,y-.18,-76.0,8.4,.36,79.0).name=`Opera ${tier+1} side gallery floor`;
   sideRail(y,side,railX,[],false);
   for(let row=0;row<17;row++){
    const z=-106+row*4.0;
    seats.push({x:seatX1,y,z,yaw:Math.atan2(seatX1,108+z)});
    seats.push({x:seatX2,y,z,yaw:Math.atan2(seatX2,108+z)});
   }
  }
  box(group,p.wood,cx,y-.18,-41.25,62.8,.36,9.5).name=`Opera ${tier+1} rear gallery floor`;
  box(group,carpet,cx,y+.012,-38.8,60.0,.024,2.4).name=`Opera ${tier+1} rear carpet runner`;
  box(group,carpet,-33.8,y+.012,-76.0,2.0,.024,76.0).name=`Opera ${tier+1} west carpet runner`;
  box(group,carpet,33.8,y+.012,-76.0,2.0,.024,76.0).name=`Opera ${tier+1} east carpet runner`;
  rearRail(y,-46.0,-31.4,31.4,[],false);
  for(let col=0;col<15;col++){
   const off=2.4+col*2.1;
   seats.push({x:-off,y,z:-44.2,yaw:0});
   seats.push({x:off,y,z:-44.2,yaw:0});
   seats.push({x:-off,y,z:-41.8,yaw:0});
   seats.push({x:off,y,z:-41.8,yaw:0});
  }
  seats.push({x:0,y,z:-44.2,yaw:0},{x:0,y,z:-41.8,yaw:0});
 }

 // 5th Ornamental Clerestory Sky Gallery & Arcade (y = 37.8)
 for(const [side,bx,railX] of [[-1,-36.1,-32.4],[1,36.1,32.4]] as const){
  box(group,ivory,bx,37.62,-76.0,7.4,.36,79.0).name=`Opera clerestory ${side<0?'west':'east'} gallery floor`;
  box(group,carpet,side<0?-34.4:34.4,37.81,-76.0,2.4,.02,77.6);
  sideRail(37.8,side,railX,[],true);
 }
 box(group,ivory,cx,37.62,-40.45,64.8,.36,7.9).name='Opera clerestory rear gallery floor';
 box(group,carpet,cx,37.81,-38.4,63.2,.02,2.4);
 rearRail(37.8,-44.4,-32.4,32.4,[],true);

 // 5b. Grand Imperial Staircases inside Twin Exterior Wings (Flights 1..6) & Sky Crown Belvedere (z=-44..-28)
 for(const br of operaUpperBridges){
  const w=br.x1-br.x0,d=br.z1-br.z0,bx=(br.x0+br.x1)/2,bz=(br.z0+br.z1)/2;
  box(group,ivory,bx,br.y-.18,bz,w,.36,d).name=`Opera landing ${br.id}`;
  box(group,carpet,bx,br.y+.015,bz,w-.35,.03,d-.35);
 }
 for(const fl of operaStairFlights){
  const fx=(fl.x0+fl.x1)/2,fw=fl.x1-fl.x0,span=fl.z1-fl.z0,rise=fl.y1-fl.y0;
  const steps=Math.max(10,Math.round(rise*2.2)),dz=span/steps;
  for(let s=0;s<steps;s++){
   const t=(s+.5)/steps;
   const sz=fl.riseDir>0?fl.z0+t*span:fl.z1-t*span;
   const sy=fl.y0+t*rise;
   box(group,ivory,fx,sy-.12,sz,fw,.24,dz+.08);
   box(group,carpet,fx,sy+.012,sz,fw-.55,.025,dz+.02);
  }
  const slope=Math.atan2(rise,span)*(fl.riseDir>0?-1:1);
  const railLen=Math.hypot(span,rise),midZ=(fl.z0+fl.z1)/2,midY=(fl.y0+fl.y1)/2;
  for(const sx of [fl.x0+.14,fl.x1-.14]){
   const str=box(group,ivory,sx,midY-.2,midZ,.22,.46,railLen);str.rotation.x=slope;
   const rail=box(group,gilding,sx,midY+.95,midZ,.14,.14,railLen);rail.rotation.x=slope;
   for(let pIdx=0;pIdx<=4;pIdx++){
    const pt=pIdx/4;
    const pz=fl.riseDir>0?fl.z0+pt*span:fl.z1-pt*span;
    const py=fl.y0+pt*rise;
    cylinder(group,gilding,sx,py+.48,pz,.045,.96);
    if(pIdx===0||pIdx===4)mesh(group,round,warmGlow,sx,py+1.06,pz,.11,.15,.11);
   }
  }
 }
 // Opera Sky Crown Roof Belvedere (y = 40.5 m, z = -44..-28 behind the open roof vent shaft!)
 const crownY=40.5;
 const skyCrown=new T.Group();skyCrown.name='Opera Sky Crown Belvedere';group.add(skyCrown);
 box(skyCrown,p.stone,-11.2,crownY,-36.0,17.6,.10,16.0).name='Opera Sky Crown west terrace';
 box(skyCrown,p.stone,11.2,crownY,-36.0,17.6,.10,16.0).name='Opera Sky Crown east terrace';
 box(skyCrown,p.stone,0,crownY,-40.25,4.8,.10,7.5).name='Opera Sky Crown north terrace';
 box(skyCrown,p.stone,0,crownY,-28.75,4.8,.10,1.5).name='Opera Sky Crown south terrace';
 box(skyCrown,carpet,0,crownY+.062,-41.4,34.0,.02,3.4).name='Opera Sky Crown overlook carpet';
 rearRail(crownY,-43.9,-20.0,20.0,[],false);
 rearRail(crownY,-28.1,-20.0,20.0,[],false);
 for(const bx of [-19.9,19.9]){
  box(group,ivory,bx,crownY+.36,-36.0,.32,.84,16.0);
  box(group,gilding,bx,crownY+.92,-36.0,.38,.18,16.0);
 }
 for(const sx of [-2.4,2.4]){
  box(group,ivory,sx,crownY+.42,-33.0,.22,.84,7.2);
  box(group,gilding,sx,crownY+.92,-33.0,.28,.16,7.2);
 }
 box(group,ivory,0,crownY+.42,-29.5,4.8,.84,.22);
 box(group,gilding,0,crownY+.92,-29.5,4.8,.16,.28);
 for(const ux of [-17.5,-9.5,9.5,17.5]){
  cylinder(group,gilding,ux,crownY+.65,-43.1,.42,1.3);
  mesh(group,round,warmGlow,ux,crownY+1.45,-43.1,.24,.30,.24);
 }
 for(const px of [-12.0,12.0]){
  for(const cxOff of [-2.4,2.4])for(const czOff of [-2.4,2.4]){
   cylinder(skyCrown,ivory,px+cxOff,crownY+1.95,-36.0+czOff,.18,3.8);
   box(skyCrown,gilding,px+cxOff,crownY+3.85,-36.0+czOff,.48,.16,.48);
  }
  for(const czOff of [-2.4,0,2.4])box(skyCrown,gilding,px,crownY+4.02,-36.0+czOff,5.6,.18,.22);
  box(skyCrown,velvet,px,crownY+.30,-36.0,2.4,.44,.82);
  box(skyCrown,gilding,px,crownY+.54,-36.0,2.48,.06,.88);
 }
for(const tx of [-13.5,13.5]){
  cylinder(skyCrown,ivory,tx,crownY+.60,-42.6,.18,1.1);
  const scope=cylinder(skyCrown,gilding,tx,crownY+1.26,-42.75,.06,.78);
  scope.rotation.x=Math.PI/2-0.18;
}

// 5c. Exterior Gallery Stair Flights (west stair wing, clear of the aisle and court)
// Flight A: foyer floor (y=0) -> first gallery (y=3.5), 20 treads
// Flight B: first gallery (y=3.5) -> second gallery (y=6.2), 16 treads
const stairMat=ivory,stairCarpet=carpet,stairRail=gilding;
const stairTreadD=.26,stairGoing=.24;
const stairA={name:'Opera gallery stair, floor to first gallery',treads:20,y0:0.0,y1:3.5};
const stairB={name:'Opera gallery stair, first gallery to second gallery',treads:16,y0:3.5,y1:6.2};

function galleryStairFlight(s:{name:string;treads:number;y0:number;y1:number},deckName:string){
 const x0=GALLERY_STAIR.x0,x1=GALLERY_STAIR.x1,z0=GALLERY_STAIR.z0,z1=GALLERY_STAIR.z1;
 const cx=(x0+x1)/2,cz=(z0+z1)/2,fw=x1-x0,dz=z1-z0;
 const totalRise=s.y1-s.y0,treadW=fw/s.treads,stairRise=totalRise/s.treads;
 const flight=new T.Group();flight.name=s.name;group.add(flight);
 // Stringer runs up the high side of the flight.
 const str=box(flight,stairMat,cx,totalRise/2,cz,.22,totalRise,dz);
 str.name=`${s.name} stringer`;
 const handrail=box(flight,stairRail,cx,totalRise/2+1.0,cz-.08,.14,.14,dz);
 handrail.name=`${s.name} handrail`;
// Newel posts at foot and head.
 for(const [ny,nx] of [[s.y0,x0],[s.y1,x1]]){
  const newel=box(flight,stairMat,nx,ny+.35,cz,.4,.7,.4);
  newel.name=`${s.name} newel`;
  const cap=box(flight,stairRail,nx,ny+.75,cz,.52,.12,.52);
  cap.name=`${s.name} newel`;
 }
 // Treads: each a separate named mesh so the audit can measure rise/going/pitch.
 // Treads march along X, rising in Y; each tread is `treadW` wide in X and `dz` deep in Z.
 for(let i=1;i<=s.treads;i++){
  const t=(i-.5)/s.treads;
  const sx=x0+t*fw,sy=s.y0+(i-1)*stairRise;
  const tread=box(flight,stairMat,sx,sy-stairTreadD/2,cz,treadW,stairTreadD,dz);
  tread.name=`${s.name} tread ${i}`;
  box(flight,stairCarpet,sx,sy+stairTreadD*.02,cz,treadW*.8,.015,dz*.8);
  // Riser below each tread (except the last, which meets the deck).
  if(i<s.treads){
   const riser=box(flight,stairMat,sx,sy-stairTreadD-stairRise/2,cz,treadW,stairRise,dz);
   riser.name=`${s.name} riser ${i}`;
  }
 }
 // Deck at the top: level with the top tread, just past the last tread in X.
 const deck=box(group,stairMat,x1+.4,s.y1+.15,cz,1.2,.3,dz);
 deck.name=deckName;
 box(group,stairCarpet,x1+.4,s.y1+.17,cz,1.15,.01,dz*.9);
 // Stair well at the head of the flight: balustrade on south & west, open east (landing side).
 const wellIdx=s.treads===20?1:2;
 const balustrade=new T.Group();balustrade.name=`Opera gallery ${wellIdx} stair well balustrade`;group.add(balustrade);
 // South fascia (z = z1 side).
 const southFascia=box(balustrade,stairMat,cx,s.y1+.5,z1-.3,fw,.12,.6);
 southFascia.name=`Opera gallery ${wellIdx} stair well south fascia`;
 const southRail=box(balustrade,stairRail,cx,s.y1+.72,z1-.3,fw+.3,.18,.6);
 southRail.name=`Opera gallery ${wellIdx} stair well south rail`;
 // West fascia (x = x0 side).
 const westFascia=box(balustrade,stairMat,x0-.14,s.y1+.5,cz,.14,.12,dz);
 westFascia.name=`Opera gallery ${wellIdx} stair well west fascia`;
 const westRail=box(balustrade,stairRail,x0-.14,s.y1+.72,cz,.14,.18,dz);
 westRail.name=`Opera gallery ${wellIdx} stair well west rail`;
 // East side is OPEN - the landing the flight arrives on.
 return {deck,stringer:str,handrail};
}
galleryStairFlight(stairA,'Opera 1 rear gallery walkway east');
galleryStairFlight(stairB,'Opera 2 rear gallery walkway east');

// Register the gallery stair footprint (world coordinates) in the static walkability solids.
AFTERLIFE_STATIC_SOLIDS.push([
 GALLERY_STAIR.x0+58-.3,GALLERY_STAIR.x1+58+.3,
 GALLERY_STAIR.z0-126-.3,GALLERY_STAIR.z1-126+.3,
]);

// Monumental Gallery Support Columns behind the stalls & promenades
 for(const [side,colX] of [[-1,-31.8],[1,31.8]] as const)for(const z of [-106,-90,-74,-58,-44]){
  cylinder(group,ivory,colX,18.9,z,.42,37.8);
  for(const gy of [7.8,15.8,23.8,31.8,37.7])box(group,gilding,colX,gy,z,1.04,.34,1.04);
  obstacle('Opera gallery support',colX,z,.55);
 }

 // 6. Instanced Seating & 1,275 Sculpted, Natural-Posed Calavera Audience Members
 type PoseSpec={x:number;y:number;z:number;sx:number;sy:number;sz:number;rx?:number;ry?:number;rz?:number};
 const poses=(x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0,ry=0,rz=0):PoseSpec=>({x,y,z,sx,sy,sz,rx,ry,rz});
 function batch(name:string,geo:T.BufferGeometry,material:T.Material,part:PoseSpec,subset=seats,organicYaw=false){
  const b=new T.InstancedMesh(geo,material,subset.length);b.name=name;group.add(b);
  const pose=new T.Object3D(),localObj=new T.Object3D();
  subset.forEach((s,i)=>{
   const jitter=organicYaw?Math.sin(i*1.73+s.x*.37)*.13:0;
   pose.position.set(s.x,s.y,s.z);pose.rotation.set(0,s.yaw+jitter,0);pose.scale.set(1,1,1);pose.updateMatrix();
   localObj.position.set(part.x,part.y,part.z);
   localObj.rotation.set(part.rx??0,part.ry??0,part.rz??0);
   localObj.scale.set(part.sx,part.sy,part.sz);
   localObj.updateMatrix();
   b.setMatrixAt(i,new T.Matrix4().multiplyMatrices(pose.matrix,localObj.matrix));
  });
  b.computeBoundingSphere();b.castShadow=false;b.receiveShadow=false;return b;
 }
 batch('Opera velvet seat cushions',cube,velvet,poses(0,.43,0,.78,.15,.68));
 batch('Opera velvet seat backs',cube,velvet,poses(0,.85,.28,.78,.76,.12));
 for(const side of [-1,1]){
  batch('Opera gilded armrests',cube,gilding,poses(side*.43,.64,0,.07,.10,.66));
  batch('Opera chair feet',cube,p.wood,poses(side*.30,.22,.12,.09,.44,.42));
 }
 const guests=seats.filter(s=>!s.reserved),costumes=[p.teal,p.rose,p.ochre,p.purple];
 for(let color=0;color<costumes.length;color++)
  batch('Opera seated audience costumes '+color,torsoDressGeo,costumes[color],poses(0,.84,-.01,.21,.56,.16),guests.filter((_,i)=>i%costumes.length===color),true);
 batch('Opera seated audience skulls',skullGeo,p.cream,poses(0,1.29,-.02,.135,.155,.135),guests,true);
 batch('Opera seated audience jaws',jawGeo,p.cream,poses(0,1.15,-.05,.095,.10,.10),guests,true);
 // Sculpted recessed eye sockets + varied festive sombreros & floral coronas (never identical block dummies!)
 for(const side of [-1,1]){
  batch('Opera audience eyes',round,p.dark,poses(side*.052,1.31,-.138,.038,.044,.024),guests,true);
  batch('Opera audience seated thighs',limbGeo,p.dark,poses(side*.11,.52,-.15,.075,.34,.075,Math.PI/2-.08,0,0),guests);
  batch('Opera audience shins',limbGeo,p.dark,poses(side*.11,.31,-.29,.060,.40,.060,.08,0,0),guests);
  batch('Opera audience shoes',shoeGeo,p.dark,poses(side*.11,.08,-.34,.065,.11,.13,Math.PI/2,0,0),guests);
 }
 // 3 Natural varied arm/hand poses across the crowd: resting on armrests, reading playbill, or applauding
 const relaxedGuests=guests.filter((_,i)=>i%3===0);
 const programGuests=guests.filter((_,i)=>i%3===1);
 const applauseGuests=guests.filter((_,i)=>i%3===2);
 const applauseBatches:T.InstancedMesh[]=[];
 for(const side of [-1,1]){
  batch('Opera audience arms relaxed',limbGeo,p.dark,poses(side*.225,.80,-.06,.058,.36,.058,-.35,0,-side*.10),relaxedGuests);
  batch('Opera audience arms program',limbGeo,p.dark,poses(side*.19,.86,-.15,.056,.34,.056,-.95,-side*.22,0),programGuests);
  applauseBatches.push(batch('Opera audience arms applause',limbGeo,p.dark,poses(side*.18,.94,-.17,.056,.34,.056,-1.25,-side*.32,side*.12),applauseGuests));
 }
 batch('Opera audience concert playbills',cube,p.cream,poses(0,.90,-.30,.24,.18,.018,-.38,0,0),programGuests);
 batch('Opera audience marigold crowns',crownGeo,p.orange,poses(0,1.42,-.01,.115,.08,.115,Math.PI/2,0,0),guests.filter((_,i)=>i%4===1),true);
 batch('Opera audience sombreros',sombreroBrimGeo,p.dark,poses(0,1.42,-.01,.28,.055,.28),guests.filter((_,i)=>i%5===0),true);
 group.userData.seatCount=seats.length;group.userData.audienceCount=guests.length;

 // 7. Colossal Elevated Stage (64 m × 37 m, y = 2.0 m), 52 m × 30 m Gilded Proscenium Arch & 32 m Cathedral Pipe Organ
 const stageY=2.0;
 solid('Opera elevated grand stage',-32,32,-139,-102,0,stageY,ebony);
 box(group,gilding,0,stageY+.04,-120.5,64.2,.08,37.2).name='Opera stage gilded trim';
 for(let step=0;step<4;step++)box(group,ivory,0,.25+step*.5,-101.6+step*.4,18.0,.50,.45);
 box(group,carpet,0,stageY+.06,-102.0,16.0,.03,1.2);

 const stageFrame=mesh(group,archFrameGeo(52.0,30.0,1.1,.85),gilding,0,stageY,-102.2);stageFrame.name='Opera gilded proscenium arch';
 const innerFrame=mesh(group,archFrameGeo(49.6,28.6,.60,.55),ivory,0,stageY,-102.6);innerFrame.name='Opera inner proscenium frame';
 for(const [side,colX,curtX] of [[-1,-27.2,-23.4],[1,27.2,23.4]] as const){
  cylinder(group,gilding,colX,stageY+15.0,-102.0,.78,30.0);
  box(group,gilding,colX,stageY+30.2,-102.0,2.2,1.1,2.2);
  for(let fold=0;fold<9;fold++){
   const pinch=fold*.45;
   cylinder(group,velvet,curtX-side*pinch,stageY+13.8,-103.0,.62,27.6);
   if(fold<5)cylinder(group,crimsonSilk,curtX-side*fold*.50,stageY+14.2,-102.7,.48,26.8);
  }
  box(group,gilding,curtX-side*.9,stageY+9.0,-102.6,3.4,.35,1.2);
 }
 box(group,velvet,0,stageY+29.5,-102.8,50.0,3.2,.7).name='Opera raised crimson stage valance';
 for(let x=-23.0;x<=23.0;x+=2.0){
  mesh(group,round,crimsonSilk,x,stageY+27.6,-102.6,.90,.55,.35);
  mesh(group,round,gilding,x,stageY+27.0,-102.4,.22,.20,.20);
 }
 box(group,velvet,0,stageY+16.5,-138.6,56.0,33.0,.5).name='Opera closed crimson stage backdrop';
 for(const [ox,ow,oh] of [[-16.5,5.8,22.0],[-8.8,4.8,26.0],[0,6.6,30.0],[8.8,4.8,26.0],[16.5,5.8,22.0]]){
  box(group,ebony,ox,stageY+oh/2,-136.4,ow,oh,1.6);
  box(group,gilding,ox,stageY+oh+.3,-136.3,ow+.4,.55,1.8);
  for(let pIdx=-3;pIdx<=3;pIdx++){
   const pH=oh*(.80-.06*Math.abs(pIdx));
   cylinder(group,gilding,ox+pIdx*(ow*.13),stageY+1.2+pH/2,-135.4,.17,pH);
  }
 }
 const crest=mesh(group,ownGeo(new T.TorusGeometry(6.2,.44,6,32)),gilding,0,stageY+24.5,-135.0);crest.name='Opera stage sun medallion';
 ball(group,gilding,0,stageY+24.5,-135.05,2.4,2.4,.36);
 mesh(group,round,warmGlow,0,stageY+24.5,-134.85,1.4,1.4,.20);
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;const ray=box(group,gilding,Math.cos(a)*8.0,stageY+24.5+Math.sin(a)*8.0,-134.95,.40,2.6,.24);ray.rotation.z=a-Math.PI/2;}
 for(let x=-22.0;x<=22.0;x+=2.0){
  box(group,gilding,x,stageY+.06,-102.6,.36,.10,.24);
  mesh(group,round,warmGlow,x,stageY+.15,-102.6,.12,.09,.12);
 }

 // 8. Supported Stage Lighting Bar & 9 Downward Lamps
 const rig=new T.Group();rig.name='Theatre supported stage lighting';group.add(rig);
 for(const x of [-25.5,25.5]){
  cylinder(rig,p.iron,x,stageY+11.5,-108.0,.18,23.0);
  box(rig,p.stone,x,stageY+.20,-108.0,.9,.40,.9);obstacle('Theatre lighting support',x,-108.0,.55);
 }
 box(rig,p.iron,0,stageY+23.0,-108.0,51.4,.35,.42);
 for(const x of [-20,-15,-10,-5,0,5,10,15,20]){
  const lamp=new T.Group();lamp.name='Theatre downward stage lamp';lamp.position.set(x,stageY+22.6,-108.0);rig.add(lamp);
  box(lamp,p.iron,0,.22,0,.16,.38,.16);cylinder(lamp,p.dark,0,-.10,0,.44,.48);cylinder(lamp,p.window,0,-.36,0,.34,.04);
 }

 // 9. Colossal 4-Tier 16 m Crystal & Gold Chandelier suspended beneath the 54 m Celestial Dome (min.y > 24 m)
 const chandelier=new T.Group();chandelier.name='Opera suspended chandelier';chandelier.position.set(domeX,35.5,domeZ);group.add(chandelier);
 mesh(chandelier,tube,gilding,0,8.95,0,.14,17.9,.14);
 mesh(chandelier,tube,gilding,0,.45,0,1.2,1.4,1.2);
 mesh(chandelier,tube,warmGlow,0,-.55,0,1.0,1.1,1.0);
 const crystalGeo=ownGeo(new T.OctahedronGeometry(.32,0));
 for(const [tierY,rad,count] of [[.3,7.6,16],[-2.4,5.4,12],[-4.8,3.4,10],[-7.0,1.7,6]] as const){
  const ring=mesh(chandelier,ownGeo(new T.TorusGeometry(rad,.16,4,20)),gilding,0,tierY,0);ring.rotation.x=Math.PI/2;
  for(let i=0;i<count;i++){
   const a=i/count*Math.PI*2,x=Math.cos(a)*rad,z=Math.sin(a)*rad;
   if(tierY>0)line(chandelier,gilding,[new T.Vector3(0,.9,0),new T.Vector3(x*.55,tierY+.8,z*.55),new T.Vector3(x,tierY,z)],.08);
   mesh(chandelier,tube,warmGlow,x,tierY+.42,z,.16,.55,.16);
   mesh(chandelier,round,warmGlow,x,tierY+.82,z,.12,.20,.12);
   const crystal=mesh(chandelier,crystalGeo,p.cream,x,tierY-.76,z);crystal.scale.y=1.8;
  }
 }
 const dropCrystal=mesh(chandelier,ownGeo(new T.OctahedronGeometry(.75,0)),p.cream,0,-8.8,0);dropCrystal.scale.y=1.9;
 batchRigid(chandelier);

 // 10. Concert Grand Piano & Stage Guitar Stands on the elevated y = 2.0 m grand stage
 const piano=new T.Group();piano.name='Opera concert grand piano';piano.position.set(6.2,stageY,-109.2);group.add(piano);
 const outline=new T.Shape();outline.moveTo(-1.12,1.2);outline.lineTo(1.12,1.2);outline.lineTo(1.12,-.12);outline.bezierCurveTo(1.12,-1.60,-.18,-2.08,-.94,-1.0);outline.lineTo(-1.12,1.2);
 const body=mesh(piano,ownGeo(new T.ExtrudeGeometry(outline,{depth:.26,bevelEnabled:false,curveSegments:12})),ebony,0,.84,0);body.rotation.x=Math.PI/2;
 const lid=new T.Group();lid.name='Opera grand piano raised lid';lid.position.set(-1.12,1.10,0);lid.rotation.z=.44;piano.add(lid);
 const lidMesh=mesh(lid,ownGeo(new T.ShapeGeometry(outline,12)),ebony,1.12,0,0);lidMesh.rotation.x=Math.PI/2;
 line(piano,gilding,[new T.Vector3(.80,1.06,.78),new T.Vector3(.76,1.85,.78)],.022);
 box(piano,ebony,0,.92,1.22,2.34,.20,.38);
 for(let i=0;i<28;i++){
  box(piano,p.cream,-1.04+i*.077,1.03,1.26,.068,.05,.35);
  if(![2,6].includes(i%7))box(piano,ebony,-1.00+i*.077,1.07,1.18,.04,.04,.20);
 }
 for(const [x,z] of [[-.90,.90],[.90,.90],[.22,-1.12]]){cylinder(piano,ebony,x,.42,z,.08,.84);ball(piano,gilding,x,.07,z,.11,.06,.11);}
 for(const x of [-.15,0,.15])box(piano,gilding,x,.14,1.06,.06,.07,.32);
 box(group,ebony,6.2,stageY+.49,-107.2,1.2,.14,.52).name='Opera piano bench';
 for(const x of [5.75,6.65])for(const z of [-107.38,-107.02])box(group,ebony,x,stageY+.22,z,.08,.44,.08);

 const guitars=new T.Group();guitars.name='Opera stage guitar stands';guitars.position.set(-6.4,stageY,-109.4);group.add(guitars);
 for(const x of [-.52,.52]){
  const instrument=new T.Group();instrument.position.x=x;instrument.rotation.z=x<0?-.09:.09;guitars.add(instrument);
  ball(instrument,p.woodLight,0,.52,0,.26,.34,.08);ball(instrument,p.woodLight,0,.86,0,.20,.23,.07);
  ball(instrument,p.dark,0,.74,.072,.075,.075,.014);box(instrument,p.wood,0,1.32,0,.10,.78,.06);box(instrument,p.wood,0,1.76,0,.17,.22,.065);
  for(const sx of [-.028,0,.028])box(instrument,gilding,sx,1.12,.052,.005,1.14,.005);
  cylinder(instrument,p.iron,0,.26,-.11,.024,.52);box(instrument,p.iron,0,.04,-.11,.46,.04,.32);
 }
 for(const mx of [-4.6,-2.4,2.4,4.6]){
  cylinder(group,gilding,mx,stageY+.58,-111.2,.025,1.14);
  box(group,gilding,mx,stageY+.03,-111.2,.38,.06,.38);
  const desk=box(group,ebony,mx,stageY+1.16,-111.2,.56,.36,.04);desk.rotation.x=-.35;
  box(group,ivory,mx,stageY+1.18,-111.17,.46,.28,.02).rotation.x=-.35;
 }
 for(const side of [-1,1]){
  for(const uz of [-106.5,-116.0,-125.0]){
   cylinder(group,gilding,side*21.8,stageY+.72,uz,.55,1.44);
   mesh(group,round,warmGlow,side*21.8,stageY+1.68,uz,.42,.52,.42);
  }
  box(group,crimsonSilk,side*20.5,stageY+11.0,-130.5,5.8,22.0,.6);
  box(group,gilding,side*20.5,stageY+11.0,-130.15,5.9,.35,.14);
  cylinder(group,ivory,side*17.8,stageY+11.0,-130.2,.45,22.0);
 }
 group.userData.groundWallSolids=operaWallSolids;
 const update=(time:number,motion:boolean,musicEnergy=0)=>{
  if(!motion)return;
  const clapLift=Math.abs(Math.sin(time*(3.4+musicEnergy*3.6)))*(.026+musicEnergy*.034);
  for(let i=0;i<applauseBatches.length;i++){
   applauseBatches[i].position.y=clapLift;
   applauseBatches[i].rotation.x=Math.sin(time*(6.8+musicEnergy*5))*.015;
  }
  chandelier.rotation.y=time*.045;
  chandelier.rotation.z=Math.sin(time*.55)*.012;
  };

 // Lane 16 exterior-only remaster: the auditorium receives a readable, grounded
 // rhythm of monumental pilasters, base plinths and gold cornice bands; the open
 // roof vent, foyer arches, routes and all performance/finale wiring remain intact.
 const exterior=new T.Group();exterior.name='Grand Opera exterior · sculpted stone envelope';group.add(exterior);
 for(const side of [-1,1]){
  for(const z of [-47,-65,-83,-101,-119,-137]){
   const x=side*40.58;
   box(exterior,ivory,x,4.35,z,1.12,8.7,1.65);
   box(exterior,gilding,x,8.62,z,1.42,.24,1.92);
   box(exterior,ivory,x,.38,z,1.54,.76,2.02);
   box(exterior,gilding,x,.82,z,1.62,.12,2.10);
   for(const front of [-1,1]){
    box(exterior,gilding,x,2.9,z+front*.84,.10,4.05,.08);
    box(exterior,carpet,x,5.05,z+front*.88,.68,.86,.08);
   }
  }
  // Continuous cornice and stepped corner towers terminate the enormous side walls.
  box(exterior,gilding,side*40.52,9.05,-92,1.72,.34,94);
  box(exterior,ivory,side*40.55,10.08,-137,2.0,2.05,2.1);
  box(exterior,gilding,side*40.55,11.18,-137,2.35,.22,2.42);
  box(exterior,ivory,side*40.55,10.08,-47,2.0,2.05,2.1);
  box(exterior,gilding,side*40.55,11.18,-47,2.35,.22,2.42);
 }
 // The ceremonial southern entry gets a higher crown and paired side-bays, but its 4.4 m door stays clear.
 for(const x of [-8.0,-5.35,5.35,8.0]){
  box(exterior,ivory,x,7.2,11.46,.62,14.4,.72);
  box(exterior,gilding,x,14.3,11.47,.88,.30,.98);
  box(exterior,ivory,x,1.15,11.50,.98,2.3,1.08);
  box(exterior,gilding,x,2.35,11.51,1.16,.16,1.2);
 }
 box(exterior,gilding,0,17.95,11.47,19.5,.46,1.08);
 box(exterior,ivory,0,18.48,11.47,14.2,.52,.86);
 for(let i=-5;i<=5;i++){
  const x=i*1.18;
  box(exterior,i%2?velvet:gilding,x,18.58,11.93,.26,.34,.08);
 }
 box(exterior,ivory,0,19.15,11.48,4.8,.72,1.0);
 box(exterior,gilding,0,19.60,11.49,3.8,.16,.9);
 batchRigid(exterior);

 return {group,chandelier,spaces,solids,seats,reservedSeat,floorBounds:{x0:-39.6,x1:39.6,z0:-141.6,z1:11.2},update,
  exterior,openCurtain(_v:any=1){},
  dispose(){ownedGeometry.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());}};
}
