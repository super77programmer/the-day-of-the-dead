import * as T from 'three';
import type {Palette} from './materials';
import {ball,batchRigid,box,calavera,cylinder,mesh} from './objects';
const limb=new T.CylinderGeometry(1,1,1,8);
/** Original clothed Calavera resident with a separate head, shoulders and elbows. */
export function createSpiritNeighbor(p:Palette,color:T.Material,variant=0){
 const group=new T.Group(),head=new T.Group(),torso=new T.Group();group.add(torso,head);head.position.y=1.59;
 const skull=calavera(p,variant%2===0);skull.scale.setScalar(.31);head.add(skull);
 mesh(torso,limb,color,0,1.08,0,.195,.52,.15);ball(torso,color,0,1.29,0,.22,.085,.15);cylinder(torso,p.cream,0,1.43,0,.05,.15);
 box(torso,p.gold,0,.85,0,.38,.055,.27);box(torso,p.cream,0,1.12,.151,.07,.29,.014);
 for(const x of [-.095,.095]){mesh(group,limb,p.dark,x,.47,0,.075,.75,.075);ball(group,p.wood,x,.08,.06,.08,.07,.14);}
 const arms:T.Group[]=[],elbows:T.Group[]=[];
 for(const side of [-1,1]){const arm=new T.Group(),elbow=new T.Group();arm.position.set(side*.225,1.27,0);elbow.position.y=-.27;torso.add(arm);arm.add(elbow);mesh(arm,limb,color,0,-.135,0,.06,.27,.06);ball(elbow,p.cream,0,0,0,.048,.048,.048);mesh(elbow,limb,p.cream,0,-.12,0,.035,.24,.035);ball(elbow,p.cream,0,-.26,0,.045,.06,.025);arm.rotation.z=side*.08;elbow.rotation.x=-.25;batchRigid(elbow);batchRigid(arm,new Set([elbow]));arms.push(arm);elbows.push(elbow);}
 batchRigid(head);batchRigid(torso,new Set([...arms]));batchRigid(group,new Set([head,torso]));
 group.traverse(o=>{o.userData.npcPart=true;});
 group.userData.npcFootprint={radius:.4,height:2.1};
 return {group,head,torso,arms,elbows};
}
