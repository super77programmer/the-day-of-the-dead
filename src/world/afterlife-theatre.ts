import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,batchRigid,cylinder,line,mesh} from './objects';
import {archFrameGeo,archWallGeo} from './architecture';
import {operaWallSolids} from './opera-layout.mjs';

export type TheatreSolid={x0:number;x1:number;z0:number;z1:number;bottom:number;top:number;name:string};
type Seat={x:number;y:number;z:number;yaw:number;reserved?:boolean};

/**
 * The stair band behind the rear gallery seat row, and the two stair wells cut in it.
 *
 * The rear seat row stays at z=9.65 and the band behind it (z 9.95..11.05) becomes
 * the stair. The wells are the rectangles where the deck is removed so each flight
 * can come up through it: the west well takes the floor-to-gallery-1 flight, the east
 * one takes gallery-1-to-gallery-2. Their x extents come from a 2 m headroom rule
 * against the deck underside, so a tread never rises into the deck above it.
 */
export const GALLERY_STAIR={x0:-8.6,x1:-2.94,z0:9.95,z1:11.05,z:10.5,depth:1.1};
export const GALLERY_STAIR_WELL={x0:-6.72,x1:-2.94,z0:GALLERY_STAIR.z0,z1:GALLERY_STAIR.z1};
export const GALLERY_STAIR_UPPER={x0:-2.94,x1:1.38,z0:GALLERY_STAIR.z0,z1:GALLERY_STAIR.z1};
/**
 * The floor-level footprint of the gallery stair, in the theatre's local frame, for
 * the runtime's push-out volumes and the walkability helper. It is the drawn extent
 * of the first flight and its stringer, which leaves 0.84 m between it and the edge
 * of the procession's central aisle. The upper flight is deliberately absent: it
 * stands 3.5 m above this floor, and the runtime's push-out volumes carry no height.
 *
 * Duplicated in world coordinates in tests/helpers/afterlife-walkable.mjs, which
 * cannot import TypeScript; tests/afterlife-theatre.test.mjs pins the two together.
 */
export const galleryStairFootprint=[GALLERY_STAIR.x0-.15,GALLERY_STAIR.x1,GALLERY_STAIR.z0,GALLERY_STAIR.z1] as const;

/** Enclosed opera house: a central aisle joins the city entrance to the stalls,
 * two horseshoe galleries overlook the orchestra, and the stage remains open.
 * Coordinates are local to the plaza at [58,82,-126]. */
export function createAfterlifeTheatre(plaza:T.Group,p:Palette){
 const group=new T.Group();group.name='Teatro de los Recuerdos · indoor opera house';plaza.add(group);
 const spaces:{g:T.Group;radius:number}[]=[],solids:TheatreSolid[]=[];
 const ownedGeometry:T.BufferGeometry[]=[],ownedMaterials:T.Material[]=[];
 const ownGeo=<G extends T.BufferGeometry>(g:G)=>{ownedGeometry.push(g);return g;};
 const ownMat=<M extends T.Material>(m:M)=>{ownedMaterials.push(m);return m;};
 const velvet=ownMat(new T.MeshStandardMaterial({color:'#7c1836',roughness:.94}));
 const ebony=ownMat(new T.MeshStandardMaterial({color:'#211821',roughness:.24,metalness:.16}));
 const carpet=ownMat(new T.MeshStandardMaterial({color:'#521e35',roughness:1}));
 const gilding=p.gold;
 const cube=ownGeo(new T.BoxGeometry(1,1,1)),round=ownGeo(new T.SphereGeometry(1,6,4)),tube=ownGeo(new T.CylinderGeometry(1,1,1,6));
 const solid=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material)=>{
  const object=box(group,material,x,y,z,w,h,d);object.name=name;
  solids.push({name,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,bottom:y-h/2,top:y+h/2});return object;
 };
 const obstacle=(name:string,x:number,z:number,radius:number)=>{const g=new T.Group();g.name=name;g.position.set(x,0,z);group.add(g);spaces.push({g,radius});return g;};

 // Closed exterior shell and a real arched entrance at the end of the promenade.
 // The rectangular support is returned below so movement never treats the
 // auditorium corners as unsupported circular plaza paving.
 const floor=box(group,p.wood,0,-.015,0,20,.16,23);floor.name='Opera house supported rectangular floor';
 for(const [lo,hi] of [[-11.5,5.4],[7.8,11.5]])solid('Opera west exterior wall',-10,4.8,(lo+hi)/2,.32,9.6,hi-lo,p.cream);
 const sideDoor=mesh(group,archWallGeo(2.4,9.6,2.4,3.3,.32),p.cream,-10.16,0,6.6);sideDoor.rotation.y=Math.PI/2;sideDoor.name='Opera side exit arched crown';
 solids.push({name:'Opera side exit crown',x0:-10.16,x1:-9.84,z0:5.4,z1:7.8,bottom:3.3,top:9.6});
 const sideFrame=mesh(group,archFrameGeo(2.4,3.3,.16,.12),gilding,-10.18,0,6.6);sideFrame.rotation.y=-Math.PI/2;
 solid('Opera east exterior wall',10,4.8,0,.32,9.6,23,p.cream);
 solid('Opera stage back wall',0,4.8,-11.5,20,9.6,.32,p.cream);
 const entrance=mesh(group,archWallGeo(20,9.6,4.4,3.5,.32),p.cream,0,0,11.18);entrance.name='Opera arched entrance wall';
 for(const x of [-6.1,6.1])solids.push({name:'Opera entrance side wall',x0:x-3.9,x1:x+3.9,z0:11.18,z1:11.5,bottom:0,top:9.6});
 solids.push({name:'Opera entrance crown',x0:-2.2,x1:2.2,z0:11.18,z1:11.5,bottom:3.5,top:9.6});
 const threshold=box(group,p.stone,0,.075,11.05,4.4,.05,1);threshold.name='Opera entrance flush threshold';
 mesh(group,archFrameGeo(4.4,3.5,.21,.12),gilding,0,0,11.51);
 const ceiling=box(group,p.cream,0,9.72,0,20.3,.22,23.3);ceiling.name='Opera enclosed coffered ceiling';
 box(group,carpet,0,.079,3.6,2.35,.018,14.7).name='Opera central carpet aisle';
 // Door lintel ornament sits above the opening, not across the entry.
 for(const x of [-1.9,-.95,0,.95,1.9])ball(group,gilding,x,4.05,11.55,.12,.12,.07);
 for(const side of [-1,1]){
  const panels=side<0?[[-11.2,5.4],[7.8,11.2]]:[[-11.2,11.2]];
  for(const [lo,hi] of panels){box(group,velvet,side*9.8,1.6,(lo+hi)/2,.035,2.5,hi-lo);box(group,gilding,side*9.75,2.91,(lo+hi)/2,.055,.10,hi-lo);}
  for(const z of (side<0?[-9,-4,1,10]:[-9,-4,1,6,10])){
   box(group,p.stone,side*9.65,4.4,z,.28,8.8,.35);
   box(group,gilding,side*9.64,8.82,z,.48,.22,.55);
  }
 }
 for(const z of [-8,-2,4,10]){
  const rib=mesh(group,ownGeo(new T.TorusGeometry(9.7,.065,4,36,Math.PI)),gilding,0,6.1,z);rib.scale.y=.37;rib.name='Opera ceiling barrel-vault rib';
 }
 for(const x of [-6,-3,0,3,6])box(group,p.wood,x,9.52,0,.08,.12,22.8);
 for(const z of [-9,-6,-3,0,3,6,9])box(group,p.wood,0,9.52,z,19.7,.12,.08);

 // 120 stalls seats, plus 52 seats in two horseshoe galleries. The inner
 // bank starts at |x|=1.8, preserving a 2.4m clear central aisle.
 const seats:Seat[]=[];
 for(const side of [-1,1])for(let row=0;row<10;row++)for(let column=0;column<6;column++){
  const x=side*(1.8+column*1.04),z=-2.04+row*1.08,reserved=side===-1&&row===8&&column===0;
  seats.push({x,y:.08,z,yaw:0,reserved});
  if(!reserved)obstacle(`Theatre stalls chair ${side}:${row}:${column}`,x,z,.58);
 }
 const reservedSeat={position:[-1.8,.08,6.6] as [number,number,number],look:[0,2.4,-7.3] as [number,number,number]};
 const balconyLevels=[3.5,6.2];
 for(const [tier,y] of balconyLevels.entries()){
  for(const side of [-1,1]){
   const deck=box(group,p.wood,side*8.65,y-.11,1.3,2.35,.22,16.3);deck.name=`Opera ${tier+1} side gallery floor`;
   box(group,velvet,side*7.44,y+.38,1.3,.16,.76,16.3);
   box(group,gilding,side*7.41,y+.83,1.3,.20,.10,16.3);
   for(let z=-6.4;z<=9;z+=1.1)cylinder(group,gilding,side*7.39,y+.38,z,.035,.76);
   for(let row=0;row<7;row++){
    const z=-3.5+row*1.7,x=side*8.75;
    seats.push({x,y,z,yaw:Math.atan2(x,7.6+z)});
   }
  }
  // The rear deck is built in two bands. The front band carries the rear seat row exactly as before;
  // the rear band is the walkway behind it, and it is split around the stair well so the gallery stair
  // below can come up through it. Cutting only the rear band leaves every seat on solid deck.
  box(group,p.wood,0,y-.11,9.2,17.6,.22,1.5).name=`Opera ${tier+1} rear gallery floor`;
  const well=tier===0?GALLERY_STAIR_WELL:GALLERY_STAIR_UPPER;
  const rearBand=[-8.8,well.x0,well.x1,8.8];
  for(const [bandX0,bandX1] of [[rearBand[0],rearBand[1]],[rearBand[2],rearBand[3]]]){
   if(bandX1-bandX0<.2)continue;
   box(group,p.wood,(bandX0+bandX1)/2,y-.11,10.5,(bandX1-bandX0),.22,1.1)
    .name=`Opera ${tier+1} rear gallery walkway${bandX0<0&&bandX1<0?' west':' east'}`;
  }
  box(group,velvet,0,y+.38,8.39,14.9,.76,.16);
  box(group,gilding,0,y+.83,8.35,15,.10,.20);
  for(const side of [-1,1])for(let col=0;col<6;col++)seats.push({x:side*(1.8+col*1.04),y,z:9.65,yaw:0});
 }
 // ---------------------------------------------------------------------------
 // The gallery stair.
 //
 // Both horseshoe galleries are occupied, so they have to be reachable: 52 seated
 // guests with no way up to them is a painted flat, not a balcony. The house is
 // tight - the rear deck is only 2.6 m deep and the central aisle must stay clear
 // for the lantern procession all the way from the entrance doorway to the reserved
 // seat - so the stair lives in the left rear corner, entirely west of x=-2.94 at
 // floor level, and climbs in two straight flights that share one line:
 //
 //   flight 1  floor y=0       -> gallery 1 y=3.5, 20 treads, rise 175 mm, going 283 mm
 //   flight 2  gallery 1 y=3.5 -> gallery 2 y=6.2, 16 treads, rise 169 mm, going 271 mm
 //
 // Both flights sit in the 1.1 m walkway behind the rear seat row, so no seat moves
 // and the front walkway in front of that row still runs the full width, keeping the
 // two arms of each gallery connected past the stair well. Each flight comes up
 // through a well cut in the rear band of the deck above it, edged with the same
 // velvet fascia and gilded rail as the gallery fronts, and both are carried on a
 // stone stringer with a handrail on the open side.
 //
 // Collision: flight 1 is a ground-level obstruction, and galleryStairFootprint
 // publishes it for world-of-the-dead.ts's theatreSolids and for the walkability
 // helper. Flight 2 is 3.5 m up and must NOT be published - the runtime's push-out
 // volumes carry no height, so listing it would build an invisible wall across the
 // rear walkway at floor level.
 // ---------------------------------------------------------------------------
 const flights=[
  {name:'Opera gallery stair, floor to first gallery',xStart:GALLERY_STAIR.x0,xEnd:GALLERY_STAIR.x1,y0:0,y1:3.5,treads:20},
  {name:'Opera gallery stair, first gallery to second gallery',xStart:GALLERY_STAIR_UPPER.x0,xEnd:GALLERY_STAIR_UPPER.x1,y0:3.5,y1:6.2,treads:16},
 ];
 for(const flight of flights){
  const run=flight.xEnd-flight.xStart,total=flight.y1-flight.y0;
  const going=run/flight.treads,rise=total/flight.treads,length=Math.hypot(run,total),angle=Math.atan2(total,run);
  const flightGroup=new T.Group();flightGroup.name=flight.name;group.add(flightGroup);
  const treadAt=(i:number)=>flight.xStart+(i+.5)*going;
  for(let i=0;i<flight.treads;i++){
   const name=`${flight.name} tread ${i+1}`,top=flight.y0+(i+1)*rise;
   const object=box(flightGroup,p.stone,treadAt(i),top-rise/2,GALLERY_STAIR.z,going,rise,GALLERY_STAIR.depth);
   object.name=name;
   solids.push({name,x0:treadAt(i)-going/2,x1:treadAt(i)+going/2,
    z0:GALLERY_STAIR.z-GALLERY_STAIR.depth/2,z1:GALLERY_STAIR.z+GALLERY_STAIR.depth/2,bottom:top-rise,top});
  }
  // A stone stringer under the whole flight, so every tread has something drawn beneath it.
  const carriage=mesh(flightGroup,cube,p.stone,(flight.xStart+flight.xEnd)/2+Math.sin(angle)*.13,
   flight.y0+total/2-Math.cos(angle)*.13,GALLERY_STAIR.z,length,.26,GALLERY_STAIR.depth);
  carriage.rotation.z=angle;carriage.name=`${flight.name} stringer`;
  // Handrail on the open south side, carried on newels at both ends of the flight.
  const railZ=GALLERY_STAIR.z0+.09,railHeight=.92,surfaceAt=(x:number)=>flight.y0+total*(x-flight.xStart)/run;
  for(const nx of [flight.xStart+.06,flight.xEnd-.06])
   cylinder(flightGroup,gilding,nx,surfaceAt(nx)+railHeight/2,railZ,.045,railHeight).name=`${flight.name} newel`;
  const rail=mesh(flightGroup,cube,gilding,(flight.xStart+flight.xEnd)/2,flight.y0+total/2+railHeight,railZ,length,.07,.09);
  rail.rotation.z=angle;rail.name=`${flight.name} handrail`;
 }
 // Balustrades round the two stair wells, in the same idiom as the gallery fronts.
 for(const [wellIndex,well] of [[0,GALLERY_STAIR_WELL],[1,GALLERY_STAIR_UPPER]] as [number,{x0:number;x1:number}][]){
  const wellY=wellIndex===0?3.5:6.2,zc=(GALLERY_STAIR.z0+GALLERY_STAIR.z1)/2;
  const wellGroup=new T.Group();wellGroup.name=`Opera gallery ${wellIndex+1} stair well balustrade`;group.add(wellGroup);
  // South and west only. The well's east edge is where the flight arrives and, on the first gallery,
  // where the next flight starts - deck and tread are level there, so a railing would be guarding
  // nothing and would stand in the doorway of the upper flight. The north edge is the entrance wall.
  const edges:[number,number,number,number,string][]=[
   [(well.x0+well.x1)/2,well.x1-well.x0,GALLERY_STAIR.z0-.08,.16,'south'],
   [well.x0-.08,.16,zc,GALLERY_STAIR.depth+.16,'west'],
  ];
  for(const [cx,wx,cz,wz,side] of edges){
   box(wellGroup,velvet,cx,wellY+.38,cz,wx,.76,wz).name=`Opera gallery ${wellIndex+1} stair well ${side} fascia`;
   box(wellGroup,gilding,cx,wellY+.83,cz,wx,.10,wz).name=`Opera gallery ${wellIndex+1} stair well ${side} rail`;
  }
 }

 // Architecture supports stand behind the stalls and never narrow the aisle.
 for(const side of [-1,1])for(const z of [-5.8,1.3,8.4]){
  cylinder(group,p.cream,side*9.5,3.15,z,.13,6.3);
  obstacle('Opera gallery support',side*9.5,z,.22);
 }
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

 // A broad gilt proscenium and drawn-back velvet wings frame the whole company.
 const stageFrame=mesh(group,archFrameGeo(14,7.2,.25,.24),gilding,0,.80,-4.2);stageFrame.name='Opera gilded proscenium arch';
 for(const side of [-1,1]){
  for(let fold=0;fold<6;fold++)cylinder(group,velvet,side*(6.55+fold*.17),3.65,-4.55,.18,5.7);
  box(group,gilding,side*7.1,1.05,-4.45,1.4,.10,.22);
 }
 box(group,velvet,0,7.28,-4.45,13.5,.80,.24).name='Opera raised crimson stage valance';
 for(let x=-6.4;x<=6.4;x+=.35)ball(group,gilding,x,6.87,-4.27,.09,.055,.055);
 box(group,velvet,0,3.42,-10.5,13.3,5.2,.15).name='Opera closed crimson stage backdrop';
 const crest=mesh(group,ownGeo(new T.TorusGeometry(1.05,.09,5,24)),gilding,0,4.35,-10.37);crest.name='Opera stage sun medallion';
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const ray=box(group,gilding,Math.cos(a)*1.38,4.35+Math.sin(a)*1.38,-10.36,.12,.48,.08);ray.rotation.z=a-Math.PI/2;}

 // The grand drape. Until this the proscenium was permanently open: the wings were drawn back and the
 // only closed surface was the backdrop at z=-10.5, which is a rear wall deep on the stage, not a
 // curtain, so nothing could ever be revealed. Two velvet halves now hang inside the arch, from the
 // stage floor to the underside of the valance, and part sideways on the performance timeline.
 //
 // The pleats are flat boxes rather than the cylinders the side wings use, because opening compresses
 // each half in x. A cylinder squeezed to 16% of its width becomes a flat sliver; a box squeezed in x
 // stays a box, only narrower, so the pleats pack together toward the wing the way gathered velvet
 // does and the zigzag relief in z - which x-scaling does not touch at all - survives intact. A
 // continuous backing panel behind them keeps a closed drape opaque, so the stage never shows through
 // the seams between pleats.
 //
 // The drape is deliberately NOT a collider. It hangs across the proscenium, and adding it to `solids`
 // would wall the stage off from the movement rules the performers and the visitor's camera use.
 const CURTAIN_Z=-4.42,CURTAIN_HALF=6.95,CURTAIN_GATHER=.84,CURTAIN_TRAVEL=.55;
 const CURTAIN_PLEATS=7,CURTAIN_Y=3.85,CURTAIN_H=6.05;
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

 // Physical lamp housings sit on a supported bar above the stage.
 const rig=new T.Group();rig.name='Theatre supported stage lighting';group.add(rig);
 for(const x of [-6.9,6.9]){
  cylinder(rig,p.iron,x,3.1,-7.1,.07,6.2);
  box(rig,p.stone,x,.13,-7.1,.48,.26,.48);obstacle('Theatre lighting support',x,-7.1,.35);
 }
 box(rig,p.iron,0,6.2,-7.1,13.95,.16,.20);
 for(const x of [-4.8,-2.4,0,2.4,4.8]){
  const lamp=new T.Group();lamp.name='Theatre downward stage lamp';lamp.position.set(x,5.99,-7.1);rig.add(lamp);
  box(lamp,p.iron,0,.12,0,.08,.20,.08);cylinder(lamp,p.dark,0,-.05,0,.23,.24);cylinder(lamp,p.window,0,-.18,0,.18,.025);
 }
 // Chandelier chain reaches the ceiling; its lowest crystals clear every view.
 const chandelier=new T.Group();chandelier.name='Opera suspended chandelier';chandelier.position.set(0,8.15,2.3);group.add(chandelier);
 cylinder(chandelier,p.iron,0,.72,0,.025,1.44);cylinder(chandelier,gilding,0,-.05,0,.22,.25);
 for(let i=0;i<10;i++){
  const a=i/10*Math.PI*2,x=Math.cos(a)*1.22,z=Math.sin(a)*1.22;
  line(chandelier,gilding,[new T.Vector3(0,0,0),new T.Vector3(x*.6,-.43,z*.6),new T.Vector3(x,-.18,z)],.035);
  cylinder(chandelier,p.window,x,-.05,z,.09,.27);ball(chandelier,p.flame,x,.11,z,.045,.075,.045);
  const crystal=mesh(chandelier,ownGeo(new T.OctahedronGeometry(.12,0)),p.cream,x,-.44,z);crystal.scale.y=1.5;
 }

 // Grand piano with raised lid, individual keys, pedals and a bench for the animated pianist.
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
 // A guitar rack in the opposite stage wing keeps the concert's instruments legible.
 const guitars=new T.Group();guitars.name='Opera stage guitar stands';guitars.position.set(-5.25,.82,-8.25);group.add(guitars);
 for(const x of [-.48,.48]){
  const instrument=new T.Group();instrument.position.x=x;instrument.rotation.z=x<0?-.09:.09;guitars.add(instrument);
  ball(instrument,p.woodLight,0,.50,0,.24,.31,.075);ball(instrument,p.woodLight,0,.80,0,.18,.21,.065);
  ball(instrument,p.dark,0,.70,.067,.07,.07,.012);box(instrument,p.wood,0,1.23,0,.09,.74,.055);box(instrument,p.wood,0,1.65,0,.16,.20,.06);
  for(const sx of [-.025,0,.025])box(instrument,gilding,sx,1.05,.048,.004,1.08,.004);
  cylinder(instrument,p.iron,0,.24,-.10,.022,.48);box(instrument,p.iron,0,.035,-.10,.42,.035,.30);
 }
 group.userData.groundWallSolids=operaWallSolids;
 return {group,spaces,solids,seats,reservedSeat,floorBounds:{x0:-9.8,x1:9.8,z0:-11.2,z1:11.2},
  /** Part the grand drape; called from the world update with the performance timeline's curtain value. */
  openCurtain,
  /** The drape's two halves, so the world can keep them out of its plaza-wide static merge. */
  curtainHalves,
  /**
   * How much of the proscenium the gathered drape leaves clear, in local x, for sightline reasoning.
   * At `a` each half still reaches inward to CURTAIN_HALF+a*CURTAIN_TRAVEL-CURTAIN_HALF*(1-a*GATHER),
   * which reduces to a*(CURTAIN_TRAVEL+CURTAIN_HALF*CURTAIN_GATHER) per side - so the reveal is linear
   * in the timeline's curtain value: 0 m closed, 12.78 m of the 14 m arch open at a=1.
   */
  curtainOpening:(amount:number)=>{
   const a=Math.min(1,Math.max(0,Number.isFinite(amount)?amount:0));
   return 2*a*(CURTAIN_TRAVEL+CURTAIN_HALF*CURTAIN_GATHER);
  },
  dispose(){ownedGeometry.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());}};
}
