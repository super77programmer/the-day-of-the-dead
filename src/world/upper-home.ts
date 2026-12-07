import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,candle,cylinder,flower,mesh} from './objects';
import {createDomesticSurfaces} from './domestic-surfaces';
import {createTownBuilder} from './town-houses';
import {buildHomeRoof} from './entrance-home';
import {createEverydayResident} from './everyday-resident';
import {createHouseholdLife} from './household-life';
import {labelHouseholdContacts,reachHouseholdHand} from './family-home';
import {buildPaintedPortrait} from './portraits';
import {graphSegments} from '../learning-trail.mjs';
import {routeFunctions} from '../academics/route-graph.mjs';

/** A completely remade upper storey: gallery stair hall, plush media playroom (DDE 6), carved colonial bedroom, and shared study lounge. */
export function buildUpperHome(staticRoot:T.Group,dynamic:T.Group,p:Palette) {
  const hall=new T.Group(),playroom=new T.Group(),ground=new T.Group(),living=new T.Group(),bedroom=new T.Group(),lounge=new T.Group();
  hall.name='Home stair hall';playroom.name='Upstairs playroom';ground.name='Ground-floor kitchen and sitting room';living.name='Children playing upstairs';
  bedroom.name='Upstairs family bedroom';lounge.name='Upstairs shared lounge';
  staticRoot.add(hall,playroom,ground,bedroom,lounge);dynamic.add(living);
  const domestic=createDomesticSurfaces(p),t=createTownBuilder(hall,p),{m,frontage,lantern,pot}=t,upper=3.3,rise=upper/18,run=.3;
  const solid=<O extends T.Object3D>(object:O,name:string):O=>{object.userData.solid=name;return object;};
  const wall=(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,name:string)=>solid(box(parent,m.plaster,x,y,z,w,h,d),name);
  const floor=(parent:T.Group,name:string,x:number,y:number,z:number,w:number,d:number)=>{
    const slab=box(parent,y?domestic.timber:domestic.terracotta,x,y-.09,z,w,.18,d);slab.name=name;
    // Floor slabs and treads deliberately have no horizontal-obstacle marker.
    slab.userData.floorHeight=y;return slab;
  };
  const chandelier=(parent:T.Group,name:string,x:number,y:number,z:number,arms=4,radius=.42,armDrop=.30)=>{
    const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);
    cylinder(g,p.iron,0,armDrop/2,0,.016,armDrop);
    cylinder(g,p.gold,0,armDrop-.02,0,.09,.035);
    cylinder(g,p.iron,0,0,0,radius,.032);
    for(let i=0;i<arms;i++){
      const a=i*Math.PI*2/arms+Math.PI/4,lx=Math.cos(a)*radius,lz=Math.sin(a)*radius;
      box(g,p.iron,lx/2,.03,lz/2,radius+.03,.02,.02).rotation.y=-a;
      cylinder(g,p.window,lx,.08,lz,.055,.13);
      ball(g,p.flame,lx,.16,lz,.028,.045,.028);
    }
    return g;
  };
  const curtain=(parent:T.Group,x:number,y:number,z:number,span:number,alongZ:boolean,rodW=.05)=>{
    if(alongZ){
      box(parent,m.wood,x,y+.88,z,rodW,.045,span);
      for(const s of [-1,1])box(parent,p.cloth,x,y,z+s*(span/2-.12),.06,1.66,.21);
    }else{
      box(parent,m.wood,x,y+.88,z,span,.045,rodW);
      for(const s of [-1,1])box(parent,p.cloth,x+s*(span/2-.12),y,z,.21,1.66,.06);
    }
  };
  const dado=(parent:T.Group,x:number,z:number,len:number,alongZ:boolean,baseY=upper)=>{
    if(alongZ){
      box(parent,domestic.talavera,x,baseY+.88,z,.018,.22,len);
      box(parent,p.terra,x,baseY+.76,z,.024,.035,len+.01);
      box(parent,m.wood,x,baseY+1.00,z,.032,.04,len+.01);
    }else{
      box(parent,domestic.talavera,x,baseY+.88,z,len,.22,.018);
      box(parent,p.terra,x,baseY+.76,z,len+.01,.035,.024);
      box(parent,m.wood,x,baseY+1.00,z,len+.01,.04,.032);
    }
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
  for(let z=-16.1;z<-8.3;z+=.75){
    const targetRoom=z<-12.5?bedroom:lounge;
    box(targetRoom,m.wood,-10.5,6.20,z,5.12,.16,.09);
  }
  buildHomeRoof(playroom,p,-15.4,-12.225,15.43,9.10,6.48,.76,'upper-home');

  // Corridor & bedroom privacy partition (preserves exact clear doorways z=-14.7 & z=-11.7)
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
    box(hall,p.terra,-16.2,height-.014,z,1.76,.028,run);
    box(hall,p.cream,-16.2,height-.027,z-run/2-.008,1.78,.046,.024);
    for(const x of [-16.78,-16.45,-15.95,-15.62])box(hall,p.ochre,x,height+.0015,z-.003,.012,.003,.24);
    for(const [tx,mat] of [[-16.72,domestic.talavera],[-16.2,i%2?p.teal:p.ochre],[-15.68,domestic.talavera]] as const){
      const tile=box(hall,mat,tx,height-rise/2,z-run/2-.005,.38,.105,.006);tile.name='Glazed stair riser accent';
    }
  }

  // Ground storey exterior & stair wall (kitchen + utility below playroom)
  frontage(ground,-22.9,-12.225,8.85,upper,-Math.PI/2,[-2.5,2.5].map(x=>({x,bottom:1.10,top:2.48,width:1.12,kind:'window' as const})),'kitchen sitting west exterior wall');
  for(const [z,angle] of [[-16.55,Math.PI],[-7.9,0]])frontage(ground,-20.4,z,5.2,upper,angle,[-1.45,1.45].map(x=>({x,bottom:1.12,top:2.48,width:.88,kind:'window' as const})),'kitchen sitting end exterior wall');
  const shared=frontage(hall,-17.8,-12.225,8.85,upper,-Math.PI/2,[
    {x:-3.04,bottom:0,top:2.56,width:1.10,kind:'open'},
    {x:.72,bottom:1.25,top:2.47,width:1.34,kind:'window'},
  ],'stair hall kitchen ground wall');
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
  frontage(upperShell,-22.9,-12.225,8.85,3.06,-Math.PI/2,[
    {x:-2.90,bottom:0,top:2.75,width:1.75,kind:'open'},
    {x:2.75,bottom:1.00,top:2.40,width:1.10,kind:'window'},
  ],'playroom west exterior wall');
  // Grand West Upstairs Study & Craft Wing (x = -27.0 .. -22.9, y = 3.3 .. 6.35) supported on stone garden colonnade columns
  const westWing=new T.Group();westWing.name='Upstairs west study and craft wing';playroom.add(westWing);
  floor(westWing,'Upstairs west study floor',-24.95,upper,-12.225,4.1,8.85);
  for(const gz of [-16.2,-12.2,-8.25]){
    solid(cylinder(ground,m.limestone,-26.6,1.65,gz,.18,3.30),'west wing lower colonnade column');
    box(ground,m.wood,-24.95,3.16,gz,4.1,.16,.24);
  }
  const westUpperShell=new T.Group();westUpperShell.position.y=upper;westWing.add(westUpperShell);
  frontage(westUpperShell,-27.0,-12.225,8.85,3.06,-Math.PI/2,[-2.2,2.2].map(x=>({x,bottom:.98,top:2.46,width:1.35,kind:'window' as const})),'west study outer wall');
  frontage(westUpperShell,-24.95,-16.55,4.1,3.06,Math.PI,[{x:0,bottom:1.0,top:2.45,width:1.25,kind:'window'}],'west study south wall');
  frontage(westUpperShell,-24.95,-7.9,4.1,3.06,0,[{x:0,bottom:1.0,top:2.45,width:1.25,kind:'window'}],'west study north wall');
  solid(box(westWing,domestic.plaster,-24.95,6.35,-12.225,4.1,.14,8.85),'west study domestic ceiling');
  buildHomeRoof(westWing,p,-24.95,-12.225,4.45,9.10,6.48,.62,'upper-home');
  box(westWing,p.teal,-25.0,upper+.014,-12.2,2.8,.026,4.2);
  solid(box(westWing,m.wood,-25.85,upper+.74,-12.2,.82,.08,1.85),'west study craft table');
  for(const dz of [-.76,.76])for(const dx of [-.32,.32])box(westWing,m.wood,-25.85+dx,upper+.36,-12.2+dz,.065,.70,.065);
  box(westWing,p.cream,-25.85,upper+.80,-12.3,.46,.04,.38);
  cylinder(westWing,p.ochre,-25.85,upper+.92,-11.6,.09,.24);
  solid(box(westWing,p.rose,-24.55,upper+.36,-9.35,.85,.44,1.65),'west study reading loveseat');
  box(westWing,p.rose,-24.20,upper+.72,-9.35,.18,.68,1.65);
  solid(box(westWing,m.wood,-25.4,upper+.84,-15.6,1.6,1.68,.44),'west study tall bookcase');
  for(let b=0;b<6;b++)box(westWing,[p.ochre,p.teal,p.rose,p.cream,p.blue,p.terra][b],-26.0+b*.22,upper+1.06,-15.46,.12,.28,.24);
  pot(westWing,-26.35,upper+.015,-8.55,.20,false);
  chandelier(westWing,'Upstairs west study chandelier',-24.95,5.84,-12.2,3,.36,.32);
  frontage(upperShell,-20.4,-16.55,5.2,3.06,Math.PI,[{x:-1.62,bottom:1.05,top:2.42,width:.90,kind:'window'}],'playroom south exterior wall');
  frontage(upperShell,-20.4,-7.9,5.2,3.06,0,[{x:-.3,bottom:.92,top:2.44,width:1.74,kind:'window'}],'playroom north exterior wall');
  wall(playroom,-17.8,4.83,-13.625,.18,3.06,5.85,'playroom east wall');
  solid(box(playroom,m.wood,-17.8,4.75,-10.745,.24,2.9,.09),'playroom landing timber jamb');
  box(playroom,m.wood,-17.8,6.12,-9.3,.24,.12,2.8);
  for(const x of [-22.77,-17.91])box(playroom,m.wood,x,3.41,-12.8,.045,.22,7.3);
  box(playroom,m.wood,-20.4,3.41,-16.42,4.9,.22,.045);
  for(const z of [-16.38,-8.12])box(playroom,m.wood,-20.4,6.12,z,4.95,.14,.16);
  for(const x of [-22.77,-17.91])box(playroom,m.wood,x,6.12,-12.2,.12,.14,8.2);
  for(const z of [-16.38,-8.12])box(hall,m.wood,-15.5,3.25,z,4.3,.15,.12);

  // Stairway iron guardrails & stepped spindles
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
      const t0=i/count,z=T.MathUtils.lerp(z1,z2,t0),base=T.MathUtils.lerp(base1,base2,t0);
      const foot=base1===base2?base:Math.ceil((z+14.2)/run)*rise;
      const h=base+1.02-foot;
      solid(box(hall,p.iron,x,foot+h/2,z,.022,h,.022),name);
    }
  };
  guard(-17.13,-14.08,-8.89,rise,upper,'stair west balustrade');
  guard(-15.27,-14.08,-8.89,rise,upper,'stair east balustrade');
  guard(-14.82,-16.35,-8.86,upper,upper,'bedroom passage stair void railing');
  guard(-17.8,-10.65,-8.95,upper,upper,'playroom landing guard');
  rail(-17.69,-8.84,upper+1.02,-17.15,-8.84,upper+1.02,'landing west return railing');
  rail(-15.25,-8.84,upper+1.02,-14.86,-8.84,upper+1.02,'landing east return railing');
  for(const x of [-17.68,-15.22,-14.88])solid(box(hall,p.iron,x,upper+.51,-8.84,.028,1.02,.028),'landing return post');
  for(const x of [-17.15,-15.25]){
    const a=new T.Vector3(x,.045,-14.18),b=new T.Vector3(x,upper-.13,-8.82);
    const cheek=box(hall,p.cream,x,(a.y+b.y)/2,(a.z+b.z)/2,.09,a.distanceTo(b),.2);
    cheek.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
    solid(cheek,'stair plaster stringer');
  }
  for(const z of [-16.38,-8.08])box(hall,p.cream,-15.5,6.18,z,4.4,.16,.16);
  box(hall,p.cream,-17.63,6.18,-12.225,.16,.16,8.3);
  for(const z of [-16.37,-8.13])box(playroom,p.cream,-20.4,6.23,z,4.95,.12,.19);
  for(const x of [-22.72,-17.99])box(playroom,p.cream,x,6.23,-12.225,.19,.12,8.3);

  // =========================================================================
  // 1. REMADE UPPER STAIR HALL, GALLERY LANDING & CORRIDOR
  // =========================================================================
  dado(hall,-17.69,-13.6,5.8,true);
  for(const [idx,z,y] of [[0,-14.7,2.20],[1,-13.5,3.05],[2,-12.3,3.90],[3,-11.25,4.65]] as const){
    buildPaintedPortrait(hall,p,-17.64,y,z,idx+2,.46,.58,Math.PI/2);
  }
  for(const z of [-15.55,-11.65]){
    lantern(hall,-17.60,5.02,z);
    box(hall,domestic.talavera,-17.68,5.02,z,.02,.32,.22);
  }
  chandelier(hall,'Stairwell brass lantern chandelier',-16.2,5.84,-10.6,4,.36,.44);
  // Warm woven corridor runner along the upper passage (flat on y=3.3 floor, clear of all paths)
  box(hall,p.rose,-14.05,upper+.010,-12.6,1.02,.018,6.6);
  for(const z of [-15.7,-14.2,-12.6,-11.0,-9.5])box(hall,p.gold,-14.05,upper+.021,z,.94,.005,.07);
  // Corner carved ceramic planter urn at the dead-south end of the upper passage (-14.0, -16.15)
  pot(hall,-14.02,upper+.015,-16.12,.19,false);

  // Ground stair entry bench, coat hooks & tiles
  solid(box(hall,m.wood,-17.12,.45,-16.09,.91,.10,.42),'stair hall boot bench');
  for(const x of [-17.47,-16.77])solid(box(hall,m.wood,x,.22,-16.09,.07,.44,.34),'stair hall boot bench leg');
  box(hall,m.wood,-17.58,1.76,-15.98,.06,.11,.67);
  for(const z of [-16.20,-15.78])ball(hall,m.iron,-17.52,1.76,z,.035);
  box(hall,p.cream,-17.49,1.39,-16.12,.06,.47,.31);box(hall,m.wood,-17.48,1.64,-16.12,.06,.10,.18);
  for(let i=0;i<5;i++)box(hall,i%2?p.teal:p.terra,-14.3,.009,-15.95+i*.3,.22,.018,.22);

  // =========================================================================
  // 2. 100% REMADE UPSTAIRS PLAYROOM & MEDIA LOUNGE (KEEPING DDE 6 KIDS)
  // =========================================================================
  // Talavera dado band & draped window curtains on North, West & South playroom windows
  dado(playroom,-17.90,-13.6,5.7,true);
  dado(playroom,-20.4,-16.43,4.85,false);
  curtain(playroom,-20.7,4.98,-8.10,2.22,false);
  curtain(playroom,-22.02,4.98,-16.38,1.35,false);
  curtain(playroom,-22.72,4.98,-14.92,1.52,true);

  // Plush lounge sofa (preserves exact cushion top height 3.59 and front clearance for the seated children!)
  const sofa=new T.Group();sofa.name='Everyday playroom sofa';sofa.position.y=-.10;playroom.add(sofa);
  solid(box(sofa,m.wood,-19.25,3.46,-12.3,1.16,.25,3.05),'playroom sofa base');
  box(sofa,p.teal,-19.25,3.68,-12.3,1.16,.3,3.05);
  solid(box(sofa,p.teal,-18.77,4.04,-12.3,.24,.87,3.05),'playroom sofa back');
  for(const z of [-13.76,-10.84])solid(box(sofa,p.teal,-19.26,3.93,z,1.21,.62,.24),'playroom sofa arm');
  for(const z of [-13.18,-12.3,-11.42])box(sofa,p.paperTeal,-19.35,3.84,z,.9,.15,.84);
  // Patterned accent cushions & draped woven serape throw over the south sofa corner
  const cushion1=ball(sofa,p.ochre,-18.96,4.18,-13.32,.18,.32,.3);cushion1.rotation.x=.18;
  const cushion2=ball(sofa,p.rose,-18.96,4.18,-11.16,.18,.30,.3);cushion2.rotation.x=-.18;
  ball(sofa,p.gold,-18.98,4.14,-12.26,.14,.24,.24);
  box(sofa,p.cloth,-19.3,4.28,-13.78,.84,.035,.31);
  box(sofa,p.cloth,-19.81,3.97,-13.78,.035,.62,.31);
  for(const z of [-13.86,-13.74,-13.62])box(sofa,p.gold,-19.83,3.66,z,.018,.14,.026);
  // Compact round walnut snack side table tucked cleanly beside south arm of sofa
  const snackTable=new T.Group();snackTable.name='Playroom sofa side table';snackTable.position.set(-19.25,upper,-14.32);playroom.add(snackTable);
  solid(cylinder(snackTable,m.wood,0,.24,0,.24,.48),'playroom snack table');
  box(snackTable,domestic.timber,0,.49,0,.44,.045,.44);
  cylinder(snackTable,p.paperTeal,-.08,.56,-.06,.055,.12);
  cylinder(snackTable,p.ochre,.10,.55,.06,.10,.08);

  // Geometric woven Oaxacan playroom rug
  box(playroom,p.cloth,-20.85,upper+.015,-12.3,2.35,.03,4.25);
  for(const x of [-21.92,-21.80,-19.90,-19.78])box(playroom,p.gold,x,upper+.033,-12.3,.035,.006,4.04);
  for(const z of [-14.28,-14.16,-10.44,-10.32])box(playroom,p.paperTeal,-20.85,upper+.034,z,2.18,.006,.035);
  for(let i=0;i<5;i++){
    const diamond=box(playroom,p.ochre,-20.85,upper+.036,-13.5+i*.6,.20,.008,.20);diamond.rotation.y=Math.PI/4;
    const inner=box(playroom,p.cream,-20.85,upper+.039,-13.5+i*.6,.10,.008,.10);inner.rotation.y=Math.PI/4;
  }

  // Exact footrest height (.29 m above floor -> top 3.59 m) supporting the children's legs
  const footrest=new T.Group();footrest.name='Children shared playroom footrest';playroom.add(footrest);
  solid(box(footrest,m.wood,-20.04,3.475,-12.22,.62,.14,2.04),'playroom footrest frame');
  solid(box(footrest,p.paperTeal,-20.04,3.555,-12.22,.66,.07,2.08),'playroom footrest cushion');
  for(const x of [-20.27,-19.81])for(const z of [-13.08,-11.36])solid(box(footrest,m.wood,x,3.370,z,.055,.074,.055),'playroom footrest leg');

  // Custom Slatted Walnut Acoustic Feature Wall behind the 65" TV & PS5 Console
  const mediaWall=new T.Group();mediaWall.name='Playroom architectural media feature wall';playroom.add(mediaWall);
  box(mediaWall,m.wood,-22.76,4.82,-12.35,.06,2.82,3.4);
  for(let i=0;i<15;i++)box(mediaWall,p.wood,-22.71,4.82,-13.95+i*.228,.045,2.76,.09);
  for(const sz of [-14.18,-10.52])lantern(mediaWall,-22.64,5.25,sz);

  const media=new T.Group();media.name='Home game console and television';media.position.set(-22.33,upper,-12.35);media.rotation.y=Math.PI/2;playroom.add(media);
  solid(box(media,p.wood,0,.37,0,3.0,.68,.58),'playroom media cabinet');
  box(media,domestic.timber,0,.75,0,3.12,.09,.67);
  for(const x of [-.95,.95])box(media,p.woodLight,x,.4,.302,.84,.48,.035);
  box(media,p.dark,0,.4,.303,.76,.46,.025);
  for(const x of [-.68,.68])ball(media,p.gold,x,.43,.33,.023);
  // Twin walnut studio speakers flanking the TV on the console
  for(const sx of [-1.24,1.24]){
    solid(box(media,p.dark,sx,1.02,0,.28,.46,.28),'playroom bookshelf speaker');
    cylinder(media,p.iron,sx,1.10,.145,.07,.015).rotation.x=Math.PI/2;
    cylinder(media,p.gold,sx,.92,.145,.09,.015).rotation.x=Math.PI/2;
  }
  // PS5 Console + glowing DualSense charging cradle
  const console=new T.Group();console.name='White and black home game console';console.position.set(.78,.8,0);media.add(console);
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
  // Game boxes (including THE DAY OF THE DEAD PS5 edition) & gaming headset stand on left side of media cabinet
  box(media,p.cream,-.78,.835,0,.55,.065,.34);box(media,p.rose,-.78,.88,0,.51,.025,.32);
  box(media,p.paperTeal,-.75,.91,0,.47,.022,.30);
  const ps5CoverTex=new T.TextureLoader().load('/project/ps5-cover.png');ps5CoverTex.colorSpace=T.SRGBColorSpace;
  const ps5Box=mesh(media,new T.PlaneGeometry(.30,.44),new T.MeshBasicMaterial({map:ps5CoverTex}),-.75,.924,0);
  ps5Box.rotation.x=-Math.PI/2;ps5Box.rotation.z=Math.PI/2;ps5Box.name='The Day of the Dead PS5 game case';
  ps5Box.userData.playroomAction='ps5';
  console.traverse(o=>{o.userData.playroomAction='ps5';});
  cylinder(media,p.iron,-.36,.96,0,.02,.32);box(media,p.dark,-.36,1.12,0,.18,.04,.06);

  // Interactive 3D CD Jewel Case & Optical Disc (Front + Back GIMP artwork) on the Playroom media cabinet
  const cdStand=new T.Group();cdStand.name='Playroom 3D Game CD Case & Disc';cdStand.position.set(-.10,.80,.14);media.add(cdStand);
  const cdFrontTex=new T.TextureLoader().load('/project/cd-front.png');cdFrontTex.colorSpace=T.SRGBColorSpace;
  const cdBackTex=new T.TextureLoader().load('/project/cd-back.png');cdBackTex.colorSpace=T.SRGBColorSpace;
  const cdCase=new T.Group();cdCase.position.set(-.12,.14,0);cdCase.rotation.x=-.22;cdStand.add(cdCase);
  box(cdCase,p.dark,0,0,0,.28,.25,.022);
  mesh(cdCase,new T.PlaneGeometry(.26,.23),new T.MeshBasicMaterial({map:cdFrontTex}),0,0,.013);
  const cdBack=mesh(cdCase,new T.PlaneGeometry(.26,.23),new T.MeshBasicMaterial({map:cdBackTex}),0,0,-.013);
  cdBack.rotation.y=Math.PI;
  const cdDisc=new T.Group();cdDisc.position.set(.13,.13,.04);cdDisc.rotation.x=.22;cdStand.add(cdDisc);
  const discRing=mesh(cdDisc,new T.RingGeometry(.032,.115,32),new T.MeshStandardMaterial({color:'#e8f4ff',metalness:.85,roughness:.18,side:T.DoubleSide}),0,0,0);
  const discMaterial=new T.MeshBasicMaterial({map:cdFrontTex,side:T.DoubleSide,transparent:true});
  const discLabel=mesh(cdDisc,new T.RingGeometry(.032,.072,32),discMaterial,0,0,.002);
  discRing.name='3D Optical Game Disc';discLabel.name='3D Optical Game Disc Artwork';
  let gameDiscArtworkRequested=false;
  function loadGameDiscArtwork(){
    if(gameDiscArtworkRequested)return;gameDiscArtworkRequested=true;
    // The finished 1417px artwork is fetched only when this room is reached. Its
    // private manager keeps it out of the first-world texture readiness gate.
    new T.TextureLoader(new T.LoadingManager()).load('/project/game-disc.png',texture=>{texture.colorSpace=T.SRGBColorSpace;discMaterial.map=texture;discMaterial.needsUpdate=true;});
  }
  cdStand.traverse(o=>{o.userData.playroomAction='cd';});
  type DiscState='resting'|'picked'|'inserting'|'inserted';let discState:DiscState='resting';
  const discStart=new T.Vector3(),discSlot=new T.Vector3(.763,.91,.16);let discInsertStarted=0;
  function setDiscState(state:DiscState){
    if(state!=='resting')loadGameDiscArtwork();
    media.updateMatrixWorld(true);cdStand.updateMatrixWorld(true);
    if(state==='resting'){
      cdDisc.removeFromParent();cdStand.add(cdDisc);cdDisc.position.set(.13,.13,.04);cdDisc.rotation.set(.22,0,0);cdDisc.visible=true;
    }else if(state==='picked'){
      if(cdDisc.parent!==media)media.attach(cdDisc);
      cdDisc.position.set(.24,1.36,.19);cdDisc.rotation.set(0,0,0);cdDisc.visible=true;
    }else if(state==='inserting'){
      if(cdDisc.parent!==media)media.attach(cdDisc);
      discStart.copy(cdDisc.position);discInsertStarted=performance.now();cdDisc.visible=true;
    }else cdDisc.visible=false;
    discState=state;
  }

  // Original stylized driving demo on the household television
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=216;
  const context=canvas.getContext('2d');
  const gameTexture=new T.CanvasTexture(canvas);gameTexture.colorSpace=T.SRGBColorSpace;
  gameTexture.minFilter=T.LinearFilter;gameTexture.magFilter=T.LinearFilter;gameTexture.generateMipmaps=false;
  const television=new T.Group();television.name='Original sunset driving game on TV';television.position.set(-22.65,5.04,-12.35);television.rotation.y=Math.PI/2;playroom.add(television);
  solid(box(television,p.iron,0,0,0,2.76,1.61,.13),'playroom television');
  box(television,p.dark,0,0,.074,2.65,1.5,.025);
  mesh(television,new T.PlaneGeometry(2.53,1.423),new T.MeshBasicMaterial({map:gameTexture,toneMapped:false}),0,.012,.09);
  ball(television,p.paperTeal,1.2,-.749,.087,.016,.009,.006);
  box(television,p.iron,0,-.96,-.035,.1,.4,.13);
  box(television,p.iron,0,-1.14,.02,.86,.045,.38);
  let lastTVTick=0,tvGameMode:'idle'|'boot'|'game'|'paused'='idle',tvDistance=0,tvCollectedKey='';
  const tvCollectedLights=new Set<number>();
  let bridgeBackdrop:HTMLCanvasElement|undefined;
  const px=(x:number)=>38+x/24*308,py=(y:number)=>168-y*20;
  function lanternBridgeBackdrop(){
    if(bridgeBackdrop)return bridgeBackdrop;
    bridgeBackdrop=document.createElement('canvas');bridgeBackdrop.width=384;bridgeBackdrop.height=216;
    const c=bridgeBackdrop.getContext('2d');
    if(!c)return bridgeBackdrop;
    const sky=c.createLinearGradient(0,0,0,145);sky.addColorStop(0,'#161536');sky.addColorStop(.60,'#744767');sky.addColorStop(1,'#efae61');
    c.fillStyle=sky;c.fillRect(0,0,384,216);
    c.fillStyle='#ffe397';c.beginPath();c.arc(282,72,22,0,Math.PI*2);c.fill();
    c.fillStyle='#4d3858';c.beginPath();c.moveTo(0,123);
    for(const [x,y] of [[50,76],[97,112],[143,82],[196,108],[247,93],[308,120],[357,91],[384,117]])c.lineTo(x,y);
    c.lineTo(384,216);c.lineTo(0,216);c.fill();
    for(const [x,w,h] of [[5,25,31],[35,30,43],[70,27,27],[108,26,38],[145,25,30],[184,28,37],[229,22,46],[258,34,28],[315,22,40],[350,31,48]]){
      c.fillStyle='#2f233e';c.fillRect(x,151-h,w,h);
      c.fillStyle='#6a3849';c.beginPath();c.moveTo(x-2,151-h);c.lineTo(x+w/2,143-h);c.lineTo(x+w+2,151-h);c.fill();
      c.fillStyle='#ffc46f';for(const k of [.25,.65])c.fillRect(x+k*w,157-h,3,5);
    }
    const river=c.createLinearGradient(0,145,0,216);river.addColorStop(0,'#31465d');river.addColorStop(1,'#16192e');
    c.fillStyle=river;c.fillRect(0,145,384,71);
    c.strokeStyle='#54405c';c.lineWidth=2;
    for(let i=0;i<22;i++){const x=9+(i*73)%363,y=157+(i*11)%56;c.beginPath();c.moveTo(x,y);c.lineTo(x+7+i%6,y);c.stroke();}
    // The viaduct has piers under its route. Keep the traced road on the six original equations.
    const at=(x:number)=>(graphSegments.find(s=>x<=s.hi)??graphSegments.at(-1)!).at(x);
    for(const x of [1,5,9,13,17,21,23.6]){
      const y=py(at(x));c.fillStyle='#4f3549';c.fillRect(px(x)-4,y,8,180-y);
      c.fillStyle='#bf865f';c.fillRect(px(x)-3,y,2,180-y);
    }
    c.beginPath();
    graphSegments.forEach((segment,index)=>{for(let i=0;i<=28;i++){
      const x=segment.lo+(segment.hi-segment.lo)*i/28,y=segment.at(x);
      if(index===0&&i===0)c.moveTo(px(x),py(y));else c.lineTo(px(x),py(y));
    }});
    c.strokeStyle='#663d54';c.lineWidth=12;c.lineCap='round';c.lineJoin='round';c.stroke();
    c.strokeStyle='#ffd98b';c.lineWidth=3;c.stroke();
    c.fillStyle='#ffcf6f';c.beginPath();c.arc(px(24),py(2)-15,4.2,0,Math.PI*2);c.fill();
    return bridgeBackdrop;
  }
  const drawGame=(tick:number)=>{
    if(!context)return;
    const c=context,t=tick/10;
    if(tvGameMode!=='idle'){
      c.clearRect(0,0,384,216);
      if(tvGameMode==='boot'){
        c.fillStyle='#080b18';c.fillRect(0,0,384,216);c.fillStyle='#f6f0e5';c.font='bold 24px sans-serif';c.textAlign='center';c.fillText('DDE 6',192,97);c.fillStyle='#edbd70';c.font='13px sans-serif';c.fillText('LANTERN DELIVERY · LOADING',192,124);c.textAlign='left';
      }else{
        c.drawImage(lanternBridgeBackdrop(),0,0);
        for(const mark of [6,14,22]){const seg=graphSegments.find(s=>mark>=s.lo&&mark<=s.hi)!;const x=px(mark),y=py(seg.at(mark));c.fillStyle=tvCollectedLights.has(mark)?'#fff3bc':'#e8c365';c.beginPath();c.arc(x,y-12,4,0,Math.PI*2);c.fill();c.strokeStyle='#fff3bc';c.lineWidth=1.2;c.beginPath();c.moveTo(x,y-8);c.lineTo(x,y-1);c.stroke();}
        const measure=(()=>{const x=Math.max(0,Math.min(24,tvDistance));const segment=graphSegments.find(s=>x<=s.hi)??graphSegments[graphSegments.length-1];return {x,y:segment.at(x)};})();
        const carX=px(measure.x),carY=py(measure.y)-7;c.fillStyle='#f8ce74';c.beginPath();c.moveTo(carX-10,carY+5);c.lineTo(carX-6,carY-3);c.lineTo(carX+6,carY-3);c.lineTo(carX+10,carY+5);c.closePath();c.fill();c.fillStyle='#291c37';c.fillRect(carX-6,carY-1,12,3);
        c.fillStyle='#111426dd';c.fillRect(8,8,226,27);c.fillStyle='#fff3dc';c.font='bold 13px sans-serif';c.fillText('DDE 6  ·  LANTERN DELIVERY',15,26);
        c.fillStyle='#111426dc';c.fillRect(278,8,98,27);c.fillStyle='#ffe5ac';c.font='bold 12px sans-serif';c.fillText(`x = ${measure.x.toFixed(1)} m`,287,26);
        const active=graphSegments.find(segment=>measure.x<=segment.hi)??graphSegments[graphSegments.length-1];
        const functionData=routeFunctions[active.id-1];
        c.fillStyle='#111426ed';c.fillRect(8,178,368,30);c.fillStyle='#fff3dc';c.font='11px sans-serif';
        c.fillText(`f${functionData.id} · ${functionData.equation} · ${functionData.domain}`,14,198,350);
        if(tvGameMode==='paused'){c.fillStyle='#111426dd';c.fillRect(8,36,75,18);c.fillStyle='#fff4df';c.font='bold 10px sans-serif';c.fillText(measure.x===24?'AT GARDEN':'PAUSED',15,48);}
      }
      gameTexture.needsUpdate=true;return;
    }
    const sky=c.createLinearGradient?.(0,0,0,152);
    if(sky&&typeof sky.addColorStop==='function'){
      sky.addColorStop(0,'#1e0e38');sky.addColorStop(.48,'#ad3772');sky.addColorStop(1,'#ff9b4e');
      c.fillStyle=sky;
    }else{c.fillStyle='#ad3772';}
    c.fillRect(0,0,384,216);
    c.fillStyle='#ffe57e';c.beginPath();c.arc(276,82,34,0,Math.PI*2);c.fill();
    for(const sy of [88,96,104]){c.fillStyle='#cc476e';c.fillRect(238,sy,76,3);}
    c.fillStyle='#1f1435';
    for(const [bx,bw,bh] of [[16,22,45],[42,28,64],[76,18,40],[100,24,54],[130,32,72],[168,22,50],[196,26,58],[316,28,60],[348,24,46]]){
      c.fillRect(bx,138-bh,bw,bh);
      c.fillStyle='#ff9be2';c.fillRect(bx+4,142-bh,bw-8,3);c.fillStyle='#1f1435';
    }
    c.fillStyle='#141524';c.fillRect(0,138,384,78);
    c.fillStyle='#ff5eb3';c.fillRect(0,138,384,3);
    c.strokeStyle='#ffd66b';c.lineWidth=3;c.beginPath();
    const dash=(t*44)%32;
    for(let i=-1;i<4;i++){const y1=144+i*18+dash*.4,y2=y1+10;c.moveTo(192,Math.max(140,y1));c.lineTo(192,Math.min(216,y2));}
    c.stroke();
    for(const [px,dir] of [[28,1],[350,-1]] as const){
      const sway=Math.sin(t*1.2+px)*4;
      c.strokeStyle='#140d23';c.lineWidth=6;c.beginPath();c.moveTo(px,162);c.quadraticCurveTo(px+dir*10,115,px+dir*18+sway,66);c.stroke();
      c.fillStyle='#140d23';
      for(let a=0;a<6;a++){const ang=-2.5+a*.8;c.beginPath();c.ellipse(px+dir*18+sway+Math.cos(ang)*16,66+Math.sin(ang)*9,18,5,ang,0,Math.PI*2);c.fill();}
    }
    const carX=192+Math.sin(t*.7)*22;
    c.fillStyle='#2a1d3e';c.beginPath();c.moveTo(carX-35,187);c.lineTo(carX-27,164);c.lineTo(carX+27,164);c.lineTo(carX+35,187);c.closePath();c.fill();
    c.fillStyle='#4be8ff';c.fillRect(carX-19,167,38,8);
    c.fillStyle='#ff2a68';c.fillRect(carX-31,178,13,5);c.fillRect(carX+18,178,13,5);
    c.fillStyle='#ffd5e5';c.fillRect(carX-12,181,24,4);
    c.fillStyle='rgba(20,10,34,0.72)';c.fillRect(10,8,162,36);
    c.strokeStyle='#ff63c3';c.lineWidth=2;c.strokeRect(10,8,162,36);
    c.fillStyle='#ffffff';c.font='bold 20px sans-serif';c.fillText('DDE',18,33);
    c.fillStyle='#ff59ba';c.font='bold 22px sans-serif';c.fillText('6',64,33);
    c.fillStyle='#56f0ff';c.font='bold 10px sans-serif';c.fillText('SUNSET DRIVE',84,29);
    c.fillStyle='rgba(15,24,38,0.84)';c.fillRect(14,162,48,42);
    c.strokeStyle='#52f0d6';c.lineWidth=2;c.strokeRect(14,162,48,42);
    c.fillStyle='#ff6ac6';c.beginPath();c.arc(38,183,4,0,Math.PI*2);c.fill();
    c.fillStyle='rgba(20,10,34,0.82)';c.fillRect(264,8,108,24);
    c.strokeStyle='#ffcf58';c.lineWidth=1.5;c.strokeRect(264,8,108,24);
    c.fillStyle='#ffdf8e';c.font='bold 10px sans-serif';c.fillText('PRESS TO PLAY PS5',271,24);
    gameTexture.needsUpdate=true;
  };
  drawGame(0);

  // Built-in South Playroom Library, Toy Shelf & Child Art Gallery
  const shelf=new T.Group();shelf.name='Playroom books and toys';playroom.add(shelf);
  solid(shelf,'playroom bookshelf');
  box(shelf,p.wood,-20.45,4.12,-16.34,3.1,1.64,.06);
  for(const y of [3.38,3.94,4.54,5.02])box(shelf,domestic.timber,-20.45,y,-16.14,3.17,.075,.54);
  for(const x of [-21.95,-20.6,-18.95])box(shelf,p.woodLight,x,4.18,-16.13,.07,1.65,.5);
  for(let i=0;i<10;i++){
    const book=box(shelf,[p.terra,p.teal,p.ochre,p.cream,p.blue][i%5],-21.75+i*.105,4.22+(i%3)*.025,-16.105,.075,.46+(i%3)*.05,.29);
    book.rotation.z=i===2?-.12:0;
    box(shelf,p.gold,-21.75+i*.105,4.12,-15.955,.05,.022,.008);
  }
  box(shelf,p.cream,-19.85,3.55,-16.09,.64,.24,.35);box(shelf,p.paperTeal,-19.85,3.7,-16.09,.64,.055,.35);
  for(let i=0;i<3;i++){box(shelf,[p.teal,p.cream,p.rose][i],-19.8,4.04+i*.115,-16.10,.73-i*.07,.10,.32);box(shelf,p.gold,-19.8,4.04+i*.115,-15.93,.35,.018,.008);}
  for(let i=0;i<3;i++)box(shelf,[p.ochre,p.rose,p.teal][i],-20.93,3.51+i*.105,-16.1,.64,.09,.34);
  const toy=ball(shelf,p.terra,-19.65,5.19,-16.08,.17,.2,.12);
  ball(shelf,p.terra,-19.65,5.41,-16.08,.13,.13,.1);
  for(const side of [-1,1]){ball(shelf,p.terra,-19.65+side*.11,5.50,-16.08,.055);ball(shelf,p.dark,-19.65+side*.045,5.43,-15.986,.014);}
  ball(shelf,p.cream,-19.65,5.365,-15.978,.052,.036,.022);toy.name='Well-loved teddy bear';
  cylinder(shelf,p.rose,-20.92,4.68,-16.05,.065,.11);cylinder(shelf,p.gold,-20.92,4.76,-16.05,.035,.04);
  ball(shelf,p.paperTeal,-21.42,4.68,-16.05,.08,.07,.12);ball(shelf,p.pink,-21.42,4.78,-15.96,.055);

  const basket=new T.Group();basket.name='Toy basket';basket.position.set(-22.15,upper,-10.55);playroom.add(basket);
  solid(box(basket,p.ochre,0,.21,0,.64,.42,.62),'playroom toy basket');
  box(basket,p.woodLight,0,.44,0,.69,.06,.67);
  for(let i=0;i<4;i++)box(basket,p.woodLight,0,.08+i*.09,.315,.64,.018,.012);
  ball(basket,p.paperTeal,-.15,.49,0,.16);box(basket,p.cream,.13,.48,.05,.23,.19,.21);
  for(let i=0;i<4;i++){
    const x=-21.92+(i%2)*.38,z=-15.57+Math.floor(i/2)*.36;
    box(playroom,[p.terra,p.paperTeal,p.ochre,p.blue][i],x,upper+.09,z,.23,.18,.23);
    if(i<2){const roof=box(playroom,p.cream,x,upper+.23,z,.2,.15,.2);roof.rotation.z=Math.PI/4;}
  }
  box(playroom,p.cream,-20.0,5.55,-16.42,.78,.58,.015);
  box(playroom,p.paperTeal,-20.0,5.47,-16.403,.29,.20,.007);
  const roof=box(playroom,p.rose,-20.0,5.63,-16.401,.22,.22,.007);roof.rotation.z=Math.PI/4;
  ball(playroom,p.orange,-20.23,5.72,-16.4,.065,.065,.008);
  buildPaintedPortrait(playroom,p,-18.02,5.08,-13.4,1,.54,.68,-Math.PI/2);
  for(let i=0;i<5;i++)box(playroom,[p.paperTeal,p.orange,p.pink,p.ochre,p.purple][i],-22.2+i*.88,5.96,-12.35,.50,.30,.012);

  // Warm Tripod Playroom Floor Lamp + Central Woven Rattan Chandelier + Upgraded Room PointLight
  const lamp=new T.Group();lamp.name='Warm playroom reading lamp';lamp.position.set(-18.45,upper,-15.58);playroom.add(lamp);
  solid(cylinder(lamp,p.iron,0,.045,0,.24,.09),'playroom floor lamp');
  cylinder(lamp,p.iron,0,.93,0,.022,1.8);
  mesh(lamp,new T.CylinderGeometry(.2,.38,.46,12),p.ochre,0,1.93,0);
  cylinder(lamp,p.flame,0,1.706,0,.33,.018);
  chandelier(playroom,'Playroom woven brass chandelier',-20.3,5.84,-12.35,4,.44,.32);
  const light=new T.PointLight('#ffd6a4',18,16,1.45);light.name='Upstairs warm light';light.castShadow=false;light.position.set(-20.2,5.65,-12.35);living.add(light);

  // =========================================================================
  // 3. 100% REMADE UPSTAIRS MASTER BEDROOM (x = -13.08 .. -7.9, z = -16.55 .. -12.5)
  // =========================================================================
  dado(bedroom,-10.5,-16.43,5.05,false);
  dado(bedroom,-8.02,-14.525,3.75,true);
  curtain(bedroom,-10.5,4.98,-16.38,2.45,false);
  chandelier(bedroom,'Master bedroom colonial chandelier',-10.3,5.84,-14.6,4,.42,.34);

  // Carved Four-Poster Colonial Bed (legs rest cleanly on upper=3.3)
  const bed=new T.Group();bed.name='Family bedroom bed';bed.position.set(-9.6,upper,-14.85);bedroom.add(bed);
  for(const x of [-.69,.69])for(const z of [-.93,.93])solid(box(bed,m.wood,x,.17,z,.09,.34,.09),'bedroom bed leg');
  // Four turned poster finials framing the bed corners
  for(const x of [-.75,.75])for(const z of [-1.05,1.02]){
    cylinder(bed,m.wood,x,1.08,z,.042,1.62);ball(bed,p.gold,x,1.94,z,.055);
  }
  solid(box(bed,m.wood,0,.32,0,1.65,.18,2.12),'bedroom bed frame');
  solid(box(bed,p.cream,0,.50,0,1.57,.25,2.04),'bedroom mattress');
  box(bed,p.cloth,0,.638,.20,1.60,.025,1.64);
  solid(box(bed,m.wood,0,.84,-1.09,1.72,1.30,.10),'bedroom headboard');
  box(bed,domestic.talavera,0,.96,-1.03,1.38,.36,.02);
  for(const x of [-.40,.40]){
    box(bed,p.cream,x,.69,-.68,.63,.13,.47);
    box(bed,p.rose,x,.75,-.50,.36,.10,.30);
  }
  box(bed,p.paperTeal,0,.68,.76,1.61,.055,.43);
  for(const [dz,mat] of [[-.11,p.rose],[0,p.gold],[.11,p.orange]] as const)box(bed,mat,0,.711,.76+dz,1.60,.008,.085);

  // Twin matching bedside tables with glowing ceramic amber lamps & bedtime touches
  for(const [tz,hasBook] of [[-15.56,true],[-13.92,false]] as const){
    const bedside=new T.Group();bedside.name='Bedroom bedside table';bedside.position.set(-8.36,upper,tz);bedroom.add(bedside);
    solid(box(bedside,m.wood,0,.28,0,.49,.56,.57),'bedroom bedside cabinet');
    box(bedside,domestic.timber,0,.59,0,.54,.06,.62);box(bedside,p.wood,0,.38,.294,.40,.23,.023);ball(bedside,p.gold,0,.38,.319,.022);
    cylinder(bedside,p.gold,0,.79,0,.022,.36);mesh(bedside,new T.CylinderGeometry(.11,.21,.26,12),p.ochre,0,1.02,0);
    cylinder(bedside,p.flame,0,.96,0,.07,.05);
    if(hasBook){
      box(bedside,p.cream,0,.643,.14,.27,.035,.24);box(bedside,p.rose,0,.666,.14,.25,.012,.23);
      candle(bedside,p,-.14,.62,-.14,.16);
    }else{
      cylinder(bedside,p.terra,0,.72,.12,.065,.18);
    }
  }

  // Tall Carved Colonial Armoire (Bedroom wardrobe) with brass hardware & overhead woven baskets
  const wardrobe=new T.Group();wardrobe.name='Bedroom wardrobe';wardrobe.position.set(-11.9,upper,-16.03);bedroom.add(wardrobe);
  solid(box(wardrobe,m.wood,0,1.04,0,1.64,2.08,.66),'bedroom wardrobe cabinet');
  box(wardrobe,domestic.timber,0,2.12,0,1.76,.10,.74);
  for(const x of [-.4,.4]){box(wardrobe,p.wood,x,1.05,.342,.76,1.88,.025);box(wardrobe,p.gold,x>0?.13:-.13,1.08,.371,.024,.18,.024);}
  box(wardrobe,p.ochre,-.42,2.30,0,.54,.24,.46);
  box(wardrobe,p.paperTeal,.42,2.27,0,.48,.18,.44);

  // Carved Standing Bedroom Mirror + Plush Bedside Rug + Framed Wall Art
  const vanityMirror=new T.Group();vanityMirror.name='Bedroom standing mirror';vanityMirror.position.set(-8.26,upper,-13.02);vanityMirror.rotation.y=-Math.PI*.72;bedroom.add(vanityMirror);
  solid(box(vanityMirror,m.wood,0,.85,0,.66,1.68,.06),'bedroom vanity mirror');
  box(vanityMirror,p.water,0,.92,.032,.54,1.38,.015);
  box(vanityMirror,p.gold,0,.92,.015,.58,1.44,.02);
  buildPaintedPortrait(bedroom,p,-9.6,5.32,-16.38,4,.58,.72,0);
  box(bedroom,p.cloth,-11.4,upper+.012,-13.85,1.25,.024,1.75);
  for(const z of [-14.62,-13.08])box(bedroom,p.gold,-11.4,upper+.027,z,1.14,.006,.04);

  // Enriched Mother Portrait Altar (preserves exact position & hotspot coordinates!)
  const motherAltar=new T.Group();motherAltar.name='Bedroom mother portrait altar';
  motherAltar.position.set(-11.15,upper,-12.92);motherAltar.rotation.y=-2.42;bedroom.add(motherAltar);
  for(const x of [-.32,.32])for(const z of [-.17,.17])solid(box(motherAltar,m.wood,x,.34,z,.055,.68,.055),'bedroom portrait table leg');
  solid(box(motherAltar,m.wood,0,.70,0,.78,.045,.44),'bedroom portrait table top');
  box(motherAltar,p.cloth,0,.726,0,.62,.010,.40);
  for(const x of [-.24,0,.24])flower(motherAltar,p,x,.70,.23,.042,p.orange);
  box(motherAltar,m.wood,.02,.779,-.045,.48,.106,.20);
  const frame=new T.Group();frame.name='Framed portrait of mother';frame.position.set(.02,.832,-.03);frame.rotation.x=-.14;motherAltar.add(frame);
  const portraitTexture=new T.TextureLoader().load('/assets/abuelita-portrait.jpg');portraitTexture.colorSpace=T.SRGBColorSpace;
  box(frame,m.wood,0,.28,-.018,.44,.56,.024);
  for(const x of [-.20,.20])box(frame,p.gold,x,.28,.006,.036,.56,.026);
  for(const y of [.018,.542])box(frame,p.gold,0,y,.006,.436,.036,.026);
  mesh(frame,new T.PlaneGeometry(.36,.48),new T.MeshBasicMaterial({map:portraitTexture}),0,.28,.006);
  box(frame,m.wood,0,.18,-.085,.06,.34,.025).rotation.x=.38;
  const portraitCandle=candle(motherAltar,p,-.24,.726,.09,.15);
  const portraitLightAnchor=portraitCandle.getWorldPosition(new T.Vector3());
  portraitLightAnchor.y+=portraitCandle.scale.y*1.03;
  candle(motherAltar,p,.25,.726,.07,.14);
  cylinder(motherAltar,p.terra,-.22,.795,-.05,.052,.14);
  for(const [fx,fy,fz] of [[-.22,.89,-.05],[-.26,.87,-.02],[-.18,.87,-.07]])flower(motherAltar,p,fx,fy,fz,.055,p.orange);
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

  // =========================================================================
  // 4. 100% REMADE UPSTAIRS SHARED STUDY & READING LOUNGE (x = -13.08 .. -7.92, z = -12.5 .. -7.92)
  // Sightline (-13.65, 5.05, -12.1) -> (-10.2, 4.5, -11.4) stays 100% solid-free!
  // =========================================================================
  dado(lounge,-8.02,-10.2,4.3,true);
  dado(lounge,-10.5,-8.04,5.05,false);
  curtain(lounge,-12.13,4.98,-8.08,1.35,false);
  curtain(lounge,-8.87,4.98,-8.08,1.35,false);
  curtain(lounge,-8.08,4.98,-9.78,1.65,true);
  chandelier(lounge,'Shared lounge stained-glass chandelier',-10.4,5.84,-10.1,4,.42,.34);

  // Plush Colonial Reading Sofa with embroidered throw pillows & woven Mexican serape blanket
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

  // Low Carved Round Lounge Coffee Table with Talavera Tea Service & Warm Candle (top at y=3.70, well below 4.5 sightline!)
  const loungeTable=new T.Group();loungeTable.name='Lounge carved coffee table';loungeTable.position.set(-10.4,upper,-10.12);lounge.add(loungeTable);
  solid(cylinder(loungeTable,m.wood,0,.18,0,.16,.36),'upstairs lounge table base');
  solid(cylinder(loungeTable,domestic.timber,0,.38,0,.48,.05),'upstairs lounge table top');
  cylinder(loungeTable,p.terra,-.12,.48,0,.09,.15);
  cylinder(loungeTable,p.cream,.14,.44,.08,.045,.07);
  candle(loungeTable,p,.08,.41,-.14,.13);

  // Executive Colonial Writing Desk with Banker's Reading Lamp & Spindle Chair
  const desk=new T.Group();desk.name='Upstairs writing desk';desk.position.set(-8.55,upper,-11.0);lounge.add(desk);
  solid(box(desk,m.wood,0,.77,0,.84,.09,1.76),'upstairs desk top');
  for(const x of [-.32,.32])for(const z of [-.73,.73])solid(box(desk,m.wood,x,.37,z,.07,.74,.07),'upstairs desk leg');
  box(desk,p.cream,0,.828,-.21,.47,.018,.64);box(desk,p.paperTeal,0,.842,-.21,.43,.010,.60);
  const pencil=box(desk,p.ochre,-.07,.854,-.23,.016,.016,.35);pencil.rotation.y=.3;
  cylinder(desk,p.terra,.07,.94,.57,.09,.24);for(const z of [.53,.58,.61])box(desk,m.wood,.07,1.12,z,.012,.24,.012);
  // Warm brass & emerald-glass banker's lamp on the writing desk
  cylinder(desk,p.gold,.12,.86,-.64,.09,.035);cylinder(desk,p.gold,.12,1.02,-.64,.018,.30);
  box(desk,p.teal,.06,1.18,-.64,.16,.09,.24);cylinder(desk,p.flame,.06,1.12,-.64,.06,.04);
  solid(box(lounge,m.wood,-9.33,upper+.47,-11.0,.48,.09,.56),'upstairs desk stool seat');
  for(const x of [-9.50,-9.16])for(const z of [-11.19,-10.81])solid(box(lounge,m.wood,x,upper+.22,z,.055,.44,.055),'upstairs desk stool leg');

  // Tall Colonial Library Bookcase (Upstairs household books) + Framed Botanical Gallery + Bordered Lounge Rug
  const bookcase=new T.Group();bookcase.name='Upstairs household books';bookcase.position.set(-12.62,upper,-9.15);lounge.add(bookcase);
  solid(box(bookcase,m.wood,0,.82,0,.52,1.64,1.20),'upstairs lounge bookcase');
  for(const y of [.12,.64,1.14,1.62])box(bookcase,domestic.timber,.04,y,0,.56,.06,1.26);
  for(let i=0;i<7;i++)box(bookcase,[p.terra,p.cream,p.teal][i%3],.285,.90,-.46+i*.14,.05,.44+(i%2)*.05,.10);
  for(let i=0;i<6;i++)box(bookcase,[p.ochre,p.rose,p.blue][i%3],.285,1.38,-.42+i*.15,.05,.40+(i%2)*.04,.10);
  cylinder(bookcase,p.paperTeal,.04,1.78,-.32,.11,.22);
  buildPaintedPortrait(lounge,p,-10.5,5.15,-12.40,6,.56,.68,0);
  buildPaintedPortrait(lounge,p,-8.02,5.15,-11.1,7,.52,.66,-Math.PI/2);
  box(lounge,p.cloth,-10.5,upper+.01,-10.1,2.4,.02,2.2);
  for(const dz of [-.92,.92])box(lounge,p.gold,-10.5,upper+.024,-10.1+dz,2.24,.006,.05);

  // =========================================================================
  // 5. GROUND STOREY: L-SHAPED KITCHEN + SITTING ROOM (BELOW PLAYROOM)
  // =========================================================================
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
  box(ground,p.iron,-22.43,.972,-14.65,.56,.025,.70);
  box(ground,p.cream,-22.43,.984,-14.65,.48,.018,.62);
  box(ground,m.window,-22.43,.996,-14.65,.38,.008,.49);
  cylinder(ground,m.iron,-22.62,1.10,-14.27,.018,.26);
  const spout=cylinder(ground,m.iron,-22.52,1.215,-14.27,.018,.22);spout.rotation.z=Math.PI/2;
  box(ground,p.cream,-22.03,.78,-13.69,.023,.44,.32);
  for(const z of [-13.8,-13.65])box(ground,p.teal,-22.015,.61,z,.012,.035,.025);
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
  solid(box(ground,p.cream,-18.31,.43,-9.38,.74,.86,.74),'lower household washing machine');
  const washer=cylinder(ground,m.iron,-18.70,.43,-9.38,.23,.035);washer.rotation.z=Math.PI/2;
  const washerGlass=cylinder(ground,m.window,-18.724,.43,-9.38,.17,.025);washerGlass.rotation.z=Math.PI/2;
  for(const z of [-9.56,-9.22])ball(ground,m.iron,-18.704,.74,z,.028,.025,.025);
  solid(box(ground,p.ochre,-18.31,1.04,-9.38,.57,.31,.60),'lower household laundry basket');
  for(const y of [.94,1.02,1.10])box(ground,m.wood,-18.609,y,-9.38,.014,.016,.56);
  box(ground,p.cream,-18.3,1.23,-9.38,.52,.10,.54);box(ground,p.paperTeal,-18.3,1.30,-9.38,.49,.07,.50);
  const mop=cylinder(ground,m.wood,-18.12,.90,-10.04,.018,1.80);mop.rotation.z=-.14;box(ground,p.cream,-18.24,.055,-10.04,.29,.09,.13);
  chandelier(ground,'Ground kitchen wrought-iron lamp',-20.4,2.82,-12.2,3,.34,.22);

  // =========================================================================
  // 6. SEATED CHILDREN PLAYING DDE 6 & MOURNING DAUGHTER AT MOTHER PORTRAIT
  // =========================================================================
  const shirt1=new T.MeshStandardMaterial({color:'#7d9f97',roughness:1});
  const shirt2=new T.MeshStandardMaterial({color:'#d6b88f',roughness:1});
  const children=[{z:-11.65,scale:.65,color:shirt1},{z:-12.79,scale:.7,color:shirt2}].map((seat,i)=>{
    const actor=createEverydayResident(p,seat.color,i,{skirt:false});labelHouseholdContacts(actor,p);actor.group.name=`Seated child ${i+1} with controller`;actor.group.userData.householdGreetingRole="game";actor.group.userData.floorHeight=upper;actor.group.userData.householdSeated=true;
    actor.group.position.set(-19.72,3.59+.425*seat.scale-.86*seat.scale,seat.z);
    actor.group.scale.setScalar(seat.scale);actor.group.rotation.y=-Math.PI/2;living.add(actor.group);
    actor.legs.forEach(leg=>{leg.rotation.x=-Math.PI/2;});
    actor.knees.forEach(knee=>{knee.rotation.x=Math.PI/2;});
    actor.head.rotation.set(.07,i===0?-.04:.04,0);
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

  // A family member works at the craft table in the room beyond the playroom.
  const crafter=createEverydayResident(p,p.paperTeal,5,{skirt:false});
  crafter.group.name='Family member working at the study craft table';crafter.group.userData.householdGreetingRole='conversation';crafter.group.userData.floorHeight=upper;
  crafter.group.position.set(-25.10,upper,-12.2);crafter.group.rotation.y=-Math.PI/2;living.add(crafter.group);
  crafter.arms.forEach(arm=>{arm.rotation.x=-.8;});crafter.elbows.forEach(elbow=>{elbow.rotation.x=-.65;});
  const studyPartner=createEverydayResident(p,p.teal,15,{skirt:true});labelHouseholdContacts(studyPartner,p);
  studyPartner.group.name='Study companion arranging marigolds and keepsake notes';
  studyPartner.group.userData.householdGreetingRole='quiet';studyPartner.group.userData.floorHeight=upper;
  studyPartner.group.position.set(-24.85,upper-.031,-13.45);studyPartner.group.rotation.y=-Math.PI*.62;living.add(studyPartner.group);
  const partnerBloom=new T.Group();partnerBloom.name='Study partner marigold stem';studyPartner.elbows[1].add(partnerBloom);
  flower(partnerBloom,p,0,-.24,.03,.05,p.orange);
  studyPartner.arms.forEach(arm=>{arm.rotation.x=-.72;});studyPartner.elbows.forEach(elbow=>{elbow.rotation.x=-.78;});

  const mourningColor=new T.MeshStandardMaterial({color:'#692d4a',roughness:.92});
  const tearMat=new T.MeshStandardMaterial({color:'#cceeff',roughness:.12,metalness:.1,transparent:true,opacity:.9});
  const woman=createEverydayResident(p,mourningColor,1);labelHouseholdContacts(woman,p);
  woman.group.name='Woman crying at mother portrait';woman.group.userData.householdGreetingRole='quiet';woman.group.userData.floorHeight=upper;woman.group.userData.householdSeated=true;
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
    woman.head.rotation.set(.23+Math.sin(time*2.5+.35)*.028,Math.sin(time*1.05)*.04+.18,Math.sin(time*.8)*.02);
    cheekTarget.set(.055,1.455+dab*.018,.168);
    reachHouseholdHand(woman,0,chestTarget);
    reachHouseholdHand(woman,1,cheekTarget);
    tears.forEach(({drop},idx)=>{drop.position.y=-.008-((time*.65+idx*.35)%1)*.035;});
  };
  poseChildren(0);

  // Friends share cards in the lounge while two relatives prepare at a vanity in the adjacent west wing.
  const household=createHouseholdLife(living,p,[
    {name:'Upstairs friend holding playing cards west',x:-10.95,z:-8.75,floor:upper,yaw:Math.PI,role:'cards',variant:31,seat:.59},
    {name:'Upstairs friend holding playing cards east',x:-9.85,z:-8.75,floor:upper,yaw:Math.PI,role:'cards',variant:32,seat:.59},
    {name:'Woman preparing at the west-wing vanity',x:-25.85,z:-10.0,floor:upper,yaw:-Math.PI/2,role:'makeup',variant:34,seat:.47},
    {name:'Woman chatting beside the vanity',x:-24.8,z:-10.85,floor:upper,yaw:-Math.PI/2,role:'conversation',variant:36},
  ]);
  const vanity=new T.Group();vanity.name='West-wing makeup vanity';vanity.position.set(-26.55,upper,-10);playroom.add(vanity);
  solid(box(vanity,m.wood,0,.74,0,.55,.10,1.30),'west-wing vanity table');
  for(const xx of [-.20,.20])for(const zz of [-.52,.52])box(vanity,m.wood,xx,.35,zz,.06,.70,.06);
  box(vanity,m.wood,-.22,1.35,0,.06,.92,1.10);box(vanity,p.water,-.18,1.35,0,.016,.80,.96);
  for(const zz of [-.36,0,.36]){cylinder(vanity,p.rose,0,.87,zz,.045,.18);cylinder(vanity,p.gold,0,.97,zz,.047,.03);}
  solid(box(playroom,m.wood,-25.85,upper+.44,-10,.44,.06,.44),'west-wing vanity stool');
  for(const xx of [-26.02,-25.68])for(const zz of [-10.17,-9.83])box(playroom,m.wood,xx,upper+.21,zz,.045,.42,.045);
  for(const [x,z] of [[-10.8,-10.14],[-10.4,-10.25],[-10.1,-10.0]]){box(lounge,p.cream,x,upper+.42,z,.11,.008,.16);box(lounge,p.rose,x,upper+.426,z,.025,.004,.035);}
  hall.updateMatrixWorld(true);
  const batchPosition=new T.Vector3();
  hall.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone=object.getWorldPosition(batchPosition).y>3.12?'upper-home':'stair-hall';});
  playroom.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='upper-home';});
  ground.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='stair-hall';});
  for(const room of [bedroom,lounge])room.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='upper-home';});

  const upstairsCenter=new T.Vector3(-16.5,4.8,-12.5);
  return {
    portraitLightAnchor,
    setDiscState,
    setTVGameState(mode:'idle'|'boot'|'game'|'paused',distance=0,collected:number[]=[]){tvGameMode=mode;tvDistance=Math.max(0,Math.min(24,distance));const key=collected.join(',');if(key!==tvCollectedKey){tvCollectedKey=key;tvCollectedLights.clear();for(const mark of collected)tvCollectedLights.add(mark);}drawGame(Math.floor(performance.now()/100));},
    update(time:number,motion:boolean,camera?:T.Vector3) {
      if(discState==='inserting'){
        const amount=T.MathUtils.clamp((performance.now()-discInsertStarted)/560,0,1),ease=1-(1-amount)**3;
        cdDisc.position.lerpVectors(discStart,discSlot,ease);
        if(amount>=1){discState='inserted';cdDisc.visible=false;}
      }
      if(camera&&camera.y>2.4&&camera.x<-13.2&&camera.x>-24&&camera.z>-18&&camera.z<-7)loadGameDiscArtwork();
      if(!motion||!Number.isFinite(time)||(camera&&camera.distanceToSquared(upstairsCenter)>42*42))return;
      const t=Math.max(0,time%36000);
      cdDisc.rotation.z=t*.65;
      household.update(t,motion,camera);
      poseChildren(t);
      crafter.torso.rotation.x=.06+Math.sin(t*1.2)*.025;
      crafter.torso.rotation.z=Math.sin(t*.9)*.03;
      crafter.head.rotation.x=.14+Math.sin(t*1.4)*.05;
      crafter.head.rotation.y=Math.sin(t*.85)*.14;
      crafter.arms[0].rotation.x=-.78+Math.sin(t*1.8)*.08;
      crafter.elbows[0].rotation.x=-.68+Math.cos(t*1.8)*.08;
      crafter.arms[1].rotation.x=-.82+Math.sin(t*2.6)*.14;
      crafter.elbows[1].rotation.x=-.64-Math.sin(t*2.6)*.16;
      studyPartner.torso.rotation.z=Math.cos(t*1.1)*.035;
      studyPartner.torso.rotation.y=Math.sin(t*.75)*.10;
      studyPartner.head.rotation.y=Math.sin(t*.95)*.18;
      studyPartner.head.rotation.x=.10+Math.sin(t*1.5)*.05;
      studyPartner.arms[0].rotation.x=-.70+Math.cos(t*2.0)*.10;
      studyPartner.elbows[0].rotation.x=-.82+Math.sin(t*2.0)*.12;
      studyPartner.arms[1].rotation.x=-.76+Math.sin(t*2.3)*.14;
      studyPartner.elbows[1].rotation.x=-.74-Math.cos(t*2.3)*.14;
      if(tvGameMode==='idle'&&(!camera||(camera.y>2.4&&camera.x<-13.2&&camera.x>-24&&camera.z>-18&&camera.z<-7))){
        const tick=Math.floor(t*10);if(tick!==lastTVTick){lastTVTick=tick;drawGame(tick);}
      }
    },
  };
}
