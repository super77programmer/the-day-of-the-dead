import * as T from 'three';
import type {Palette} from './materials';
import {ball,batchRigid,box,flower,mesh} from './objects';
import {addSkull,pelvisGeo,torsoGeo,sleeveGeo,boneForearmGeo,boneHandGeo,trouserThighGeo,trouserShinGeo,shoeGeo,skirtGeo,skirtBandGeo,shawlGeo,sombreroGeo,hatBandGeo} from './anatomy';
const limb=new T.CylinderGeometry(1,1,1,8);
/** Original clothed Calavera resident: tailored clothes over a skeleton, with bone forearms, finger bones and festival dress. */
export function createSpiritNeighbor(p:Palette,color:T.Material,variant=0){
 const group=new T.Group(),head=new T.Group(),torso=new T.Group();group.add(torso,head);head.position.y=1.59;
 const v=Math.abs(variant),dress=v%3===1,accent=v%2?p.pink:p.paperTeal;
 // A sculpted, painted skull, a little larger than life in the folk-art manner.
 const skull=new T.Group();skull.scale.setScalar(1.42);head.add(skull);const face=addSkull(skull,p.cream);
 if(v%3===0){mesh(face,sombreroGeo,p.dark,0,.105,-.01);mesh(face,hatBandGeo,accent,0,.105,-.01);}
 else for(let i=0;i<7;i++)flower(face,p,(i-3)*.04,.150-Math.abs(i-3)*.016,.06-Math.abs(i-3)*.012,.046,i%2?p.pink:p.orange);
 mesh(torso,torsoGeo(1.27,dress),color,0,0,0);
 // Neck vertebrae show between collar and skull.
 for(let k=0;k<3;k++)mesh(torso,limb,p.cream,0,1.375+k*.036,0,.034,.026,.03);
 mesh(torso,limb,p.gold,0,.885,0,.150,.05,.098);
 if(dress){
  mesh(torso,skirtGeo(.66,.34,.15,9),color,0,.87,0);mesh(torso,skirtBandGeo(.66,.34,.90,.985,.15,9),p.gold,0,.87,0);mesh(torso,skirtBandGeo(.66,.34,.74,.80,.15,9),accent,0,.87,0);
  mesh(torso,shawlGeo(1.27),accent,0,0,0);for(let i=0;i<3;i++)flower(torso,p,(i-1)*.06,1.24,.125,.032,i%2?p.orange:p.pink);
 }else{
  // Waistcoat front, shirt, buttons and a ribbon tie.
  mesh(torso,pelvisGeo,p.dark,0,.875,0);box(torso,p.cream,0,1.14,.097,.06,.30,.012);for(let i=0;i<4;i++)ball(torso,p.gold,0,1.02+i*.07,.105,.010);
  for(const side of [-1,1]){const lapel=box(torso,p.dark,side*.05,1.22,.1,.03,.17,.012);lapel.rotation.z=-side*.22;}
  ball(torso,accent,-.03,1.335,.07,.03,.018,.01);ball(torso,accent,.03,1.335,.07,.03,.018,.01);
 }
 const legs:T.Group[]=[],knees:T.Group[]=[],feet:T.Group[]=[];
 for(const x of [-.095,.095]){const hip=new T.Group(),knee=new T.Group();hip.position.set(x,.86,0);group.add(hip);knee.position.y=-.42;hip.add(knee);
  if(dress){mesh(hip,limb,p.cream,0,-.21,0,.022,.42,.022);ball(hip,p.cream,0,-.42,0,.03);mesh(knee,limb,p.cream,-.012,-.2,0,.016,.4,.016);mesh(knee,limb,p.cream,.014,-.2,0,.012,.4,.012);}
  else{mesh(hip,trouserThighGeo,p.dark,0,0,0,1,1.03,1);mesh(knee,trouserShinGeo,p.dark,0,0,0,1,1.06,1);}
  const foot=new T.Group();foot.position.y=-.4;knee.add(foot);mesh(foot,shoeGeo,p.wood,0,-.025,0,1.05,1.05,1.05);batchRigid(knee,new Set([foot]));feet.push(foot);batchRigid(hip,new Set([knee]));legs.push(hip);knees.push(knee);}
 const arms:T.Group[]=[],elbows:T.Group[]=[];
 for(const side of [-1,1]){const arm=new T.Group(),elbow=new T.Group();arm.position.set(side*.225,1.27,0);elbow.position.y=-.27;torso.add(arm);arm.add(elbow);mesh(arm,sleeveGeo,color,0,0,0);mesh(arm,limb,dress?accent:p.cream,0,-.262,0,.056,.022,.056);mesh(elbow,boneForearmGeo,p.cream,0,0,0);mesh(elbow,side<0?boneHandGeo.left:boneHandGeo.right,p.cream,0,-.236,0,1.25,1.25,1.25);arm.rotation.z=side*.08;elbow.rotation.x=-.25;batchRigid(elbow);batchRigid(arm,new Set([elbow]));arms.push(arm);elbows.push(elbow);}
 batchRigid(head);batchRigid(torso,new Set([...arms]));batchRigid(group,new Set([head,torso,...legs]));
 group.traverse(o=>{o.userData.npcPart=true;});
 group.userData.npcFootprint={radius:.4,height:2.1};
 return {group,head,torso,arms,elbows,legs,knees,feet};
}
