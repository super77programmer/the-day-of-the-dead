import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,candle,chair,cylinder,flower,mesh} from './objects';
import {createDomesticSurfaces} from './domestic-surfaces';
import {createTownBuilder} from './town-houses';
import {createEverydayResident,type EverydayResident} from './everyday-resident';

const down=new T.Vector3(0,-1,0),handAxis=new T.Vector3(0,-.258,.012).normalize();
const reachDirection=new T.Vector3(),reachPole=new T.Vector3(),reachBend=new T.Vector3(),reachElbow=new T.Vector3(),reachUpper=new T.Vector3(),reachDistal=new T.Vector3(),inverseArm=new T.Quaternion();

/** Reach the actual palm center, preserving both rigid limb lengths. Target is torso-local. */
export function reachHouseholdHand(rig:EverydayResident,index:number,target:T.Vector3){
  const arm=rig.arms[index],elbow=rig.elbows[index],first=.27,second=Math.hypot(.258,.012);
  reachDirection.copy(target).sub(arm.position);
  const distance=T.MathUtils.clamp(reachDirection.length(),.025,first+second-.00001);reachDirection.normalize();
  const along=(first*first-second*second+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,first*first-along*along));
  reachPole.set(index===0?-.8:.8,-.35,.05);
  reachBend.copy(reachPole).addScaledVector(reachDirection,-reachPole.dot(reachDirection)).normalize();
  reachElbow.copy(reachDirection).multiplyScalar(along).addScaledVector(reachBend,height);
  arm.quaternion.setFromUnitVectors(down,reachUpper.copy(reachElbow).normalize());
  reachDistal.copy(target).sub(arm.position).sub(reachElbow).applyQuaternion(inverseArm.copy(arm.quaternion).invert()).normalize();
  elbow.quaternion.setFromUnitVectors(handAxis,reachDistal);
}

/** Label physical rig parts and palm centers for contact audits; no costume is constructed. */
export function labelHouseholdContacts(rig:EverydayResident,p:Palette){
  rig.elbows.forEach((elbow,index)=>{const hand=new T.Object3D();hand.name=(index===0?'Left':'Right')+' hand contact';hand.position.set(0,-.258,.012);elbow.add(hand);});
  rig.knees.forEach((knee,index)=>{const shoe=knee.children.find(object=>object instanceof T.Mesh&&object.material===p.wood);if(shoe)shoe.name=(index===0?'Left':'Right')+' shoe';});
  const pelvis=rig.torso.children.find(object=>object instanceof T.Mesh&&(object.material===p.blue||object.material===p.dark));
  if(pelvis)pelvis.name='Pelvis in everyday clothes';
}

/** A connected family dining room below the bedroom and shared upstairs lounge. */
export function buildFamilyHome(staticRoot:T.Group,dynamic:T.Group,p:Palette) {
  const domestic=createDomesticSurfaces(p);
  const room=new T.Group();room.name='Family dining room';staticRoot.add(room);
  const {m,solid,frontage}=createTownBuilder(room,p),ceiling=6.36;

  const floor=box(room,domestic.terracotta,-10.5,-.065,-12.225,5.4,.13,8.85);floor.name='Family dining patio floor';floor.userData.floorHeight=0;
  const threshold=box(room,m.limestone,-10.35,-.025,-16.7,2.7,.05,.62);threshold.userData.floorHeight=0;
  // A full doorway connects this room to the stair hall.
  for(const [z,length] of [[-16.225,.85],[-10.7,5.8]]){
    solid(box(room,m.plaster,-13.08,1.525,z,.24,3.05,length),'family room west wall');
    box(room,m.dado,-12.952,.39,z,.025,.78,length);box(room,m.wood,-13.08,3.02,z,.29,.10,length);
  }
  solid(box(room,m.wood,-13.08,2.93,-14.7,.30,.18,2.2),'family stair doorway lintel');
  for(const z of [-15.83,-13.57])solid(box(room,m.wood,-13.08,1.43,z,.30,2.86,.09),'family stair doorway jamb');
  frontage(room,-7.92,-12.225,8.85,ceiling,Math.PI/2,[-2.45,2.45].flatMap(x=>[
    {x,bottom:1.15,top:2.60,width:1.30,kind:'window' as const},
    {x,bottom:4.28,top:5.65,width:1.30,kind:'window' as const},
  ]),'family dining east wall',false); // Shared with the salon and upstairs rooms: no exterior flower boxes or bars.
  frontage(room,-10.5,-7.92,5.4,ceiling,0,[
    {x:-1.85,bottom:1.18,top:2.60,width:.90,kind:'window'},
    {x:0,bottom:0,top:2.75,width:1.45,kind:'open'},
    {x:1.85,bottom:1.18,top:2.60,width:.90,kind:'window'},
    {x:-1.63,bottom:4.28,top:5.65,width:.95,kind:'window'},
    {x:1.63,bottom:4.28,top:5.65,width:.95,kind:'window'},
  ],'family dining north wall');
  // North Covered Dining Sun-Patio Conservatory (z = -7.92 .. -4.8) opening off the dining room
  const conservatory=new T.Group();conservatory.name='Family north dining garden patio';room.add(conservatory);
  const patioSlab=box(conservatory,m.paving,-10.5,-.055,-6.36,5.4,.11,3.12);patioSlab.userData.floorHeight=0;
  for(const sx of [-12.95,-8.05]){
    solid(box(conservatory,m.limestone,sx,.52,-6.36,.24,1.04,3.12),'dining patio dwarf wall');
    solid(box(conservatory,m.limestone,sx,1.65,-4.92,.28,3.20,.28),'dining patio pergola pier');
  }
  solid(box(conservatory,m.limestone,-10.5,.52,-4.92,5.0,1.04,.24),'dining patio north balustrade');
  for(let bx=-12.8;bx<=-8.2;bx+=.65)box(conservatory,m.wood,bx,3.06,-6.36,.11,.14,3.25);
  box(conservatory,m.wood,-10.5,3.18,-4.92,5.3,.14,.16);
  // Garden patio bench, low wicker tea table & lush marigolds
  solid(box(conservatory,m.wood,-11.7,.44,-5.45,1.65,.08,.48),'dining patio garden bench');
  box(conservatory,p.rose,-11.7,.50,-5.45,1.52,.05,.42);
  solid(cylinder(conservatory,m.wood,-9.35,.28,-5.70,.36,.56),'dining patio tea table');
  cylinder(conservatory,p.terra,-9.35,.64,-5.70,.12,.16);
  for(let f=0;f<5;f++)flower(room,p,-9.35+Math.cos(f*1.3)*.12,.76,-5.70+Math.sin(f*1.3)*.12,.08,f%2?p.orange:p.pink);
  frontage(room,-10.5,-16.62,5.4,ceiling,Math.PI,[
    {x:-.15,bottom:0,top:2.86,width:2.7,kind:'open'},
    {x:0,bottom:4.35,top:5.65,width:1.8,kind:'window'},
  ],'family dining south doorway wall');
  for(const x of [-11.75,-8.95])solid(box(room,m.wood,x,1.43,-16.53,.10,2.86,.28),'family south doorway jamb');
  box(room,m.wood,-10.35,2.91,-16.53,2.9,.14,.28);

  // The actual upper floor is the dining ceiling; exposed joists support it.
  for(let z=-16.2;z<-8.1;z+=.67)box(room,m.wood,-10.5,3.035,z,5.08,.15,.09);
  for(const [z0,z1] of [[-16.475,-15.83],[-13.57,-8.025]])box(room,m.wood,-12.95,.125,(z0+z1)/2,.045,.25,z1-z0);
  box(room,m.wood,-8.07,.125,-12.25,.045,.25,8.45);
  box(room,m.wood,-10.5,.125,-8.06,4.9,.25,.045);

  // The woven floor mat stays flat; nothing blocks the approach from the south.
  box(room,p.cloth,-10.5,.012,-10.55,4.3,.024,3.6);
  for(const z of [-12.15,-11.99,-9.11,-8.95])box(room,p.gold,-10.5,.027,z,4.18,.006,.055);
  for(const x of [-12.48,-12.32,-8.68,-8.52])box(room,p.paperTeal,x,.028,-10.55,.045,.006,3.45);

  // A low cabinet holds the stacked everyday crockery, framed by a Talavera backsplash & clay cazuelas.
  box(room,domestic.talavera,-10.5,1.32,-8.06,3.85,.42,.022);
  box(room,p.terra,-10.5,1.09,-8.06,3.88,.035,.028);
  box(room,p.gold,-10.5,1.54,-8.06,3.88,.03,.028);
  solid(box(room,p.wood,-10.5,.43,-8.45,3.65,.86,.58),'family sideboard');
  box(room,p.woodLight,-10.5,.9,-8.45,3.8,.08,.67);
  for(const x of [-11.72,-10.5,-9.28]){
    box(room,p.woodLight,x,.45,-8.755,1.12,.68,.025);
    ball(room,p.gold,x+.42,.48,-8.79,.026);
  }
  for(let i=0;i<4;i++)cylinder(room,i%2?p.cream:p.teal,-11.75,.965+i*.025,-8.47,.19,.02);
  cylinder(room,p.terra,-9.15,1.08,-8.43,.13,.28);
  cylinder(room,p.terra,-9.15,1.25,-8.43,.075,.09);
  flower(room,p,-9.15,1.45,-8.42,.16,p.orange);
  candle(room,p,-10.5,.94,-8.42,.20);
  box(room,p.cream,-9.55,.958,-8.5,.45,.035,.32);
  box(room,p.paperTeal,-9.55,.988,-8.5,.43,.025,.28);
  // Hand-crafted Mexican cazuelas & woven serving plates displayed on the east dining wall above head clearance.
  for(const [cz,mat,r] of [[-12.2,p.terra,.26],[-11.1,domestic.talavera,.22],[-10.0,p.teal,.24]] as const){
    cylinder(room,mat,-8.05,2.22,cz,r,.04).rotation.z=Math.PI/2;
    cylinder(room,p.gold,-8.07,2.22,cz,r*.6,.02).rotation.z=Math.PI/2;
  }
  // Overhead Mexican papel picado banners tucked neatly between ceiling joists.
  for(let i=0;i<6;i++){
    box(room,[p.pink,p.orange,p.paperTeal,p.purple,p.ochre,p.rose][i],-12.1+i*.64,2.82,-10.6,.46,.28,.012);
  }

  // A pantry, pegged apron, and a child's paper drawing are small domestic traces.
  solid(box(room,p.woodLight,-12.64,.64,-13.1,.57,1.28,1.1),'family pantry');
  box(room,p.cream,-12.64,1.31,-13.1,.66,.065,1.2);
  for(const z of [-13.38,-12.85]){
    cylinder(room,p.terra,-12.64,1.46,z,.11,.24);
    cylinder(room,p.wood,-12.64,1.59,z,.12,.035);
  }
  box(room,p.wood,-12.925,1.9,-9.1,.06,.07,.8);
  for(const z of [-9.35,-8.85])ball(room,p.gold,-12.86,1.9,z,.035);
  box(room,p.paperTeal,-12.855,1.46,-9.1,.035,.68,.39);
  box(room,p.paperTeal,-12.855,1.88,-9.1,.035,.18,.2);
  box(room,p.cream,-8.075,1.68,-14.62,.025,.67,.55);
  box(room,p.rose,-8.05,1.59,-14.62,.008,.19,.27);
  const roof=box(room,p.ochre,-8.048,1.76,-14.62,.009,.2,.2);roof.rotation.x=Math.PI/4;
  ball(room,p.orange,-8.047,1.86,-14.79,.011,.065,.065);
  box(room,p.gold,-8.04,2.02,-14.62,.025,.055,.1);
  // Small framed family portraits above the cabinet use the same original geometry.
  for(const [i,x] of [-11.55,-9.4].entries()){
    const portrait=new T.Group();portrait.name='Family portrait above sideboard';portrait.position.set(x,2.4,-8.065);portrait.rotation.y=Math.PI;room.add(portrait);
    box(portrait,p.wood,0,0,0,.7,.86,.065);box(portrait,p.gold,0,0,-0.037,.61,.77,.018);
    box(portrait,p.teal,0,0,-0.049,.54,.7,.012);
    for(const side of [-1,1]){
      ball(portrait,p.terra,side*.13,.1,.06,.082,.1,.012);
      ball(portrait,side<0?p.cream:p.rose,side*.13,-.15,.06,.12,.17,.012);
      ball(portrait,p.dark,side*.13,.17,.074,.087,.043,.01);
    }
    ball(portrait,p.ochre,0,-.03,.08,.055,.067,.012);
    ball(portrait,i?p.paperTeal:p.orange,0,-.21,.08,.075,.11,.012);
  }
  // A tall leafy pot is tucked against the east wall, outside both entry approaches.
  const plant=new T.Group();plant.name='Family dining room potted plant';plant.position.set(-8.5,0,-15.65);room.add(plant);
  solid(cylinder(plant,p.terra,0,.23,0,.22,.46),'family corner plant pot');
  cylinder(plant,p.dark,0,.465,0,.18,.018);
  for(let i=0;i<6;i++){
    const a=i*2.4,stem=cylinder(plant,p.wood,Math.cos(a)*.07,.8,Math.sin(a)*.07,.012,.68);stem.rotation.z=Math.sin(a)*.25;
    const leaf=ball(plant,i%2?p.green:p.leaf,Math.cos(a)*.16,1.05+(i%3)*.13,Math.sin(a)*.16,.075,.28,.035);leaf.rotation.set(Math.cos(a)*.55,0,-Math.sin(a)*.55);
  }
  // Tea towels and hand-painted cups keep the pantry visibly in everyday use.
  box(room,p.cloth,-12.29,.97,-12.88,.025,.49,.3);
  for(const z of [-12.98,-12.83])box(room,p.gold,-12.272,.76,z,.012,.04,.025);
  for(const z of [-13.32,-12.88]){
    cylinder(room,p.cream,-12.48,1.41,z,.067,.14);cylinder(room,p.teal,-12.48,1.445,z,.069,.035);
    ball(room,p.cream,-12.4,1.41,z,.035,.045,.018);
  }

  // Four places face inward; the entire south edge remains open to the camera.
  solid(box(room,p.woodLight,-10.5,.78,-10.6,2.7,.12,1.5),'family dining table');
  for(const x of [-11.58,-9.42])for(const z of [-11.12,-10.08])box(room,p.wood,x,.36,z,.095,.72,.095);
  box(room,p.cream,-10.5,.848,-10.6,2.73,.016,1.53);
  box(room,p.cloth,-10.5,.86,-10.6,.45,.014,1.58);
  for(const z of [-11.38,-9.82])box(room,p.cloth,-10.5,.69,z,.45,.34,.018);
  for(const z of [-11.34,-9.86])box(room,p.gold,-10.5,.57,z,.45,.025,.02);

  const plate=(x:number,z:number,angle:number)=>{
    const setting=new T.Group();setting.position.set(x,.876,z);setting.rotation.y=angle;room.add(setting);
    cylinder(setting,p.cream,0,0,0,.22,.025);
    cylinder(setting,p.ochre,0,.015,0,.175,.009);
    ball(setting,p.bread,-.04,.043,.015,.09,.025,.07);
    for(let i=0;i<3;i++)ball(setting,p.leaf,.065+i*.012,.036,-.06+i*.04,.04,.018,.035);
    box(setting,p.iron,.265,.005,0,.016,.012,.26);
    box(setting,p.cream,-.27,.003,0,.09,.012,.23);
    box(setting,p.gold,-.27,.014,0,.013,.008,.21);
    cylinder(setting,p.cream,.2,.075,-.22,.052,.14);
    cylinder(setting,p.terra,.2,.148,-.22,.041,.007);
  };
  plate(-11.48,-10.62,Math.PI/2);plate(-9.52,-10.62,-Math.PI/2);
  plate(-11.15,-10.17,Math.PI);plate(-9.85,-10.17,Math.PI);
  cylinder(room,p.terra,-10.62,.89,-10.55,.25,.055);
  for(let i=0;i<7;i++){
    const angle=i*2.4;ball(room,i%2?p.orange:p.leaf,-10.62+Math.cos(angle)*.15,.93,-10.55+Math.sin(angle)*.13,.055,.028,.05);
  }
  box(room,p.wood,-10.25,.894,-10.98,.55,.04,.3);
  for(const x of [-10.42,-10.12]){
    ball(room,p.bread,x,.96,-10.98,.12,.055,.105);
    box(room,p.icing,x,1.009,-10.98,.15,.015,.02);box(room,p.icing,x,1.009,-10.98,.02,.015,.15);
  }
  candle(room,p,-10.4,.88,-10.26,.16);
  cylinder(room,p.terra,-10.8,.97,-11.02,.13,.16);
  cylinder(room,p.terra,-10.8,1.07,-11.02,.07,.09);
  ball(room,p.terra,-10.67,1,-11.02,.065,.08,.045);

  // Curtains on North and East dining windows + ornate 4-candle wrought-iron chandelier + warm corner floor lamp
  for(const wx of [-12.13,-8.87]){
    box(room,m.wood,wx,2.68,-8.08,1.32,.045,.055);
    for(const sx of [-.54,.54])box(room,p.cloth,wx+sx,1.88,-8.08,.18,1.52,.055);
  }
  for(const wz of [-14.68,-9.78]){
    box(room,m.wood,-8.08,2.68,wz,.055,.045,1.68);
    for(const sz of [-.72,.72])box(room,p.cloth,-8.08,1.88,wz+sz,.055,1.52,.20);
  }
  const cornerLamp=new T.Group();cornerLamp.name='Dining room warm floor lamp';cornerLamp.position.set(-8.38,0,-16.05);room.add(cornerLamp);
  cylinder(cornerLamp,p.iron,0,.035,0,.18,.06);cylinder(cornerLamp,p.iron,0,.88,0,.02,1.68);
  mesh(cornerLamp,new T.CylinderGeometry(.17,.30,.36,12),p.ochre,0,1.72,0);cylinder(cornerLamp,p.flame,0,1.62,0,.12,.06);

  // Ornate wrought-iron dining chandelier lights the room warmly alongside the single dining PointLight.
  cylinder(room,p.iron,-10.5,2.95,-10.6,.014,.30);
  cylinder(room,p.iron,-10.5,3.095,-10.6,.12,.04);
  mesh(room,new T.CylinderGeometry(.15,.34,.27,12),p.terra,-10.5,2.72,-10.6);
  cylinder(room,p.flame,-10.5,2.575,-10.6,.27,.025);
  cylinder(room,p.iron,-10.5,2.68,-10.6,.48,.03);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4,cx=-10.5+Math.cos(a)*.45,cz=-10.6+Math.sin(a)*.45;
    cylinder(room,p.window,cx,2.75,cz,.055,.12);ball(room,p.flame,cx,2.83,cz,.028,.045,.028);
  }
  const light=new T.PointLight('#ffd294',16,14,1.5);light.name='Family dining room light';light.castShadow=true;light.position.set(-10.5,2.5,-13.0);dynamic.add(light);

  const family=new T.Group();family.name='Family at dinner';dynamic.add(family);
  const shirts=['#ad6f64','#5f7d77','#aa9c85','#9c805e'].map(color=>new T.MeshStandardMaterial({color,roughness:1}));
  const seats=[
    {x:-11.15,z:-9.43,angle:Math.PI},
    {x:-9.85,z:-9.43,angle:Math.PI},
    {x:-12.22,z:-10.62,angle:Math.PI/2},
    {x:-8.78,z:-10.62,angle:-Math.PI/2},
  ];
  // Sit near the chair front: the pelvis meets its .52 m seat, thighs descend
  // beyond the edge, and both shoes rest on the .024 m woven floor mat.
  const seatedHip=.62,seatForward=.26,thighPitch=-Math.acos((seatedHip-(.024+.425))/.4);
  const diners=seats.map((seat,i)=>{
    chair(room,p,seat.x,seat.z,seat.angle);
    const actor=createEverydayResident(p,shirts[i],i,{skirt:false});labelHouseholdContacts(actor,p);
    actor.group.name=`Seated family member ${i+1}`;
    actor.group.position.set(seat.x+Math.sin(seat.angle)*seatForward,seatedHip-.86,seat.z+Math.cos(seat.angle)*seatForward);
    actor.group.rotation.y=seat.angle;family.add(actor.group);
    actor.legs.forEach(leg=>{leg.rotation.x=thighPitch;});actor.knees.forEach(knee=>{knee.rotation.x=-thighPitch;});
    const spoon=new T.Group();spoon.name=`Dining spoon held by family member ${i+1}`;actor.torso.add(spoon);
    box(spoon,p.iron,0,0,.038,.012,.009,.125);ball(spoon,p.iron,0,0,.121,.022,.008,.031);
    return {actor,spoon};
  });

  // One relative folds a paper decoration beside the pantry, clear of the pantry solid and doorway.
  const relative=createEverydayResident(p,shirts[2],4,{skirt:false});labelHouseholdContacts(relative,p);relative.group.name='Relative folding paper at pantry';
  relative.group.position.set(-11.80,-.035,-13.06);relative.group.rotation.y=-Math.PI/2;family.add(relative.group);
  const paper=new T.Group();paper.name='Folded paper held by relative';paper.position.set(0,1.46,.38);relative.torso.add(paper);
  box(paper,p.orange,0,0,0,.30,.012,.22);
  for(const x of [-.075,0,.075])box(paper,p.cream,x,.007,0,.007,.002,.205);
  const paperEdges=[-1,1].map((side,index)=>{const edge=new T.Object3D();edge.name=(index===0?'Left':'Right')+' held paper edge';edge.position.set(side*.13,0,0);paper.add(edge);return edge;});
  const handTarget=new T.Vector3(),bowlDirection=new T.Vector3(),spoonAxis=new T.Vector3(0,0,1);
  const poseHousehold=(time:number)=>{
    diners.forEach(({actor,spoon},i)=>{
      const t=time*.72+i*1.83,eating=(Math.sin(t)+1)*.5;
      actor.torso.rotation.y=Math.sin(t*.63)*.025;
      actor.head.rotation.y=(i%2?.08:-.08)+Math.sin(t*.6)*.12;actor.head.rotation.x=.035+eating*.055;
      handTarget.set(-.20,1.16,.43);reachHouseholdHand(actor,0,handTarget);
      spoon.position.set(.15,1.18+eating*.22,.40-eating*.15);
      reachHouseholdHand(actor,1,handTarget.copy(spoon.position));
      bowlDirection.set(.15-eating*.10,1.11+eating*.32,.58-eating*.45).sub(spoon.position).normalize();
      spoon.quaternion.setFromUnitVectors(spoonAxis,bowlDirection);
    });
    relative.head.rotation.x=.13+Math.sin(time*.6)*.025;relative.head.rotation.y=Math.sin(time*.32)*.10;
    relative.torso.rotation.y=Math.sin(time*.4)*.018;paper.rotation.z=Math.sin(time*.85)*.045;paper.rotation.x=-.055+Math.sin(time*.55)*.025;
    paper.updateMatrix();paperEdges.forEach((edge,index)=>{handTarget.copy(edge.position).applyMatrix4(paper.matrix);reachHouseholdHand(relative,index,handTarget);});
  };
  poseHousehold(0);

  room.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='family';});

  return {
    update(time:number,motion:boolean) {
      if(!motion||!Number.isFinite(time))return;
      poseHousehold(Math.max(0,time%36000));
    },
  };
}
