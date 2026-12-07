import * as T from 'three';
import type {Palette} from './materials';
import {paperTexture} from './materials';
import {ball,box,candle,cylinder,flower,line,mesh} from './objects';
import {createDomesticSurfaces,fitDomesticFloorUV} from './domestic-surfaces';
import {createTownBuilder} from './town-houses';
import {createTownMaterials} from './town-materials';
import {buildPaintedPortrait} from './portraits';
import {createEverydayResident} from './everyday-resident';
import {createHouseholdLife} from './household-life';
import {createResidentAttention} from './npc-behavior.mjs';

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
 * 2) Spacious West Hearth Parlor & Ancestor Gallery Wing (x = -24.8..-12.7, z = -23.5..-17.0)
 * 3) South-East Music & Reading Courtyard Salon (x = -7.8..-3.85, z = -16.8..-8.9)
 */
export function buildEntranceHome(staticRoot:T.Group,p:Palette,dynamicRoot?:T.Group):{update:(time:number,motion:boolean,camera?:T.Vector3)=>void} {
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

  // Talavera wainscot, warm sconces, window curtains & papel picado across the entrance hall
  for(const [cx,cz,w,d] of [[-8.2,-25.16,8.6,.016],[-7.35,-16.94,.6,.016],[-4.35,-16.94,.6,.016]] as const){
    box(room,domestic.talavera,cx,.96,cz,w,.22,d);
    box(room,p.terra,cx,.84,cz,w+.02,.04,d+.008);
    box(room,p.gold,cx,1.08,cz,w+.02,.03,d+.008);
  }
  for(const wx of [-9.9,-7.0]){
    box(room,m.wood,wx,2.62,-25.12,1.62,.05,.06);
    for(const side of [-.68,.68])box(room,p.cloth,wx+side,1.76,-25.10,.22,1.64,.065);
  }
  for(const x of [-12.05,-8.65]){
    lantern(room,x,2.22,-17.28);
    box(room,domestic.talavera,x,2.25,-16.95,.28,.36,.02);
  }
  // Central Entrance Zaguán hanging wrought-iron chandelier (lights foyer naturally without extra PointLight)
  const foyerChandelier=new T.Group();foyerChandelier.name='Entrance zaguan chandelier';foyerChandelier.position.set(-7.6,2.78,-21.0);room.add(foyerChandelier);
  cylinder(foyerChandelier,p.iron,0,.28,0,.016,.56);cylinder(foyerChandelier,p.iron,0,0,0,.44,.04);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,lx=Math.cos(a)*.40,lz=Math.sin(a)*.40;
    box(foyerChandelier,p.iron,lx/2,.06,lz/2,.42,.025,.025).rotation.y=-a;
    cylinder(foyerChandelier,p.window,lx,.10,lz,.07,.16);
    ball(foyerChandelier,p.flame,lx,.19,lz,.035,.06,.035);
  }
  // Cut-paper decoration hangs from actual cords rather than reading as solid
  // gold bars across the foyer. Shared geometry/materials batch by paper color.
  const foyerPaper=paperTexture();foyerPaper.colorSpace=T.SRGBColorSpace;
  const foyerPaperMaterials=[p.pink,p.paperTeal,p.ochre].map(source=>new T.MeshStandardMaterial({
    color:source.color,map:foyerPaper,alphaTest:.45,side:T.DoubleSide,roughness:.96,
  }));
  const foyerPaperGeometry=new T.PlaneGeometry(.52,.36).translate(0,-.18,0);
  for(const [row,z] of [-18.8,-23.2].entries()){
    const cord=new T.CatmullRomCurve3([v(-12.55,3.12,z),v(-8.28,2.99,z),v(-4.01,3.12,z)]);
    const wire=line(room,m.iron,[cord.getPoint(0),cord.getPoint(.5),cord.getPoint(1)],.009);
    wire.name='Foyer papel picado support cord';
    for(const x of [-12.55,-4.01])box(room,m.iron,x,3.12,z,.30,.05,.09).name='Foyer bunting wall anchor';
    for(let i=0;i<11;i++){
      const at=cord.getPoint((i+.5)/11);
      const flag=mesh(room,foyerPaperGeometry,foyerPaperMaterials[(i+row)%3],at.x,at.y,at.z);
      flag.name='Foyer cut-paper flag';
    }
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
  // 2. EXPANDED WEST VILLA PARLOR & HEARTH SALON (x = -24.8 .. -12.7, z = -23.5 .. -17.05)
  // =========================================================================
  const parlor=new T.Group();parlor.name='Villa west hearth parlor';room.add(parlor);
  const pFloor=box(parlor,domestic.terracotta,-18.75,-.065,-20.3,12.1,.13,6.6);pFloor.userData.floorHeight=0;
  const pArchThreshold=box(parlor,m.limestone,-12.7,-.024,-18.30,.46,.05,2.05);pArchThreshold.userData.floorHeight=0;
  frontage(parlor,-18.75,-23.5,12.1,height,Math.PI,[{x:-3.2,bottom:1.05,top:2.46,width:1.35,kind:'window'},{x:.4,bottom:1.05,top:2.46,width:1.35,kind:'window'},{x:3.8,bottom:1.05,top:2.46,width:1.15,kind:'window'}],'villa parlor south wall');
  frontage(parlor,-18.75,-17.05,12.1,height,0,[{x:-3.2,bottom:1.05,top:2.46,width:1.35,kind:'window'},{x:.4,bottom:1.05,top:2.46,width:1.35,kind:'window'},{x:3.8,bottom:1.05,top:2.46,width:1.15,kind:'window'}],'villa parlor north wall');
  frontage(parlor,-24.75,-20.3,6.6,height,-Math.PI/2,[{x:-1.8,bottom:1.05,top:2.46,width:1.15,kind:'window'},{x:1.8,bottom:1.05,top:2.46,width:1.15,kind:'window'}],'villa parlor west wall');
  solid(box(parlor,domestic.plaster,-18.75,3.35,-20.3,12.1,.12,6.6),'villa parlor ceiling');
  for(let x=-24.4;x<-13.0;x+=.72)box(parlor,m.wood,x,3.19,-20.3,.10,.18,6.35);
  buildHomeRoof(parlor,p,-18.75,-20.3,12.5,7.0,3.48,.62,'home');
  for(const pz of [-23.36,-17.18]){
    box(parlor,domestic.talavera,-18.75,.96,pz,11.7,.22,.016);
    box(parlor,p.terra,-18.75,.84,pz,11.72,.04,.024);
  }
  for(const pz of [-23.30,-17.24])for(const wx of [-21.95,-18.35,-14.95]){
    box(parlor,m.wood,wx,2.60,pz,1.65,.05,.06);
    for(const sx of [-.71,.71])box(parlor,p.cloth,wx+sx,1.76,pz,.22,1.62,.06);
  }
  for(const wz of [-22.1,-18.5]){
    box(parlor,m.wood,-24.56,2.60,wz,.06,.05,1.55);
    for(const sz of [-.66,.66])box(parlor,p.cloth,-24.56,1.76,wz+sz,.06,1.62,.21);
  }

  // Adobe Fireplace Hearth centered on the expanded west wall (x = -24.22, z = -20.3)
  const hearth=new T.Group();hearth.name='Mexican adobe fireplace hearth';hearth.position.set(-24.22,0,-20.3);parlor.add(hearth);
  solid(box(hearth,m.plaster,0,1.25,0,.85,2.5,2.1),'parlor fireplace chimney');
  box(hearth,p.terra,0,.12,.08,.96,.24,2.3);
  box(hearth,p.dark,.28,.55,0,.35,.72,1.15);
  for(const lz of [-.22,0,.22])cylinder(hearth,m.wood,.28,.26,lz,.065,.42).rotation.z=Math.PI/2;
  box(hearth,p.flame,.30,.37,0,.20,.28,.48);
  for(const fz of [-.18,.18])ball(hearth,p.orange,.32,.46,fz,.09,.15,.09);
  box(hearth,m.wood,.05,1.26,0,.95,.12,2.25);
  for(const z of [-.55,0,.55])cylinder(hearth,p.terra,.1,1.46,z,.12,.28);
  for(const z of [-.86,.86]){
    cylinder(hearth,p.gold,.12,1.44,z,.055,.22);ball(hearth,p.flame,.12,1.61,z,.032,.055,.032);
  }
  buildPaintedPortrait(hearth,p,.45,2.08,0,4,.58,.74,Math.PI/2);
  lantern(parlor,-23.72,2.28,-22.95);lantern(parlor,-13.45,2.28,-23.02);

  // Extended Saltillo parlor rug + oak round reading table in the expanded west wing
  box(parlor,p.rose,-18.8,.012,-20.3,6.4,.024,3.4);
  for(const dz of [-1.35,0,1.35])box(parlor,p.gold,-18.8,.026,-20.3+dz,6.1,.008,.12);
  for(const dz of [-.68,.68])box(parlor,p.paperTeal,-18.8,.026,-20.3+dz,6.1,.008,.12);
  const parlorReadTable=new T.Group();parlorReadTable.name='Parlor oak reading table';parlorReadTable.position.set(-22.2,0,-21.7);parlor.add(parlorReadTable);
  solid(cylinder(parlorReadTable,m.wood,0,.38,0,.44,.76),'parlor reading table');
  cylinder(parlorReadTable,domestic.timber,0,.77,0,.58,.06);
  cylinder(parlorReadTable,p.teal,0,.90,0,.10,.22);for(let f=0;f<4;f++)flower(parlorReadTable,p,Math.cos(f*1.5)*.08,1.04,Math.sin(f*1.5)*.08,.07,p.orange);
  box(parlorReadTable,p.cream,-.22,.82,.14,.28,.04,.22);
  const parlorChandelier2=new T.Group();parlorChandelier2.name='Parlor west chandelier';parlorChandelier2.position.set(-21.2,2.78,-20.3);parlor.add(parlorChandelier2);
  cylinder(parlorChandelier2,p.iron,0,.28,0,.016,.56);cylinder(parlorChandelier2,p.iron,0,0,0,.40,.04);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3,lx=Math.cos(a)*.36,lz=Math.sin(a)*.36;cylinder(parlorChandelier2,p.window,lx,.09,lz,.06,.14);ball(parlorChandelier2,p.flame,lx,.18,lz,.032,.055,.032);}

  // Parlor sofa facing the fireplace (x = -15.35, z = -20.3)
  const sofa=new T.Group();sofa.position.set(-15.35,0,-20.3);parlor.add(sofa);
  solid(box(sofa,m.wood,0,.38,0,.82,.42,2.15),'parlor wooden sofa');
  box(sofa,p.cream,-.05,.46,0,.68,.16,1.95);
  solid(box(sofa,m.wood,.34,.75,0,.14,.74,2.15),'parlor sofa back');
  for(const z of [-.98,.98])solid(box(sofa,m.wood,0,.55,z,.82,.40,.14),'parlor sofa arm');
  for(const [idx,z] of [-.62,0,.62].entries())box(sofa,[p.ochre,p.rose,p.paperTeal][idx],.12,.68,z,.18,.32,.46);
  // Draped woven serape throw over the south sofa arm & cushion
  box(sofa,p.cloth,-.04,.57,-.82,.64,.035,.46);
  box(sofa,p.cloth,-.38,.38,-.82,.035,.38,.46);
  for(const z of [-.96,-.68])box(sofa,p.gold,-.40,.22,z,.02,.08,.03);

  // Carved coffee table (x = -17.35, z = -20.3) with pan dulce, ceramic tea service & candles
  solid(box(parlor,m.wood,-17.35,.46,-20.3,.92,.08,1.35),'parlor coffee table');
  for(const dx of [-.36,.36])for(const dz of [-.54,.54])box(parlor,m.wood,-17.35+dx,.22,-20.3+dz,.08,.44,.08);
  box(parlor,p.paperTeal,-17.35,.505,-20.3,.46,.012,1.12);
  cylinder(parlor,p.terra,-17.35,.58,-20.58,.11,.18);
  cylinder(parlor,p.cream,-17.35,.52,-20.0,.18,.04);ball(parlor,p.bread,-17.35,.57,-20.0,.11,.06,.11);
  cylinder(parlor,p.wax,-17.20,.58,-20.30,.04,.14);ball(parlor,p.flame,-17.20,.68,-20.30,.024,.045,.024);

  // Side end table with warm glowing amber ceramic lamp beside south end of sofa (clear of entry walk)
  const parlorSide=new T.Group();parlorSide.name='Parlor side table and warm lamp';parlorSide.position.set(-15.35,0,-21.82);parlor.add(parlorSide);
  solid(cylinder(parlorSide,m.wood,0,.32,0,.28,.64),'parlor end table');
  box(parlorSide,m.wood,0,.64,0,.58,.06,.58);
  cylinder(parlorSide,p.terra,0,.78,0,.10,.22);
  mesh(parlorSide,new T.CylinderGeometry(.14,.25,.28,12),p.ochre,0,1.02,0);
  cylinder(parlorSide,p.flame,0,.92,0,.09,.06);

  // South wall low sideboard credenza between windows (x = -16.75, z = -23.12) with books, flowers & warm lamp
  const parlorCredenza=new T.Group();parlorCredenza.name='Parlor south credenza';parlorCredenza.position.set(-16.75,0,-23.08);parlor.add(parlorCredenza);
  solid(box(parlorCredenza,m.wood,0,.44,0,2.1,.88,.54),'parlor south credenza');
  box(parlorCredenza,domestic.timber,0,.90,0,2.2,.06,.60);
  for(const dx of [-.65,0,.65])box(parlorCredenza,p.woodLight,dx,.44,.28,.58,.68,.025);
  cylinder(parlorCredenza,p.terra,-.65,1.08,0,.11,.28);
  for(let f=0;f<5;f++)flower(parlorCredenza,p,-.65+Math.cos(f*1.2)*.09,1.25+(f%2)*.05,Math.sin(f*1.2)*.09,.08,f%2?p.orange:p.pink);
  cylinder(parlorCredenza,p.gold,.68,1.03,0,.08,.16);
  mesh(parlorCredenza,new T.CylinderGeometry(.11,.20,.22,12),p.cream,.68,1.22,0);
  cylinder(parlorCredenza,p.flame,.68,1.14,0,.06,.05);
  for(let b=0;b<4;b++)box(parlorCredenza,[p.teal,p.rose,p.ochre,p.cream][b],-.15+b*.11,1.00,0,.07,.18,.26);

  // Tall bookcase & corner fern in expanded NW parlor corner (x = -23.65, z = -17.52)
  const parlorShelf=new T.Group();parlorShelf.name='Parlor corner bookcase';parlorShelf.position.set(-23.65,0,-17.52);parlor.add(parlorShelf);
  solid(box(parlorShelf,m.wood,0,.92,0,1.28,1.84,.44),'parlor bookcase');
  for(const y of [.45,.92,1.38])box(parlorShelf,domestic.timber,0,y,.02,1.20,.05,.40);
  for(const y of [.64,1.10])for(let b=0;b<5;b++)box(parlorShelf,[p.terra,p.teal,p.ochre,p.rose,p.blue][b],-.42+b*.20,y,.04,.11,.28,.24);
  cylinder(parlorShelf,p.paperTeal,.32,1.56,.04,.10,.26);

  // Corner terracotta pots with tall foliage & woven throw basket
  pot(parlor,-24.12,.025,-22.92,.25,false);
  pot(parlor,-13.42,.025,-22.95,.23,false);
  solid(box(parlor,p.ochre,-14.32,.22,-22.95,.54,.44,.52),'parlor throw blanket basket');
  box(parlor,p.cloth,-14.32,.46,-22.95,.46,.08,.44);

  // Two equipale armchairs framing the expanded hearth & coffee table
  for(const [ax,az,rot] of [[-19.55,-22.25,0],[-20.65,-18.35,Math.PI*.78]] as const){
    const ch=new T.Group();ch.position.set(ax,0,az);ch.rotation.y=rot;parlor.add(ch);
    solid(cylinder(ch,p.terra,0,.24,0,.34,.44),'parlor equipale chair');
    box(ch,p.ochre,0,.47,0,.58,.10,.58);
    solid(box(ch,p.terra,0,.74,-.24,.58,.52,.12),'parlor equipale chair back');
  }
  buildPaintedPortrait(parlor,p,-18.8,1.95,-23.34,5,.58,.72,0);
  buildPaintedPortrait(parlor,p,-14.8,1.95,-23.34,2,.58,.72,0);
  // Central living room farol chandelier
  const parlorChandelier=new T.Group();parlorChandelier.name='Parlor wrought-iron chandelier';parlorChandelier.position.set(-16.75,2.78,-20.3);parlor.add(parlorChandelier);
  cylinder(parlorChandelier,p.iron,0,.28,0,.018,.56);cylinder(parlorChandelier,p.iron,0,0,0,.48,.04);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4,lx=Math.cos(a)*.44,lz=Math.sin(a)*.44;
    box(parlorChandelier,p.iron,lx/2,.05,lz/2,.46,.025,.025).rotation.y=-a;
    cylinder(parlorChandelier,p.window,lx,.09,lz,.07,.16);
    ball(parlorChandelier,p.flame,lx,.18,lz,.038,.065,.038);
  }
  for(let i=0;i<7;i++)box(parlor,[p.pink,p.ochre,p.paperTeal,p.orange][i%4],-19.5+i*.92,2.95,-20.3,.52,.32,.012);

  // =========================================================================
  // 3. NEW SOUTH-EAST VILLA MUSIC & READING COURTYARD SALON (x = -7.8 .. -3.85, z = -16.8 .. -8.9)
  // =========================================================================
  const salon=new T.Group();salon.name='Villa music and reading salon';room.add(salon);
  const sFloor=box(salon,domestic.terracotta,-5.825,-.065,-12.85,3.95,.13,7.9);sFloor.userData.floorHeight=0;
  const sArchThreshold=box(salon,m.limestone,-5.85,-.024,-16.80,2.25,.05,.44);sArchThreshold.userData.floorHeight=0;
  // Borders Dining room east wall at x = -7.92; east street facade at x = -3.85 has tall arched iron windows looking out to Calle de las Flores!
  // The salon is west of this street facade: its exterior trim must face east.
  // The symmetric window offsets preserve both openings when the frontage turns.
  frontage(salon,-3.85,-12.85,7.9,height,Math.PI/2,[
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
  for(const wz of [-14.75,-10.95]){
    box(salon,m.wood,-4.02,2.66,wz,.06,.05,1.82);
    for(const sz of [-.82,.82])box(salon,p.cloth,-4.02,1.76,wz+sz,.06,1.72,.22);
  }
  box(salon,m.wood,-5.825,2.62,-9.12,1.82,.05,.06);
  for(const sx of [-.82,.82])box(salon,p.cloth,-5.825+sx,1.76,-9.12,.22,1.65,.06);

  // Woven emerald & gold runner inside music salon
  box(salon,p.teal,-5.8,.012,-13.0,2.2,.024,4.2);
  for(const z of [-14.8,-11.2])box(salon,p.gold,-5.8,.026,z,2.1,.008,.10);

  // Upright carved wood Piano + bench along the west wall (x = -7.32, z = -13.2)
  const piano=new T.Group();piano.name='Family upright wooden piano';piano.position.set(-7.32,0,-13.2);piano.rotation.y=Math.PI/2;salon.add(piano);
  solid(box(piano,p.wood,0,.64,0,1.55,1.28,.56),'salon upright piano');
  box(piano,p.cream,0,.76,.28,1.38,.08,.24);
  for(let k=0;k<12;k++)box(piano,p.dark,-.60+k*.11,.81,.24,.035,.04,.14);
  box(piano,p.cream,0,1.08,.30,.46,.32,.02);
  candle(piano,p,-.56,1.29,-.05,.16);candle(piano,p,.56,1.29,-.05,.16);
  solid(box(piano,p.wood,0,.46,.62,.86,.08,.36),'piano bench');
  for(const x of [-.36,.36])box(piano,p.wood,x,.22,.62,.07,.44,.28);

  // Acoustic guitar standing on a wooden stand + music stand in the south corner (x = -4.65, z = -10.3)
  const gStand=new T.Group();gStand.position.set(-4.65,0,-10.3);gStand.rotation.y=-Math.PI*.75;salon.add(gStand);
  solid(cylinder(gStand,p.iron,0,.34,0,.22,.05),'guitar floor stand');
  ball(gStand,p.terra,0,.52,0,.20,.24,.07);ball(gStand,p.terra,0,.76,0,.15,.16,.065);
  box(gStand,p.wood,0,1.08,0,.06,.52,.04);cylinder(gStand,p.dark,0,.56,.07,.055,.01).rotation.x=Math.PI/2;
  for(let i=0;i<6;i++)line(gStand,p.gold,[v(-.02+i*.008,.44,.08),v(-.02+i*.008,1.32,.04)],.002);
  // Brass sheet-music stand + NE cozy reading armchair & warm floor lamp
  cylinder(salon,p.iron,-5.15,.58,-10.65,.016,1.12);cylinder(salon,p.iron,-5.15,.03,-10.65,.18,.04);
  box(salon,p.cream,-5.15,1.16,-10.65,.38,.28,.025).rotation.set(-.45,-.6,0);
  const salonChair=new T.Group();salonChair.name='Salon reading armchair';salonChair.position.set(-4.52,0,-9.58);salonChair.rotation.y=-Math.PI*.78;salon.add(salonChair);
  solid(box(salonChair,p.rose,0,.36,0,.76,.32,.76),'salon reading armchair');
  solid(box(salonChair,p.rose,0,.72,-.30,.76,.62,.16),'salon armchair back');
  for(const sx of [-.33,.33])solid(box(salonChair,p.rose,sx,.52,0,.12,.38,.74),'salon armchair arm');
  box(salonChair,p.ochre,0,.62,-.12,.38,.28,.12);
  const salonLamp=new T.Group();salonLamp.name='Salon reading floor lamp';salonLamp.position.set(-4.15,0,-10.12);salon.add(salonLamp);
  cylinder(salonLamp,p.gold,0,.03,0,.18,.05);cylinder(salonLamp,p.gold,0,.85,0,.02,1.65);
  mesh(salonLamp,new T.CylinderGeometry(.16,.28,.34,12),p.cream,0,1.65,0);cylinder(salonLamp,p.flame,0,1.56,0,.12,.06);

  // Tall corner bookshelf & potted palm + painted portraits + central chandelier
  solid(box(salon,m.wood,-6.95,.95,-9.5,1.45,1.9,.42),'salon family bookshelf');
  for(const yy of [.42,.88,1.34])for(let b=0;b<6;b++)box(salon,[p.terra,p.teal,p.rose,p.ochre,p.blue,p.cream][b%6],-7.45+b*.20,yy+.12,-9.42,.12,.28,.22);
  pot(salon,-7.45,.025,-16.25,.22,false);
  buildPaintedPortrait(salon,p,-7.74,1.95,-11.0,6,.56,.70,Math.PI/2);
  buildPaintedPortrait(salon,p,-7.74,1.95,-15.2,7,.56,.70,Math.PI/2);
  const salonChandelier=new T.Group();salonChandelier.name='Salon chandelier';salonChandelier.position.set(-5.825,2.78,-13.0);salon.add(salonChandelier);
  cylinder(salonChandelier,p.iron,0,.28,0,.016,.56);cylinder(salonChandelier,p.gold,0,0,0,.38,.035);
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3,lx=Math.cos(a)*.34,lz=Math.sin(a)*.34;
    cylinder(salonChandelier,p.window,lx,.08,lz,.06,.14);ball(salonChandelier,p.flame,lx,.16,lz,.032,.05,.032);
  }

  // Animated young girl pianist seated squarely on the salon piano bench facing the upright keys
  let pianist:ReturnType<typeof createEverydayResident>|undefined;
  let parlorGuest:ReturnType<typeof createEverydayResident>|undefined;
  if(dynamicRoot){
    const pScale=.80;
    pianist=createEverydayResident(p,p.rose,7);
    pianist.group.name='Girl playing piano in music salon';pianist.group.userData.householdGreetingRole='music';pianist.group.userData.floorHeight=0;pianist.group.userData.householdSeated=true;
    pianist.group.scale.setScalar(pScale);
    pianist.group.position.set(-6.70,.46-.84*pScale,-13.2);
    pianist.group.rotation.y=-Math.PI/2;
    pianist.legs.forEach(l=>{l.rotation.x=-1.45;});
    pianist.knees.forEach(k=>{k.rotation.x=1.45;});
    pianist.arms.forEach(a=>{a.rotation.x=-.95;});
    pianist.elbows.forEach(e=>{e.rotation.x=-.62;});
    dynamicRoot.add(pianist.group);

    parlorGuest=createEverydayResident(p,p.paperTeal,4,{skirt:false});
    parlorGuest.group.name='Relative relaxing in west hearth parlor';parlorGuest.group.userData.householdGreetingRole='conversation';parlorGuest.group.userData.floorHeight=0;parlorGuest.group.userData.householdSeated=true;
    parlorGuest.group.position.set(-15.55,-.35,-20.3);
    parlorGuest.group.rotation.y=-Math.PI/2;
    parlorGuest.legs.forEach(l=>{l.rotation.x=-1.43;});
    parlorGuest.knees.forEach(k=>{k.rotation.x=1.43;});
    parlorGuest.arms.forEach(a=>{a.rotation.x=-.45;});
    parlorGuest.elbows.forEach(e=>{e.rotation.x=-.65;});
    dynamicRoot.add(parlorGuest.group);

    dynamicRoot.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  }

  const houseLife=dynamicRoot?createHouseholdLife(dynamicRoot,p,[
    {name:'Foyer relative sharing a story',x:-6.9,z:-24.57,floor:0,yaw:0,role:'conversation',variant:21,seat:.56},
    {name:'Foyer relative reading a keepsake',x:-5.9,z:-24.57,floor:0,yaw:0,role:'reading',variant:22,seat:.56},
    {name:'Foyer visitor enjoying the gathering',x:-9.15,z:-24.1,floor:0,yaw:0,role:'conversation',variant:23,seat:.50},
    {name:'Parlor relative in conversation west',x:-20.2,z:-18.05,floor:0,yaw:Math.PI,role:'conversation',variant:24,seat:.50},
    {name:'Parlor relative in conversation east',x:-18.9,z:-18.05,floor:0,yaw:Math.PI,role:'conversation',variant:25,seat:.50},
    {name:'Parlor relative reading a family book',x:-20.1,z:-22.55,floor:0,yaw:0,role:'reading',variant:26,seat:.50},
  ]):undefined;
  // Additional seats sit at the room edges, clear of the measured through-routes.
  for(const [x,z,yaw] of [[-9.15,-24.1,0],[-20.2,-18.05,Math.PI],[-18.9,-18.05,Math.PI],[-20.1,-22.55,0]]){
    const chair=new T.Group();chair.position.set(x,0,z);chair.rotation.y=yaw;room.add(chair);
    solid(box(chair,m.wood,0,.45,0,.62,.10,.62),'household gathering chair');
    for(const xx of [-.25,.25])for(const zz of [-.25,.25])box(chair,m.wood,xx,.20,zz,.06,.40,.06);
    box(chair,m.wood,0,.77,-.27,.62,.54,.07);
  }
  const salonCenter=new T.Vector3(-12,1.5,-16.5);
  room.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='home';});
  fitDomesticFloorUV(room);
  const pianistAttention=createResidentAttention([-6.7,0,-13.2],-Math.PI/2,7),parlorAttention=createResidentAttention([-15.55,0,-20.3],-Math.PI/2,4);let lastGreetingTime=0;
  return {
    update(time:number,motion:boolean,camera?:T.Vector3){
      if(!motion||!Number.isFinite(time)||(camera&&camera.distanceToSquared(salonCenter)>42*42))return;
      const greetingDt=Math.max(0,Math.min(.08,time-lastGreetingTime));lastGreetingTime=time;
      houseLife?.update(time,motion,camera);
      if(pianist){
        const beat=time*4.6;
        pianist.torso.rotation.z=Math.sin(time*1.8)*.045;
        pianist.head.rotation.y=camera?pianistAttention.update(greetingDt,camera).headYaw:Math.sin(time*1.3)*.12;
        pianist.head.rotation.x=.08+Math.sin(time*2.2)*.035;
        pianist.arms[0].rotation.x=-.92+Math.sin(beat)*.08;
        pianist.arms[1].rotation.x=-.92+Math.cos(beat*.9)*.08;
        pianist.arms[0].rotation.z=-.12+Math.sin(beat*.5)*.14;
        pianist.arms[1].rotation.z=.12-Math.cos(beat*.45)*.14;
        pianist.elbows[0].rotation.x=-.58-Math.abs(Math.sin(beat*1.4))*.16;
        pianist.elbows[1].rotation.x=-.58-Math.abs(Math.cos(beat*1.3))*.16;
      }
      if(parlorGuest){
        const greeting=camera?parlorAttention.update(greetingDt,camera):null;parlorGuest.head.rotation.y=greeting?.headYaw??Math.sin(time*.85)*.14;parlorGuest.arms[0].rotation.x=-.45-(greeting?.wave??0)*.7;
        parlorGuest.torso.rotation.z=Math.sin(time*.6)*.025;
      }
    }
  };
}
