import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,candle,cylinder,flower,mesh} from './objects';
import {createDomesticSurfaces} from './domestic-surfaces';
import {createTownBuilder} from './town-houses';
import {buildHomeRoof} from './entrance-home';
import {createEverydayResident} from './everyday-resident';
import {labelHouseholdContacts,reachHouseholdHand} from './family-home';

/** A supported upper storey: stair passage, children's lounge and family bedroom. */
export function buildUpperHome(staticRoot:T.Group,dynamic:T.Group,p:Palette) {
  const hall=new T.Group(),playroom=new T.Group(),ground=new T.Group(),living=new T.Group(),bedroom=new T.Group(),lounge=new T.Group();
  hall.name='Home stair hall';playroom.name='Upstairs playroom';ground.name='Ground-floor kitchen and sitting room';living.name='Children playing upstairs';
  bedroom.name='Upstairs family bedroom';lounge.name='Upstairs shared lounge';
  staticRoot.add(hall,playroom,ground,bedroom,lounge);dynamic.add(living);
  const domestic=createDomesticSurfaces(p),t=createTownBuilder(hall,p),{m,frontage}=t,upper=3.3,rise=upper/18,run=.3;
  const solid=<O extends T.Object3D>(object:O,name:string):O=>{object.userData.solid=name;return object;};
  const wall=(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,name:string)=>solid(box(parent,m.plaster,x,y,z,w,h,d),name);
  const floor=(parent:T.Group,name:string,x:number,y:number,z:number,w:number,d:number)=>{
    const slab=box(parent,y?domestic.timber:domestic.terracotta,x,y-.09,z,w,.18,d);slab.name=name;
    // Floor slabs and treads deliberately have no horizontal-obstacle marker.
    slab.userData.floorHeight=y;return slab;
  };

  floor(hall,'Ground stair hall floor',-15.5,0,-12.225,4.6,8.85);
  floor(hall,'North stair landing',-15.5,upper,-8.3,4.6,1);
  floor(hall,'Upstairs bedroom and lounge passage',-14,upper,-12.65,1.6,7.7);
  floor(playroom,'Playroom upper floor',-20.4,upper,-12.225,5.2,8.85);
  floor(bedroom,'Bedroom supported upper floor',-10.5,upper,-14.525,5.4,4.05);
  floor(lounge,'Lounge supported upper floor',-10.5,upper,-10.2,5.4,4.6);
  floor(ground,'Kitchen and sitting room ground floor',-20.4,0,-12.225,5.2,8.85);
  solid(box(playroom,domestic.plaster,-20.4,6.35,-12.225,5.2,.14,8.85),'playroom domestic ceiling');
  solid(box(hall,domestic.plaster,-15.5,6.35,-12.225,4.6,.14,8.85),'stair hall upper ceiling');
  for(let x=-22.65;x<-13.2;x+=.7){const parent=x<-17.8?playroom:hall;box(parent,m.wood,x,6.20,-12.225,.09,.18,8.55);}
  solid(box(bedroom,domestic.plaster,-10.5,6.35,-14.525,5.4,.14,4.05),'bedroom domestic ceiling');
  solid(box(lounge,domestic.plaster,-10.5,6.35,-10.2,5.4,.14,4.6),'lounge domestic ceiling');
  buildHomeRoof(playroom,p,-15.4,-12.225,15.43,9.10,6.48,.76,'upper-home');
  // The former viewing platform is a normal passage to two practical rooms.
  // Both openings have a continuous floor and a full-height clear doorway.
  const eastShell=new T.Group();eastShell.position.y=upper;bedroom.add(eastShell);
  frontage(eastShell,-13.08,-12.225,8.65,3.06,-Math.PI/2,[
    {x:-2.475,bottom:0,top:2.55,width:1.40,kind:'open'},
    {x:.525,bottom:0,top:2.55,width:1.40,kind:'open'},
  ],'upstairs bedroom and lounge corridor wall');
  wall(bedroom,-10.5,4.83,-12.5,5.4,3.06,.16,'bedroom partition for privacy');
  for(const z of [-16.38,-12.60])box(bedroom,m.wood,-10.5,3.41,z,5.08,.22,.045);
  box(bedroom,m.wood,-7.99,3.41,-14.53,.045,.22,3.70);
  box(lounge,m.wood,-7.99,3.41,-10.22,.045,.22,4.30);
  box(lounge,m.wood,-10.5,3.41,-8.05,5.08,.22,.045);
  for(let i=0;i<18;i++){
    const height=(i+1)*rise,z=-14.2+(i+.5)*run;
    const step=box(hall,m.plaster,-16.2,(height-.028)/2,z,1.76,height-.028,run-.002);
    step.name=`Stair tread ${i+1}`;step.userData.floorHeight=height;
    // Continuous tread tops eliminate support cracks while vertical offsets eliminate z-fighting.
    box(hall,p.terra,-16.2,height-.014,z,1.76,.028,run);
    box(hall,p.cream,-16.2,height-.027,z-run/2-.008,1.78,.046,.024);
    for(const x of [-16.78,-16.45,-15.95,-15.62])box(hall,p.ochre,x,height+.0015,z-.003,.012,.003,.24);
    for(const [tx,mat] of [[-16.72,domestic.talavera],[-16.2,i%2?p.teal:p.ochre],[-15.68,domestic.talavera]] as const){
      const tile=box(hall,mat,tx,height-rise/2,z-run/2-.005,.38,.105,.006);tile.name='Glazed stair riser accent';
    }
  }
  // This wing reaches the ground on all sides. Its upper floor is also the real
  // 3.12 m kitchen ceiling, rather than a playroom hovering beside the stairs.
  frontage(ground,-22.9,-12.225,8.85,upper,-Math.PI/2,[-2.5,2.5].map(x=>({x,bottom:1.10,top:2.48,width:1.12,kind:'window' as const})),'kitchen sitting west exterior wall');
  for(const [z,angle] of [[-16.55,Math.PI],[-7.9,0]])frontage(ground,-20.4,z,5.2,upper,angle,[-1.45,1.45].map(x=>({x,bottom:1.12,top:2.48,width:.88,kind:'window' as const})),'kitchen sitting end exterior wall');
  const shared=frontage(hall,-17.8,-12.225,8.85,upper,-Math.PI/2,[
    {x:-3.04,bottom:0,top:2.56,width:1.10,kind:'open'},
    {x:.72,bottom:1.25,top:2.47,width:1.34,kind:'window'},
  ],'stair hall kitchen ground wall');
  // Closed glazed kitchen door provides a believable private-room connection
  // while retaining the existing visitor walking envelope exactly.
  const kitchenDoor=new T.Group();kitchenDoor.name='Glazed private kitchen door';shared.add(kitchenDoor);solid(kitchenDoor,'closed kitchen timber and glass door');
  for(const x of [-3.50,-2.58])box(kitchenDoor,m.wood,x,1.27,0,.10,2.54,.085);
  box(kitchenDoor,m.wood,-3.04,2.49,0,1.02,.10,.085);
  box(kitchenDoor,m.wood,-3.04,1.25,0,1.02,.11,.085);
  box(kitchenDoor,p.wood,-3.04,.62,0,.92,1.16,.075);
  box(kitchenDoor,p.water,-3.04,1.86,0,.82,1.11,.025);
  for(const x of [-3.31,-3.04,-2.77])box(kitchenDoor,m.wood,x,1.86,0,.032,1.12,.055);
  for(const side of [-1,1])ball(kitchenDoor,m.iron,-2.65,1.04,side*.065,.027);
  for(const [z,angle] of [[-16.55,Math.PI],[-7.9,0]])frontage(hall,-15.5,z,4.6,6.36,angle,[
    {x:.25,bottom:1.2,top:2.58,width:1.20,kind:'window'},
    {x:.25,bottom:4.23,top:5.65,width:1.20,kind:'window'},
  ],'stair hall end exterior wall');
  const upperShell=new T.Group();upperShell.position.y=upper;playroom.add(upperShell);
  frontage(upperShell,-22.9,-12.225,8.85,3.06,-Math.PI/2,[-2.7,2.75].map(x=>({x,bottom:1.00,top:2.40,width:1.10,kind:'window' as const})),'playroom west exterior wall');
  frontage(upperShell,-20.4,-16.55,5.2,3.06,Math.PI,[{x:-1.62,bottom:1.05,top:2.42,width:.90,kind:'window'}],'playroom south exterior wall');
  frontage(upperShell,-20.4,-7.9,5.2,3.06,0,[{x:-.3,bottom:.92,top:2.44,width:1.74,kind:'window'}],'playroom north exterior wall');
  wall(playroom,-17.8,4.83,-13.625,.18,3.06,5.85,'playroom east wall');
  // A broad opening connects the children's room to the shared stair landing.
  solid(box(playroom,m.wood,-17.8,4.75,-10.745,.24,2.9,.09),'playroom landing timber jamb');
  box(playroom,m.wood,-17.8,6.12,-9.3,.24,.12,2.8);
  for(const x of [-22.77,-17.91])box(playroom,m.wood,x,3.41,-12.8,.045,.22,7.3);
  box(playroom,m.wood,-20.4,3.41,-16.42,4.9,.22,.045);
  for(const z of [-16.38,-8.12])box(playroom,m.wood,-20.4,6.12,z,4.95,.14,.16);
  for(const x of [-22.77,-17.91])box(playroom,m.wood,x,6.12,-12.2,.12,.14,8.2);
  for(const z of [-16.38,-8.12])box(hall,m.wood,-15.5,3.25,z,4.3,.15,.12);

  // Slender ironwork leaves the dining-room sightline open. A single top rail
  // follows each pitch; individual spindles land on the actual stepped treads.
  const rail=(x1:number,z1:number,y1:number,x2:number,z2:number,y2:number,name:string)=>{
    const a=new T.Vector3(x1,y1,z1),b=new T.Vector3(x2,y2,z2),length=a.distanceTo(b);
    const beam=box(hall,p.iron,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,.038,length,.038);
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
    return solid(beam,name);
  };
  const guard=(x:number,z1:number,z2:number,base1:number,base2:number,name:string)=>{
    rail(x,z1,base1+1.02,x,z2,base2+1.02,name);
    const count=Math.ceil(Math.abs(z2-z1)/.42);
    for(let i=0;i<=count;i++){
      const t=i/count,z=T.MathUtils.lerp(z1,z2,t),base=T.MathUtils.lerp(base1,base2,t);
      const foot=base1===base2?base:Math.ceil((z+14.2)/run)*rise;
      const h=base+1.02-foot;
      solid(box(hall,p.iron,x,foot+h/2,z,.022,h,.022),name);
    }
  };
  guard(-17.13,-14.08,-8.89,rise,upper,'stair west balustrade');
  guard(-15.27,-14.08,-8.89,rise,upper,'stair east balustrade');
  guard(-14.82,-16.35,-8.86,upper,upper,'bedroom passage stair void railing');
  guard(-17.8,-10.65,-8.95,upper,upper,'playroom landing guard');
  // Guard the landing's south edge beside the open top of the staircase.
  rail(-17.69,-8.84,upper+1.02,-17.15,-8.84,upper+1.02,'landing west return railing');
  rail(-15.25,-8.84,upper+1.02,-14.86,-8.84,upper+1.02,'landing east return railing');
  for(const x of [-17.68,-15.22,-14.88])solid(box(hall,p.iron,x,upper+.51,-8.84,.028,1.02,.028),'landing return post');
  // Continuous plaster cheeks sit neatly outside the treads without coplanar overlap.
  for(const x of [-17.15,-15.25]){
    const a=new T.Vector3(x,.045,-14.18),b=new T.Vector3(x,upper-.13,-8.82);
    const cheek=box(hall,p.cream,x,(a.y+b.y)/2,(a.z+b.z)/2,.09,a.distanceTo(b),.2);
    cheek.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
    solid(cheek,'stair plaster stringer');
  }
  // Finished coves unify the hall and playroom at their shared ceiling height.
  for(const z of [-16.38,-8.08])box(hall,p.cream,-15.5,6.18,z,4.4,.16,.16);
  box(hall,p.cream,-17.63,6.18,-12.225,.16,.16,8.3);
  for(const z of [-16.37,-8.13])box(playroom,p.cream,-20.4,6.23,z,4.95,.12,.19);
  for(const x of [-22.72,-17.99])box(playroom,p.cream,x,6.23,-12.225,.19,.12,8.3);
  // Wall-mounted warm sconces borrow the existing room light; no extra light passes.
  for(const z of [-15.55,-10.25]){
    box(hall,p.iron,-17.665,4.93,z,.06,.36,.2);
    box(hall,p.window,-17.61,4.93,z,.06,.25,.14);
    box(hall,p.gold,-17.59,5.1,z,.12,.035,.23);
  }

  // The hall has an ordinary entry bench, keys and a folded shopping bag.
  solid(box(hall,m.wood,-17.12,.45,-16.09,.91,.10,.42),'stair hall boot bench');
  for(const x of [-17.47,-16.77])solid(box(hall,m.wood,x,.22,-16.09,.07,.44,.34),'stair hall boot bench leg');
  box(hall,m.wood,-17.58,1.76,-15.98,.06,.11,.67);
  for(const z of [-16.20,-15.78])ball(hall,m.iron,-17.52,1.76,z,.035);
  box(hall,p.cream,-17.49,1.39,-16.12,.06,.47,.31);box(hall,m.wood,-17.48,1.64,-16.12,.06,.10,.18);
  for(let i=0;i<5;i++)box(hall,i%2?p.teal:p.terra,-14.3,.009,-15.95+i*.3,.22,.018,.22);
  // Curtains sit beside the actual cut-through upper window, leaving its glass clear.
  for(const x of [-21.70,-19.70])box(playroom,p.cloth,x,4.98,-8.12,.23,1.77,.07);
  box(playroom,m.wood,-20.7,5.94,-8.12,2.22,.055,.07);

  // A sleeping room with usable bedside aisles, storage and a colorful woven Mexican sarape blanket.
  const bed=new T.Group();bed.name='Family bedroom bed';bed.position.set(-9.6,upper,-14.85);bedroom.add(bed);
  for(const x of [-.69,.69])for(const z of [-.93,.93])solid(box(bed,m.wood,x,.17,z,.09,.34,.09),'bedroom bed leg');
  solid(box(bed,m.wood,0,.32,0,1.65,.18,2.12),'bedroom bed frame');
  solid(box(bed,p.cream,0,.50,0,1.57,.25,2.04),'bedroom mattress');
  box(bed,p.cloth,0,.638,.20,1.60,.025,1.64);
  solid(box(bed,m.wood,0,.69,-1.09,1.75,1.02,.10),'bedroom headboard');
  box(bed,domestic.talavera,0,.86,-1.03,1.42,.26,.02);
  for(const x of [-.40,.40])box(bed,p.cream,x,.69,-.68,.63,.13,.47);
  box(bed,p.paperTeal,0,.68,.76,1.61,.055,.43);
  for(const [dz,mat] of [[-.11,p.rose],[0,p.gold],[.11,p.orange]] as const)box(bed,mat,0,.711,.76+dz,1.60,.008,.085);
  box(bedroom,p.ochre,-11.35,upper+.014,-13.55,1.25,.022,1.38);
  const bedside=new T.Group();bedside.name='Bedroom bedside table';bedside.position.set(-8.34,upper,-15.54);bedroom.add(bedside);
  solid(box(bedside,m.wood,0,.28,0,.49,.56,.57),'bedroom bedside cabinet');
  box(bedside,p.woodLight,0,.59,0,.54,.06,.62);box(bedside,p.wood,0,.38,.294,.40,.23,.023);ball(bedside,m.iron,0,.38,.319,.022);
  cylinder(bedside,m.iron,0,.79,0,.018,.36);mesh(bedside,new T.CylinderGeometry(.11,.19,.25,10),p.ochre,0,1.00,0);
  box(bedside,p.cream,0,.643,.13,.27,.035,.24);box(bedside,p.rose,0,.666,.13,.25,.012,.23);
  candle(bedside,p,-.14,.62,-.15,.16);
  const wardrobe=new T.Group();wardrobe.name='Bedroom wardrobe';wardrobe.position.set(-11.9,upper,-16.03);bedroom.add(wardrobe);
  solid(box(wardrobe,m.wood,0,1.04,0,1.64,2.08,.66),'bedroom wardrobe cabinet');
  box(wardrobe,p.woodLight,0,2.11,0,1.72,.08,.72);
  for(const x of [-.4,.4]){box(wardrobe,p.wood,x,1.05,.342,.76,1.88,.025);box(wardrobe,m.iron,x>0?.13:-.13,1.08,.371,.022,.18,.022);}
  // The floor textile stays flat, clear of the bedroom doorway.
  box(bedroom,p.cloth,-11.4,upper+.012,-13.55,1.15,.024,1.28);
  for(const z of [-14.11,-12.99])box(bedroom,p.gold,-11.4,upper+.027,z,1.05,.006,.035);
  for(const x of [-11.58,-9.42])box(bedroom,p.cloth,x,4.98,-16.40,.22,1.68,.07);
  box(bedroom,m.wood,-10.5,5.91,-16.40,2.45,.055,.08);

  // Small personal memory table with a framed portrait of her mother, candles, and marigolds.
  const motherAltar=new T.Group();motherAltar.name='Bedroom mother portrait altar';
  motherAltar.position.set(-11.15,upper,-12.92);motherAltar.rotation.y=-2.42;bedroom.add(motherAltar);
  for(const x of [-.32,.32])for(const z of [-.17,.17])solid(box(motherAltar,m.wood,x,.34,z,.055,.68,.055),'bedroom portrait table leg');
  solid(box(motherAltar,m.wood,0,.70,0,.78,.045,.44),'bedroom portrait table top');
  box(motherAltar,p.cloth,0,.726,0,.58,.010,.38);
  const frame=new T.Group();frame.name='Framed portrait of mother';frame.position.set(.02,.726,-.03);frame.rotation.x=-.14;motherAltar.add(frame);
  const portraitTexture=new T.TextureLoader().load('/assets/abuelita-portrait.jpg');portraitTexture.colorSpace=T.SRGBColorSpace;
  box(frame,m.wood,0,.28,-.018,.44,.56,.024);
  for(const x of [-.20,.20])box(frame,p.gold,x,.28,.006,.036,.56,.026);
  for(const y of [.018,.542])box(frame,p.gold,0,y,.006,.436,.036,.026);
  mesh(frame,new T.PlaneGeometry(.36,.48),new T.MeshBasicMaterial({map:portraitTexture}),0,.28,.006);
  box(frame,m.wood,0,.18,-.085,.06,.34,.025).rotation.x=.38;
  candle(motherAltar,p,-.24,.726,.09,.24);
  candle(motherAltar,p,.25,.726,.07,.20);
  cylinder(motherAltar,p.terra,-.22,.795,-.05,.052,.14);
  for(const [fx,fy,fz] of [[-.22,.89,-.05],[-.26,.87,-.02],[-.18,.87,-.07]])flower(motherAltar,p,fx,fy,fz,.055,p.orange);
  // Small salt dish, painted sugar skull ornament, and marigold petals framing her mother's portrait.
  cylinder(motherAltar,p.cream,.24,.742,-.06,.055,.022);
  ball(motherAltar,p.pink,.12,.76,.11,.036,.042,.034);
  for(let i=-3;i<=3;i++)flower(motherAltar,p,i*.09,.735,.17,.034,i%2?p.orange:p.yellow);

  const bedroomChair=new T.Group();bedroomChair.name='Bedroom remembrance chair';
  bedroomChair.position.set(-11.82,upper,-13.72);bedroomChair.rotation.y=.697;bedroom.add(bedroomChair);
  for(const x of [-.18,.18])for(const z of [-.18,.18])solid(box(bedroomChair,m.wood,x,.175,z,.042,.35,.042),'bedroom chair leg');
  solid(box(bedroomChair,m.wood,0,.355,0,.43,.032,.43),'bedroom chair seat');
  box(bedroomChair,p.cream,0,.378,0,.38,.016,.38);
  for(const x of [-.18,.18])solid(box(bedroomChair,m.wood,x,.64,-.19,.040,.54,.040),'bedroom chair back post');
  for(const y of [.58,.77,.88])box(bedroomChair,m.wood,0,y,-.19,.36,.055,.028);

  // A compact shared lounge makes the second doorway useful in daily life, accented with Talavera & woven sarape warmth.
  const loungeSofa=new T.Group();loungeSofa.name='Upstairs lounge sofa';loungeSofa.position.set(-10.4,upper,-8.60);lounge.add(loungeSofa);
  for(const x of [-.91,.91])for(const z of [-.23,.23])solid(box(loungeSofa,m.wood,x,.14,z,.08,.28,.08),'upstairs lounge sofa leg');
  solid(box(loungeSofa,m.wood,0,.30,0,2.25,.20,.79),'upstairs lounge sofa frame');
  box(loungeSofa,p.paperTeal,0,.47,-.02,2.15,.17,.74);
  solid(box(loungeSofa,p.teal,0,.79,.32,2.25,.83,.16),'upstairs lounge sofa back');
  for(const x of [-1.04,1.04])solid(box(loungeSofa,p.teal,x,.64,0,.18,.56,.85),'upstairs lounge sofa arm');
  for(const x of [-.64,0,.64])box(loungeSofa,p.paperTeal,x,.59,-.04,.60,.08,.63);
  box(loungeSofa,p.rose,-.56,.84,.16,.40,.34,.11);box(loungeSofa,p.ochre,.56,.84,.16,.40,.34,.11);
  box(loungeSofa,p.cloth,0,.92,.22,.72,.52,.04);
  box(lounge,domestic.talavera,-10.5,5.28,-7.98,2.1,.42,.025);
  box(lounge,p.terra,-10.5,5.05,-7.98,2.14,.035,.03);
  box(lounge,p.gold,-10.5,5.50,-7.98,2.14,.03,.03);
  const desk=new T.Group();desk.name='Upstairs writing desk';desk.position.set(-8.55,upper,-11.0);lounge.add(desk);
  solid(box(desk,m.wood,0,.77,0,.84,.09,1.76),'upstairs desk top');
  for(const x of [-.32,.32])for(const z of [-.73,.73])solid(box(desk,m.wood,x,.37,z,.07,.74,.07),'upstairs desk leg');
  box(desk,p.cream,0,.828,-.21,.47,.018,.64);box(desk,p.paperTeal,0,.842,-.21,.43,.010,.60);
  const pencil=box(desk,p.ochre,-.07,.854,-.23,.016,.016,.35);pencil.rotation.y=.3;
  cylinder(desk,p.terra,.07,.94,.57,.09,.24);for(const z of [.53,.58,.61])box(desk,m.wood,.07,1.12,z,.012,.24,.012);
  // Low stool, its tucked-in position leaves the lounge's west entry unobstructed.
  solid(box(lounge,m.wood,-9.33,upper+.47,-11.0,.48,.09,.56),'upstairs desk stool seat');
  for(const x of [-9.50,-9.16])for(const z of [-11.19,-10.81])solid(box(lounge,m.wood,x,upper+.22,z,.055,.44,.055),'upstairs desk stool leg');
  const bookcase=new T.Group();bookcase.name='Upstairs household books';bookcase.position.set(-12.62,upper,-9.15);lounge.add(bookcase);
  solid(box(bookcase,m.wood,0,.64,0,.52,1.28,1.20),'upstairs lounge bookcase');
  for(const y of [.12,.65,1.24])box(bookcase,p.woodLight,.04,y,0,.56,.06,1.26);
  for(let i=0;i<7;i++)box(bookcase,[p.terra,p.cream,p.teal][i%3],.285,.93,-.46+i*.14,.05,.46+(i%2)*.05,.10);
  box(lounge,p.cloth,-10.7,upper+.01,-10.0,2.1,.02,1.65);

  // An L-shaped working kitchen occupies the lower storey. Its joinery, sink,
  // cooker and refrigerator all stand at household scale below the upper floor.
  solid(box(ground,m.wood,-22.43,.43,-14.55,.67,.86,3.23),'lower kitchen west base cabinets');
  solid(box(ground,m.limestone,-22.43,.91,-14.55,.74,.10,3.32),'lower kitchen west countertop');
  solid(box(ground,m.wood,-20.65,.43,-16.11,3.0,.86,.65),'lower kitchen south base cabinets');
  solid(box(ground,m.limestone,-20.65,.91,-16.11,3.1,.10,.74),'lower kitchen south countertop');
  for(const z of [-15.65,-14.72,-13.60]){
    box(ground,p.wood,-22.081,.46,z,.025,.68,.83);box(ground,m.iron,-22.05,.72,z,.018,.025,.25);
  }
  for(const x of [-21.61,-20.64,-19.67]){
    box(ground,p.wood,x,.46,-15.771,.85,.68,.025);box(ground,m.iron,x,.72,-15.74,.25,.025,.018);
  }
  // Sink rim and recessed basin remain distinct physical surfaces.
  box(ground,p.iron,-22.43,.972,-14.65,.56,.025,.70);
  box(ground,p.cream,-22.43,.984,-14.65,.48,.018,.62);
  box(ground,m.window,-22.43,.996,-14.65,.38,.008,.49);
  cylinder(ground,m.iron,-22.62,1.10,-14.27,.018,.26);
  const spout=cylinder(ground,m.iron,-22.52,1.215,-14.27,.018,.22);spout.rotation.z=Math.PI/2;
  box(ground,p.cream,-22.03,.78,-13.69,.023,.44,.32);
  for(const z of [-13.8,-13.65])box(ground,p.teal,-22.015,.61,z,.012,.035,.025);
  // A modest two-burner cooker and a kettle are clearly used, rather than display props.
  box(ground,p.iron,-20.65,.982,-16.11,1.02,.035,.59);
  for(const x of [-20.93,-20.40]){
    cylinder(ground,m.iron,x,1.012,-16.11,.16,.024);cylinder(ground,p.dark,x,1.028,-16.11,.115,.014);
    for(const side of [-1,1])box(ground,m.iron,x+side*.12,1.05,-16.11,.028,.032,.30);
  }
  cylinder(ground,p.terra,-20.92,1.15,-16.11,.13,.21);cylinder(ground,m.iron,-20.92,1.265,-16.11,.14,.025);
  ball(ground,m.iron,-20.92,1.30,-16.11,.035,.035,.025);
  for(const x of [-21.0,-20.3])ball(ground,m.iron,x,.80,-15.72,.03,.03,.02);
  for(const y of [1.69,2.25]){
    solid(box(ground,m.wood,-20.45,y,-16.28,1.65,.075,.34),'lower kitchen crockery shelf');
    for(const x of [-21.10,-19.80])box(ground,m.iron,x,y-.12,-16.34,.025,.22,.15);
  }
  for(let i=0;i<5;i++)cylinder(ground,p.cream,-20.97,1.75+i*.022,-16.28,.17,.022);
  for(const x of [-20.55,-20.16,-19.87]){cylinder(ground,p.terra,x,2.40,-16.28,.10,.23);cylinder(ground,m.wood,x,2.525,-16.28,.11,.03);}
  solid(box(ground,p.cream,-18.30,.92,-13.87,.72,1.84,.74),'lower kitchen refrigerator');
  box(ground,m.limestone,-18.687,1.47,-13.87,.025,.66,.69);box(ground,m.limestone,-18.687,.58,-13.87,.025,1.03,.69);
  for(const y of [1.25,.94])box(ground,m.iron,-18.715,y,-13.65,.035,.26,.026);
  box(ground,p.paperTeal,-18.715,1.55,-14.03,.012,.21,.24);ball(ground,p.rose,-18.725,1.67,-14.03,.011,.023,.023);
  solid(box(ground,m.wood,-22.43,.72,-11.90,.62,1.44,1.45),'lower household pantry');
  box(ground,m.wood,-22.43,1.47,-11.90,.68,.07,1.52);
  for(const z of [-12.22,-11.56]){box(ground,p.wood,-22.10,.75,z,.025,1.18,.59);ball(ground,m.iron,-22.06,.86,z,.022);}

  // The north half is a sitting/housework room, with an open aisle to the kitchen.
  solid(box(ground,m.wood,-20.45,.23,-8.75,2.47,.27,.86),'lower sitting room sofa base');
  box(ground,p.paperTeal,-20.45,.43,-8.75,2.47,.27,.86);
  solid(box(ground,p.teal,-20.45,.76,-8.38,2.47,.78,.18),'lower sitting room sofa back');
  for(const x of [-21.60,-19.30])solid(box(ground,p.teal,x,.63,-8.75,.19,.55,.92),'lower sitting room sofa arm');
  for(const x of [-21.17,-20.45,-19.73])box(ground,p.paperTeal,x,.61,-8.79,.67,.13,.69);
  box(ground,p.cloth,-21.22,.70,-8.76,.46,.025,.72);
  solid(box(ground,m.wood,-20.80,.53,-10.55,1.15,.08,.72),'lower sitting room coffee table');
  for(const x of [-21.23,-20.37])for(const z of [-10.79,-10.31])solid(box(ground,m.wood,x,.25,z,.055,.50,.055),'lower sitting room coffee table leg');
  box(ground,p.cream,-21.04,.585,-10.55,.39,.025,.32);box(ground,p.rose,-21.04,.608,-10.55,.36,.024,.29);
  cylinder(ground,p.cream,-20.46,.64,-10.55,.07,.14);
  box(ground,p.cloth,-20.65,.013,-10.31,2.23,.026,2.02);
  // Laundry and a practical utility shelf complete the back room's everyday use.
  solid(box(ground,p.cream,-18.31,.43,-9.38,.74,.86,.74),'lower household washing machine');
  const washer=cylinder(ground,m.iron,-18.70,.43,-9.38,.23,.035);washer.rotation.z=Math.PI/2;
  const washerGlass=cylinder(ground,m.window,-18.724,.43,-9.38,.17,.025);washerGlass.rotation.z=Math.PI/2;
  for(const z of [-9.56,-9.22])ball(ground,m.iron,-18.704,.74,z,.028,.025,.025);
  solid(box(ground,p.ochre,-18.31,1.04,-9.38,.57,.31,.60),'lower household laundry basket');
  for(const y of [.94,1.02,1.10])box(ground,m.wood,-18.609,y,-9.38,.014,.016,.56);
  box(ground,p.cream,-18.3,1.23,-9.38,.52,.10,.54);box(ground,p.paperTeal,-18.3,1.30,-9.38,.49,.07,.50);
  const mop=cylinder(ground,m.wood,-18.12,.90,-10.04,.018,1.80);mop.rotation.z=-.14;box(ground,p.cream,-18.24,.055,-10.04,.29,.09,.13);

  // A low sofa faces west; all furniture stays south of the north passage.
  const sofa=new T.Group();sofa.name='Everyday playroom sofa';sofa.position.y=-.10;playroom.add(sofa);
  solid(box(sofa,p.wood,-19.25,3.46,-12.3,1.16,.25,3.05),'playroom sofa base');
  box(sofa,p.teal,-19.25,3.68,-12.3,1.16,.3,3.05);
  solid(box(sofa,p.teal,-18.77,4.04,-12.3,.24,.87,3.05),'playroom sofa back');
  for(const z of [-13.76,-10.84])solid(box(sofa,p.teal,-19.26,3.93,z,1.21,.62,.24),'playroom sofa arm');
  for(const z of [-13.18,-12.3,-11.42])box(sofa,p.paperTeal,-19.35,3.84,z,.9,.15,.84);
  const cushion1=ball(sofa,p.ochre,-18.96,4.18,-13.32,.18,.32,.3);cushion1.rotation.x=.18;
  const cushion2=ball(sofa,p.cream,-18.96,4.15,-11.16,.18,.29,.3);cushion2.rotation.x=-.18;
  box(sofa,p.cloth,-19.3,4.28,-13.78,.84,.035,.31);
  box(sofa,p.cloth,-19.81,3.97,-13.78,.035,.62,.31);
  for(const z of [-13.86,-13.74,-13.62])box(sofa,p.gold,-19.83,3.66,z,.018,.14,.026);
  // Flat woven rug, with a quiet central pattern and no obstacle marker.
  box(playroom,p.cloth,-20.85,upper+.015,-12.3,2.25,.03,4.1);
  for(const x of [-21.88,-21.77,-19.93,-19.82])box(playroom,p.gold,x,upper+.033,-12.3,.035,.006,3.92);
  for(const z of [-14.2,-14.09,-10.51,-10.4])box(playroom,p.paperTeal,-20.85,upper+.034,z,2.12,.006,.035);
  for(let i=0;i<5;i++){
    const diamond=box(playroom,p.ochre,-20.85,upper+.036,-13.5+i*.6,.19,.008,.19);diamond.rotation.y=Math.PI/4;
  }
  // A low shared footrest supports the children's shorter legs. Its padded top
  // is .29 m above this floor and sits beyond the real front edge of the sofa.
  const footrest=new T.Group();footrest.name='Children shared playroom footrest';playroom.add(footrest);
  solid(box(footrest,m.wood,-20.04,3.475,-12.22,.62,.14,2.04),'playroom footrest frame');
  solid(box(footrest,p.paperTeal,-20.04,3.555,-12.22,.66,.07,2.08),'playroom footrest cushion');
  for(const x of [-20.27,-19.81])for(const z of [-13.08,-11.36])solid(box(footrest,m.wood,x,3.370,z,.055,.074,.055),'playroom footrest leg');

  const media=new T.Group();media.name='Home game console and television';media.position.set(-22.33,upper,-12.35);media.rotation.y=Math.PI/2;playroom.add(media);
  solid(box(media,p.wood,0,.37,0,2.6,.68,.58),'playroom media cabinet');
  box(media,p.woodLight,0,.75,0,2.72,.09,.67);
  for(const x of [-.85,.85])box(media,p.woodLight,x,.4,.302,.76,.48,.035);
  box(media,p.dark,0,.4,.303,.62,.46,.025);
  for(const x of [-.64,.64])ball(media,p.gold,x,.43,.33,.023);
  // A familiar white/black two-fin silhouette, with original proportions and no logo.
  const console=new T.Group();console.name='White and black home game console';console.position.set(.76,.8,0);media.add(console);
  solid(box(console,p.iron,0,.33,0,.2,.65,.28),'home game console');
  for(const side of [-1,1]){
    const fin=new T.Shape();fin.moveTo(side*.1,0);fin.lineTo(side*.165,.03);fin.lineTo(side*.18,.69);
    fin.quadraticCurveTo(side*.12,.75,side*.11,.66);fin.lineTo(side*.09,.13);fin.closePath();
    const geometry=new T.ExtrudeGeometry(fin,{depth:.31,steps:1,bevelEnabled:false});geometry.translate(0,0,-.155);
    mesh(console,geometry,p.white,0,0,0);
  }
  box(console,p.dark,0,.02,0,.34,.035,.36);
  box(console,p.paperTeal,.106,.39,.148,.014,.48,.008);
  box(console,p.iron,-.017,.11,.15,.072,.014,.008);
  box(media,p.cream,-.8,.835,0,.55,.065,.34);box(media,p.rose,-.8,.88,0,.51,.025,.32);
  box(media,p.woodLight,-.77,.9,0,.47,.015,.3);

  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=216;
  const context=canvas.getContext('2d');
  const gameTexture=new T.CanvasTexture(canvas);gameTexture.colorSpace=T.SRGBColorSpace;
  gameTexture.minFilter=T.LinearFilter;gameTexture.magFilter=T.LinearFilter;gameTexture.generateMipmaps=false;
  const television=new T.Group();television.name='Original co-op kite game on TV';television.position.set(-22.67,5.03,-12.35);television.rotation.y=Math.PI/2;playroom.add(television);
  solid(box(television,p.iron,0,0,0,2.76,1.61,.13),'playroom television');
  box(television,p.dark,0,0,.074,2.65,1.5,.025);
  mesh(television,new T.PlaneGeometry(2.53,1.423),new T.MeshBasicMaterial({map:gameTexture,toneMapped:false}),0,.012,.09);
  ball(television,p.paperTeal,1.2,-.749,.087,.016,.009,.006);
  box(television,p.iron,0,-.96,-.035,.1,.4,.13);
  box(television,p.iron,0,-1.14,.02,.86,.045,.38);
  let lastTVTick=0;
  const drawGame=(tick:number)=>{
    if(!context)return;
    const c=context,t=tick/10;
    // GTA VI — Vice / Leonida neon sunset skyline & boulevard
    const sky=c.createLinearGradient?.(0,0,0,152);
    if(sky&&typeof sky.addColorStop==='function'){
      sky.addColorStop(0,'#22113a');sky.addColorStop(.52,'#a4376c');sky.addColorStop(1,'#f9994a');
      c.fillStyle=sky;
    }else{c.fillStyle='#a4376c';}
    c.fillRect(0,0,384,216);
    // Warm sunset sun disc with retro synth stripes
    c.fillStyle='#ffe277';c.beginPath();c.arc(276,84,32,0,Math.PI*2);c.fill();
    for(const sy of [90,98,105]){c.fillStyle='#d14b6a';c.fillRect(240,sy,72,3);}
    // Distant Vice skyline towers
    c.fillStyle='#1f1435';
    for(const [bx,bw,bh] of [[18,22,42],[44,28,62],[78,18,38],[102,24,52],[132,32,70],[170,22,48],[198,26,56],[316,28,58],[348,24,44]]){
      c.fillRect(bx,138-bh,bw,bh);
      c.fillStyle='#ff9be2';c.fillRect(bx+4,142-bh,bw-8,3);c.fillStyle='#1f1435';
    }
    // Ocean Beach highway asphalt & animated neon perspective lines
    c.fillStyle='#151624';c.fillRect(0,138,384,78);
    c.fillStyle='#ff5eb3';c.fillRect(0,138,384,3);
    c.strokeStyle='#ffd66b';c.lineWidth=3;c.beginPath();
    const dash=(t*42)%32;
    for(let i=-1;i<4;i++){const y1=144+i*18+dash*.4,y2=y1+10;c.moveTo(192,Math.max(140,y1));c.lineTo(192,Math.min(216,y2));}
    c.stroke();
    // Swaying coastal palm silhouettes along left & right boulevard
    for(const [px,dir] of [[30,1],[348,-1]] as const){
      const sway=Math.sin(t*1.2+px)*4;
      c.strokeStyle='#140d23';c.lineWidth=6;c.beginPath();c.moveTo(px,162);c.quadraticCurveTo(px+dir*10,115,px+dir*18+sway,68);c.stroke();
      c.fillStyle='#140d23';
      for(let a=0;a<6;a++){const ang=-2.5+a*.8;c.beginPath();c.ellipse(px+dir*18+sway+Math.cos(ang)*16,68+Math.sin(ang)*9,18,5,ang,0,Math.PI*2);c.fill();}
    }
    // Hero sports car cruising forward along Ocean Beach with glowing crimson taillights
    const carX=192+Math.sin(t*.7)*22;
    c.fillStyle='#2a1d3e';c.beginPath();c.moveTo(carX-34,186);c.lineTo(carX-26,164);c.lineTo(carX+26,164);c.lineTo(carX+34,186);c.closePath();c.fill();
    c.fillStyle='#4be8ff';c.fillRect(carX-18,167,36,8);
    c.fillStyle='#ff2a68';c.fillRect(carX-30,178,13,5);c.fillRect(carX+17,178,13,5);
    c.fillStyle='#ffd5e5';c.fillRect(carX-12,181,24,4);
    // Bold GTA VI neon logo & HUD minimap
    c.fillStyle='rgba(20,10,34,0.68)';c.fillRect(10,8,150,36);
    c.strokeStyle='#ff63c3';c.lineWidth=2;c.strokeRect(10,8,150,36);
    c.fillStyle='#ffffff';c.font='bold 20px sans-serif';c.fillText('GTA',19,33);
    c.fillStyle='#ff59ba';c.font='bold 22px sans-serif';c.fillText('VI',66,33);
    c.fillStyle='#56f0ff';c.font='bold 10px sans-serif';c.fillText('LEONIDA',102,29);
    // Corner radar minimap
    c.fillStyle='rgba(15,24,38,0.84)';c.fillRect(14,162,48,42);
    c.strokeStyle='#52f0d6';c.lineWidth=2;c.strokeRect(14,162,48,42);
    c.fillStyle='#ff6ac6';c.beginPath();c.arc(38,183,4,0,Math.PI*2);c.fill();
    c.fillStyle='#fae6bd';c.font='bold 10px sans-serif';c.fillText('VICE BEACH · 2P',278,24);
    gameTexture.needsUpdate=true;
  };
  drawGame(0);

  // Books, a partly built toy town, and a basket make this a shared, everyday room.
  const shelf=new T.Group();shelf.name='Playroom books and toys';playroom.add(shelf);
  solid(shelf,'playroom bookshelf');
  box(shelf,p.wood,-20.45,4.02,-16.34,3.1,1.44,.06);
  for(const y of [3.38,3.94,4.6])box(shelf,p.woodLight,-20.45,y,-16.14,3.17,.075,.54);
  for(const x of [-21.95,-20.6,-18.95])box(shelf,p.woodLight,x,4,-16.13,.07,1.37,.5);
  for(let i=0;i<10;i++){
    const book=box(shelf,[p.terra,p.teal,p.ochre,p.cream,p.blue][i%5],-21.75+i*.105,4.22+(i%3)*.025,-16.105,.075,.46+(i%3)*.05,.29);
    book.rotation.z=i===2?-.12:0;
    box(shelf,p.gold,-21.75+i*.105,4.12,-15.955,.05,.022,.008);
  }
  box(shelf,p.cream,-19.85,3.55,-16.09,.64,.24,.35);box(shelf,p.paperTeal,-19.85,3.7,-16.09,.64,.055,.35);
  for(let i=0;i<3;i++){box(shelf,[p.teal,p.cream,p.rose][i],-19.8,4.04+i*.115,-16.10,.73-i*.07,.10,.32);box(shelf,p.gold,-19.8,4.04+i*.115,-15.93,.35,.018,.008);}
  for(let i=0;i<3;i++)box(shelf,[p.ochre,p.rose,p.teal][i],-20.93,3.51+i*.105,-16.1,.64,.09,.34);
  const toy=ball(shelf,p.terra,-19.65,4.84,-16.08,.17,.2,.12);
  ball(shelf,p.terra,-19.65,5.06,-16.08,.13,.13,.1);
  for(const side of [-1,1]){ball(shelf,p.terra,-19.65+side*.11,5.15,-16.08,.055);ball(shelf,p.dark,-19.65+side*.045,5.08,-15.986,.014);}
  ball(shelf,p.cream,-19.65,5.015,-15.978,.052,.036,.022);toy.name='Well-loved teddy bear';
  const basket=new T.Group();basket.name='Toy basket';basket.position.set(-22.15,upper,-14.94);playroom.add(basket);
  solid(box(basket,p.ochre,0,.21,0,.64,.42,.62),'playroom toy basket');
  box(basket,p.woodLight,0,.44,0,.69,.06,.67);
  for(let i=0;i<4;i++)box(basket,p.woodLight,0,.08+i*.09,.315,.64,.018,.012);
  ball(basket,p.paperTeal,-.15,.49,0,.16);box(basket,p.cream,.13,.48,.05,.23,.19,.21);
  for(let i=0;i<4;i++){
    const x=-21.92+(i%2)*.38,z=-15.57+Math.floor(i/2)*.36;
    box(playroom,[p.terra,p.paperTeal,p.ochre,p.blue][i],x,upper+.09,z,.23,.18,.23);
    if(i<2){const roof=box(playroom,p.cream,x,upper+.23,z,.2,.15,.2);roof.rotation.z=Math.PI/4;}
  }
  // A child's unframed drawing and paper stars, made from geometry rather than art assets.
  box(playroom,p.cream,-20.0,5.22,-16.42,.78,.62,.015);
  box(playroom,p.paperTeal,-20.0,5.13,-16.403,.29,.21,.007);
  const roof=box(playroom,p.rose,-20.0,5.3,-16.401,.23,.23,.007);roof.rotation.z=Math.PI/4;
  ball(playroom,p.orange,-20.23,5.4,-16.4,.065,.065,.008);
  for(const x of [-20.32,-19.68])box(playroom,p.ochre,x,5.51,-16.399,.1,.05,.008);
  // Hand-carved Mexican wooden trompo, small painted alebrije ornament, and playroom papel picado strip.
  cylinder(shelf,p.rose,-20.92,4.74,-16.05,.065,.11);cylinder(shelf,p.gold,-20.92,4.82,-16.05,.035,.04);
  ball(shelf,p.paperTeal,-21.42,4.73,-16.05,.08,.07,.12);ball(shelf,p.pink,-21.42,4.83,-15.96,.055);
  for(let i=0;i<5;i++)box(playroom,[p.paperTeal,p.orange,p.pink,p.ochre,p.purple][i],-22.2+i*.88,5.96,-12.35,.50,.30,.012);

  const lamp=new T.Group();lamp.name='Warm playroom reading lamp';lamp.position.set(-18.45,upper,-15.58);playroom.add(lamp);
  solid(cylinder(lamp,p.iron,0,.045,0,.24,.09),'playroom floor lamp');
  cylinder(lamp,p.iron,0,.93,0,.022,1.8);
  mesh(lamp,new T.CylinderGeometry(.2,.38,.46,12),p.ochre,0,1.93,0);
  cylinder(lamp,p.flame,0,1.706,0,.33,.018);
  const light=new T.PointLight('#ffd19a',15,8,2);light.name='Upstairs warm light';light.castShadow=false;light.position.set(-19.7,5.5,-12.4);living.add(light);

  const shirt1=new T.MeshStandardMaterial({color:'#7d9f97',roughness:1});
  const shirt2=new T.MeshStandardMaterial({color:'#d6b88f',roughness:1});
  const children=[{z:-11.65,scale:.65,color:shirt1},{z:-12.79,scale:.7,color:shirt2}].map((seat,i)=>{
    const actor=createEverydayResident(p,seat.color,i);labelHouseholdContacts(actor,p);actor.group.name=`Seated child ${i+1} with controller`;
    // The pelvis lightly compresses the cushion, the horizontal thighs clear its
    // front edge, and both complete shoes meet the .29 m footrest top exactly.
    actor.group.position.set(-19.72,3.59+.425*seat.scale-.86*seat.scale,seat.z);
    actor.group.scale.setScalar(seat.scale);actor.group.rotation.y=-Math.PI/2;living.add(actor.group);
    actor.legs.forEach(leg=>{leg.rotation.x=-Math.PI/2;});
    actor.knees.forEach(knee=>{knee.rotation.x=Math.PI/2;});
    actor.head.rotation.set(.07,i===0?-.04:.04,0);
    // Crisp, unmistakable PS5 DualSense PlayStation controllers held clearly out in front toward the TV,
    // keeping both actual hands snapped cleanly to the sculpted side grips.
    const psLight=new T.MeshBasicMaterial({color:'#38b6ff',toneMapped:false});
    const controller=new T.Group();controller.name=`Child ${i+1} held game controller`;controller.scale.setScalar(.60/seat.scale);actor.torso.add(controller);
    box(controller,p.white,0,0,0,.28,.062,.145);
    box(controller,p.iron,0,.008,-.008,.16,.065,.132);
    for(const side of [-1,1]){
      const grip=ball(controller,p.white,side*.148,-.034,-.014,.082,.068,.13);grip.rotation.y=side*.24;grip.rotation.x=-.22;
      cylinder(controller,p.dark,side*.075,.046,.024,.025,.018);
      box(controller,psLight,side*.066,.042,-.017,.010,.012,.068);
    }
    box(controller,p.dark,0,.043,-.017,.105,.011,.072);
    box(controller,psLight,0,.048,-.050,.085,.008,.010);
    ball(controller,p.white,0,.048,.025,.014,.008,.014);
    box(controller,p.iron,-.148,.040,-.022,.064,.012,.017);box(controller,p.iron,-.148,.041,-.022,.017,.012,.064);
    for(const [j,mat] of [p.rose,p.paperTeal,p.ochre,p.blue].entries()){
      const a=j*Math.PI/2;ball(controller,mat,.145+Math.cos(a)*.024,.044,-.020+Math.sin(a)*.024,.009,.006,.009);
    }
    const grips=[-1,1].map((side,index)=>{const grip=new T.Object3D();grip.name=(index===0?'Left':'Right')+' controller grip contact';grip.position.set(side*.205,.015,.022);controller.add(grip);return grip;});
    return {actor,controller,grips};
  });
  const mourningColor=new T.MeshStandardMaterial({color:'#692d4a',roughness:.92});
  const tearMat=new T.MeshStandardMaterial({color:'#cceeff',roughness:.12,metalness:.1,transparent:true,opacity:.9});
  const woman=createEverydayResident(p,mourningColor,1);labelHouseholdContacts(woman,p);
  woman.group.name='Woman crying at mother portrait';
  const womanScale=.95;
  woman.group.position.set(-11.82+Math.sin(.697)*.03,upper+.024-.435*womanScale,-13.72+Math.cos(.697)*.03);
  woman.group.scale.setScalar(womanScale);woman.group.rotation.y=.697;living.add(woman.group);
  woman.legs.forEach(leg=>{leg.rotation.x=-Math.PI/2;});
  woman.knees.forEach(knee=>{knee.rotation.x=Math.PI/2;});
  const handkerchief=box(woman.elbows[1],p.white,-.012,-.245,.022,.085,.075,.014);
  handkerchief.name='Weeping handkerchief';handkerchief.rotation.set(.35,.25,.18);
  const handFlower=new T.Group();handFlower.name='Remembrance marigold';woman.elbows[0].add(handFlower);flower(handFlower,p,0,-.25,.025,.045,p.orange);
  const tears=[-1,1].map(side=>{
    const drop=ball(woman.head,tearMat,side*.046,-.012,.128,.009,.015,.008);
    drop.name='Glistening tear';
    return {drop,side};
  });
  const chestTarget=new T.Vector3(-.03,1.18,.20),cheekTarget=new T.Vector3(.055,1.46,.165);

  const handTarget=new T.Vector3();
  const poseChildren=(time:number)=>{
    children.forEach(({actor,controller,grips},i)=>{
      const phase=time*.82+i*2.1,reaction=Math.sin(phase)*.5+.5;
      actor.torso.rotation.x=-.015+reaction*.018;
      actor.head.rotation.x=.06+Math.sin(phase*.9)*.035;actor.head.rotation.y=(i===0?-.04:.04)+Math.sin(phase*.63)*.045;
      controller.position.set(0,1.075+Math.sin(phase)*.008,.44+Math.sin(phase*.75)*.006);
      controller.rotation.set(-.18,Math.sin(phase*.65)*.028,Math.sin(phase*.8)*.022);controller.updateMatrix();
      grips.forEach((grip,index)=>{handTarget.copy(grip.position).applyMatrix4(controller.matrix);reachHouseholdHand(actor,index,handTarget);});
    });
    const sob=Math.sin(time*2.5),dab=Math.sin(time*2.5+.5)*.5+.5;
    woman.torso.rotation.x=.14+sob*.022;
    woman.head.rotation.set(.23+Math.sin(time*2.5+.35)*.028,Math.sin(time*1.05)*.04,Math.sin(time*.8)*.02);
    cheekTarget.set(.055,1.455+dab*.018,.168);
    reachHouseholdHand(woman,0,chestTarget);
    reachHouseholdHand(woman,1,cheekTarget);
    tears.forEach(({drop},idx)=>{drop.position.y=-.008-((time*.65+idx*.35)%1)*.035;});
  };
  poseChildren(0);

  hall.updateMatrixWorld(true);
  const batchPosition=new T.Vector3();
  hall.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone=object.getWorldPosition(batchPosition).y>3.12?'upper-home':'stair-hall';});
  playroom.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='upper-home';});
  ground.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='stair-hall';});
  for(const room of [bedroom,lounge])room.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='upper-home';});

  return {
    update(time:number,motion:boolean,camera?:T.Vector3) {
      if(!motion||!Number.isFinite(time))return;
      const t=Math.max(0,time%36000);
      poseChildren(t);
      if(!camera||(camera.y>2.4&&camera.x<-13.2&&camera.x>-24&&camera.z>-18&&camera.z<-7)){
        const tick=Math.floor(t*10);if(tick!==lastTVTick){lastTVTick=tick;drawGame(tick);}
      }
    },
  };
}
