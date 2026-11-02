import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,candle,chair,cylinder,flower,mesh,person} from './objects';

/** A connected dining room; its south doorway leads back into the ofrenda home. */
export function buildFamilyHome(staticRoot:T.Group,dynamic:T.Group,p:Palette) {
  const room=new T.Group();room.name='Family dining room';staticRoot.add(room);
  const solid=(object:T.Object3D,name:string)=>{object.userData.solid=name;return object;};
  const wall=(x:number,z:number,w:number,d:number)=>solid(box(room,p.cream,x,2,z,w,4,d),'family room wall');

  // Keep the doorway x [-11.7,-9.0] open all the way up to its lintel.
  box(room,p.terra,-10.5,-.05,-12.225,5.4,.1,8.85);
  solid(box(room,p.cream,-13.08,1.5,-16.225,.24,3,.85),'family room west wall');
  solid(box(room,p.cream,-13.08,1.5,-10.7,.24,3,5.8),'family room west wall');
  box(room,p.woodLight,-13.08,2.91,-14.7,.3,.18,2.2);wall(-7.92,-12.225,.24,8.85);
  wall(-10.5,-7.92,5.4,.24);
  wall(-12.45,-16.53,1.5,.24);wall(-8.4,-16.53,1.2,.24);
  box(room,p.wood,-10.35,3.48,-16.53,2.7,1.04,.24);
  for(const x of [-11.745,-8.955])box(room,p.woodLight,x,1.47,-16.5,.09,2.94,.3);
  // Skirting and exposed roof beams give depth without closing the overview.
  for(const x of [-12.93,-8.07]){
    box(room,p.ochre,x,.2,-12.25,.055,.4,8.45);
    box(room,p.wood,x,3.8,-12.25,.13,.2,8.45);
  }
  box(room,p.ochre,-10.5,.2,-8.06,4.9,.4,.055);
  for(const z of [-8.2,-12,-16.25])box(room,p.wood,-10.5,3.82,z,5,.2,.12);

  const window=(x:number,z:number,rotation:number,w=1.65)=>{
    const g=new T.Group();g.position.set(x,2.35,z);g.rotation.y=rotation;room.add(g);
    box(g,p.wood,0,0,0,w+.16,1.65,.075);
    box(g,p.window,0,0,.05,w,1.49,.035);
    for(const dx of [-w/2,0,w/2])box(g,p.woodLight,dx,0,.09,.055,1.56,.065);
    box(g,p.woodLight,0,0,.09,w,.055,.065);
    box(g,p.cream,0,-.85,.13,w+.28,.09,.31);
    for(const side of [-1,1]){
      box(g,p.cloth,side*(w/2+.12),.03,.15,.22,1.8,.07);
      box(g,p.gold,side*(w/2+.12),-.2,.2,.23,.045,.035);
    }
  };
  window(-10.5,-8.07,Math.PI,1.9);
  window(-12.93,-11.1,Math.PI/2);
  window(-8.07,-12,-Math.PI/2);

  // The woven floor mat stays flat; nothing blocks the approach from the south.
  box(room,p.cloth,-10.5,.012,-10.55,4.3,.024,3.6);
  for(const z of [-12.15,-11.99,-9.11,-8.95])box(room,p.gold,-10.5,.027,z,4.18,.006,.055);
  for(const x of [-12.48,-12.32,-8.68,-8.52])box(room,p.paperTeal,x,.028,-10.55,.045,.006,3.45);

  // A low cabinet holds the radio and stacked everyday crockery.
  solid(box(room,p.wood,-10.5,.43,-8.45,3.65,.86,.58),'family sideboard');
  box(room,p.woodLight,-10.5,.9,-8.45,3.8,.08,.67);
  for(const x of [-11.72,-10.5,-9.28]){
    box(room,p.woodLight,x,.45,-8.755,1.12,.68,.025);
    ball(room,p.gold,x+.42,.48,-8.79,.026);
  }
  for(let i=0;i<4;i++)cylinder(room,p.cream,-11.75,.965+i*.025,-8.47,.19,.02);
  cylinder(room,p.terra,-9.15,1.08,-8.43,.13,.28);
  cylinder(room,p.terra,-9.15,1.25,-8.43,.075,.09);
  flower(room,p,-9.15,1.45,-8.42,.16,p.orange);
  box(room,p.cream,-9.55,.958,-8.5,.45,.035,.32);
  box(room,p.paperTeal,-9.55,.988,-8.5,.43,.025,.28);

  const radio=new T.Group();radio.name='Compact JBL boombox';radio.position.set(-10.5,1.17,-8.45);radio.rotation.y=Math.PI;room.add(radio);
  box(radio,p.iron,0,0,0,1.03,.41,.3);
  for(const x of [-.34,.34]){
    const speaker=cylinder(radio,p.dark,x,0,.159,.15,.025);speaker.rotation.x=Math.PI/2;
    const cone=cylinder(radio,p.iron,x,0,.176,.105,.012);cone.rotation.x=Math.PI/2;
    ball(radio,p.dark,x,0,.187,.047,.047,.009);
    box(radio,p.orange,x*1.43,0,0,.035,.4,.32);
  }
  box(radio,p.iron,0,.29,0,.55,.045,.07);
  for(const x of [-.26,.26])box(radio,p.iron,x,.22,0,.045,.16,.07);
  box(radio,p.orange,0,-.025,.17,.175,.135,.018);
  // Tiny geometric JBL lettering avoids adding a canvas texture to the scene.
  const stroke=(x:number,y:number,w:number,h:number)=>box(radio,p.white,x,y,.183,w,h,.008);
  stroke(-.047,-.02,.011,.062);stroke(-.06,-.049,.035,.012);
  stroke(-.015,-.02,.011,.071);stroke(.002,.011,.035,.011);stroke(.002,-.02,.035,.01);stroke(.002,-.05,.035,.011);
  stroke(.019,-.035,.01,.027);stroke(.019,-.005,.01,.025);
  stroke(.044,-.02,.011,.071);stroke(.058,-.05,.035,.011);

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

  // A single warm fixture lights the room; add it to dynamic so static batching keeps it.
  cylinder(room,p.iron,-10.5,3.3,-10.6,.015,.95);
  mesh(room,new T.CylinderGeometry(.15,.34,.27,12),p.terra,-10.5,2.72,-10.6);
  cylinder(room,p.flame,-10.5,2.575,-10.6,.27,.025);
  const light=new T.PointLight('#ffc684',19,8,2);light.name='Family dining room light';light.position.set(-10.5,2.5,-10.6);dynamic.add(light);

  const family=new T.Group();family.name='Family at dinner';dynamic.add(family);
  const seats=[
    {x:-11.15,z:-9.43,angle:Math.PI,color:p.rose,hat:false,scale:1},
    {x:-9.85,z:-9.43,angle:Math.PI,color:p.teal,hat:true,scale:1},
    {x:-12.22,z:-10.62,angle:Math.PI/2,color:p.purple,hat:false,scale:.95},
    {x:-8.78,z:-10.62,angle:-Math.PI/2,color:p.ochre,hat:true,scale:.85},
  ];
  const diners=seats.map((seat,i)=>{
    chair(room,p,seat.x,seat.z,seat.angle);
    const actor=person(p,seat.color,seat.hat,i);
    actor.group.name=`Seated family member ${i+1}`;
    actor.group.position.set(seat.x,.54-.84*seat.scale,seat.z);
    actor.group.scale.setScalar(seat.scale);actor.group.rotation.y=seat.angle;family.add(actor.group);
    actor.legs.forEach(leg=>{leg.rotation.x=-Math.PI/2;});
    actor.knees.forEach(knee=>{knee.rotation.x=Math.PI/2;});
    actor.skirt.rotation.x=-Math.PI/2;actor.skirt.scale.set(1,.61,.7);
    actor.arms.forEach((arm,index)=>{arm.rotation.set(-.65,0,index===0?-.16:.16);});
    actor.elbows.forEach(elbow=>{elbow.rotation.x=-1.05;});
    actor.head.rotation.y=i%2?.12:-.12;
    // One small utensil follows the hand, making the eating gesture legible.
    const spoon=box(actor.elbows[1],p.iron,0,-.3,.06,.014,.15,.014);spoon.rotation.x=-.45;
    ball(actor.elbows[1],p.iron,0,-.37,.092,.025,.035,.008);
    return actor;
  });

  return {
    update(time:number,motion:boolean) {
      if(!motion)return;
      diners.forEach((actor,i)=>{
        const t=time*.72+i*1.83,eating=(Math.sin(t)+1)*.5;
        actor.torso.rotation.y=Math.sin(t*.63)*.035;
        actor.torso.rotation.z=Math.sin(t*.8)*.016;
        actor.head.rotation.y=(i%2?.12:-.12)+Math.sin(t*.6)*.16;
        actor.head.rotation.x=.035+eating*.055;
        actor.arms[1].rotation.x=-.65-eating*.26;
        actor.elbows[1].rotation.x=-1.05-eating*.4;
        actor.arms[0].rotation.x=-.65+Math.sin(t*.8)*.07;
        actor.elbows[0].rotation.x=-1.05+Math.sin(t*.7)*.12;
      });
    },
  };
}
