import * as T from 'three';
import {stepLegs} from './character-motion';
import type {Palette} from './materials';
import {ball,batchRigid,box,cylinder,line,mesh} from './objects';
import {createDomesticSurfaces} from './domestic-surfaces';
import {createEverydayResident,type EverydayResident} from './everyday-resident';
import {createPortraitTexture} from './portraits';

type TorsoCollider={minX:number;maxX:number;minZ:number;maxZ:number;minY:number;maxY:number;name:string};
const tileGeometry=new T.CylinderGeometry(1,1,1,8),potGeometry=new T.CylinderGeometry(.78,1,1,12);
const petalGeometry=new T.SphereGeometry(1,6,4),ringGeometry=new T.TorusGeometry(1,.075,5,16);

/** An imagined family patio: lime plaster, stone gallery, a meal and quiet acoustic music. */
export function buildCelebration(staticRoot:T.Group,dynamic:T.Group,p:Palette){
  const architecture=new T.Group();architecture.name='Family patio architecture';staticRoot.add(architecture);
  const domestic=createDomesticSurfaces(p),colliders:TorsoCollider[]=[];
  const solid=<O extends T.Object3D>(object:O,name:string):O=>{object.userData.solid=name;return object;};
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

  box(architecture,domestic.terracotta,-14.725,.02,-28,13.05,.04,8.5);
  // Flush drainage channels and the pale perimeter tile course leave the walking surface continuous.
  for(const z of [-32.12,-23.94])box(architecture,p.wall,-14.725,.048,z,12.8,.012,.11);
  for(const x of [-21.18,-8.54])box(architecture,p.wall,x,.048,-28,.11,.012,8.05);
  for(let i=0;i<7;i++)box(architecture,p.iron,-20.86+i*.1,.058,-31.91,.055,.012,.17);

  function wallPiece(x:number,y:number,z:number,w:number,h:number,d:number,name:string){
    if(h<=0||w<=0||d<=0)return;
    solid(box(architecture,domestic.plaster,x,y,z,w,h,d),name);
    const bottom=y-h/2,top=y+h/2;
    if(bottom<.82&&top>.06){const low=Math.max(.06,bottom),high=Math.min(.82,top);if(high>low)box(architecture,p.terra,x,(low+high)/2,z,w+.012,high-low,d+.012);}
    if(bottom<.20&&top>.06)box(architecture,p.stone,x,.13,z,w+.025,.14,d+.025);
  }
  type Opening={x:number;w:number;bottom:number;top:number;door?:boolean};
  function facade(z:number,start:number,end:number,height:number,openings:Opening[],inward:number){
    let cursor=start;
    for(const opening of openings){
      const left=opening.x-opening.w/2,right=opening.x+opening.w/2;
      wallPiece((cursor+left)/2,height/2,z,left-cursor,height,.27,'patio plaster wall pier');
      wallPiece(opening.x,opening.bottom/2,z,opening.w,opening.bottom,.27,'patio window lower wall');
      wallPiece(opening.x,(opening.top+height)/2,z,opening.w,height-opening.top,.27,'patio opening lintel');
      const front=z+inward*.16;
      for(const xx of [left,right])solid(box(architecture,p.wall,xx,(opening.bottom+opening.top)/2,front,.095,opening.top-opening.bottom+.12,.18),'patio opening stone jamb');
      box(architecture,p.wall,opening.x,opening.top+.025,front,opening.w+.22,.12,.21);
      if(opening.door){
        solid(box(architecture,domestic.timber,opening.x,opening.top/2,z,.92,opening.top-.06,.095),'patio kitchen service door');
        for(const yy of [.59,1.65])for(const side of [-1,1])box(architecture,p.wood,opening.x+side*.225,yy,front+inward*.015,.34,.77,.025);
        for(const yy of [.35,2.12])box(architecture,p.iron,left+.08,yy,front,.09,.08,.025);
        ball(architecture,p.iron,right-.17,1.12,front+inward*.045,.035,.035,.026);
        box(architecture,p.stone,opening.x,.068,z,opening.w+.12,.07,.47);
      }else{
        solid(box(architecture,p.window,opening.x,(opening.bottom+opening.top)/2,z,.97*opening.w,opening.top-opening.bottom-.09,.025),'patio recessed window glass');
        for(const xx of [left+.065,opening.x,right-.065])box(architecture,domestic.timber,xx,(opening.bottom+opening.top)/2,front,.045,opening.top-opening.bottom-.05,.06);
        for(const yy of [opening.bottom+.04,(opening.top+opening.bottom)/2,opening.top-.04])box(architecture,domestic.timber,opening.x,yy,front,opening.w-.08,.045,.06);
        solid(box(architecture,p.wall,opening.x,opening.bottom-.015,front,opening.w+.28,.12,.39),'patio stone window sill');
        for(const side of [-1,1]){
          const shutter=box(architecture,domestic.timber,opening.x+side*(opening.w/2+.18),(opening.top+opening.bottom)/2,front,.23,opening.top-opening.bottom,.065);shutter.rotation.y=side*.13;
          for(const dy of [-.4,0,.4])box(architecture,p.wood,shutter.position.x,shutter.position.y+dy,front+inward*.045,.20,.035,.028);
        }
      }
      cursor=right;
    }
    wallPiece((cursor+end)/2,height/2,z,end-cursor,height,.27,'patio plaster wall pier');
    box(architecture,p.wall,(start+end)/2,height-.12,z,end-start+.08,.14,.36);
  }
  facade(-23.7,-21.8,-8.2,4.05,[{x:-19.7,w:1.1,bottom:1.32,top:2.77},{x:-16.3,w:1.1,bottom:1.32,top:2.77},{x:-12.9,w:1.1,bottom:1.32,top:2.77},{x:-9.8,w:1.02,bottom:0,top:2.65,door:true}],-1);
  facade(-32.4,-21.75,-10.25,3.85,[{x:-19.8,w:1.1,bottom:1.32,top:2.72},{x:-16.4,w:1.1,bottom:1.32,top:2.72},{x:-13,w:1.1,bottom:1.32,top:2.72}],1);
  // Real, floor-level west opening. The lintel starts at 2.65m; no backing slab crosses the gate.
  const westX=-21.7,gateSouth=-30.05,gateNorth=-27.95;
  wallPiece(westX,1.925,(-32.6+gateSouth)/2,.27,3.85,gateSouth+32.6,'patio west wall south wing');
  wallPiece(westX,1.925,(gateNorth-23.4)/2,.27,3.85,-23.4-gateNorth,'patio west wall north wing');
  wallPiece(westX,3.25,-29,.27,1.2,2.1,'patio west passage lintel');
  for(const z of [gateSouth-.075,gateNorth+.075]){
    solid(box(architecture,p.wall,westX,1.325,z,.42,2.65,.15),'patio west passage jamb');
    box(architecture,p.stone,westX,.17,z,.47,.22,.22);
  }
  box(architecture,p.wall,westX,2.735,-29,.43,.15,2.4);

  // The gallery's stone columns carry timber beams, exposed rafters and a real clay-tile eave.
  for(const x of [-20.3,-17.1,-13.9,-10.7]){
    solid(box(architecture,p.stone,x,.18,-24.86,.43,.26,.43),'patio gallery column foot');
    solid(cylinder(architecture,p.wall,x,1.86,-24.86,.14,3.12),'patio gallery stone column');
    cylinder(architecture,p.stone,x,.40,-24.86,.175,.14);
    box(architecture,p.wall,x,3.43,-24.86,.39,.16,.39);
    box(architecture,domestic.timber,x,3.57,-24.86,.55,.15,.22);
  }
  solid(box(architecture,domestic.timber,-15.05,3.59,-24.86,13.55,.18,.19),'patio gallery carrying beam');
  box(architecture,domestic.timber,-15.05,3.79,-23.64,13.55,.15,.15);
  for(let i=0;i<21;i++){const rafter=box(architecture,domestic.timber,-21.55+i*.65,3.72,-24.25,.075,.12,1.67);rafter.rotation.x=-.10;}
  const roof=box(architecture,p.terra,-15.03,3.85,-24.22,13.65,.09,1.78);roof.rotation.x=-.10;
  for(let i=0;i<81;i++){const tile=mesh(architecture,tileGeometry,i%5===0?p.woodLight:p.terra,-21.78+i*.168,3.91,-24.22,.085,1.81,.085);tile.rotation.x=Math.PI/2-.10;}
  box(architecture,domestic.timber,-16,3.68,-32.22,11.5,.14,.18);
  for(let i=0;i<19;i++)box(architecture,domestic.timber,-21.45+i*.60,3.76,-32.28,.065,.12,.76);
  box(architecture,p.terra,-16,3.89,-32.3,11.7,.11,.83);
  for(let i=0;i<70;i++){const tile=mesh(architecture,tileGeometry,p.terra,-21.77+i*.167,3.97,-32.3,.084,.87,.084);tile.rotation.x=Math.PI/2;}

  function bloom(parent:T.Object3D,x:number,y:number,z:number,r=.11,color:T.Material=p.orange){
    for(let i=0;i<5;i++){const a=i*Math.PI*.4;mesh(parent,petalGeometry,color,x+Math.cos(a)*r*.43,y+.01,z+Math.sin(a)*r*.43,r*.64,r*.48,r*.64);}
    mesh(parent,petalGeometry,p.yellow,x,y+r*.15,z,r*.32,r*.34,r*.32);
  }
  function pot(parent:T.Object3D,x:number,y:number,z:number,r=.16,flowers=true){
    solid(mesh(parent,potGeometry,p.terra,x,y+r*.85,z,r,r*1.7,r),'patio ceramic flower pot');
    cylinder(parent,p.gold,x,y+r*1.68,z,r*.82,.03);cylinder(parent,p.dark,x,y+r*1.72,z,r*.69,.02);
    if(flowers)for(let i=0;i<5;i++){
      const a=i*2.4,xx=x+Math.cos(a)*r*.75,zz=z+Math.sin(a)*r*.75,yy=y+r*(2.8+(i%2)*.4);
      line(parent,p.leaf,[v(x,y+r,z),v(xx,yy,zz)],.009);bloom(parent,xx,yy,zz,r*.65);
    }
  }
  for(const [x,z] of [[-21.15,-31.88],[-11.08,-24.12]])pot(architecture,x,.06,z,.24);
  for(const x of [-19.7,-16.3,-12.9]){box(architecture,p.terra,x,1.38,-23.98,.65,.18,.24);for(let j=0;j<4;j++)bloom(architecture,x+(j-1.5)*.15,1.53,-24.0,.09);}

  function table(x:number,z:number,w:number,d:number,name:string){
    const g=new T.Group();g.position.set(x,0,z);architecture.add(g);solid(g,name);
    box(g,domestic.timber,0,.74,0,w,.08,d);
    for(const xx of [-w/2+.12,w/2-.12])for(const zz of [-d/2+.12,d/2-.12])box(g,p.wood,xx,.38,zz,.085,.64,.085);
    for(const zz of [-d/2+.10,d/2-.10])box(g,p.wood,0,.64,zz,w-.14,.14,.065);
    for(const xx of [-w/2+.10,w/2-.10])box(g,p.wood,xx,.64,0,.065,.14,d-.14);
    return g;
  }
  function chair(x:number,z:number,angle:number){
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;architecture.add(g);solid(g,'patio timber chair');
    box(g,domestic.timber,0,.425,0,.56,.05,.53);
    for(const xx of [-.225,.225])for(const zz of [-.205,.205])box(g,p.wood,xx,.245,zz,.045,.40,.045);
    for(const xx of [-.23,.23])box(g,p.wood,xx,.83,-.22,.045,.85,.045);
    for(const yy of [.79,1.02,1.20])box(g,domestic.timber,0,yy,-.22,.5,.075,.045);
    for(const side of [-1,1])box(g,p.wood,side*.225,.20,0,.04,.04,.42);
  }
  function bread(parent:T.Object3D,x:number,y:number,z:number,r=.15){
    ball(parent,p.bread,x,y+r*.42,z,r,r*.5,r*.85);
    box(parent,p.icing,x,y+r*.79,z,r*1.35,.019,.025);box(parent,p.icing,x,y+r*.79,z,.025,.019,r*1.24);
    ball(parent,p.bread,x,y+r*.88,z,r*.22,r*.2,r*.22);
  }
  function plate(parent:T.Object3D,x:number,y:number,z:number,r=.14){cylinder(parent,p.cream,x,y,z,r,.022);const rim=mesh(parent,ringGeometry,p.teal,x,y+.013,z,r*.90,r*.90,r*.90);rim.rotation.x=Math.PI/2;}
  function cup(parent:T.Object3D,x:number,y:number,z:number){cylinder(parent,p.terra,x,y+.065,z,.052,.13);cylinder(parent,p.dark,x,y+.133,z,.041,.009);mesh(parent,ringGeometry,p.terra,x+.055,y+.075,z,.038,.049,.038);}
  const serving=table(-20.75,-26.02,.80,2.40,'patio four-legged serving table');
  box(serving,p.cloth,0,.793,0,.83,.025,2.43);box(serving,p.cloth,.405,.65,0,.025,.29,2.43);
  for(const z of [-.78,.03,.78]){plate(serving,0,.821,z,.23);if(z<.5)bread(serving,0,.838,z,.17);}
  const clayPot=cylinder(serving,p.terra,.04,.947,.8,.19,.23);cylinder(serving,p.dark,.04,1.063,.8,.15,.018);
  for(const side of [-1,1])mesh(serving,ringGeometry,p.terra,.04+side*.20,.977,.8,.07,.045,.04);
  cylinder(serving,p.terra,.04,1.08,.8,.18,.035);ball(serving,p.wood,.04,1.12,.8,.04,.03,.04);clayPot.name='Clay casserole on serving table';
  pot(serving,-.03,.82,-.35,.10,false);
  for(let i=0;i<5;i++)bloom(serving,.02+(i%2)*.08,.87,-.46-i*.07,.075);
  const dining=table(-16.8,-26.65,3.0,1.20,'patio family dining table');
  box(dining,p.cream,0,.789,0,3.02,.015,.43);
  for(const x of [-.87,.87])for(const z of [-.37,.37]){plate(dining,x,.813,z);bread(dining,x,.83,z,.10);cup(dining,x+.22,.80,z);}
  plate(dining,0,.815,0,.24);bread(dining,0,.835,0,.17);pot(dining,-.37,.80,0,.085);
  for(const x of [-19.0,-12.2]){
    line(architecture,p.iron,[v(x,3.72,-31.98),v(x,3.57,-28.5),v(x,3.75,-24.9)],.009);
    for(let i=0;i<9;i++)ball(architecture,p.flame,x,3.57+Math.abs(i-4)*.035,-31.7+i*.80,.025,.044,.025);
  }

  function neighbor(x:number,z:number,angle:number,color:T.Material,variant:number,seated=false,name='Patio neighbor'){
    const rig=createEverydayResident(p,color,variant);rig.group.name=name;rig.group.position.set(x,seated?-.335:.015,z);rig.group.rotation.y=angle;dynamic.add(rig.group);
    if(seated){chair(x,z,angle);rig.legs.forEach(leg=>leg.rotation.x=-1.43);rig.knees.forEach(knee=>knee.rotation.x=1.43);}
    colliders.push({minX:x-.25,maxX:x+.25,minZ:z-.25,maxZ:z+.25,minY:.05,maxY:seated?1.45:1.81,name});
    return rig;
  }
  const family=[
    neighbor(-17.65,-25.80,Math.PI,p.rose,1,true,'Family sharing a meal'),
    neighbor(-15.95,-25.80,Math.PI,p.cream,2,true,'Family sharing a meal'),
    neighbor(-17.65,-27.53,0,p.teal,3,true,'Family passing bread'),
    neighbor(-15.95,-27.53,0,p.ochre,10,true,'Family raising a toast'),
    neighbor(-14.95,-26.65,-Math.PI/2,p.paperTeal,4,true,'Family sharing a meal'),
    neighbor(-18.65,-26.65,Math.PI/2,p.purple,11,true,'Family sharing dinner'),
  ];
  const guitar=neighbor(-20.42,-31.18,.14,p.cream,5,true,'Seated patio guitarist');
  const violin=neighbor(-18.87,-31.18,-.09,p.blue,6,true,'Seated patio violinist');
  const trumpeter=neighbor(-19.65,-31.65,.05,p.dark,12,false,'Patio mariachi trumpeter');
  const accordionist=neighbor(-18.12,-31.55,-.18,p.dark,13,false,'Patio band accordionist');
  const bassist=neighbor(-17.42,-31.20,-.32,p.dark,14,false,'Patio guitarrón bassist');
  const dressMariachi=(rig:EverydayResident,goldTrim=true)=>{
    // Tailored dark charro jacket, crisp shirt front, festive crimson tie & wide gold-trimmed sombrero
    box(rig.torso,p.dark,0,1.12,0,.43,.40,.27);
    box(rig.torso,p.cream,0,1.15,.13,.13,.30,.025);
    box(rig.torso,p.rose,0,1.25,.148,.09,.045,.02);
    if(goldTrim)for(const sx of [-.14,.14])for(const yy of [1.02,1.12,1.22])ball(rig.torso,p.gold,sx,yy,.14,.016);
    cylinder(rig.head,p.dark,0,.158,-.01,.31,.03);
    cylinder(rig.head,p.dark,0,.238,-.01,.135,.14);
    cylinder(rig.head,p.gold,0,.183,-.01,.142,.022);
  };
  [guitar,violin,trumpeter,accordionist,bassist].forEach(b=>dressMariachi(b,true));
  const toastCup=new T.Group();toastCup.name='Family toast cup';family[3].torso.add(toastCup);cup(toastCup,0,0,0);
  const trumpetHorn=new T.Group();trumpetHorn.name='Brass mariachi trumpet';trumpeter.torso.add(trumpetHorn);
  cylinder(trumpetHorn,p.gold,0,0,.20,.022,.44).rotation.x=Math.PI/2;
  cylinder(trumpetHorn,p.gold,0,0,.45,.095,.08).rotation.x=Math.PI/2;
  const accordion=new T.Group();accordion.name='Courtyard festive accordion';accordionist.torso.add(accordion);
  box(accordion,p.rose,0,1.14,.28,.11,.26,.18);box(accordion,p.cream,.09,1.14,.28,.12,.24,.16);box(accordion,p.dark,-.10,1.14,.28,.08,.26,.18);
  const guitarron=new T.Group();guitarron.name='Patio wooden guitarrón';bassist.torso.add(guitarron);
  ball(guitarron,domestic.timber,.04,1.02,.32,.26,.28,.13);ball(guitarron,p.wood,-.08,1.24,.32,.17,.18,.11);
  line(guitarron,p.wood,[v(-.14,1.35,.32),v(-.36,1.68,.32)],.046);
  const flowers=neighbor(-19.93,-26.02,-Math.PI/2,p.terra,7,false,'Neighbor arranging marigolds');
  const dancers=[neighbor(-16.55,-30.85,Math.PI/2,p.rose,8,false,'Quietly dancing family member'),neighbor(-15.32,-30.85,-Math.PI/2,p.paperTeal,9,false,'Quietly dancing family member')];
  const onlookers=[
    neighbor(-14.25,-30.55,-Math.PI*.72,p.ochre,15,false,'Clapping patio relative'),
    neighbor(-17.45,-29.95,-Math.PI*.18,p.teal,16,false,'Cheering patio relative'),
  ];

  // Elder Memory Keeper seated beneath the stone patio gallery (inspired by beloved Mexican grandmothers):
  // silver twin braids, embroidered cream dress, draped terracotta-orange shawl, holding a treasured family photograph.
  const elder=neighbor(-12.1,-26.2,-2.45,p.cream,2,true,'Seated elder memory keeper');
  box(elder.torso,p.terra,0,1.22,-.03,.50,.22,.34); // Draped terracotta shawl across shoulders
  box(elder.torso,p.orange,0,1.08,-.17,.44,.16,.06); // Warm fringed back drape
  for(const side of [-1,1]){
    ball(elder.head,p.cream,side*.13,-.01,-.05,.055,.085,.055); // Silver twin braids beside cheeks
    ball(elder.head,p.cream,side*.12,-.10,-.02,.042,.085,.042);
    ball(elder.head,p.pink,side*.12,-.16,.01,.026,.018,.026);
  }
  ball(elder.head,p.cream,0,.092,-.03,.136,.112,.128); // Silver hair crown
  const keepsakePhoto=new T.Group();keepsakePhoto.name='Elder keepsake family portrait';keepsakePhoto.position.set(0,.98,.36);elder.torso.add(keepsakePhoto);
  box(keepsakePhoto,p.gold,0,0,0,.24,.28,.022);
  mesh(keepsakePhoto,new T.PlaneGeometry(.19,.24),new T.MeshBasicMaterial({map:createPortraitTexture(4)}),0,0,.014);

  const instrument=new T.Group();instrument.name='Held wooden acoustic guitar';guitar.torso.add(instrument);
  ball(instrument,domestic.timber,.035,1.055,.33,.245,.23,.085);ball(instrument,domestic.timber,-.10,1.23,.33,.18,.17,.075);
  ball(instrument,p.wood,-.015,1.15,.405,.065,.065,.01);
  line(instrument,p.wood,[v(-.17,1.32,.33),v(-.47,1.63,.33)],.044);
  const headstock=box(instrument,domestic.timber,-.50,1.66,.33,.09,.15,.05);headstock.rotation.z=-.75;
  const bridge=box(instrument,p.wood,.10,1.00,.421,.12,.032,.021);bridge.rotation.z=.72;
  for(let i=0;i<6;i++)line(instrument,p.gold,[v(.10+(i-2.5)*.007,1.00,.416),v(-.49+(i-2.5)*.007,1.65,.379)],.0024);
  for(let i=0;i<3;i++)for(const side of [-1,1])ball(instrument,p.gold,-.50+side*.06+i*.022,1.61+i*.045,.33,.018,.012,.018);
  const fiddle=new T.Group();fiddle.name='Held violin';violin.torso.add(fiddle);
  ball(fiddle,domestic.timber,-.10,1.405,.27,.15,.075,.057);ball(fiddle,domestic.timber,-.27,1.42,.27,.115,.065,.052);
  line(fiddle,p.wood,[v(-.30,1.425,.27),v(-.55,1.45,.27)],.025);ball(fiddle,domestic.timber,-.57,1.45,.27,.045,.035,.033);
  for(let i=0;i<4;i++)line(fiddle,p.gold,[v(.01,1.409+(i-1.5)*.009,.329),v(-.55,1.45+(i-1.5)*.009,.298)],.0018);
  box(fiddle,p.cream,-.02,1.412,.332,.025,.052,.014);ball(fiddle,p.wood,.015,1.37,.27,.07,.026,.052);
  const bow=new T.Group();bow.name='Violin bow held at the frog';violin.torso.add(bow);
  line(bow,p.wood,[v(0,0,0),v(-.43,.53,-.025)],.008);line(bow,p.cream,[v(-.012,.035,.009),v(-.435,.525,-.017)],.004);box(bow,p.dark,-.015,.015,0,.045,.035,.025);
  const passedBread=new T.Group();passedBread.name='Plate of bread being passed';family[2].torso.add(passedBread);plate(passedBread,0,0,0,.105);bread(passedBread,0,.015,0,.075);
  const heldFlower=new T.Group();heldFlower.name='Marigold being arranged';flowers.torso.add(heldFlower);
  line(heldFlower,p.leaf,[v(0,0,0),v(0,.18,0)],.008);bloom(heldFlower,0,.19,0,.075);
  // Props remain separate from hands and animated joints. Each small rigid group
  // keeps its own bounds, so batching cannot join opposite sides of the patio.
  for(const prop of [toastCup,trumpetHorn,accordion,guitarron,keepsakePhoto,instrument,fiddle,bow,passedBread,heldFlower])batchRigid(prop);

  // Two-bone reaches keep hands on the food and instruments instead of waving through them.
  const down=v(0,-1,0),direction=new T.Vector3(),pole=new T.Vector3(),bend=new T.Vector3(),elbowPoint=new T.Vector3(),distal=new T.Vector3(),upper=new T.Vector3();
  const inverseArm=new T.Quaternion();
  function reach(rig:EverydayResident,index:number,x:number,y:number,z:number){
    const arm=rig.arms[index],elbow=rig.elbows[index],shoulder=arm.position;
    direction.set(x,y,z).sub(shoulder);const distance=T.MathUtils.clamp(direction.length(),.04,.520);direction.normalize();
    const along=(.27*.27-.258*.258+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,.27*.27-along*along));
    pole.set(index===0?-.8:.8,-.15,.5);bend.copy(pole).addScaledVector(direction,-pole.dot(direction)).normalize();
    elbowPoint.copy(direction).multiplyScalar(along).addScaledVector(bend,height);
    arm.quaternion.setFromUnitVectors(down,upper.copy(elbowPoint).normalize());
    distal.set(x,y,z).sub(shoulder).sub(elbowPoint);inverseArm.copy(arm.quaternion).invert();distal.applyQuaternion(inverseArm).normalize();
    elbow.quaternion.setFromUnitVectors(down,distal);
  }
  function pose(time:number){
    family.forEach((rig,i)=>{
      const talk=Math.sin(time*1.05+i*1.6),laugh=Math.max(0,Math.sin(time*.8+i))*.05;
      rig.head.rotation.y=talk*.16;rig.head.rotation.z=Math.sin(time*.65+i)*.035;rig.torso.rotation.x=laugh;
      reach(rig,0,-.24,1.14,.43);reach(rig,1,.25+talk*.035,1.15+Math.abs(talk)*.04,.42);
    });
    const toastLift=Math.max(0,Math.sin(time*.95))*.14;
    reach(family[3],1,.22,1.18+toastLift,.40);toastCup.position.set(.22,1.18+toastLift,.40);
    const pass=Math.sin(time*.72),handX=.28+pass*.055,handY=1.17+Math.max(0,pass)*.035;
    reach(family[2],1,handX,handY,.43);passedBread.position.set(handX,handY-.018,.43);
    reach(guitar,0,-.39,1.49,.36);reach(guitar,1,.055,1.145+Math.sin(time*3.8)*.045,.424);guitar.head.rotation.x=.13;guitar.head.rotation.y=-.12;
    reach(violin,0,-.46,1.44,.28);const bowX=.17+Math.sin(time*1.7)*.058,bowY=1.17+Math.sin(time*1.7)*.045;
    reach(violin,1,bowX,bowY,.342);bow.position.set(bowX,bowY,.342);violin.head.rotation.z=.14;violin.head.rotation.x=.08;
    const hornPulse=Math.sin(time*1.9)*.05;
    trumpeter.head.rotation.x=-.08+hornPulse;trumpeter.torso.rotation.z=Math.sin(time*1.3)*.035;
    reach(trumpeter,0,-.12,1.44,.32);reach(trumpeter,1,.14,1.44,.34);trumpetHorn.position.set(.01,1.46,.16);
    const squeeze=Math.sin(time*3.2)*.055;
    accordionist.torso.rotation.z=Math.sin(time*1.4)*.04;accordionist.head.rotation.y=Math.sin(time*1.1)*.12;
    reach(accordionist,0,-.18-squeeze,1.14,.34);reach(accordionist,1,.18+squeeze,1.14,.34);
    bassist.torso.rotation.z=Math.sin(time*1.5)*.045;bassist.head.rotation.y=Math.sin(time*.9)*.14;
    reach(bassist,0,-.29,1.52,.33);reach(bassist,1,.09,1.06+Math.sin(time*3.4)*.055,.41);
    const arrange=Math.sin(time*.8)*.025;reach(flowers,0,-.17,.99,.44);reach(flowers,1,.16,1.06+arrange,.43);
    heldFlower.position.set(.16,1.06+arrange,.43);flowers.head.rotation.x=.19;
    elder.head.rotation.y=Math.sin(time*.45)*.14;elder.head.rotation.x=.12+Math.sin(time*.6)*.035;
    elder.torso.rotation.z=Math.sin(time*.5)*.02;
    reach(elder,0,-.16,1.04,.38);reach(elder,1,.16,1.04,.38);
    dancers.forEach((rig,i)=>{
      const dir=i===0?1:-1,waltz=time*1.65,sway=Math.sin(waltz+i*.15),turn=Math.sin(waltz*.5)*.28;
      rig.group.rotation.y=(i===0?Math.PI/2:-Math.PI/2)+turn;
      rig.group.position.y=.015+Math.abs(Math.sin(waltz))*.055;
      rig.torso.rotation.z=dir*sway*.075;rig.torso.rotation.y=Math.sin(waltz*.5+i*.3)*.14;
      rig.head.rotation.y=-turn*.6+Math.sin(time*.8+i)*.08;rig.head.rotation.x=-.03+Math.sin(waltz)*.03;
      reach(rig,0,-.29,1.18+sway*.045,.34);reach(rig,1,.26,1.24-sway*.045,.38);
      stepLegs(rig,waltz,.18);
    });
    onlookers.forEach((rig,i)=>{
      const clap=Math.abs(Math.sin(time*3.4+i*1.3)),sway=Math.sin(time*1.4+i*.9);
      rig.torso.rotation.z=sway*.04;rig.head.rotation.y=sway*.16;rig.head.rotation.x=-.04+clap*.05;
      reach(rig,0,-.07-.06*clap,1.14+clap*.05,.37);reach(rig,1,.07+.06*clap,1.14+clap*.05,.37);
    });
  }
  pose(0);dynamic.traverse(object=>{if(object instanceof T.Mesh)object.castShadow=false;});
  const center=new T.Vector3(-16.5,1.5,-28.2);
  return {colliders,update(time:number,motion:boolean,camera?:T.Vector3){if(!motion||(camera&&camera.distanceToSquared(center)>48*48))return;pose(time);}};
}
