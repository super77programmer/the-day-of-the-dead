import * as T from 'three';
import {createEverydayResident} from './everyday-resident';
import {ball,box,cylinder} from './objects';
import {stops,journeyPose,boundWalk,blockedAt} from './journey.mjs';
import type {Palette} from './materials';
import type {Collider} from './neighborhood';

/** One original resident guide, anchored beside the walking route at each stop. */
export function createTourGuide(scene:T.Scene,p:Palette,colliders:Collider[]){
 const rig=createEverydayResident(p,p.cream,104);rig.group.name='Your neighborhood guide';rig.group.visible=false;scene.add(rig.group);
 box(rig.torso,p.cloth,-.13,1.12,.155,.085,.34,.025);box(rig.torso,p.gold,-.13,.96,.172,.085,.035,.018);
 const lantern=new T.Group();rig.torso.add(lantern);lantern.position.set(.31,.82,.30);
 cylinder(lantern,p.iron,0,.11,0,.009,.36);box(lantern,p.iron,0,-.09,0,.15,.19,.14);box(lantern,p.flame,0,-.09,0,.11,.13,.10);ball(lantern,p.gold,0,.20,0,.027);
 rig.arms[0].rotation.x=-.35;rig.arms[1].rotation.x=-.42;rig.elbows.forEach(e=>e.rotation.x=-.5);
 const body:Collider={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity,minY:0,maxY:0,name:'neighborhood guide'};colliders.push(body);
 const rail=Array.from({length:1571},(_,i)=>journeyPose(.215+i/1570*.785).position),position=new T.Vector3(),station=new T.Vector3();
 let enabled=false,active='',speaking=false,placed=false;
 function hide(){rig.group.visible=false;body.minX=body.minZ=Infinity;body.maxX=body.maxZ=-Infinity;}
 function place(id:string){
  hide();placed=false;const stop=stops.find(s=>s.id===id);if(!stop||id==='threshold')return;
  const pose=journeyPose(stop.progress),origin=pose.position;station.fromArray(origin);
  const heading=Math.atan2(pose.target[0]-origin[0],pose.target[2]-origin[2]);
  const other=colliders.filter(c=>c!==body);
  candidates:for(const distance of [2.5,3.2,4.0])for(const offset of [.65,-.65,1.12,-1.12,1.6,-1.6,2.2,-2.2]){
   const a=heading+offset,x=origin[0]+Math.sin(a)*distance,z=origin[2]+Math.cos(a)*distance;
   const bounded=boundWalk([x,origin[1],z],origin);
   if(Math.abs(bounded[0]-x)>.01||Math.abs(bounded[2]-z)>.01||Math.abs(bounded[1]-origin[1])>.04||blockedAt(x,z,other,.40,origin[1]))continue;
   if(rail.some(q=>Math.abs(q[1]-origin[1])<.5&&Math.hypot(q[0]-x,q[2]-z)<.80))continue;
   let visible=true;for(let t=.12;t<.95;t+=.12)if(blockedAt(T.MathUtils.lerp(origin[0],x,t),T.MathUtils.lerp(origin[2],z,t),other,.02,origin[1])){visible=false;break;}
   if(!visible)continue;position.set(x,origin[1]-1.75+.015,z);placed=true;break candidates;
  }
  if(placed){rig.group.position.copy(position);rig.group.rotation.y=Math.atan2(origin[0]-position.x,origin[2]-position.z);}
 }
 return {get visible(){return rig.group.visible;},setEnabled(value:boolean){enabled=value;active='';if(!value)hide();},setSpeaking(value:boolean){speaking=value;},
  update(time:number,motion:boolean,id:string,camera:T.Vector3){
   // The welcoming resident stays at the entrance. Narration accompanies the
   // visitor; the person never teleports into dining rooms or onto stairs.
   if(!enabled){hide();return;}if(active!=='street'){active='street';place('street');}
   const visible=placed;rig.group.visible=visible;
   if(visible){body.minX=position.x-.25;body.maxX=position.x+.25;body.minZ=position.z-.25;body.maxZ=position.z+.25;body.minY=position.y;body.maxY=position.y+1.81;}
   else {body.minX=body.minZ=Infinity;body.maxX=body.maxZ=-Infinity;}
   if(!motion||!visible||camera.distanceToSquared(position)>400)return;rig.head.rotation.y=Math.sin(time*.7)*.08;rig.head.rotation.x=speaking?Math.sin(time*1.9)*.025:0;
   rig.arms[0].rotation.x=speaking?-.55+Math.sin(time*1.4)*.10:-.35;rig.elbows[0].rotation.x=speaking?-.8:-.5;
  }
 };
}
