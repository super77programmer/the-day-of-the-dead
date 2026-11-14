import * as T from 'three';
import type {Palette} from './materials';
import {createEverydayResident} from './everyday-resident';
import {box,cylinder} from './objects';
import {createResidentAttention} from './npc-behavior.mjs';

type Role='conversation'|'reading'|'cards'|'makeup';
export type HouseholdGuest={name:string;x:number;z:number;floor:number;yaw:number;role:Role;variant:number;seat?:number};
/** Anchored household activity; shared materials and rigid-bone batching retain the real resident rigs. */
export function createHouseholdLife(living:T.Group,p:Palette,guests:HouseholdGuest[]){
 const actors=guests.map((g,i)=>{
  const rig=createEverydayResident(p,[p.teal,p.rose,p.ochre,p.paperTeal][i%4],g.variant,{skirt:false});
  rig.group.name=g.name;rig.group.userData.householdRole=g.role;rig.group.userData.householdSeated=g.seat!==undefined;rig.group.userData.floorHeight=g.floor;
  rig.group.position.set(g.x,g.floor+(g.seat===undefined?-.031:g.seat-.84),g.z);rig.group.rotation.y=g.yaw;living.add(rig.group);
  if(g.seat!==undefined){const kneeAngle=Math.acos(T.MathUtils.clamp((g.seat-.409)/.4,-1,1));rig.legs.forEach(l=>{l.rotation.x=-kneeAngle;});rig.knees.forEach(k=>{k.rotation.x=kneeAngle;});}
  rig.knees.forEach((k,index)=>{const shoe=k.children.find(o=>o instanceof T.Mesh&&o.material===p.wood);if(shoe)shoe.name=(index?'Right':'Left')+' shoe';});
  const attention=createResidentAttention([g.x,g.floor,g.z],g.yaw,g.variant);
  if(g.role==='cards'||g.role==='reading'){
   const prop=new T.Group();prop.name=g.role==='cards'?'Hand of illustrated playing cards':'Open household book';prop.position.set(.04,-.258,.035);rig.elbows[0].add(prop);
   for(let k=0;k<(g.role==='cards'?3:2);k++){const card=box(prop,p.cream,(k-1)*.09,0,0,.12,.17,.016);card.rotation.z=(k-1)*-.12;box(prop,g.role==='cards'?p.rose:p.teal,(k-1)*.09,.01,.01,.035,.055,.008);}
  }
  if(g.role==='makeup'){
   const brush=new T.Group();brush.name='Handheld makeup brush';rig.elbows[1].add(brush);
   cylinder(brush,p.wood,0,-.25,.03,.012,.13);cylinder(brush,p.rose,0,-.32,.03,.023,.04);
  }
  rig.group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  return {rig,attention,guest:g};
 });
 let previous=0;
 const update=(time:number,motion:boolean,camera?:T.Vector3)=>{
  const dt=motion?Math.max(0,Math.min(.08,time-previous)):0;previous=time;
  for(const {rig,attention,guest:g} of actors){
   const state=attention.update(dt,camera??new T.Vector3(g.x+20,g.floor+1.75,g.z));
   rig.head.rotation.set(state.headPitch,state.headYaw,0);
   const t=motion?time:0,beat=Math.sin(t*.9+g.variant);
   rig.torso.rotation.z=beat*.015;
   if(g.role==='makeup'){
    rig.arms[0].rotation.x=-.45;rig.elbows[0].rotation.x=-.8;
    rig.arms[1].rotation.set(-.55,0,.12);rig.elbows[1].rotation.x=-2.15+beat*.08;rig.arms[0].rotation.x-=state.wave*.7;
   }else if(g.role==='cards'||g.role==='reading'){
    rig.arms.forEach((a,k)=>{a.rotation.x=-.55+beat*.015;a.rotation.z=(k?1:-1)*.12;});rig.elbows.forEach(e=>{e.rotation.x=-1.1;});rig.arms[1].rotation.x-=state.wave*.6;rig.elbows[1].rotation.x+=state.wave*.35;
   }else{
    rig.arms[0].rotation.x=-.25-beat*.12-state.wave*.5;rig.elbows[0].rotation.x=-.55-state.wave*.25;
    rig.arms[1].rotation.x=-.35;rig.elbows[1].rotation.x=-.65;
   }
  }
 };
 update(0,false);
 return {actors,update};
}
