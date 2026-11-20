import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,line,mesh,sign} from './objects';
import {archFrameGeo,archWallGeo} from './architecture';
import {operaWallSolids} from './opera-layout.mjs';

export type TheatreSolid={x0:number;x1:number;z0:number;z1:number;bottom:number;top:number;name:string};
type Seat={x:number;y:number;z:number;yaw:number;reserved?:boolean};

/** 10x Colossal Grand Opera House (Teatro de los Recuerdos):
 * Royal Marble Entrance Foyer (24.2 m × 47.5 m × 18 m) opening through an 18 m triumphal arch into a
 * symmetric 80.0 m × 106.0 m × 40.0 m Main Auditorium (8,480 m² hall + 1,149.5 m² foyer = 9,629.5 m², >10× prior 822.8 m²)
 * crowned by a 54 m celestial dome, 4 gilded horseshoe balcony tiers + clerestory arcade, 64 opera box loges,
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

 // Low-poly shared geometries keep 1,276 instanced seats & audience fast (<240k triangles)
 const cube=ownGeo(new T.BoxGeometry(1,1,1));
 const round=ownGeo(new T.SphereGeometry(1,5,3));
 const tube=ownGeo(new T.CylinderGeometry(1,1,1,5));
 const archRibGeo=ownGeo(new T.TorusGeometry(2.6,.14,4,8,Math.PI));
 const logeFrameGeo=ownGeo(archFrameGeo(6.4,5.2,.28,.18));

 const solid=(name:string,x0:number,x1:number,z0:number,z1:number,bottom:number,top:number,material:T.Material,visible=true)=>{
  const w=x1-x0,h=top-bottom,d=z1-z0;
  if(visible){const object=box(group,material,(x0+x1)/2,(bottom+top)/2,(z0+z1)/2,w,h,d);object.name=name;}
  solids.push({name,x0,x1,z0,z1,bottom,top});
 };
 const obstacle=(name:string,x:number,z:number,radius:number)=>{const g=new T.Group();g.name=name;g.position.set(x,0,z);group.add(g);spaces.push({g,radius});return g;};

 // ── 1. ROYAL ENTRANCE FOYER (x: -14..10.2, z: -36..11.5, h: 18 m) ──
 const fxMin=-14,fxMax=10.2,fzMin=-36,fzMax=11.5,foyerW=fxMax-fxMin,foyerD=fzMax-fzMin,fCx=(fxMin+fxMax)/2,fCz=(fzMin+fzMax)/2,foyerH=18.0;
 box(group,p.wood,fCx,-.015,fCz,foyerW,.16,foyerD).name='Opera royal foyer floor';
 // Foyer west & east walls (preserving open west door z = 5.4..7.8)
 solid('Opera foyer west wall south',-14.16,-13.84,7.8,11.5,0,foyerH,ivory);
 solid('Opera foyer west wall north',-14.16,-13.84,-36,5.4,0,foyerH,ivory);
 const sideDoor=mesh(group,archWallGeo(2.4,foyerH,2.4,3.3,.32),ivory,-14.0,0,6.6);sideDoor.rotation.y=Math.PI/2;sideDoor.name='Opera side exit arched crown';
 solids.push({name:'Opera side exit crown',x0:-14.16,x1:-13.84,z0:5.4,z1:7.8,bottom:3.3,top:foyerH});
 const sideFrame=mesh(group,archFrameGeo(2.4,3.3,.16,.12),gilding,-14.18,0,6.6);sideFrame.rotation.y=-Math.PI/2;
 solid('Opera foyer east wall',10.04,10.36,-36,11.5,0,foyerH,ivory);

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

 // ── 2. COLOSSAL 10x SYMMETRIC MAIN AUDITORIUM (80.0 m × 106.0 m × 40.0 m + 54 m dome) ──
 const xMin=-40,xMax=40,zMin=-142,zMax=-36;
 const hallW=xMax-xMin,hallD=zMax-zMin,cx=(xMin+xMax)/2,cz=(zMin+zMax)/2;
 const wallH=40.0;

 box(group,p.wood,cx,-.015,cz,hallW,.16,hallD).name='Opera house supported rectangular floor';
 // Grand Foyer-to-Auditorium partition at z = -36 with soaring 18 m × 15 m triumphal arch opening
 solid('Opera south-hall west wall',-40,-9.0,-36.24,-35.76,0,wallH,ivory);
 solid('Opera south-hall east wall',9.0,40,-36.24,-35.76,0,wallH,ivory);
 const foyerArch=mesh(group,archWallGeo(18.2,wallH,18.0,15.0,.48),ivory,0,0,-36.0);foyerArch.name='Opera triumphal entry arch';
 solids.push({name:'Opera triumphal arch crown',x0:-9.0,x1:9.0,z0:-36.24,z1:-35.76,bottom:15.0,top:wallH});
 mesh(group,archFrameGeo(18.0,15.0,.42,.28),gilding,0,0,-36.28);
 // Main auditorium exterior walls (x = ±40, z = -142)
 solid('Opera west exterior wall',-40.24,-39.76,-142,-36,0,wallH,ivory);
 solid('Opera east exterior wall',39.76,40.24,-142,-36,0,wallH,ivory);
 solid('Opera stage back wall',-40,40,-142.24,-141.76,0,wallH,ivory);

 // Central royal carpet aisle running from foyer arch straight to stage apron steps
 box(group,carpet,0,.079,-69.0,2.6,.018,66.0).name='Opera central carpet aisle';

 // 3. Soaring 40 m Coffered Ceiling + 26 m-Radius Celestial Dome & Oculus (apex y = 54 m)
 const domeX=0,domeZ=-78,domeR=26.0;
 // Cut the lantern opening into the roof so the audience can see the dome.
 const roof=new T.Shape();
 roof.moveTo(xMin-.4,-zMax-.4);roof.lineTo(xMax+.4,-zMax-.4);
 roof.lineTo(xMax+.4,-zMin+.4);roof.lineTo(xMin-.4,-zMin+.4);roof.closePath();
 const oculus=new T.Path();oculus.absarc(domeX,-domeZ,domeR-.35,0,Math.PI*2,true);roof.holes.push(oculus);
 const ceiling=mesh(group,ownGeo(new T.ExtrudeGeometry(roof,{depth:.44,bevelEnabled:false,curveSegments:20})),ivory,0,wallH,0);
 ceiling.rotation.x=-Math.PI/2;ceiling.name='Opera enclosed coffered ceiling';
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

 // 5. Grand Tiered Parterre Stalls (756 seats rising 0.045 m per row) + 4 Sweeping Horseshoe Balcony Tiers (520 seats) = 1,276 Seats!
 const seats:Seat[]=[];
 const tierStep=0.045;
 for(let r=0;r<12;r++){
  const seg=14.4/12,zc=-38.0-(r+.5)*seg,h=((r+.5)/12)*(26*tierStep);
  if(h>.01)box(group,carpet,0,.08+h/2,zc,2.6,h,seg+.04).name='Opera central aisle ramp';
 }
 // 14 columns per side (x = ±1.8..±21.04) × 27 rows (z = -94.0..-52.4, step 1.6 -> row 20 = -62.0!)
 for(let row=0;row<27;row++){
  const rowY=.08+row*tierStep,z=-94.0+row*1.6;
  if(row>0){
   const stepH=row*tierStep;
   box(group,carpet,0,.08+stepH/2,z,2.6,stepH,1.6).name='Opera tiered central aisle';
   for(const side of [-1,1] as const){
    box(group,ebony,side*11.9,.08+stepH/2,z,21.0,stepH,1.6).name='Opera tiered parterre riser';
    box(group,gilding,side*1.42,.08+stepH,z,.12,.04,1.58);
   }
  }
  for(const side of [-1,1] as const)for(let column=0;column<14;column++){
   const x=side*(1.8+column*1.48),reserved=side===-1&&row===20&&column===0;
   seats.push({x,y:rowY,z,yaw:0,reserved});
   if(!reserved)obstacle(`Theatre stalls chair ${side}:${row}:${column}`,x,z,.58);
  }
 }
 const reservedSeat={position:[-1.8,0.98,-62.0] as [number,number,number],look:[0,4.5,-108.0] as [number,number,number]};

 // 4 Sweeping Horseshoe Balcony Tiers (y = 8, 16, 24, 32)
 for(const [tier,y] of balconyLevels.entries()){
  for(const [side,bx,railX,seatX1,seatX2] of [[-1,-35.6,-31.4,-34.2,-37.4],[1,35.6,31.4,34.2,37.4]] as const){
   box(group,p.wood,bx,y-.18,-76.0,8.4,.36,79.0).name=`Opera ${tier+1} side gallery floor`;
   box(group,ivory,railX,y+.36,-76.0,.36,.84,79.0);
   box(group,velvet,railX-side*.08,y+.96,-76.0,.32,.52,79.0);
   box(group,gilding,railX-side*.12,y+1.34,-76.0,.42,.22,79.0);
   for(let z=-112;z<=-40;z+=3.6){
    mesh(group,tube,gilding,railX-side*.14,y+.72,z,.07,1.35,.07);
    if(Math.abs(z)%7.2<1)mesh(group,round,warmGlow,railX-side*.24,y+1.52,z,.14,.20,.14);
   }
   for(let row=0;row<17;row++){
    const z=-106+row*4.0;
    seats.push({x:seatX1,y,z,yaw:Math.atan2(seatX1,108+z)});
    seats.push({x:seatX2,y,z,yaw:Math.atan2(seatX2,108+z)});
   }
  }
  // Sweeping Rear Gallery across full 80 m width (z = -46..-36.5)
  box(group,p.wood,cx,y-.18,-41.2,hallW-.8,.36,9.5).name=`Opera ${tier+1} rear gallery floor`;
  box(group,ivory,cx,y+.36,-46.0,hallW-16.8,.84,.36);
  box(group,velvet,cx,y+.96,-46.08,hallW-16.8,.52,.32);
  box(group,gilding,cx,y+1.34,-46.12,hallW-16.4,.22,.42);
  for(let col=0;col<15;col++){
   const off=2.4+col*2.1;
   seats.push({x:-off,y,z:-43.2,yaw:0});
   seats.push({x:off,y,z:-43.2,yaw:0});
   seats.push({x:-off,y,z:-39.2,yaw:0});
   seats.push({x:off,y,z:-39.2,yaw:0});
  }
  seats.push({x:0,y,z:-43.2,yaw:0},{x:0,y,z:-39.2,yaw:0});
 }

 // 5th Ornamental Clerestory Arcade & Balustrade (y = 37.8..39.8)
 for(const [side,bx,railX] of [[-1,-36.2,-32.4],[1,36.2,32.4]] as const){
  box(group,ivory,bx,37.8,-76.0,7.2,.36,79.0);
  box(group,velvet,railX,38.4,-76.0,.28,.96,79.0);
  box(group,gilding,railX,39.0,-76.0,.36,.20,79.0);
  for(let z=-112;z<=-40;z+=6.0){
   const arch=mesh(group,archRibGeo,gilding,railX,39.5,z);arch.rotation.y=Math.PI/2;
  }
 }
 box(group,ivory,cx,37.8,-40.4,hallW-.8,.36,7.8);
 box(group,velvet,cx,38.4,-44.4,hallW-15.2,.96,.28);
 box(group,gilding,cx,39.0,-44.48,hallW-14.8,.20,.36);

 // Monumental Gallery Support Columns behind the stalls & promenades
 for(const [side,colX] of [[-1,-31.8],[1,31.8]] as const)for(const z of [-106,-90,-74,-58,-44]){
  cylinder(group,ivory,colX,18.9,z,.42,37.8);
  for(const gy of [7.8,15.8,23.8,31.8,37.7])box(group,gilding,colX,gy,z,1.04,.34,1.04);
  obstacle('Opera gallery support',colX,z,.55);
 }

 // 6. Instanced Seating & 1,275 Calavera Audience Members
 const poses=(x:number,y:number,z:number,sx:number,sy:number,sz:number)=>({x,y,z,sx,sy,sz});
 function batch(name:string,geo:T.BufferGeometry,material:T.Material,part:ReturnType<typeof poses>,subset=seats){
  const b=new T.InstancedMesh(geo,material,subset.length);b.name=name;group.add(b);const pose=new T.Object3D();
  subset.forEach((s,i)=>{pose.position.set(s.x,s.y,s.z);pose.rotation.set(0,s.yaw,0);pose.scale.set(1,1,1);pose.updateMatrix();
   const local=new T.Matrix4().makeScale(part.sx,part.sy,part.sz);local.setPosition(part.x,part.y,part.z);b.setMatrixAt(i,new T.Matrix4().multiplyMatrices(pose.matrix,local));});
  b.computeBoundingSphere();b.castShadow=false;b.receiveShadow=false;return b;
 }
 batch('Opera velvet seat cushions',cube,velvet,poses(0,.43,0,.78,.15,.68));
 batch('Opera velvet seat backs',cube,velvet,poses(0,.85,.28,.78,.76,.12));
 for(const side of [-1,1]){
  batch('Opera gilded armrests',cube,gilding,poses(side*.43,.64,0,.07,.10,.66));
  batch('Opera chair feet',cube,p.wood,poses(side*.30,.22,.12,.09,.44,.42));
 }
 const guests=seats.filter(s=>!s.reserved),costumes=[p.teal,p.rose,p.ochre,p.purple];
 for(let color=0;color<costumes.length;color++)batch('Opera seated audience costumes '+color,tube,costumes[color],poses(0,.85,-.015,.205,.56,.16),guests.filter((_,i)=>i%costumes.length===color));
 batch('Opera seated audience skulls',round,p.cream,poses(0,1.28,-.025,.15,.18,.14),guests);
 batch('Opera seated audience jaws',cube,p.cream,poses(0,1.14,-.055,.21,.11,.18),guests);
 for(const side of [-1,1]){
  batch('Opera audience eyes',cube,p.dark,poses(side*.055,1.30,-.155,.068,.082,.024),guests);
  batch('Opera audience sleeves',cube,p.dark,poses(side*.235,.81,-.015,.134,.36,.134),guests);
  batch('Opera audience hands',round,p.cream,poses(side*.23,.66,-.19,.052,.046,.06),guests);
  batch('Opera audience seated thighs',cube,p.dark,poses(side*.12,.54,-.15,.16,.15,.41),guests);
  batch('Opera audience shins',cube,p.dark,poses(side*.12,.30,-.32,.13,.42,.13),guests);
  batch('Opera audience shoes',cube,p.dark,poses(side*.12,.10,-.39,.17,.13,.29),guests);
 }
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
 // Grand crimson & gold scalloped pelmet
 box(group,velvet,0,stageY+29.5,-102.8,50.0,3.2,.7).name='Opera raised crimson stage valance';
 for(let x=-23.0;x<=23.0;x+=2.0){
  mesh(group,round,crimsonSilk,x,stageY+27.6,-102.6,.90,.55,.35);
  mesh(group,round,gilding,x,stageY+27.0,-102.4,.22,.20,.20);
 }
 // Towering 32 m Cathedral Pipe Organ & 12 m Sunburst Apse (z = -136)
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
 // Warm glowing stage footlights along the 48 m proscenium apron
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
 group.userData.groundWallSolids=operaWallSolids;
 return {group,spaces,solids,seats,reservedSeat,floorBounds:{x0:-39.6,x1:39.6,z0:-141.6,z1:11.2},
  dispose(){ownedGeometry.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());}};
}
