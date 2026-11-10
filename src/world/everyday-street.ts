import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,line,mesh} from './objects';
import {createTownMaterials} from './town-materials';
import {createEverydayResident} from './everyday-resident';

/** Original compact cars and street infrastructure, in real metre-based proportions. */
export function buildEverydayStreet(parent:T.Group,p:Palette){
 const root=new T.Group();root.name='Everyday street details';parent.add(root);
 const town=createTownMaterials(p),rubber=new T.MeshStandardMaterial({color:'#252622',roughness:.94}),chrome=new T.MeshStandardMaterial({color:'#b1afa4',metalness:.75,roughness:.29});
 const glass=new T.MeshStandardMaterial({color:'#29413f',metalness:.18,roughness:.18,side:T.DoubleSide});
 const red=new T.MeshStandardMaterial({color:'#873b31',roughness:.3}),light=new T.MeshStandardMaterial({color:'#dcd5ae',roughness:.24});
 const tireGeo=new T.TorusGeometry(.245,.078,8,28),rimGeo=new T.CylinderGeometry(.17,.17,.035,16);
 const solid=<O extends T.Object3D>(o:O,name:string):O=>{o.userData.solid=name;return o;};
 function car(x:number,z:number,color:string,compact=false,hoodOpen=false){
  const g=new T.Group();g.name=compact?'Parked blue compact car':'Parked cream family sedan';g.position.set(x,.02,z);g.rotation.y=Math.PI/2;root.add(g);
  const paint=new T.MeshStandardMaterial({color,metalness:.2,roughness:.38});
  const body=new T.Shape();body.moveTo(-2.02,.42);body.lineTo(-1.97,.82);body.quadraticCurveTo(-1.67,.94,-.95,.95);
  body.lineTo(-.59,compact?1.49:1.42);body.quadraticCurveTo(.05,compact?1.61:1.49,.69,compact?1.49:1.42);
  body.lineTo(1.18,.92);
  if(hoodOpen){
   // Recessed open engine bay cavity along the front (x>1.18 in profile space -> z>1.18 in car space)
   body.lineTo(1.22,.56);body.lineTo(1.94,.56);body.lineTo(2.02,.80);
  }else{
   body.quadraticCurveTo(1.8,.9,2.02,.8);
  }
  body.lineTo(2.02,.42);body.lineTo(1.7,.38);
  for(let i=1;i<=12;i++){const a=i*Math.PI/12;body.lineTo(1.32+Math.cos(a)*.38,.38+Math.sin(a)*.38);}
  body.lineTo(-.88,.38);for(let i=1;i<=12;i++){const a=i*Math.PI/12;body.lineTo(-1.26+Math.cos(a)*.38,.38+Math.sin(a)*.38);}body.closePath();
  const skin=new T.ExtrudeGeometry(body,{depth:1.53,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:2,steps:1,curveSegments:10});skin.translate(0,0,-.765);
  const profile=new T.Group();profile.rotation.y=Math.PI/2;g.add(profile);solid(mesh(profile,skin,paint,0,0,0),'parked car body');
  if(hoodOpen){
   // Engine bay internals & raised propped hood panel
   const bay=new T.Group();bay.name='Open car engine bay';g.add(bay);
   box(bay,p.dark,0,.58,1.56,1.32,.14,.84);
   box(bay,chrome,0,.74,1.52,.44,.22,.46); // cast engine block & intake
   for(let i=0;i<4;i++)cylinder(bay,p.iron,0,.86,1.34+i*.11,.055,.04); // cylinders / manifold
   box(bay,p.dark,-.42,.72,1.62,.24,.16,.20); // battery housing
   box(bay,red,-.34,.81,1.62,.06,.02,.06); // positive terminal
   cylinder(bay,chrome,.34,.72,1.66,.09,.16).rotation.x=Math.PI/2; // alternator
   box(bay,p.iron,0,.72,1.92,.96,.24,.06); // radiator & fan shroud
   line(bay,p.iron,[new T.Vector3(.42,.74,1.88),new T.Vector3(.42,1.22,1.52)],.014); // hood prop rod
   const hood=box(bay,paint,0,1.24,1.44,1.48,.04,.82);hood.rotation.x=-.62; // raised open hood
  }
  box(g,rubber,0,.31,0,1.25,.16,2.85);
  for(const zz of [-1.32,1.26])box(g,rubber,0,.31,zz,1.61,.10,.11);
  const polygons=[[[ -.84,1.005],[-.54,1.365],[-.06,1.39],[-.06,1.01]],[[.015,1.01],[.015,1.39],[.62,1.37],[1.02,1.01]]];
  for(const side of [-1,1]){
   for(const points of polygons){const shape=new T.Shape(points.map(([xx,yy])=>new T.Vector2(xx,yy)));mesh(profile,new T.ShapeGeometry(shape),glass,0,0,side*.823);}
   box(profile,p.iron,-.025,1.2,side*.832,.035,.43,.017);
   // Door shuts, sill trim and a small fuel flap make the body read as a car
   // assembled from panels, including from the pedestrian side of the street.
   for(const points of [[[-.94,.91],[-.99,.60],[-.06,.57],[-.06,.96]],[[.01,.96],[.01,.57],[1.05,.60],[1.12,.91]]])line(profile,p.iron,points.map(([x,y])=>new T.Vector3(x,y,side*.832)),.006);
   mesh(profile,new T.TorusGeometry(.058,.005,4,16),chrome,-1.61,.83,side*.832);
   box(profile,chrome,-.2,.91,side*.837,.2,.026,.022);box(profile,chrome,.77,.91,side*.837,.17,.026,.022);
   for(const zz of [-1.32,1.26]){
    const tire=mesh(g,tireGeo,rubber,side*.805,.34,zz);tire.rotation.y=Math.PI/2;
    const rim=mesh(g,rimGeo,chrome,side*.883,.34,zz);rim.rotation.z=Math.PI/2;
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ball(g,p.dark,side*.907,.34+Math.sin(a)*.105,zz+Math.cos(a)*.105,.008,.022,.022);}
   }
   const mirror=ball(g,paint,side*.94,1.11,.68,.13,.065,.07);solid(mirror,'car side mirror');
   cylinder(g,p.iron,side*.85,1.09,.68,.014,.15).rotation.z=Math.PI/2;
   box(g,chrome,side*.834,.54,0,.025,.055,2.08);
  }
  const windshield=box(g,glass,0,1.22,.77,1.44,.022,.55);windshield.rotation.x=.92;
  const rear=box(g,glass,0,1.2,-.935,1.41,.022,.55);rear.rotation.x=-.8;
  for(const xx of [-.53,.53]){
   ball(g,light,xx,.75,1.995,.14,.125,.025);ball(g,red,xx,.74,-1.997,.16,.07,.025);
   const ring=mesh(g,new T.TorusGeometry(.14,.014,5,20),chrome,xx,.75,2.01);ring.scale.y=.88;
  }
  for(const zz of [-2.055,2.055])box(g,chrome,0,.48,zz,1.64,.085,.08);
  box(g,p.dark,0,.63,2.026,.61,.16,.022);for(let i=0;i<7;i++)box(g,chrome,-.27+i*.09,.63,2.044,.02,.12,.014);
  box(g,p.cream,0,.46,-2.104,.42,.11,.015);
  for(const zz of [-2.116,2.106]){
   box(g,p.cream,0,.47,zz,.40,.10,.012);
   for(let i=0;i<5;i++)box(g,p.iron,-.12+i*.06,.47,zz+Math.sign(zz)*.008,.025,.036,.008);
  }
  line(g,p.iron,[new T.Vector3(.59,1.45,-.62),new T.Vector3(.59,1.88,-.69)],.005);
  if(!compact){
   // A modest roof carrier and tied parcel connect the family car to daily errands.
   for(const xx of [-.55,.55]){
    for(const zz of [-.57,.49])box(g,chrome,xx,1.52,zz,.055,.16,.075);
    box(g,chrome,xx,1.62,-.04,.04,.04,1.30);
   }
   for(const zz of [-.57,.49])box(g,chrome,0,1.62,zz,1.14,.035,.035);
   box(g,town.wood,0,1.76,-.04,.80,.24,.66);box(g,p.cloth,0,1.89,-.04,.81,.025,.67);
   for(const xx of [-.27,.27])line(g,p.iron,[new T.Vector3(xx,1.62,-.41),new T.Vector3(xx,1.91,-.38),new T.Vector3(xx,1.91,.30),new T.Vector3(xx,1.62,.33)],.009);
  }
  line(g,p.iron,[new T.Vector3(-.53,1.055,.99),new T.Vector3(-.13,1.16,.81)],.009);
  line(g,p.iron,[new T.Vector3(.06,1.055,.99),new T.Vector3(.44,1.16,.81)],.009);
 }
 car(-41,-46.8,'#d8cbb0',false,true);car(-32,-46.8,'#35566a',true);
 // Neighborhood mechanic leaning beside the propped-open engine bay with a chrome wrench & toolbox
 const mechMat=new T.MeshStandardMaterial({color:'#35526f',roughness:.88});
 const mechanic=createEverydayResident(p,mechMat,2);
 mechanic.group.name='Neighborhood car mechanic';
 mechanic.group.position.set(-39.28,.02,-45.58);
 mechanic.group.rotation.y=Math.PI*.84;
 mechanic.group.scale.setScalar(.96);
 root.add(mechanic.group);
 mechanic.torso.rotation.x=.22;mechanic.head.rotation.x=.24;
 mechanic.arms[0].rotation.set(-1.12,0,.18);mechanic.elbows[0].rotation.x=-.35;
 mechanic.arms[1].rotation.set(-1.05,0,-.12);mechanic.elbows[1].rotation.x=-.42;
 const wrench=box(mechanic.elbows[1],chrome,.01,-.26,.07,.018,.022,.22);wrench.rotation.x=.2;
 box(root,red,-38.55,.16,-45.42,.42,.26,.24);box(root,chrome,-38.55,.30,-45.42,.20,.03,.03);
 // Explicit supported kerbs and open road crossings, never a wall across the tour.
 for(const [x,w] of [[-44,12],[-27,6]]){
  box(root,town.limestone,x,.11,-47.95,w,.18,.24);box(root,town.limestone,x,.11,-43.1,w,.18,.24);
 }
 for(const x of [-46.2,-35.5,-25]){
  box(root,town.iron,x,.048,-47.6,.73,.024,.27);
  for(let i=0;i<8;i++)box(root,town.limestone,x-.31+i*.087,.064,-47.6,.025,.008,.23);
 }
 // A complete bicycle rests by the arcade corner; front wheel and handlebars align.
 const bike=new T.Group();bike.position.set(-47,.05,-40.3);root.add(bike);solid(bike,'parked bicycle');
 const bikePaint=new T.MeshStandardMaterial({color:'#7e4e37',roughness:.65,metalness:.18});
 for(const x of [-.64,.64]){
  mesh(bike,new T.TorusGeometry(.34,.027,6,28),rubber,x,.36,0);
  mesh(bike,new T.TorusGeometry(.305,.012,4,24),chrome,x,.36,0);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;line(bike,chrome,[new T.Vector3(x,.36,0),new T.Vector3(x+Math.cos(a)*.3,.36+Math.sin(a)*.3,0)],.003);}
 }
 const b=(x:number,y:number,z=0)=>new T.Vector3(x,y,z);
 for(const points of [[b(-.64,.36),b(-.22,.82),b(.03,.36),b(-.64,.36)],[b(-.22,.82),b(.44,.87),b(.03,.36)],[b(.44,.87),b(.64,.36)],[b(-.22,.82),b(-.3,1.01)]])line(bike,bikePaint,points,.023);
 box(bike,p.dark,-.3,1.02,0,.26,.055,.14);line(bike,chrome,[b(.44,.87),b(.43,1.08),b(.43,1.1,-.22),b(.43,1.1,.22)],.018);
 cylinder(bike,chrome,.03,.36,0,.065,.13).rotation.x=Math.PI/2;
 line(bike,p.iron,[b(.03,.36,-.12),b(.16,.36,-.12)],.014);box(bike,p.dark,.16,.36,-.12,.12,.025,.07);
 root.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone='plazuela-street';});
}
