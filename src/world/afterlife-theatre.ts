import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,line,mesh} from './objects';
import {archFrameGeo,archWallGeo} from './architecture';
import {operaWallSolids} from './opera-layout.mjs';

export type TheatreSolid={x0:number;x1:number;z0:number;z1:number;bottom:number;top:number;name:string};
type Seat={x:number;y:number;z:number;yaw:number;reserved?:boolean};

/** Enclosed Grand Opera House: gilded cream loge arches, crimson velvet tiers,
 * sunburst dome ceiling, grand chandelier, and clear central stalls aisle.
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
 const domeSky=ownMat(new T.MeshStandardMaterial({color:'#282246',roughness:.72,emissive:'#1d1734',emissiveIntensity:.55}));
 const warmGlow=ownMat(new T.MeshBasicMaterial({color:'#ffd894',toneMapped:false}));
 const gilding=p.gold;

 const wallH=12.2;
 const cube=ownGeo(new T.BoxGeometry(1,1,1)),round=ownGeo(new T.SphereGeometry(1,6,4)),tube=ownGeo(new T.CylinderGeometry(1,1,1,6));
 const archRibGeo=ownGeo(new T.TorusGeometry(1.42,.08,4,10,Math.PI));
 const logeFrameGeo=ownGeo(archFrameGeo(2.8,2.2,.12,.09));

 const solid=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material)=>{
  const object=box(group,material,x,y,z,w,h,d);object.name=name;
  solids.push({name,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,bottom:y-h/2,top:y+h/2});return object;
 };
 const obstacle=(name:string,x:number,z:number,radius:number)=>{const g=new T.Group();g.name=name;g.position.set(x,0,z);group.add(g);spaces.push({g,radius});return g;};

 // 1. Exterior shell, clear side exit, and monumental arched entrance
 const floor=box(group,p.wood,0,-.015,0,20,.16,23);floor.name='Opera house supported rectangular floor';
 for(const [lo,hi] of [[-11.5,5.4],[7.8,11.5]])solid('Opera west exterior wall',-10,wallH/2,(lo+hi)/2,.32,wallH,hi-lo,ivory);
 const sideDoor=mesh(group,archWallGeo(2.4,wallH,2.4,3.3,.32),ivory,-10.16,0,6.6);sideDoor.rotation.y=Math.PI/2;sideDoor.name='Opera side exit arched crown';
 solids.push({name:'Opera side exit crown',x0:-10.16,x1:-9.84,z0:5.4,z1:7.8,bottom:3.3,top:wallH});
 const sideFrame=mesh(group,archFrameGeo(2.4,3.3,.16,.12),gilding,-10.18,0,6.6);sideFrame.rotation.y=-Math.PI/2;
 solid('Opera east exterior wall',10,wallH/2,0,.32,wallH,23,ivory);
 solid('Opera stage back wall',0,wallH/2,-11.5,20,wallH,.32,ivory);

 const entrance=mesh(group,archWallGeo(20,wallH,4.4,3.5,.32),ivory,0,0,11.18);entrance.name='Opera arched entrance wall';
 for(const x of [-6.1,6.1])solids.push({name:'Opera entrance side wall',x0:x-3.9,x1:x+3.9,z0:11.18,z1:11.5,bottom:0,top:wallH});
 solids.push({name:'Opera entrance crown',x0:-2.2,x1:2.2,z0:11.18,z1:11.5,bottom:3.5,top:wallH});
 const threshold=box(group,p.stone,0,.075,11.05,4.4,.05,1);threshold.name='Opera entrance flush threshold';
 mesh(group,archFrameGeo(4.4,3.5,.21,.12),gilding,0,0,11.51);
 box(group,carpet,0,.079,3.6,2.35,.018,14.7).name='Opera central carpet aisle';
 for(const x of [-1.9,-.95,0,.95,1.9])ball(group,gilding,x,4.05,11.55,.12,.12,.07);

 // 2. Monumental painted dome ceiling, golden sunburst ribs, and coffered frame
 const ceiling=box(group,ivory,0,12.32,0,20.3,.22,23.3);ceiling.name='Opera enclosed coffered ceiling';
 const domeRing=mesh(group,ownGeo(new T.TorusGeometry(6.9,.22,6,32)),gilding,0,11.88,2.2);domeRing.rotation.x=Math.PI/2;domeRing.name='Opera dome gilded ring';
 const domeCap=mesh(group,ownGeo(new T.CylinderGeometry(6.8,6.8,.12,24)),domeSky,0,12.10,2.2);domeCap.name='Opera painted celestial dome';
 for(let i=0;i<12;i++){
  const a=i/12*Math.PI*2;
  const rib=box(group,gilding,Math.cos(a)*3.4,11.98,2.2+Math.sin(a)*3.4,.12,.14,6.7);
  rib.rotation.y=-a;
 }
 ball(group,gilding,0,11.96,2.2,1.1,.16,1.1);
 for(const z of [-8,-2,4,10]){
  const rib=mesh(group,ownGeo(new T.TorusGeometry(9.7,.085,4,36,Math.PI)),gilding,0,8.7,z);rib.scale.y=.35;rib.name='Opera ceiling barrel-vault rib';
 }
 for(const x of [-6,-3,0,3,6])box(group,gilding,x,12.14,0,.09,.12,22.8);
 for(const z of [-9,-6,-3,0,3,6,9])box(group,gilding,0,12.14,z,19.7,.12,.09);

 // 3. Three-tier Gilded Opera Box Loges along walls, crimson drapes, and warm sconces
 for(const side of [-1,1]){
  // Ground wainscot velvet & gilded dado
  const panels=side<0?[[-11.2,5.4],[7.8,11.2]]:[[-11.2,11.2]];
  for(const [lo,hi] of panels){box(group,velvet,side*9.8,1.5,(lo+hi)/2,.05,2.6,hi-lo);box(group,gilding,side*9.75,2.85,(lo+hi)/2,.07,.12,hi-lo);}
  // Grand fluted pilasters with warm sconces between the box bays
  const bayCenters=[-6.8,-3.1,.6,4.3];
  for(const z of [-8.6,-4.9,-1.2,2.5,6.2,9.8]){
   if(side<0&&z>5.2&&z<8.0)continue;
   box(group,ivory,side*9.58,5.9,z,.32,11.8,.42);
   box(group,gilding,side*9.52,8.85,z,.46,.24,.54);
   box(group,gilding,side*9.52,3.45,z,.44,.20,.52);
   box(group,gilding,side*9.52,6.15,z,.44,.20,.52);
   // Illuminated warm wall sconces at gallery levels
   for(const sy of [2.5,5.0,7.7]){
    box(group,gilding,side*9.36,sy,z,.10,.14,.10);
    mesh(group,round,warmGlow,side*9.26,sy+.14,z,.09,.13,.09);
   }
  }
  // Recessed crimson velvet loge alcoves & golden arches across all 3 tiers!
  for(const bz of bayCenters){
   for(const [tierIdx,by] of [3.55,6.25,8.95].entries()){
    box(group,velvet,side*9.78,by+1.1,bz,.08,2.15,2.7);
    const frame=mesh(group,logeFrameGeo,gilding,side*9.58,by,bz);frame.rotation.y=side<0?Math.PI/2:-Math.PI/2;
    if(tierIdx<2){
     // Velvet side curtains tucked inside each box arch
     box(group,crimsonSilk,side*9.44,by+1.1,bz-1.15,.16,2.1,.28);
     box(group,crimsonSilk,side*9.44,by+1.1,bz+1.15,.16,2.1,.28);
    }
   }
  }
 }

 // 4. 120 stalls seats + 52 gallery seats (preserving exact 172 seat coordinates & 2.4m central aisle)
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
   // Ornate sculpted cream & crimson-velvet gilded balcony parapet
   box(group,ivory,side*7.46,y+.20,1.3,.20,.46,16.3);
   box(group,velvet,side*7.41,y+.54,1.3,.18,.34,16.3);
   box(group,gilding,side*7.38,y+.82,1.3,.24,.12,16.3);
   box(group,gilding,side*7.38,y+.02,1.3,.24,.10,16.3);
   for(let z=-6.4;z<=9;z+=1.1){
    mesh(group,tube,gilding,side*7.36,y+.40,z,.042,.74,.042);
    if(Math.abs(Math.round(z*10))%22===0)mesh(group,round,warmGlow,side*7.30,y+.94,z,.075,.11,.075);
   }
   for(let row=0;row<7;row++){
    const z=-3.5+row*1.7,x=side*8.75;
    seats.push({x,y,z,yaw:Math.atan2(x,7.6+z)});
   }
  }
  box(group,p.wood,0,y-.11,9.75,17.6,.22,2.6).name=`Opera ${tier+1} rear gallery floor`;
  box(group,ivory,0,y+.20,8.41,14.9,.46,.20);
  box(group,velvet,0,y+.54,8.37,14.9,.34,.18);
  box(group,gilding,0,y+.82,8.33,15.0,.12,.24);
  for(const side of [-1,1])for(let col=0;col<6;col++)seats.push({x:side*(1.8+col*1.04),y,z:9.65,yaw:0});
 }
 // Architectural 3rd ornamental clerestory gallery cornice & arched colonnade (y = 8.9..11.8)
 for(const side of [-1,1]){
  box(group,ivory,side*8.85,8.84,1.3,1.9,.22,16.3);
  box(group,velvet,side*7.86,9.28,1.3,.16,.70,16.3);
  box(group,gilding,side*7.82,9.70,1.3,.22,.12,16.3);
  for(let z=-6.2;z<=8.8;z+=2.5){
   const arch=mesh(group,archRibGeo,gilding,side*7.88,10.2,z);arch.rotation.y=Math.PI/2;
  }
 }
 box(group,ivory,0,8.84,9.9,17.6,.22,2.2);
 box(group,velvet,0,9.28,8.76,15.5,.70,.16);
 box(group,gilding,0,9.70,8.72,15.6,.12,.22);

 // Architecture supports stand behind the stalls and never narrow the aisle.
 for(const side of [-1,1])for(const z of [-5.8,1.3,8.4]){
  cylinder(group,ivory,side*9.5,4.45,z,.14,8.9);
  box(group,gilding,side*9.5,3.45,z,.34,.16,.34);
  box(group,gilding,side*9.5,6.15,z,.34,.16,.34);
  obstacle('Opera gallery support',side*9.5,z,.22);
 }

 // 5. Instanced seating & 171 calavera audience members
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

 // 6. Monumental Gilded Proscenium Arch, Sweeping Velvet Stage Curtains & Warm Footlights
 const stageFrame=mesh(group,archFrameGeo(14.4,8.6,.34,.32),gilding,0,.80,-4.2);stageFrame.name='Opera gilded proscenium arch';
 const innerFrame=mesh(group,archFrameGeo(13.6,8.1,.18,.22),ivory,0,.80,-4.35);innerFrame.name='Opera inner proscenium frame';
 for(const side of [-1,1]){
  // Twin Corinthian-inspired golden stage columns flanking the proscenium
  cylinder(group,gilding,side*7.35,4.9,-4.15,.22,8.2);
  box(group,gilding,side*7.35,9.1,-4.15,.62,.36,.62);
  // Lush pleated velvet curtains gathered with golden tieback bands
  for(let fold=0;fold<7;fold++){
   const pinch=fold*.16;
   cylinder(group,velvet,side*(6.35+pinch),4.2,-4.55,.20,6.8);
   if(fold<4)cylinder(group,crimsonSilk,side*(6.15+fold*.18),4.45,-4.42,.16,6.3);
  }
  box(group,gilding,side*6.65,2.75,-4.38,1.15,.12,.48);
  box(group,gilding,side*7.1,1.05,-4.45,1.4,.10,.22);
 }
 // Grand crimson & gold scalloped stage pelmet + sunburst royal crest
 box(group,velvet,0,8.75,-4.42,13.8,1.1,.28).name='Opera raised crimson stage valance';
 for(let x=-6.4;x<=6.4;x+=.64){
  mesh(group,round,crimsonSilk,x,8.12,-4.34,.28,.16,.14);
  mesh(group,round,gilding,x,7.96,-4.28,.07,.06,.06);
 }
 box(group,velvet,0,4.2,-10.5,13.6,6.8,.16).name='Opera closed crimson stage backdrop';
 const crest=mesh(group,ownGeo(new T.TorusGeometry(1.15,.10,5,24)),gilding,0,4.55,-10.37);crest.name='Opera stage sun medallion';
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const ray=box(group,gilding,Math.cos(a)*1.52,4.55+Math.sin(a)*1.52,-10.36,.12,.56,.08);ray.rotation.z=a-Math.PI/2;}
 // Warm glowing stage footlight globes along the proscenium apron
 for(let x=-6.0;x<=6.0;x+=1.0){
  box(group,gilding,x,.83,-4.45,.20,.06,.16);
  mesh(group,round,warmGlow,x,.88,-4.45,.065,.045,.065);
 }

 // 7. Supported stage lighting bar & 5 downward lamps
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

 // 8. Grand Multi-Tier Crystal & Gold Chandelier (min.y > 7.65, clears every sightline!)
 const chandelier=new T.Group();chandelier.name='Opera suspended chandelier';chandelier.position.set(0,9.65,2.2);group.add(chandelier);
 mesh(chandelier,tube,gilding,0,1.3,0,.04,2.4,.04);
 mesh(chandelier,tube,gilding,0,.12,0,.34,.42,.34);
 mesh(chandelier,tube,warmGlow,0,-.18,0,.28,.34,.28);
 const crystalGeo=ownGeo(new T.OctahedronGeometry(.095,0));
 for(const [tierY,rad,count] of [[.08,1.85,10],[-.68,1.25,8],[-1.32,.68,6]] as const){
  const ring=mesh(chandelier,ownGeo(new T.TorusGeometry(rad,.055,4,16)),gilding,0,tierY,0);ring.rotation.x=Math.PI/2;
  for(let i=0;i<count;i++){
   const a=i/count*Math.PI*2,x=Math.cos(a)*rad,z=Math.sin(a)*rad;
   if(tierY>.0)line(chandelier,gilding,[new T.Vector3(0,.28,0),new T.Vector3(x*.55,tierY+.24,z*.55),new T.Vector3(x,tierY,z)],.028);
   mesh(chandelier,tube,warmGlow,x,tierY+.14,z,.055,.18,.055);
   mesh(chandelier,round,p.flame,x,tierY+.25,z,.042,.068,.042);
   const crystal=mesh(chandelier,crystalGeo,p.cream,x,tierY-.24,z);crystal.scale.y=1.6;
  }
 }
 const dropCrystal=mesh(chandelier,ownGeo(new T.OctahedronGeometry(.20,0)),p.cream,0,-1.78,0);dropCrystal.scale.y=1.7;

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
 return {group,spaces,solids,seats,reservedSeat,floorBounds:{x0:-9.8,x1:9.8,z0:-11.2,z1:11.2},
  dispose(){ownedGeometry.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());}};
}
