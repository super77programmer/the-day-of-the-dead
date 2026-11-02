import * as T from 'three';
import type {Palette} from './materials';
import {labelTexture} from './materials';
import {ball,box,bouquet,candle,cylinder,line,mesh,person} from './objects';

export function buildCelebration(staticRoot:T.Group,dynamic:T.Group,p:Palette){
  const solid=(object:T.Object3D,name:string)=>{object.userData.solid=name;return object;};
  box(staticRoot,p.floor,-15,.015,-28,13.6,.03,8.5);
  solid(box(staticRoot,p.rose,-21.7,1.9,-28,.25,3.8,9.2),'courtyard west wall');
  solid(box(staticRoot,p.ochre,-15,1.9,-23.7,13.6,3.8,.25),'courtyard north wall');
  solid(box(staticRoot,p.teal,-16,1.6,-32.4,11.5,3.2,.25),'courtyard south wall');
  for(const x of [-20.8,-17.8,-14.8,-11.8]){
    box(staticRoot,p.wood,x,2.2,-23.88,1.45,1.65,.07);box(staticRoot,p.window,x,2.2,-23.94,1.24,1.43,.04);
    box(staticRoot,p.woodLight,x,2.2,-23.99,.055,1.45,.05);box(staticRoot,p.woodLight,x,2.2,-23.99,1.26,.055,.05);
  }
  for(const x of [-20.8,-12])for(const z of [-31.5,-24.7])bouquet(staticRoot,p,x,.05,z,.5);
  const buffet=solid(box(staticRoot,p.wood,-20.8,.76,-27.1,.8,.12,3.6),'courtyard buffet');
  box(staticRoot,p.cloth,-20.8,.84,-27.1,.86,.04,3.7);
  for(const z of [-28.5,-27.1,-25.7]){cylinder(staticRoot,p.cream,-20.8,.88,z,.24,.025);ball(staticRoot,p.bread,-20.8,.98,z,.19,.09,.17);}
  for(const z of [-28.6,-25.6])candle(staticRoot,p,-20.5,.86,z,.3);
  for(const x of [-20,-16,-12]){
    line(staticRoot,p.iron,[new T.Vector3(x,3.8,-32),new T.Vector3(x,3.35,-28),new T.Vector3(x,3.8,-24)],.014);
    for(let i=0;i<10;i++)ball(staticRoot,p.flame,x,3.35+Math.abs(i-4.5)*.09,-31.7+i*.8,.04,.065,.04);
  }
  const speaker=new T.Group();speaker.name='Courtyard party speaker';speaker.position.set(-20.2,0,-30.4);speaker.rotation.y=Math.PI/2;staticRoot.add(speaker);
  solid(box(speaker,p.iron,0,.66,0,.6,1.3,.44),'party speaker');
  for(const y of [.37,.92]){
    const driver=cylinder(speaker,p.dark,0,y,.236,.21,.025);driver.rotation.x=Math.PI/2;
    mesh(speaker,new T.TorusGeometry(.2,.018,5,20),p.orange,0,y,.26);
    ball(speaker,p.iron,0,y,.27,.11,.11,.025);
  }
  box(speaker,p.orange,0,.65,.275,.14,.11,.025);
  const logo=labelTexture('JBL',{background:'#d56725',color:'#fff1d7',width:256,height:128,size:70});
  box(speaker,new T.MeshBasicMaterial({map:logo}),0,.65,.29,.13,.09,.01);
  box(speaker,p.iron,0,1.36,0,.3,.045,.09);
  for(const x of [-.24,.24])ball(speaker,p.dark,x,.045,.03,.05,.045,.05);
  const dancers=[
    {x:-17.1,z:-26.8,color:p.pink,angle:1.9},
    {x:-18.3,z:-29.4,color:p.paperTeal,angle:.8},
  ].map((data,i)=>{
    const actor=person(p,data.color,i===1,i+2);actor.group.position.set(data.x,0,data.z);actor.group.rotation.y=data.angle;dynamic.add(actor.group);
    actor.group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    return {actor,data};
  });
  return {update(time:number,motion:boolean){if(!motion)return;dancers.forEach(({actor,data},i)=>{
    const t=time*2.2+i*2;actor.group.position.x=data.x+Math.sin(t*.4)*.22;actor.group.position.z=data.z+Math.cos(t*.4)*.16;
    actor.group.position.y=Math.abs(Math.sin(t))*.03;actor.torso.rotation.z=Math.sin(t)*.07;actor.head.rotation.y=Math.sin(t*.4)*.17;
    actor.arms[0].rotation.z=-.7+Math.sin(t*.6)*.25;actor.arms[1].rotation.z=.7-Math.sin(t*.6)*.25;
    actor.elbows[0].rotation.x=-.9+Math.sin(t)*.2;actor.elbows[1].rotation.x=-.9-Math.sin(t)*.2;
    actor.legs[0].rotation.x=Math.sin(t)*.2;actor.legs[1].rotation.x=-Math.sin(t)*.2;actor.skirt.rotation.z=Math.sin(t+.5)*.08;
  });}};
}
