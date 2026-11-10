import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,line,mesh} from './objects';
import {createDomesticSurfaces} from './domestic-surfaces';
import {createTownBuilder} from './town-houses';
import {createTownMaterials} from './town-materials';
import {buildPaintedPortrait} from './portraits';

/** A complete tiled roof, with the curved courses in two modest shared meshes. */
export function buildHomeRoof(parent:T.Group,p:Palette,x:number,z:number,width:number,depth:number,eave:number,rise:number,zone:string){
  const m=createTownMaterials(p),roof=new T.Group();roof.name='Family home clay roof and timber structure';roof.position.set(x,0,z);parent.add(roof);
  const half=depth/2,pitch=Math.atan2(rise,half),length=Math.hypot(half,rise),columns=Math.ceil(width/.42),courses=Math.ceil(length/.75);
  const geometry=(side:number)=>{
    const positions:number[]=[],normals:number[]=[],uvs:number[]=[],indices:number[]=[];
    for(let col=0;col<columns;col++)for(let row=0;row<courses;row++){
      const lo=-width/2+col*width/columns,hi=lo+width/columns,from=row/courses,to=Math.min(1,(row+1)/courses+.022),first=positions.length/3;
      for(const u of [from,to])for(let i=0;i<=2;i++){
        const q=i/2,curve=Math.sin(q*Math.PI)*.043;
        positions.push(T.MathUtils.lerp(lo,hi,q),eave+rise*(1-u)+curve+.046,side*u*half);
        normals.push(0,Math.cos(pitch),side*Math.sin(pitch));
        uvs.push((T.MathUtils.lerp(lo,hi,q)+width/2)/width,u);
      }
      for(let i=0;i<2;i++){
        const a=first+i,b=first+i+1,c=first+i+3,d=first+i+4;
        indices.push(...(side>0?[a,c,b,b,c,d]:[a,b,c,b,d,c]));
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();return geo;
  };
  for(const side of [-1,1]){
    const deck=box(roof,m.roof,0,eave+rise/2,side*half/2,width,.10,length);deck.rotation.x=side*pitch;deck.userData.solid='family home pitched roof deck';
    mesh(roof,geometry(side),m.roof,0,0,0);
    box(roof,m.wood,0,eave-.12,side*(half-.10),width,.18,.14);
    for(let i=0;i<=Math.ceil(width/.65);i++){
      const rafter=box(roof,m.wood,-width/2+i*width/Math.ceil(width/.65),eave+rise/2-.13,side*half/2,.075,.13,length+.10);rafter.rotation.x=side*pitch;
    }
  }
  const ridge=mesh(roof,new T.CylinderGeometry(.115,.115,width+.08,8),m.roof,0,eave+rise+.065,0);ridge.rotation.z=Math.PI/2;
  const triangle=new T.Shape();triangle.moveTo(-half,eave-.07);triangle.lineTo(half,eave-.07);triangle.lineTo(0,eave+rise-.025);triangle.closePath();
  const gableGeo=new T.ExtrudeGeometry(triangle,{depth:.12,bevelEnabled:false});
  for(const side of [-1,1]){const gable=mesh(roof,gableGeo,m.plaster,side*(width/2-.12),0,0);gable.rotation.y=Math.PI/2;gable.userData.solid='family home roof gable';}
  roof.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone=zone;});
}

/**
 * Multi-room Mexican Colonial Courtyard Villa:
 * 1) East Entrance Zaguán & Ofrenda Sala (x = -12.7..-3.85, z = -25.3..-16.8)
 * 2) West Hearth Parlor & Ancestor Gallery Wing (x = -21.2..-12.7, z = -23.7..-16.8)
 * 3) South-East Music & Reading Courtyard Salon (x = -7.8..-3.85, z = -16.8..-8.9)
 */
export function buildEntranceHome(staticRoot:T.Group,p:Palette):void {
  const room=new T.Group();room.name='Family home entrance and ofrenda room';staticRoot.add(room);
  const {m,solid,frontage,wall,pot,lantern}=createTownBuilder(room,p),domestic=createDomesticSurfaces(p),height=3.35;
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

  // 1. Main Entrance & Ofrenda Sala Floor (retains exact test bounds -12.7..-3.7 x -25.3..-16.8)
  const floor=box(room,domestic.terracotta,-8.2,-.065,-21.05,9.0,.13,8.5);floor.name='Entrance home complete ground floor';floor.userData.floorHeight=0;
  const threshold=box(room,m.limestone,-3.67,-.025,-21,.63,.05,4.5);threshold.name='Entrance home flush street threshold';threshold.userData.floorHeight=0;

  // South wall (x = -8.2, z = -25.3): open arch doorway on east side into Patio/Music Salon?
  // Wait: z = -25.3 borders Celebration Patio (z = -32.25..-23.75), while dining doorway is at z = -16.8!
  frontage(room,-8.2,-25.3,9,height,Math.PI,[{x:-1.7,bottom:1.06,top:2.46,width:1.18,kind:'window'},{x:1.2,bottom:1.06,top:2.46,width:1.18,kind:'window'}],'entrance home south wall');
  // West wall (x = -12.7, z = -21.05): solid backing behind the ofrenda (-22.8..-19.3) + 2.0m Colonial Stone Archway at z = -18.30 into the West Hearth Parlor!
  frontage(room,-12.7,-21.05,8.5,height,-Math.PI/2,[
    {x:2.75,bottom:0,top:2.85,width:2.0,kind:'open'},
    {x:-2.65,bottom:1.08,top:2.47,width:.92,kind:'window'},
  ],'entrance home west wall');
  for(const z of [-19.3,-17.3])solid(box(room,m.limestone,-12.7,1.43,z,.24,2.86,.16),'villa west arch jamb');
  box(room,m.limestone,-12.7,2.92,-18.30,.24,.18,2.2);

  // North-facing / Dining doorway wall (z = -16.8): preserves the Dining doorway at x=-10.35 AND opens a second colonial archway at x=-5.85 into the new Music Salon!
  frontage(room,-8.2,-16.8,9,height,0,[
    {x:-2.15,bottom:0,top:2.86,width:2.7,kind:'open'},
    {x:2.35,bottom:0,top:2.82,width:2.2,kind:'open'},
  ],'entrance home dining doorway wall');

  // East street facade with open double doors (x = -3.85)
  const east=new T.Group();east.position.set(-3.85,0,-21.05);east.rotation.y=-Math.PI/2;room.add(east);
  wall(east,-3.25,height/2,0,2,height,.32,'entrance home street wall');
  wall(east,3.3,height/2,0,1.9,height,.32,'entrance home street wall');
  solid(box(east,m.plaster,.05,3.24,0,4.5,.22,.32),'entrance home door lintel');
  for(const x of [-2.2,2.3])solid(box(east,m.wood,x,1.55,.015,.12,3.1,.37),'entrance home timber door jamb');
  box(east,m.wood,.05,3.14,.015,4.62,.12,.37);
  for(const x of [-11.75,-8.95])solid(box(room,m.wood,x,1.43,-16.83,.10,2.86,.36),'entrance dining doorway timber jamb');
  box(room,m.wood,-10.35,2.91,-16.83,2.9,.14,.36);
  for(const x of [-6.95,-4.75])solid(box(room,m.limestone,x,1.41,-16.83,.10,2.82,.34),'villa music salon archway jamb');
  box(room,m.limestone,-5.85,2.88,-16.83,2.3,.14,.34);

  const ceiling=solid(box(room,domestic.plaster,-8.2,3.35,-21.05,9,.12,8.5),'entrance home domestic ceiling');ceiling.name='Entrance ceiling at domestic height';
  for(let x=-12.45;x<-3.9;x+=.72)box(room,m.wood,x,3.19,-21.05,.10,.18,8.45);
  for(const z of [-25.05,-17.05])box(room,m.wood,-8.2,3.14,z,8.7,.18,.13);
  buildHomeRoof(room,p,-8.2,-21.05,9.38,8.91,3.48,.66,'home');

  // Decorative colonial colonnade pillars framing the zaguán foyer cleanly without obstructing the walkway
  for(const z of [-24.45,-17.25]){
    solid(cylinder(room,m.limestone,-7.8,1.58,z,.17,3.16),'villa colonnade column');
    cylinder(room,p.terra,-7.8,.16,z,.24,.32);
    box(room,m.limestone,-7.8,3.14,z,.46,.16,.46);
  }
  box(room,m.wood,-7.8,3.08,-20.85,.24,.22,7.6);

  // Talavera wainscot, warm sconces & papel picado across the entrance hall
  for(const [cx,cz,w,d] of [[-8.2,-25.16,8.6,.016],[-5.85,-16.94,3.8,.016]] as const){
    box(room,domestic.talavera,cx,.96,cz,w,.22,d);
    box(room,p.terra,cx,.84,cz,w+.02,.04,d+.008);
    box(room,p.gold,cx,1.08,cz,w+.02,.03,d+.008);
  }
  for(const x of [-12.05,-8.65]){
    lantern(room,x,2.22,-17.28);
    box(room,domestic.talavera,x,2.25,-16.95,.28,.36,.02);
  }
  for(let i=0;i<11;i++){
    const px=-12.0+i*.78,sag=Math.sin(i/10*Math.PI)*.14;
    box(room,[p.pink,p.paperTeal,p.orange,p.ochre,p.purple][i%5],px,2.96-sag,-18.8,.52,.36,.012);
    box(room,p.gold,px,2.96-sag,-23.2,.52,.36,.012);
  }

  // Painted family portraits hanging in the foyer & altar hall
  buildPaintedPortrait(room,p,-7.0,2.05,-25.10,0,.62,.78,0);
  buildPaintedPortrait(room,p,-5.3,2.05,-25.10,1,.58,.74,0);

  // Entrance bench & foyer console
  const bench=new T.Group();bench.name='Entrance household bench';bench.position.set(-6.4,0,-24.78);room.add(bench);
  solid(box(bench,m.wood,0,.46,0,2.35,.12,.52),'entrance bench seat');
  for(const x of [-.97,.97])for(const z of [-.17,.17])solid(box(bench,m.wood,x,.22,z,.07,.44,.07),'entrance bench leg');
  solid(box(bench,m.wood,0,.88,-.20,2.35,.77,.09),'entrance bench back');
  for(const [idx,x] of [-.78,0,.78].entries()){
    box(bench,p.paperTeal,x,.55,.01,.73,.08,.45);
    box(bench,[p.rose,p.ochre,p.pink][idx],x,.76,-.06,.38,.34,.13);
    box(bench,p.gold,x,.76,.01,.18,.18,.02);
  }
  box(bench,p.cloth,.76,.61,.02,.48,.035,.49);box(bench,p.cloth,.76,.37,.27,.48,.45,.025);
  box(room,p.rose,-6.4,.009,-24.05,2.2,.016,.85);
  for(const dx of [-.85,0,.85])box(room,p.gold,-6.4+dx,.019,-24.05,.18,.006,.78);

  const cabinet=new T.Group();cabinet.name='Household preparation cabinet';cabinet.position.set(-4.35,0,-23.95);room.add(cabinet);
  cabinet.rotation.y=-Math.PI/2;
  solid(box(cabinet,m.wood,0,.48,0,1.75,.91,.54),'entrance preparation cabinet');
  box(cabinet,domestic.timber,0,.97,0,1.85,.08,.60);
  for(const x of [-.42,.42]){box(cabinet,p.wood,x,.48,-.28,.75,.72,.028);ball(cabinet,m.iron,x+.22,.54,-.31,.025);}
  for(let i=0;i<4;i++)cylinder(cabinet,i%2?p.cream:p.teal,-.48,1.03+i*.022,0,.18,.022);
  cylinder(cabinet,p.terra,.48,1.14,0,.12,.28);cylinder(cabinet,p.terra,.48,1.31,0,.065,.09);
  box(cabinet,p.cream,.02,1.025,.03,.42,.025,.31);box(cabinet,p.cloth,.02,1.054,.03,.38,.032,.27);
  cylinder(room,domestic.talavera,-3.98,1.88,-18.0,.30,.03).rotation.z=Math.PI/2;

  solid(box(room,p.ochre,-4.55,.22,-24.54,.53,.44,.60),'entrance woven storage basket');
  for(const y of [.09,.18,.27,.36])box(room,m.wood,-4.55,y,-24.225,.50,.015,.018);
  box(room,p.cream,-4.55,.48,-24.54,.46,.09,.51);
  pot(room,-9.85,.025,-24.77,.24,false);pot(room,-12.07,.025,-17.55,.22);
  for(let i=0;i<6;i++){const a=i*2.4,leaf=ball(room,i%2?m.leaf:p.green,-9.85+Math.cos(a)*.13,.79+(i%3)*.15,-24.77+Math.sin(a)*.13,.055,.28,.035);leaf.rotation.z=Math.cos(a)*.6;}
  lantern(east,-3.15,2.44,.17);lantern(east,3.08,2.44,.17);
  box(room,p.cloth,-5.18,.009,-21,1.34,.018,2.24);
  for(const z of [-21.98,-20.02])box(room,p.gold,-5.18,.021,z,1.25,.006,.035);

  // =========================================================================
  // 2. NEW WEST VILLA PARLOR & HEARTH SALON (x = -20.8 .. -12.7, z = -23.6 .. -17.0)
  // =========================================================================
  const parlor=new T.Group();parlor.name='Villa west hearth parlor';room.add(parlor);
  const pFloor=box(parlor,domestic.terracotta,-16.75,-.065,-20.3,8.1,.13,6.6);pFloor.userData.floorHeight=0;
  const pArchThreshold=box(parlor,m.limestone,-12.7,-.024,-18.30,.46,.05,2.05);pArchThreshold.userData.floorHeight=0;
  frontage(parlor,-16.75,-23.5,8.1,height,Math.PI,[{x:-1.8,bottom:1.05,top:2.46,width:1.25,kind:'window'},{x:1.8,bottom:1.05,top:2.46,width:1.25,kind:'window'}],'villa parlor south wall');
  frontage(parlor,-16.75,-17.05,8.1,height,0,[{x:-1.8,bottom:1.05,top:2.46,width:1.25,kind:'window'},{x:1.8,bottom:1.05,top:2.46,width:1.25,kind:'window'}],'villa parlor north wall');
  frontage(parlor,-20.75,-20.3,6.6,height,-Math.PI/2,[{x:-1.8,bottom:1.05,top:2.46,width:1.15,kind:'window'},{x:1.8,bottom:1.05,top:2.46,width:1.15,kind:'window'}],'villa parlor west wall');
  solid(box(parlor,domestic.plaster,-16.75,3.35,-20.3,8.1,.12,6.6),'villa parlor ceiling');
  for(let x=-20.4;x<-13.0;x+=.72)box(parlor,m.wood,x,3.19,-20.3,.10,.18,6.35);
  buildHomeRoof(parlor,p,-16.75,-20.3,8.5,7.0,3.48,.62,'home');
  for(const pz of [-23.36,-17.18]){
    box(parlor,domestic.talavera,-16.75,.96,pz,7.7,.22,.016);
    box(parlor,p.terra,-16.75,.84,pz,7.72,.04,.024);
  }

  // Adobe corner-style Fireplace Hearth centered on the west wall (x = -20.25, z = -20.3)
  const hearth=new T.Group();hearth.name='Mexican adobe fireplace hearth';hearth.position.set(-20.22,0,-20.3);parlor.add(hearth);
  solid(box(hearth,m.plaster,0,1.25,0,.85,2.5,2.1),'parlor fireplace chimney');
  box(hearth,p.terra,0,.12,.08,.96,.24,2.3);
  box(hearth,p.dark,.28,.55,0,.35,.72,1.15);
  for(const lz of [-.22,0,.22])cylinder(hearth,m.wood,.28,.26,lz,.065,.42).rotation.z=Math.PI/2;
  box(hearth,p.flame,.30,.36,0,.18,.26,.45);
  box(hearth,m.wood,.05,1.26,0,.95,.12,2.25);
  for(const z of [-.55,0,.55])cylinder(hearth,p.terra,.1,1.46,z,.12,.28);
  buildPaintedPortrait(hearth,p,.45,2.08,0,4,.58,.74,Math.PI/2);
  lantern(parlor,-19.72,2.28,-22.95);lantern(parlor,-13.45,2.28,-23.02);

  // Woven Saltillo parlor rug + Mexican sofa & equipale leather-and-wood armchairs + carved coffee table
  box(parlor,p.rose,-16.8,.012,-20.3,3.8,.024,2.8);
  for(const dz of [-1.05,0,1.05])box(parlor,p.gold,-16.8,.026,-20.3+dz,3.6,.008,.12);
  for(const dz of [-.55,.55])box(parlor,p.paperTeal,-16.8,.026,-20.3+dz,3.6,.008,.12);

  // Parlor sofa facing the fireplace (x = -15.35, z = -20.3)
  const sofa=new T.Group();sofa.position.set(-15.35,0,-20.3);parlor.add(sofa);
  solid(box(sofa,m.wood,0,.38,0,.82,.42,2.15),'parlor wooden sofa');
  box(sofa,p.cream,-.05,.46,0,.68,.16,1.95);
  solid(box(sofa,m.wood,.34,.75,0,.14,.74,2.15),'parlor sofa back');
  for(const z of [-.98,.98])solid(box(sofa,m.wood,0,.55,z,.82,.40,.14),'parlor sofa arm');
  for(const [idx,z] of [-.62,0,.62].entries())box(sofa,[p.ochre,p.rose,p.paperTeal][idx],.12,.68,z,.18,.32,.46);

  // Carved coffee table (x = -17.35, z = -20.3) with pan dulce, ceramic pitcher & candles
  solid(box(parlor,m.wood,-17.35,.46,-20.3,.92,.08,1.35),'parlor coffee table');
  for(const dx of [-.36,.36])for(const dz of [-.54,.54])box(parlor,m.wood,-17.35+dx,.22,-20.3+dz,.08,.44,.08);
  cylinder(parlor,p.terra,-17.35,.58,-20.55,.11,.18);
  cylinder(parlor,p.cream,-17.35,.52,-20.0,.18,.04);ball(parlor,p.bread,-17.35,.57,-20.0,.11,.06,.11);

  // Two equipale armchairs framing the hearth & coffee table cleanly without blocking the north arch walk lane
  for(const [ax,az,rot] of [[-17.35,-22.25,0],[-18.75,-18.35,Math.PI*.78]] as const){
    const ch=new T.Group();ch.position.set(ax,0,az);ch.rotation.y=rot;parlor.add(ch);
    solid(cylinder(ch,p.terra,0,.24,0,.34,.44),'parlor equipale chair');
    box(ch,p.ochre,0,.47,0,.58,.10,.58);
    solid(box(ch,p.terra,0,.74,-.24,.58,.52,.12),'parlor equipale chair back');
  }
  buildPaintedPortrait(parlor,p,-18.8,1.95,-23.34,5,.58,.72,0);
  buildPaintedPortrait(parlor,p,-14.8,1.95,-23.34,2,.58,.72,0);
  lantern(parlor,-16.75,2.72,-20.3);

  // =========================================================================
  // 3. NEW SOUTH-EAST VILLA MUSIC & READING COURTYARD SALON (x = -7.8 .. -3.85, z = -16.8 .. -8.9)
  // =========================================================================
  const salon=new T.Group();salon.name='Villa music and reading salon';room.add(salon);
  const sFloor=box(salon,domestic.terracotta,-5.825,-.065,-12.85,3.95,.13,7.9);sFloor.userData.floorHeight=0;
  const sArchThreshold=box(salon,m.limestone,-5.85,-.024,-16.80,2.25,.05,.44);sArchThreshold.userData.floorHeight=0;
  // Borders Dining room east wall at x = -7.92; east street facade at x = -3.85 has tall arched iron windows looking out to Calle de las Flores!
  frontage(salon,-3.85,-12.85,7.9,height,-Math.PI/2,[
    {x:-1.9,bottom:.92,top:2.55,width:1.45,kind:'window'},
    {x:1.9,bottom:.92,top:2.55,width:1.45,kind:'window'},
  ],'villa music salon east wall');
  frontage(salon,-5.825,-8.95,3.95,height,0,[{x:0,bottom:1.0,top:2.52,width:1.4,kind:'window'}],'villa music salon north wall');
  solid(box(salon,domestic.plaster,-5.825,3.35,-12.85,3.95,.12,7.9),'villa music salon ceiling');
  for(let z=-16.4;z<-9.2;z+=.72)box(salon,m.wood,-5.825,3.19,z,3.75,.18,.10);
  buildHomeRoof(salon,p,-5.825,-12.85,4.35,8.3,3.48,.52,'home');
  box(salon,domestic.talavera,-7.79,.96,-12.85,.016,.22,7.4);
  box(salon,p.terra,-7.79,.84,-12.85,.024,.04,7.42);
  lantern(salon,-7.45,2.28,-12.85);

  // Woven emerald & gold runner inside music salon
  box(salon,p.teal,-5.8,.012,-13.0,2.2,.024,4.2);
  for(const z of [-14.8,-11.2])box(salon,p.gold,-5.8,.026,z,2.1,.008,.10);

  // Upright carved wood Piano + bench along the west wall (x = -7.35, z = -13.2)
  const piano=new T.Group();piano.name='Family upright wooden piano';piano.position.set(-7.32,0,-13.2);piano.rotation.y=Math.PI/2;salon.add(piano);
  solid(box(piano,p.wood,0,.64,0,1.55,1.28,.56),'salon upright piano');
  box(piano,p.cream,0,.76,.28,1.38,.08,.24);
  for(let k=0;k<12;k++)box(piano,p.dark,-.60+k*.11,.81,.24,.035,.04,.14);
  box(piano,p.cream,0,1.08,.30,.46,.32,.02);
  solid(box(piano,p.wood,0,.46,.62,.86,.08,.36),'piano bench');
  for(const x of [-.36,.36])box(piano,p.wood,x,.22,.62,.07,.44,.28);

  // Acoustic guitar standing on a wooden stand + music stand in the south corner (x = -4.65, z = -10.3)
  const gStand=new T.Group();gStand.position.set(-4.65,0,-10.3);gStand.rotation.y=-Math.PI*.75;salon.add(gStand);
  solid(cylinder(gStand,p.iron,0,.34,0,.22,.05),'guitar floor stand');
  ball(gStand,p.terra,0,.52,0,.20,.24,.07);ball(gStand,p.terra,0,.76,0,.15,.16,.065);
  box(gStand,p.wood,0,1.08,0,.06,.52,.04);cylinder(gStand,p.dark,0,.56,.07,.055,.01).rotation.x=Math.PI/2;
  for(let i=0;i<6;i++)line(gStand,p.gold,[v(-.02+i*.008,.44,.08),v(-.02+i*.008,1.32,.04)],.002);

  // Tall corner bookshelf & potted palm + painted portraits
  solid(box(salon,m.wood,-6.95,.95,-9.5,1.45,1.9,.42),'salon family bookshelf');
  for(const yy of [.42,.88,1.34])for(let b=0;b<6;b++)box(salon,[p.terra,p.teal,p.rose,p.ochre,p.blue,p.cream][b%6],-7.45+b*.20,yy+.12,-9.42,.12,.28,.22);
  pot(salon,-4.55,.025,-15.75,.25,false);
  buildPaintedPortrait(salon,p,-7.74,1.95,-11.0,6,.56,.70,Math.PI/2);
  buildPaintedPortrait(salon,p,-7.74,1.95,-15.2,7,.56,.70,Math.PI/2);
  lantern(salon,-5.825,2.72,-13.0);

  room.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='home';});
}
