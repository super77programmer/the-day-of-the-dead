import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,mesh} from './objects';
import {createDomesticSurfaces} from './domestic-surfaces';
import {createTownBuilder} from './town-houses';
import {createTownMaterials} from './town-materials';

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
  // The ridge and gables meet the plaster walls; there is no hovering roof edge.
  const ridge=mesh(roof,new T.CylinderGeometry(.115,.115,width+.08,8),m.roof,0,eave+rise+.065,0);ridge.rotation.z=Math.PI/2;
  const triangle=new T.Shape();triangle.moveTo(-half,eave-.07);triangle.lineTo(half,eave-.07);triangle.lineTo(0,eave+rise-.025);triangle.closePath();
  const gableGeo=new T.ExtrudeGeometry(triangle,{depth:.12,bevelEnabled:false});
  for(const side of [-1,1]){const gable=mesh(roof,gableGeo,m.plaster,side*(width/2-.12),0,0);gable.rotation.y=Math.PI/2;gable.userData.solid='family home roof gable';}
  roof.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone=zone;});
}

/** The original ofrenda is retained by the caller inside this complete household room. */
export function buildEntranceHome(staticRoot:T.Group,p:Palette):void {
  const room=new T.Group();room.name='Family home entrance and ofrenda room';staticRoot.add(room);
  const {m,solid,frontage,wall,pot,lantern}=createTownBuilder(room,p),domestic=createDomesticSurfaces(p),height=3.35;
  const floor=box(room,domestic.terracotta,-8.2,-.065,-21.05,9.0,.13,8.5);floor.name='Entrance home complete ground floor';floor.userData.floorHeight=0;
  // A broad, flush stone threshold supports the unchanged opening door leaves.
  const threshold=box(room,m.limestone,-3.67,-.025,-21,.63,.05,4.5);threshold.name='Entrance home flush street threshold';threshold.userData.floorHeight=0;
  frontage(room,-8.2,-25.3,9,height,Math.PI,[{x:-1.7,bottom:1.06,top:2.46,width:1.18,kind:'window'},{x:1.2,bottom:1.06,top:2.46,width:1.18,kind:'window'}],'entrance home south wall');
  frontage(room,-12.7,-21.05,8.5,height,-Math.PI/2,[{x:2.85,bottom:1.08,top:2.47,width:.92,kind:'window'},{x:-2.85,bottom:1.08,top:2.47,width:.92,kind:'window'}],'entrance home west wall');
  frontage(room,-8.2,-16.8,9,height,0,[{x:-2.15,bottom:0,top:2.86,width:2.7,kind:'open'}],'entrance home dining doorway wall');
  // The 4.5 m original double door remains operable, now under a domestic lintel.
  const east=new T.Group();east.position.set(-3.85,0,-21.05);east.rotation.y=-Math.PI/2;room.add(east);
  wall(east,-3.25,height/2,0,2,height,.32,'entrance home street wall');
  wall(east,3.3,height/2,0,1.9,height,.32,'entrance home street wall');
  solid(box(east,m.plaster,.05,3.24,0,4.5,.22,.32),'entrance home door lintel');
  for(const x of [-2.2,2.3])solid(box(east,m.wood,x,1.55,.015,.12,3.1,.37),'entrance home timber door jamb');
  box(east,m.wood,.05,3.14,.015,4.62,.12,.37);
  for(const x of [-11.75,-8.95])solid(box(room,m.wood,x,1.43,-16.83,.10,2.86,.36),'entrance dining doorway timber jamb');
  box(room,m.wood,-10.35,2.91,-16.83,2.9,.14,.36);
  const ceiling=solid(box(room,domestic.plaster,-8.2,3.35,-21.05,9,.12,8.5),'entrance home domestic ceiling');ceiling.name='Entrance ceiling at domestic height';
  for(let x=-12.45;x<-3.9;x+=.72)box(room,m.wood,x,3.19,-21.05,.10,.18,8.45);
  for(const z of [-25.05,-17.05])box(room,m.wood,-8.2,3.14,z,8.7,.18,.13);
  buildHomeRoof(room,p,-8.2,-21.05,9.38,8.91,3.48,.66,'home');

  // Authentic Mexican cultural villa surfaces: Talavera tile wainscoting frieze, carved niche & warm farol sconces.
  for(const [cx,cz,w,d] of [[-8.2,-25.16,8.6,.016],[-6.1,-16.94,4.2,.016],[-12.56,-21.05,.016,8.1]] as const){
    box(room,domestic.talavera,cx,.96,cz,w,.22,d);
    box(room,p.terra,cx,.84,cz,w+.02,.04,d+.008);
    box(room,p.gold,cx,1.08,cz,w+.02,.03,d+.008);
  }
  for(const x of [-12.05,-8.65]){
    lantern(room,x,2.22,-17.28);
    box(room,domestic.talavera,x,2.25,-16.95,.28,.36,.02);
  }
  // Festive woven papel picado strip draped cleanly along the ceiling joists above head height.
  for(let i=0;i<11;i++){
    const px=-12.0+i*.78,sag=Math.sin(i/10*Math.PI)*.14;
    box(room,[p.pink,p.paperTeal,p.orange,p.ochre,p.purple][i%5],px,2.96-sag,-18.8,.52,.36,.012);
    box(room,p.gold,px,2.96-sag,-23.2,.52,.36,.012);
  }

  // A real sitting/preparation corner leaves the altar approach and both doors open.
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
  const cabinet=new T.Group();cabinet.name='Household preparation cabinet';cabinet.position.set(-5.9,0,-17.3);room.add(cabinet);
  solid(box(cabinet,m.wood,0,.48,0,2.15,.91,.58),'entrance preparation cabinet');
  box(cabinet,domestic.timber,0,.97,0,2.25,.08,.65);
  for(const x of [-.51,.51]){box(cabinet,p.wood,x,.48,-.301,.93,.72,.028);ball(cabinet,m.iron,x+.28,.54,-.332,.025);}
  for(let i=0;i<4;i++)cylinder(cabinet,i%2?p.cream:p.teal,-.62,1.03+i*.022,0,.19,.022);
  cylinder(cabinet,p.terra,.63,1.14,0,.125,.29);cylinder(cabinet,p.terra,.63,1.31,0,.07,.09);
  cylinder(cabinet,p.dark,-.26,1.15,.08,.10,.26);cylinder(cabinet,p.gold,-.26,1.29,.08,.06,.04);
  box(cabinet,p.cream,.05,1.025,.03,.46,.025,.33);box(cabinet,p.cloth,.05,1.054,.03,.42,.032,.29);
  // Hand-painted Talavera decorative plate displayed above the household cabinet.
  cylinder(room,domestic.talavera,-5.9,1.88,-16.95,.31,.03).rotation.x=Math.PI/2;
  cylinder(room,p.gold,-5.9,1.88,-16.94,.22,.02).rotation.x=Math.PI/2;
  // Ordinary household storage: a low basket, coat pegs, slippers and a switch.
  solid(box(room,p.ochre,-4.55,.22,-24.54,.53,.44,.60),'entrance woven storage basket');
  for(const y of [.09,.18,.27,.36])box(room,m.wood,-4.55,y,-24.225,.50,.015,.018);
  box(room,p.cream,-4.55,.48,-24.54,.46,.09,.51);
  box(room,m.wood,-4.09,1.72,-17.68,.05,.10,.69);
  for(const z of [-17.92,-17.48])ball(room,m.iron,-4.02,1.72,z,.035);
  box(room,p.paperTeal,-4.01,1.33,-17.57,.045,.66,.31);
  for(const x of [-7.32,-7.08])ball(room,p.wood,x,.042,-24.31,.09,.04,.19);
  box(room,p.cream,-4.04,1.22,-23.66,.045,.13,.09);box(room,m.iron,-4.01,1.22,-23.66,.012,.07,.04);
  // A few living plants and fixtures belong to the building rather than a prop border.
  pot(room,-9.85,.025,-24.77,.24,false);pot(room,-12.07,.025,-17.55,.22);
  for(let i=0;i<6;i++){const a=i*2.4,leaf=ball(room,i%2?m.leaf:p.green,-9.85+Math.cos(a)*.13,.79+(i%3)*.15,-24.77+Math.sin(a)*.13,.055,.28,.035);leaf.rotation.z=Math.cos(a)*.6;}
  lantern(east,-3.15,2.44,.17);lantern(east,3.08,2.44,.17);
  // Soft, flush Oaxacan woven textile lies in the open entrance rather than interrupting the petal lane.
  box(room,p.cloth,-5.18,.009,-21,1.34,.018,2.24);
  for(const z of [-21.98,-20.02])box(room,p.gold,-5.18,.021,z,1.25,.006,.035);
  for(const z of [-21.6,-20.4])box(room,p.paperTeal,-5.18,.020,z,1.25,.005,.04);
  room.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='home';});
}
