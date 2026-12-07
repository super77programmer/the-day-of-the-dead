import * as T from 'three';
import {visitCast} from '../visit-cast.mjs';
import {createEverydayResident} from './everyday-resident';
import {box,ball} from './objects';
import type {Palette} from './materials';

/** The visitor remains the camera; the six classmates live at authored posts. */
export function buildVisitCast(parent:T.Object3D,p:Palette,realm:'living'|'dead'){
 const items=visitCast.filter(entry=>(entry.chapter==='underworld')===(realm==='dead'));
 return items.map(entry=>{
  // Put the existing reporter at the tour's actual language stop, not behind the courtyard furniture.
  const person=entry.id==='sara'?{...entry,chapter:'cemetery',floor:[53.45,0,-21.68],yaw:-1.40}:entry;
  const color=p[person.palette as keyof Palette];
  const rig=createEverydayResident(p,color instanceof T.Material?color:p.ochre,person.variant,{skirt:person.id==='maya'||person.id==='sara'});
  const actor=rig.group;
  actor.name=person.name;actor.position.fromArray(person.floor);actor.rotation.y=person.yaw;
  parent.add(actor);
  // Small, grounded props attached to the existing body; no free-floating full-screen exhibit.
  if(person.prop==='brochure'||person.prop==='notes'||person.prop==='frame'){
   const prop=new T.Group();rig.elbows[1].add(prop);
   rig.arms[1].rotation.x=-.75;rig.elbows[1].rotation.x=-.66;
   prop.position.set(.02,-.21,.07);prop.rotation.set(.65,0,.15);
   box(prop,person.prop==='frame'?p.wood:p.cream,0,0,0,.23,.165,.02);
   if(person.prop!=='frame')for(const dx of [-.05,.055])for(let line=0;line<3;line++)box(prop,p.terra,dx,.039-line*.033,.012,.075,.007,.004);
  }else if(person.prop==='controller'){
   rig.arms[0].rotation.x=-.42;rig.elbows[0].rotation.x=-.42;
   box(rig.elbows[0],p.dark,0,-.23,.067,.164,.07,.035);
   ball(rig.elbows[0],p.paperTeal,.042,-.225,.09,.01,.01,.006);
  }else if(person.prop==='microphone'){
   rig.arms[1].rotation.x=-.65;rig.elbows[1].rotation.x=-.5;
   box(rig.elbows[1],p.dark,0,-.19,.05,.038,.095,.038);
   ball(rig.elbows[1],p.cream,0,-.15,.052,.034,.033,.033);
  }else{
   box(rig.elbows[1],p.iron,0,-.275,.07,.092,.138,.092);
   box(rig.elbows[1],p.window,0,-.275,.121,.057,.089,.013);
  }
  return {id:'visit-cast:'+person.id,label:person.name,chapter:person.chapter,position:actor.position.clone().add(new T.Vector3(0,1.91,0))};
 });
}
