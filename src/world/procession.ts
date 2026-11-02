import * as T from 'three';
import {ball,box,cylinder,person} from './objects';
import type {Palette} from './materials';
import {processionPose} from './celebration-motion.mjs';

export function buildWelcomeProcession(parent:T.Group,p:Palette){
  const group=new T.Group();group.name='Neighbors welcoming the procession';parent.add(group);
  const people=Array.from({length:4},(_,i)=>{
    const actor=person(p,[p.rose,p.teal,p.ochre,p.purple][i],i%2===0,i);group.add(actor.group);
    if(i%2===0){cylinder(actor.arms[0],p.wood,0,-.15,0,.016,.9);box(actor.arms[0],i===0?p.paperTeal:p.pink,.18,.2,0,.38,.3,.025);}
    else{const lantern=new T.Group();actor.elbows[0].add(lantern);lantern.position.set(0,-.3,0);box(lantern,p.gold,0,-.18,0,.15,.22,.15);ball(lantern,p.flame,0,-.16,.08,.035,.065,.035);}
    actor.group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});return actor;
  });
  const poseAt=(time:number)=>{
    people.forEach((a,i)=>{const pose=processionPose(time,i);a.group.position.set(pose.x,pose.y,pose.z);a.group.rotation.y=pose.yaw;
      const step=Math.sin(time*3+i);a.legs[0].rotation.x=step*.27;a.legs[1].rotation.x=-step*.27;a.knees[0].rotation.x=Math.max(0,-step)*.23;a.knees[1].rotation.x=Math.max(0,step)*.23;a.torso.rotation.z=step*.025;a.head.rotation.y=Math.sin(time*.6+i)*.1;a.arms[1].rotation.x=-step*.2;
    });
  };poseAt(0);
  return {update(time:number,motion:boolean,camera:T.Vector3){
    group.visible=Math.hypot(camera.x,camera.z+6)<18;if(group.visible&&motion)poseAt(time);
  }};
}
