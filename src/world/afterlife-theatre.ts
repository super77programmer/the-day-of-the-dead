import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,batchRigid,cylinder,line,mesh} from './objects';
import {archFrameGeo,archWallGeo} from './architecture';
import {operaWallSolids} from './opera-layout.mjs';

export type TheatreSolid={x0:number;x1:number;z0:number;z1:number;bottom:number;top:number;name:string};
type Seat={x:number;y:number;z:number;yaw:number;reserved?:boolean};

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
  box(group,p.wood,0,y-.11,9.75,17.6,.22,2.6).name=`Opera ${tier+1} rear gallery floor`;
  box(group,velvet,0,y+.38,8.39,14.9,.76,.16);
  box(group,gilding,0,y+.83,8.35,15,.10,.20);
  for(const side of [-1,1])for(let col=0;col<6;col++)seats.push({x:side*(1.8+col*1.04),y,z:9.65,yaw:0});
 }
 // The two galleries are drawn with occupied seats and are presented as seating a visitor could reach,
 // so they need a way up. A carpeted flight rises from the cross aisle at the back of the stalls to a
 // landing between the two tiers on each side: 14 steps for the lower gallery, 7 more to the upper.
 // Each flight is a solid obstacle (a visitor is not walked up it - the reserved seat is in the stalls),
 // and the stair fills the gap between the gallery decks and the side wall, so the upper seating now has
 // a visible, believable approach instead of floating above the room.
 for(const side of [-1,1]){
  const stairZ=9.9,stairX=side*9.15;
  for(const [tier,y] of balconyLevels.entries()){
   const from=tier===0?0:balconyLevels[tier-1],steps=tier===0?14:7;
   for(let step=1;step<=steps;step++){
    const t=step/steps,top=from+(y-from)*t;
    box(group,carpet,stairX,top-.09,stairZ,.86,.18,1.5-(t*.35));
    box(group,gilding,stairX,top-.02,stairZ-.74-(t*.15),.88,.02,.06);
   }
   // A lit newel post and handrail at the foot of each flight, so it reads as a stair and not a ramp.
   cylinder(group,p.wood,stairX,from+.52,stairZ+.85,.07,1.04);
   ball(group,gilding,stairX,from+1.08,stairZ+.85,.09,.07,.09);
  }
  obstacle('Opera gallery stair landing',stairX,stairZ,.62);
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

 // Día de Muertos dressing, from the d40 hall: marigold garlands swagged along every gallery front,
 // papel picado high across the hall (above every sightline to the stage), and a painted-tile band on
 // the stage apron. Each is one instanced batch, so the dressing adds three draw objects, not hundreds.
 const foldPose=new T.Object3D();
 const garland:[number,number,number][]=[];
 for(const y of balconyLevels){
  for(const side of [-1,1])for(let k=0;k<=60;k++){const u=k/60;garland.push([side*7.3,y+.32-Math.abs(Math.sin(u*Math.PI*5))*.22,-6.4+u*15.4]);}
  for(let k=0;k<=56;k++){const u=k/56;garland.push([-7.2+u*14.4,y+.32-Math.abs(Math.sin(u*Math.PI*5))*.22,8.27]);}
 }
 for(let k=0;k<=60;k++){const u=k/60;garland.push([-6.6+u*13.2,6.78-Math.abs(Math.sin(u*Math.PI*6))*.2,-4.2]);}
 // One instanced batch of low-polygon blooms: 420 flower heads for 4 triangles each.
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
  const points=Array.from({length:23},(_,k)=>new T.Vector3(-7.2+k/22*14.4,8.75-Math.sin(k/22*Math.PI)*.42,z));for(let k=0;k<22;k+=2){const a=points[k],b=points[Math.min(22,k+2)],cord=box(group,p.dark,(a.x+b.x)/2,(a.y+b.y)/2,z,a.distanceTo(b),.02,.02);cord.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);}
  for(let k=1;k<22;k++){foldPose.position.set(points[k].x,points[k].y-.4,z);foldPose.rotation.set(0,0,0);foldPose.scale.set(1,1,1);foldPose.updateMatrix();flags.setMatrixAt(flagIndex,foldPose.matrix);flags.setColorAt(flagIndex,tint.set(flagColors[(k+Math.round(z))%flagColors.length]));flagIndex++;}
 }
 flags.computeBoundingSphere();
 const apron=box(group,p.teal,0,.45,-4.36,13.6,.5,.05);apron.name='Opera stage apron tile band';
 for(let k=0;k<34;k++){const x=-6.6+k*.4;box(group,k%2?p.cream:gilding,x,.45,-4.33,.2,.2,.02).rotation.z=Math.PI/4;}
 for(const y of [.2,.7])box(group,gilding,0,y,-4.34,13.6,.04,.04);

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
