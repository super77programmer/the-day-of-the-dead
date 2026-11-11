import {createResidentAttention} from './npc-behavior.mjs';
import * as T from 'three';
import type {Palette} from './materials';
import type {EverydayResident} from './living-homes';
import {box,mesh} from './objects';
import {HOST_LOCATIONS} from './host-locations.mjs';

/** Original educational hosts, never presented as real family testimony. */
export function buildRemembranceHosts(parent:T.Group,p:Palette,makeResident:(color:T.Material,variant:number)=>EverydayResident){
 const colors=[p.cream,p.teal,p.rose,p.ochre,p.paperTeal,p.cream];
 const mouthGeo=new T.SphereGeometry(1,8,5);
 const hosts=HOST_LOCATIONS.map((location,i)=>{
  const rig=makeResident(colors[i],41+i),[x,y,z]=location.position;rig.group.position.set(x,y,z);rig.group.rotation.y=location.angle;rig.group.name=`Educational host: ${location.id}`;parent.add(rig.group);
  const mouth=mesh(rig.head,mouthGeo,p.dark,0,-.084,.133,.025,.006,.007);
  // A woven shoulder strip and shirt placket distinguish the host from workers.
  box(rig.torso,p.cloth,-.12,1.15,.151,.07,.3,.015);
  for(const yy of [1.04,1.13,1.22])box(rig.torso,p.gold,.025,yy,.15,.012,.012,.01);
  rig.arms[0].rotation.x=-.2;rig.elbows[0].rotation.x=-.45;
  return {location,rig,mouth,attention:createResidentAttention([x,y,z],location.angle,i),point:new T.Vector3(x,y+1.88,z)};
 });
 const colliders=hosts.map(({location:{id,position:[x,y,z]}})=>({minX:x-.24,maxX:x+.24,minZ:z-.24,maxZ:z+.24,minY:y,maxY:y+1.9,name:`${id} story host`}));
 let speaking='',lastTime=0;
 return {colliders,anchors:hosts.map(h=>({id:h.location.id,position:h.point})),
  setSpeech(id:string,active:boolean){speaking=active?id:'';if(!active)hosts.forEach(({mouth,rig})=>{mouth.scale.y=.006;rig.arms[0].rotation.x=-.2;rig.elbows[0].rotation.x=-.45;});},
  update(time:number,motion:boolean,camera:T.Vector3,cull?:{frustum:T.Frustum}){
   const dt=Number.isFinite(time)?Math.max(0,time-lastTime):0;if(Number.isFinite(time))lastTime=time;
   for(const {location,rig,mouth,attention} of hosts){
    rig.group.visible=!cull||camera.distanceToSquared(rig.group.position)<=46*46;
    if(!motion||!rig.group.visible||camera.distanceToSquared(rig.group.position)>72*72)continue;
    const active=speaking===location.id,t=time+location.position[2];
    const look=attention.update(dt,camera);rig.head.rotation.y=look.headYaw;rig.head.rotation.x=look.headPitch;
    rig.torso.rotation.z=Math.sin(t*.6)*.008;
    mouth.scale.y=active?.006+Math.abs(Math.sin(t*9)*Math.sin(t*5.6))*.024:.006;
    rig.arms[0].rotation.x=active?-.5+Math.sin(t*1.6)*.15:-.2;
    rig.elbows[0].rotation.x=active?-.85+Math.sin(t*1.3)*.16:-.45;
   }
  },
 };
}
