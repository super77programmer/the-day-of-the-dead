import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,batchRigid,cylinder,line,mesh} from './objects';
import {archFrameGeo,archWallGeo} from './architecture';
import {operaWallSolids} from './opera-layout.mjs';

export type TheatreSolid={x0:number;x1:number;z0:number;z1:number;bottom:number;top:number;name:string};
type Seat={x:number;y:number;z:number;yaw:number;reserved?:boolean};

/** Monumental Enclosed Grand Opera House (24.2 m × 34.0 m × 16.0 m walls + 19.4 m celestial dome):
 * three gilded horseshoe balcony tiers, clerestory colonnade, colossal pipe organ & sunburst apse,
 * 3-tier crystal chandelier, and 267 velvet stalls & gallery seats around a clear central aisle.
 * Coordinates are local to the plaza at [58,82,-126]. */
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
 const domeSky=ownMat(new T.MeshStandardMaterial({color:'#221c3e',roughness:.68,emissive:'#1a1433',emissiveIntensity:.65}));
 const warmGlow=ownMat(new T.MeshBasicMaterial({color:'#ffd894',toneMapped:false}));
 const gilding=p.gold;

 // Monumental 24.2 m × 34.0 m × 16.0 m hall (cx = -1.9, cz = -5.5, x: -14..10.2, z: -22.5..11.5)
 const xMin=-14,xMax=10.2,zMin=-22.5,zMax=11.5;
 const hallW=xMax-xMin,hallD=zMax-zMin,cx=(xMin+xMax)/2,cz=(zMin+zMax)/2;
 const wallH=16.0;
 const cube=ownGeo(new T.BoxGeometry(1,1,1)),round=ownGeo(new T.SphereGeometry(1,6,4)),tube=ownGeo(new T.CylinderGeometry(1,1,1,6));
 const archRibGeo=ownGeo(new T.TorusGeometry(1.55,.09,4,8,Math.PI));
 const logeFrameGeo=ownGeo(archFrameGeo(3.0,2.4,.14,.10));

 const solid=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material)=>{
  const object=box(group,material,x,y,z,w,h,d);object.name=name;
  solids.push({name,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,bottom:y-h/2,top:y+h/2});return object;
 };
 const obstacle=(name:string,x:number,z:number,radius:number)=>{const g=new T.Group();g.name=name;g.position.set(x,0,z);group.add(g);spaces.push({g,radius});return g;};

 // 1. Exterior shell, clear west side exit, and monumental arched entrance
 const floor=box(group,p.wood,cx,-.015,cz,hallW,.16,hallD);floor.name='Opera house supported rectangular floor';
 for(const [lo,hi] of [[zMin,5.4],[7.8,zMax]])solid('Opera west exterior wall',xMin,wallH/2,(lo+hi)/2,.32,wallH,hi-lo,ivory);
 const sideDoor=mesh(group,archWallGeo(2.4,wallH,2.4,3.3,.32),ivory,xMin-.16,0,6.6);sideDoor.rotation.y=Math.PI/2;sideDoor.name='Opera side exit arched crown';
 solids.push({name:'Opera side exit crown',x0:xMin-.16,x1:xMin+.16,z0:5.4,z1:7.8,bottom:3.3,top:wallH});
 const sideFrame=mesh(group,archFrameGeo(2.4,3.3,.16,.12),gilding,xMin-.18,0,6.6);sideFrame.rotation.y=-Math.PI/2;
 solid('Opera east exterior wall',xMax,wallH/2,cz,.32,wallH,hallD,ivory);
 solid('Opera stage back wall',cx,wallH/2,zMin,hallW,wallH,.32,ivory);

 // Asymmetric south entrance wall keeping the grand doorway centered on x = 0 (proscenium/promenade axis)
 const entrance=mesh(group,archWallGeo(8.0,wallH,4.4,3.5,.32),ivory,0,0,11.18);entrance.name='Opera arched entrance wall';
 box(group,ivory,-9.0,wallH/2,11.34,10.0,wallH,.32).name='Opera entrance west wing';
 box(group,ivory,7.1,wallH/2,11.34,6.2,wallH,.32).name='Opera entrance east wing';
 solids.push({name:'Opera entrance side wall',x0:-14,x1:-2.2,z0:11.18,z1:11.5,bottom:0,top:wallH});
 solids.push({name:'Opera entrance side wall',x0:2.2,x1:10.2,z0:11.18,z1:11.5,bottom:0,top:wallH});
 solids.push({name:'Opera entrance crown',x0:-2.2,x1:2.2,z0:11.18,z1:11.5,bottom:3.5,top:wallH});
 const threshold=box(group,p.stone,0,.075,11.05,4.4,.05,1);threshold.name='Opera entrance flush threshold';
 mesh(group,archFrameGeo(4.4,3.5,.24,.14),gilding,0,0,11.51);
 box(group,carpet,0,.079,3.6,2.35,.018,14.7).name='Opera central carpet aisle';
 for(const x of [-1.9,-.95,0,.95,1.9])ball(group,gilding,x,4.05,11.55,.12,.12,.07);
 // Grand foyer inner colonnade flanking the entrance
 for(const fx of [-2.45,2.45]){
  cylinder(group,ivory,fx,wallH/2,10.55,.24,wallH);
  box(group,gilding,fx,wallH-.35,10.55,.68,.36,.68);
  box(group,gilding,fx,.30,10.55,.66,.60,.66);
 }

 // 2. Soaring Coffered Ceiling (18.1 m) + Elevated Celestial Dome Drum & Oculus (rising to 22.8 m)
 const ceiling=box(group,ivory,cx,wallH+.14,cz,hallW+.4,.28,hallD+.4);ceiling.name='Opera enclosed coffered ceiling';
 const domeX=-1.4,domeZ=1.6,domeR=8.6;
 const domeRing=mesh(group,ownGeo(new T.TorusGeometry(domeR,.26,6,28)),gilding,domeX,wallH-.20,domeZ);domeRing.rotation.x=Math.PI/2;domeRing.name='Opera dome gilded ring';
 const domeDrum=mesh(group,ownGeo(new T.CylinderGeometry(domeR,domeR+.22,1.6,22,1,true)),ivory,domeX,wallH+.70,domeZ);domeDrum.name='Opera dome clerestory drum';
 const domeCap=mesh(group,ownGeo(new T.SphereGeometry(domeR,22,10,0,Math.PI*2,0,Math.PI/2)),domeSky,domeX,wallH+1.35,domeZ);domeCap.scale.y=.24;domeCap.name='Opera painted celestial dome';
 for(let i=0;i<12;i++){
  const a=i/12*Math.PI*2;
  const rib=box(group,gilding,domeX+Math.cos(a)*(domeR*.49),wallH+1.55,domeZ+Math.sin(a)*(domeR*.49),.14,.15,domeR*.95);
  rib.rotation.y=-a;
  if(i%2===0)mesh(group,round,warmGlow,domeX+Math.cos(a)*(domeR-.25),wallH+.55,domeZ+Math.sin(a)*(domeR-.25),.13,.18,.13);
 }
 ball(group,gilding,domeX,wallH+3.35,domeZ,1.35,.24,1.35);
 mesh(group,round,warmGlow,domeX,wallH+3.12,domeZ,.70,.18,.70);
 for(const z of [-19,-14,-9,-4,2,8]){
  const rib=mesh(group,ownGeo(new T.TorusGeometry(hallW/2-.4,.12,4,24,Math.PI)),gilding,cx,wallH-3.2,z);rib.scale.y=.26;rib.name='Opera ceiling barrel-vault rib';
 }
 for(const x of [-10,-6,-2,2,6])box(group,gilding,x,wallH-.04,cz,.12,.14,hallD-.6);
 for(const z of [-19,-15,-11,-7,-3,1,5,9])box(group,gilding,cx,wallH-.04,z,hallW-.6,.14,.12);

 // 3. Three-Tier Monumental Gilded Opera Box Loges along West (x=-14) & East (x=+10.2) Walls
 const wallBayCenters=[-18.2,-14.3,-10.4,-6.5,-2.6,1.3,5.2,9.1];
 for(const side of [-1,1]){
  const wallX=side<0?xMin:xMax;
  const panels=side<0?[[zMin+.3,5.4],[7.8,zMax-.3]]:[[zMin+.3,zMax-.3]];
  for(const [lo,hi] of panels){box(group,velvet,wallX-side*.20,1.6,(lo+hi)/2,.06,2.8,hi-lo);box(group,gilding,wallX-side*.25,3.05,(lo+hi)/2,.08,.14,hi-lo);}
  for(const z of [-20.1,-16.25,-12.35,-8.45,-4.55,-.65,3.25,7.15,10.8]){
   if(side<0&&z>5.2&&z<8.0)continue;
   box(group,ivory,wallX-side*.42,wallH/2,z,.38,wallH-.4,.46);
   for(const gy of [3.85,7.45,11.05,14.2])box(group,gilding,wallX-side*.48,gy,z,.52,.24,.58);
   for(const sy of [2.6,5.6,9.2,12.4]){
    box(group,gilding,wallX-side*.64,sy,z,.12,.16,.12);
    mesh(group,round,warmGlow,wallX-side*.76,sy+.16,z,.10,.15,.10);
   }
  }
  for(const bz of wallBayCenters){
   if(side<0&&bz>4.2&&bz<8.4)continue;
   for(const [tierIdx,by] of [3.95,7.55,11.15].entries()){
    box(group,velvet,wallX-side*.22,by+1.2,bz,.09,2.35,2.95);
    const frame=mesh(group,logeFrameGeo,gilding,wallX-side*.40,by,bz);frame.rotation.y=side<0?Math.PI/2:-Math.PI/2;
    if(tierIdx<2){
     box(group,crimsonSilk,wallX-side*.56,by+1.2,bz-1.22,.18,2.25,.32);
     box(group,crimsonSilk,wallX-side*.56,by+1.2,bz+1.22,.18,2.25,.32);
    }
   }
  }
 }

 // 4. Grand Parterre Stalls (165 seats) + 3 Sweeping Horseshoe Balcony Tiers (102 seats) = 267 Seats!
 const seats:Seat[]=[];
 // 9 west columns (x = -1.8..-10.12) + 6 east columns (x = 1.8..7.00) × 11 rows = 165 ground seats
 for(let row=0;row<11;row++)for(const [side,cols] of [[-1,9],[1,6]] as const)for(let column=0;column<cols;column++){
  const x=side*(1.8+column*1.04),z=-2.04+row*1.08,reserved=side===-1&&row===8&&column===0;
  seats.push({x,y:.08,z,yaw:0,reserved});
  if(!reserved)obstacle(`Theatre stalls chair ${side}:${row}:${column}`,x,z,.58);
 }
 const reservedSeat={position:[-1.8,.08,6.6] as [number,number,number],look:[0,2.4,-7.3] as [number,number,number]};

 const balconyLevels=[4.0,7.6,11.2];
 for(const [tier,y] of balconyLevels.entries()){
  // West wide balcony (x: -13.9 .. -11.3, 2.6 m deep) & East balcony (x: 7.7 .. 10.1, 2.4 m deep) running z = -17.5 .. +9.8
  for(const [side,bx,bw,railX,seatX] of [[-1,-12.6,2.6,-11.30,-12.55],[1,8.9,2.4,7.70,8.85]] as const){
   const deck=box(group,p.wood,bx,y-.11,-3.85,bw,.22,27.3);deck.name=`Opera ${tier+1} side gallery floor`;
   box(group,ivory,railX,y+.22,-3.85,.22,.48,27.3);
   box(group,velvet,railX-side*.05,y+.58,-3.85,.20,.36,27.3);
   box(group,gilding,railX-side*.08,y+.86,-3.85,.26,.14,27.3);
   box(group,gilding,railX-side*.08,y+.02,-3.85,.26,.12,27.3);
   for(let z=-16.8;z<=9.2;z+=1.3){
    mesh(group,tube,gilding,railX-side*.10,y+.42,z,.045,.78,.045);
    if(Math.abs(Math.round(z*10))%26===0)mesh(group,round,warmGlow,railX-side*.16,y+.98,z,.08,.12,.08);
   }
   for(let row=0;row<10;row++){
    const z=-13.8+row*2.42;
    seats.push({x:seatX,y,z,yaw:Math.atan2(seatX,8.0+z)});
   }
  }
  // Grand Rear Gallery spanning full 24 m width (z = 8.4..11.2)
  box(group,p.wood,cx,y-.11,9.75,hallW-.4,.22,2.8).name=`Opera ${tier+1} rear gallery floor`;
  box(group,ivory,cx,y+.22,8.36,hallW-4.8,.48,.22);
  box(group,velvet,cx,y+.58,8.31,hallW-4.8,.36,.20);
  box(group,gilding,cx,y+.86,8.27,hallW-4.6,.14,.26);
  for(let col=0;col<8;col++)seats.push({x:-1.8-col*1.12,y,z:9.7,yaw:0});
  for(let col=0;col<6;col++)seats.push({x:1.8+col*1.12,y,z:9.7,yaw:0});
 }
 // Gallery access: the three tiers ring the hall on the west, east and rear walls, and the stalls run
 // from |x|=1.8 out to 10.1 m, so every metre of ground floor not given to seats is already decked over
 // at y≈3.9. There is no footprint left inside this room for a flight that climbs 11.2 m without
 // crossing the central aisle or passing through the gallery it serves - the d40 hall was 6.6 m narrower
 // with set-back galleries, and its 14-step flight intersected the side deck, the rear deck or the
 // reserved-seat sightline at every x tried. The tiers are therefore reached from the entrance foyer and
 // the west side exit, as this house is actually arranged, rather than by a stair drawn through seating.
 box(group,ivory,cx,14.15,9.9,hallW-.4,.24,2.4);
 box(group,velvet,cx,14.55,8.72,hallW-4.4,.68,.18);
 box(group,gilding,cx,14.95,8.68,hallW-4.2,.14,.24);

 // Gallery support columns behind stalls, keeping aisles wide & clear
 for(const [side,colX] of [[-1,-13.2],[1,9.4]] as const)for(const z of [-16.0,-9.8,-3.6,2.6,8.6]){
  cylinder(group,ivory,colX,7.1,z,.17,14.2);
  for(const gy of [3.85,7.45,11.05,14.1])box(group,gilding,colX,gy,z,.40,.18,.40);
  obstacle('Opera gallery support',colX,z,.22);
 }

 // 5. Instanced seating & 266 calavera audience members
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

 // 6. Colossal Gilded Proscenium Arch (18.4 m wide × 12.6 m tall), Sweeping Curtains & Pipe Organ Apse
 const stageCx=-.5;
 const stageFrame=mesh(group,archFrameGeo(18.4,12.6,.42,.36),gilding,stageCx,.80,-4.2);stageFrame.name='Opera gilded proscenium arch';
 const innerFrame=mesh(group,archFrameGeo(17.4,12.0,.22,.26),ivory,stageCx,.80,-4.36);innerFrame.name='Opera inner proscenium frame';
 for(const [side,colX,curtX] of [[-1,-9.7,-8.35],[1,8.7,7.35]] as const){
  cylinder(group,gilding,colX,6.8,-4.15,.28,12.2);
  box(group,gilding,colX,13.0,-4.15,.78,.44,.78);
  // The velvet side wings that used to hang here - eight gathered folds and five silk pleats per side at
  // z=-4.55 - are deliberately gone. The grand drape below occupies that same proscenium line, and where
  // both existed the fixed wings sat inside the gathering drape, so a parted curtain read as a ragged
  // sawtooth of overlapping velvet. The gilded tie-backs stay: they are what the drape gathers against.
  box(group,gilding,curtX-side*.35,3.8,-4.38,1.35,.15,.52);
  box(group,gilding,curtX-side*.10,1.10,-4.45,1.65,.12,.24);
 }
 // Grand crimson & gold scalloped stage pelmet
 box(group,velvet,stageCx,12.7,-4.42,17.8,1.35,.32).name='Opera raised crimson stage valance';
 for(let x=-8.5;x<=7.5;x+=.80){
  mesh(group,round,crimsonSilk,x,11.9,-4.34,.34,.20,.16);
  mesh(group,round,gilding,x,11.7,-4.28,.08,.07,.07);
 }
 // Deep vaulted apse curtain backdrop + Monumental Gilded Pipe Organ Sanctuary (z = -20.8)
 box(group,velvet,stageCx,7.2,-21.4,19.4,13.0,.22).name='Opera closed crimson stage backdrop';
 for(const [ox,ow,oh] of [[-5.6,2.2,8.5],[-3.0,1.8,9.8],[0,2.4,11.2],[3.0,1.8,9.8],[5.6,2.2,8.5]]){
  box(group,ebony,stageCx+ox,1.2+oh/2,-20.6,ow,oh,.7);
  box(group,gilding,stageCx+ox,1.2+oh+.15,-20.55,ow+.16,.24,.78);
  for(let pIdx=-2;pIdx<=2;pIdx++){
   const pH=oh*(.76-.07*Math.abs(pIdx));
   cylinder(group,gilding,stageCx+ox+pIdx*(ow*.19),1.4+pH/2,-20.15,.085,pH);
  }
 }
 const crest=mesh(group,ownGeo(new T.TorusGeometry(2.15,.16,6,28)),gilding,stageCx,10.4,-20.2);crest.name='Opera stage sun medallion';
 ball(group,gilding,stageCx,10.4,-20.22,.85,.85,.14);
 mesh(group,round,warmGlow,stageCx,10.4,-20.14,.48,.48,.08);
 for(let i=0;i<20;i++){const a=i/20*Math.PI*2;const ray=box(group,gilding,stageCx+Math.cos(a)*2.75,10.4+Math.sin(a)*2.75,-20.18,.15,.90,.10);ray.rotation.z=a-Math.PI/2;}
 // Warm glowing stage footlights along the widened proscenium apron
 for(let x=-8.2;x<=7.2;x+=1.1){
  box(group,gilding,x,.83,-4.45,.22,.06,.16);
  mesh(group,round,warmGlow,x,.88,-4.45,.07,.05,.07);
 }

 // Grand drape: two velvet halves that gather toward the wings on the performance timeline. The 49f
 // drape is re-hung inside the monumental proscenium and centred on x=0, the hall's aisle and
 // proscenium axis, so its halves meet over the centre of the stage.
 // The drape is deliberately NOT a collider: it hangs across the proscenium, and adding it to `solids`
 // would wall the stage off from the performers and the visitor's carried camera.
 // Half-width: the inner proscenium frame is 17.4 m wide, so two 8.66 m halves shut to 17.32 m and
 // leave no gap at the jambs; gathered they scale to .16 and fold back beside the arch.
 const CURTAIN_Z=-4.42,CURTAIN_HALF=8.66,CURTAIN_GATHER=.84,CURTAIN_TRAVEL=.55;
 // Height and centre are main's proscenium: the opening runs y .8..13.4, so the drape hangs from the
 // valance line down past the stage floor and covers the whole arch when shut.
 const CURTAIN_PLEATS=9,CURTAIN_Y=6.9,CURTAIN_H=12.6;
 const curtainHalves:T.Group[]=[];
 for(const side of [-1,1]){
  // The half's origin is its OUTER edge, so compressing local x gathers the velvet toward the wing.
  const half=new T.Group();
  half.name=side<0?'Opera crimson grand drape · west half':'Opera crimson grand drape · east half';
  half.position.set(side*CURTAIN_HALF,0,CURTAIN_Z);group.add(half);
  const pleat=CURTAIN_HALF/CURTAIN_PLEATS;
  box(half,velvet,-side*CURTAIN_HALF/2,CURTAIN_Y,-.20,CURTAIN_HALF,CURTAIN_H,.06).name='Opera grand drape backing';
  for(let i=0;i<CURTAIN_PLEATS;i++)box(half,velvet,-side*pleat*(i+.5),CURTAIN_Y,i%2?.09:-.09,pleat,CURTAIN_H,.16);
  // A gilt meeting stile, so the two halves read as a pair that closes rather than two separate panels.
  box(half,gilding,-side*(CURTAIN_HALF-.045),CURTAIN_Y,.16,.09,CURTAIN_H,.06).name='Opera grand drape gilt edge';
  // Merge each half to one velvet mesh plus its gilt edge. These groups are excluded from the world's
  // plaza-wide static merge (see skipStatic in world-of-the-dead.ts) so they stay animatable, and
  // without this they would cost a draw call per pleat instead of two per half.
  batchRigid(half);
  curtainHalves.push(half);
 }
 /** Part the drape by `amount`: 0 closed across the arch, 1 gathered at the wings. */
 const openCurtain=(amount:number)=>{
  const a=Math.min(1,Math.max(0,Number.isFinite(amount)?amount:0));
  const gather=1-a*CURTAIN_GATHER;
  for(const [index,half] of curtainHalves.entries()){
   const side=index===0?-1:1;
   half.position.x=side*(CURTAIN_HALF+a*CURTAIN_TRAVEL);
   half.scale.x=gather;
  }
  return a;
 };
 openCurtain(0);

 // Día de Muertos dressing, from the d40 hall: marigold garlands swagged along the gallery fronts,
 // papel picado high across the hall (above every sightline to the stage), and a painted-tile band on
 // the stage apron. Each is one instanced batch, so the dressing adds three draw objects, not hundreds.
 const foldPose=new T.Object3D(),garland:[number,number,number][]=[];
 for(const y of balconyLevels){
  for(const [railX,z0,z1] of [[-11.5,-17.4,9.7],[7.9,-17.4,9.7]] as const)for(let k=0;k<=60;k++){const u=k/60;garland.push([railX,y+.32-Math.abs(Math.sin(u*Math.PI*5))*.22,z0+(z1-z0)*u]);}
  for(let k=0;k<=56;k++){const u=k/56;garland.push([-13.0+u*22.0,y+.32-Math.abs(Math.sin(u*Math.PI*5))*.22,8.3]);}
 }
 for(let k=0;k<=60;k++){const u=k/60;garland.push([-8.6+u*16.2,12.35-Math.abs(Math.sin(u*Math.PI*6))*.2,-4.2]);}
 const tint=new T.Color(),bloomColors=['#ff8a1f','#ffc23a','#ff8a1f','#ff5f9a'];
 const blooms=new T.InstancedMesh(ownGeo(new T.TetrahedronGeometry(1.25,0)),ownMat(new T.MeshStandardMaterial({color:'#ffffff',roughness:.9})),garland.length);blooms.name='Opera marigold garlands';group.add(blooms);
 garland.forEach(([x,y,z],k)=>{foldPose.position.set(x,y,z);foldPose.rotation.set(k*.7,k*1.3,0);foldPose.scale.setScalar(.085+(k%3)*.012);foldPose.updateMatrix();blooms.setMatrixAt(k,foldPose.matrix);blooms.setColorAt(k,tint.set(bloomColors[k%bloomColors.length]));});
 blooms.computeBoundingSphere();
 // Cut-paper flags are plain coloured shapes with a scalloped hem, so the hall needs no canvas texture.
 const flagShape=new T.Shape();flagShape.moveTo(-.31,.39);flagShape.lineTo(.31,.39);flagShape.lineTo(.31,-.3);for(let k=0;k<4;k++){flagShape.lineTo(.31-(k+.5)*.155,-.39);flagShape.lineTo(.31-(k+1)*.155,-.3);}flagShape.lineTo(-.31,.39);
 const paper=ownMat(new T.MeshBasicMaterial({color:'#ffffff',side:T.DoubleSide,toneMapped:false}));
 const flagGeo=ownGeo(new T.ShapeGeometry(flagShape)),flagColors=['#ff5fa8','#ffab35','#3fe0d2','#b06cff','#ffe066'],strings=[-1.6,2.4,6.4];
 const flags=new T.InstancedMesh(flagGeo,paper,strings.length*21);flags.name='Opera papel picado';group.add(flags);
 let flagIndex=0;
 for(const z of strings){
  const points=Array.from({length:23},(_,k)=>new T.Vector3(-10.4+k/22*19.8,12.9-Math.sin(k/22*Math.PI)*.42,z));for(let k=0;k<22;k+=2){const a=points[k],b=points[Math.min(22,k+2)],cord=box(group,p.dark,(a.x+b.x)/2,(a.y+b.y)/2,z,a.distanceTo(b),.02,.02);cord.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);}
  for(let k=1;k<22;k++){foldPose.position.set(points[k].x,points[k].y-.4,z);foldPose.rotation.set(0,0,0);foldPose.scale.set(1,1,1);foldPose.updateMatrix();flags.setMatrixAt(flagIndex,foldPose.matrix);flags.setColorAt(flagIndex,tint.set(flagColors[(k+Math.round(z))%flagColors.length]));flagIndex++;}
 }
 flags.computeBoundingSphere();
 const apron=box(group,p.teal,0,.45,-4.30,17.4,.5,.05);apron.name='Opera stage apron tile band';
 for(let k=0;k<34;k++){const x=-8.6+k*.52;box(group,k%2?p.cream:gilding,x,.45,-4.27,.2,.2,.02).rotation.z=Math.PI/4;}
 for(const y of [.2,.7])box(group,gilding,0,y,-4.28,17.4,.04,.04);

 // 7. Supported stage lighting bar & 5 downward lamps
 const rig=new T.Group();rig.name='Theatre supported stage lighting';group.add(rig);
 for(const x of [-9.2,8.2]){
  cylinder(rig,p.iron,x,4.6,-7.1,.08,9.2);
  box(rig,p.stone,x,.13,-7.1,.52,.26,.52);obstacle('Theatre lighting support',x,-7.1,.35);
 }
 box(rig,p.iron,-.5,9.2,-7.1,17.6,.18,.22);
 for(const x of [-6.0,-3.0,0,3.0,6.0]){
  const lamp=new T.Group();lamp.name='Theatre downward stage lamp';lamp.position.set(x,8.98,-7.1);rig.add(lamp);
  box(lamp,p.iron,0,.12,0,.08,.20,.08);cylinder(lamp,p.dark,0,-.05,0,.26,.28);cylinder(lamp,p.window,0,-.20,0,.20,.025);
 }

 // 8. Colossal 3-Tier Crystal & Gold Chandelier suspended beneath the celestial dome (min.y > 11.4!)
 const chandelier=new T.Group();chandelier.name='Opera suspended chandelier';chandelier.position.set(domeX,14.4,domeZ);group.add(chandelier);
 mesh(chandelier,tube,gilding,0,2.2,0,.055,4.4,.055);
 mesh(chandelier,tube,gilding,0,.18,0,.46,.56,.46);
 mesh(chandelier,tube,warmGlow,0,-.22,0,.38,.44,.38);
 const crystalGeo=ownGeo(new T.OctahedronGeometry(.13,0));
 for(const [tierY,rad,count] of [[.12,2.65,10],[-.92,1.80,8],[-1.85,.98,6]] as const){
  const ring=mesh(chandelier,ownGeo(new T.TorusGeometry(rad,.07,4,16)),gilding,0,tierY,0);ring.rotation.x=Math.PI/2;
  for(let i=0;i<count;i++){
   const a=i/count*Math.PI*2,x=Math.cos(a)*rad,z=Math.sin(a)*rad;
   if(tierY>.0)line(chandelier,gilding,[new T.Vector3(0,.36,0),new T.Vector3(x*.55,tierY+.32,z*.55),new T.Vector3(x,tierY,z)],.035);
   mesh(chandelier,tube,warmGlow,x,tierY+.18,z,.07,.24,.07);
   mesh(chandelier,round,p.flame,x,tierY+.34,z,.052,.085,.052);
   const crystal=mesh(chandelier,crystalGeo,p.cream,x,tierY-.32,z);crystal.scale.y=1.7;
  }
 }
 const dropCrystal=mesh(chandelier,ownGeo(new T.OctahedronGeometry(.28,0)),p.cream,0,-2.65,0);dropCrystal.scale.y=1.8;

 // 9. Concert Grand Piano & Stage Guitar Stands
 const piano=new T.Group();piano.name='Opera concert grand piano';piano.position.set(5.05,.82,-8.0);group.add(piano);
 const outline=new T.Shape();outline.moveTo(-.94,1.0);outline.lineTo(.94,1.0);outline.lineTo(.94,-.10);outline.bezierCurveTo(.94,-1.35,-.15,-1.75,-.78,-.85);outline.lineTo(-.94,1.0);
 const body=mesh(piano,ownGeo(new T.ExtrudeGeometry(outline,{depth:.22,bevelEnabled:false,curveSegments:12})),ebony,0,.78,0);body.rotation.x=Math.PI/2;
 const lid=new T.Group();lid.name='Opera grand piano raised lid';lid.position.set(-.94,1.02,0);lid.rotation.z=.42;piano.add(lid);
 const lidMesh=mesh(lid,ownGeo(new T.ShapeGeometry(outline,12)),ebony,.94,0,0);lidMesh.rotation.x=Math.PI/2;
 line(piano,gilding,[new T.Vector3(.68,.99,.65),new T.Vector3(.65,1.65,.65)],.018);
 box(piano,ebony,0,.86,1.02,1.98,.18,.33);
 for(let i=0;i<28;i++){
  box(piano,p.cream,-.88+i*.065,.965,1.06,.060,.045,.31);
  if(![2,6].includes(i%7))box(piano,ebony,-.846+i*.065,1.005,.985,.035,.035,.18);
 }
 for(const [x,z] of [[-.76,.75],[.76,.75],[.18,-.94]]){cylinder(piano,ebony,x,.39,z,.07,.78);ball(piano,gilding,x,.06,z,.09,.055,.09);}
 for(const x of [-.13,0,.13])box(piano,gilding,x,.12,.9,.055,.06,.28);
 box(group,ebony,5.05,1.31,-6.35,1.1,.14,.48).name='Opera piano bench';
 for(const x of [4.65,5.45])for(const z of [-6.5,-6.2])box(group,ebony,x,1.03,z,.07,.42,.07);

 const guitars=new T.Group();guitars.name='Opera stage guitar stands';guitars.position.set(-5.25,.82,-8.25);group.add(guitars);
 for(const x of [-.48,.48]){
  const instrument=new T.Group();instrument.position.x=x;instrument.rotation.z=x<0?-.09:.09;guitars.add(instrument);
  ball(instrument,p.woodLight,0,.50,0,.24,.31,.075);ball(instrument,p.woodLight,0,.80,0,.18,.21,.065);
  ball(instrument,p.dark,0,.70,.067,.07,.07,.012);box(instrument,p.wood,0,1.23,0,.09,.74,.055);box(instrument,p.wood,0,1.65,0,.16,.20,.06);
  for(const sx of [-.025,0,.025])box(instrument,gilding,sx,1.05,.048,.004,1.08,.004);
  cylinder(instrument,p.iron,0,.24,-.10,.022,.48);box(instrument,p.iron,0,.035,-.10,.42,.035,.30);
 }
 group.userData.groundWallSolids=operaWallSolids;
 return {group,spaces,solids,seats,reservedSeat,floorBounds:{x0:-13.8,x1:10.0,z0:-22.3,z1:11.2},
  /** Part the grand drape; called from the world update with the performance timeline's curtain value. */
  openCurtain,
  /** The drape's two halves, so the world can keep them out of its plaza-wide static merge. */
  curtainHalves,
  /**
   * How much of the proscenium the gathered drape leaves clear, in local x, for sightline reasoning: it
   * is linear in the timeline's curtain value, 0 m closed and 2*(TRAVEL+HALF*GATHER) open.
   */
  curtainOpening:(amount:number)=>{
   const a=Math.min(1,Math.max(0,Number.isFinite(amount)?amount:0));
   return 2*a*(CURTAIN_TRAVEL+CURTAIN_HALF*CURTAIN_GATHER);
  },
  dispose(){ownedGeometry.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());}};
}
