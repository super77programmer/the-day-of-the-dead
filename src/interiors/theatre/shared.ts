/**
 * R35 INTERIORS D — shared construction kit for the interior lanes.
 *
 * The tour enters fully built rooms, so every room here is *decorated*
 * (plaster walls with dado/base/crown, carpets, chandeliers, curtains,
 * columns, medallions, sconces, paintings, nameplates), *lit* (a bounded
 * set of shadow-less PointLights plus emissive lamp spheres) and *staffed*
 * (ushers, stagehands, players, librarians, teachers — animated rigs).
 *
 * Perf rules carried from the exterior lanes:
 *   - static furniture is merged per material with `batchRigid` (one draw
 *     call per material per rigid group, never one per prop);
 *   - repeated props (seats, seated guests, desks, books, balls) are baked
 *     into vertex-coloured templates and placed as ONE InstancedMesh each,
 *     on StaticDrawUsage, casting no shadows;
 *   - lights never cast shadows and the total light count is bounded.
 *
 * The kit only owns the materials it creates; palette materials (p.gold,
 * p.wood, …) are shared and never disposed here.
 */
import * as T from 'three';
import type {Palette} from '../../world/materials';
import {box, cylinder, ball, mesh, line} from '../../world/objects';
import {archFrameGeo, archWallGeo} from '../../world/architecture';
import {InstancedProps, propPiece, propTemplate} from '../../world/prop-instancing';
import {createEverydayResident, type EverydayResident} from '../../world/everyday-resident';
import {createResidentAttention} from '../../world/npc-behavior.mjs';

export interface InteriorKit {
  plaster:T.Material;
  archPlaster:T.Material;
  carpet:T.Material;
  velvet:T.Material;
  cloth:T.Material;
  ebony:T.Material;
  ivory:T.Material;
  felt:T.Material;
  gilding:T.Material;
  warmGlow:T.Material;
  wood:T.Material;
  woodLight:T.Material;
  stone:T.Material;
  teal:T.Material;
  rose:T.Material;
  dispose():void;
}

export function createInteriorKit(p:Palette):InteriorKit {
  const standard=(color:string,roughness=.9,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const plaster=standard('#f2e6cf',.95);
  // Doorways and arches are seen from both sides of a wall, so their plaster
  // is double-sided; the room plaster itself stays front-side for clean lighting.
  const archPlaster=standard('#f2e6cf',.95);archPlaster.side=T.DoubleSide;
  const carpet=standard('#5a1932',.96);
  const velvet=standard('#7d1532',.9);
  const cloth=new T.MeshStandardMaterial({color:'#a92a60',roughness:1,side:T.DoubleSide});
  const ebony=standard('#211821',.24,.16);
  const ivory=standard('#f4e7cf',.78);
  const felt=standard('#2e6b4f',.9);
  const warmGlow=new T.MeshBasicMaterial({color:'#ffd894',toneMapped:false});
  const teal=standard('#268e91',.9);
  const rose=standard('#bf4f68',.9);
  const owned=[plaster,archPlaster,carpet,velvet,cloth,ebony,ivory,felt,warmGlow,teal,rose];
  return {
    plaster,archPlaster,carpet,velvet,cloth,ebony,ivory,felt,
    gilding:p.gold,warmGlow,wood:p.wood,woodLight:p.woodLight,stone:p.stone,teal,rose,
    dispose(){owned.forEach(m=>m.dispose());},
  };
}

// ---------------------------------------------------------------- geometry --
const unitBox=new T.BoxGeometry(1,1,1);
const unitCyl=new T.CylinderGeometry(1,1,1,8);
const unitSphere=new T.SphereGeometry(1,8,6);
const chandelierRingGeo=new T.TorusGeometry(1,.07,5,18);

/** A placement already in the parent's local space, ready for InstancedProps. */
export type PropSpot={x:number;y:number;z:number;ry?:number;rx?:number;rz?:number;s?:number};

/** Bake a merged, vertex-coloured template once; every placement draws as one instanced mesh. */
function defineTemplate(key:string,parts:()=>T.BufferGeometry[]){return propTemplate(key,parts);}

/** Theatre seat, authored facing -z (toward the stage). */
export function seatTemplate():T.BufferGeometry{
  return defineTemplate('interior-seat',()=>[
    propPiece(unitBox,'#7d1532',0,.45,0,.52,.12,.5),
    propPiece(unitBox,'#961d3f',0,.78,.21,.52,.62,.08),
    propPiece(unitBox,'#f0bd63',0,1.12,.21,.52,.06,.1),
    propPiece(unitBox,'#211821',-.21,.225,.2,.05,.45,.05),
    propPiece(unitBox,'#211821',.21,.225,.2,.05,.45,.05),
    propPiece(unitBox,'#211821',-.21,.225,-.2,.05,.45,.05),
    propPiece(unitBox,'#211821',.21,.225,-.2,.05,.45,.05),
  ]);
}

/** Seated guest, authored facing -z; one merged, vertex-coloured template. */
export function guestTemplate():T.BufferGeometry{
  return defineTemplate('interior-guest',()=>[
    propPiece(unitCyl,'#485b91',0,.85,0,.17,.5,.17),
    propPiece(unitSphere,'#c18a61',0,1.22,0,.11,.11,.11),
    propPiece(unitCyl,'#268e91',0,.58,0,.2,.34,.2),
    propPiece(unitCyl,'#c18a61',-.2,.8,.06,.04,.3,.04,0,0,.5),
    propPiece(unitCyl,'#c18a61',.2,.8,.06,.04,.3,.04,0,0,.5),
    propPiece(unitCyl,'#291d29',-.08,.3,.05,.05,.3,.05),
    propPiece(unitCyl,'#291d29',.08,.3,.05,.05,.3,.05),
  ]);
}

/** School desk, authored facing -z (toward the blackboard). */
export function deskTemplate():T.BufferGeometry{
  return defineTemplate('interior-desk',()=>[
    propPiece(unitBox,'#af7548',0,.75,0,.6,.05,.4),
    propPiece(unitBox,'#693e30',-.26,.38,-.16,.05,.76,.05),
    propPiece(unitBox,'#693e30',.26,.38,-.16,.05,.76,.05),
    propPiece(unitBox,'#693e30',-.26,.38,.16,.05,.76,.05),
    propPiece(unitBox,'#693e30',.26,.38,.16,.05,.76,.05),
    propPiece(unitBox,'#f2e6cf',0,.78,0,.3,.02,.2),
  ]);
}

/** Library book, authored upright; colour variety comes from instance colours. */
export function bookTemplate():T.BufferGeometry{
  return defineTemplate('interior-book',()=>[
    propPiece(unitBox,'#f2e6cf',0,0,0,.06,.24,.16),
    propPiece(unitBox,'#f0bd63',0,.12,.005,.062,.02,.162),
  ]);
}

/** Billiards ball. */
export function ballTemplate():T.BufferGeometry{
  return defineTemplate('interior-ball',()=>[propPiece(unitSphere,'#f2e6cf',0,0,0,.05,.05,.05)]);
}

/** Bottle for the game-room bar. */
export function bottleTemplate():T.BufferGeometry{
  return defineTemplate('interior-bottle',()=>[
    propPiece(unitCyl,'#2e6b4f',0,.16,0,.06,.32,.06),
    propPiece(unitCyl,'#af7548',0,.4,0,.035,.1,.035),
  ]);
}

/** Flush a room's instanced props into one InstancedMesh per template. */
export function flushProps(props:InstancedProps):T.InstancedMesh[]{return props.flush();}

// ------------------------------------------------------------- room shells --
export function floorSlab(parent:T.Object3D,kit:InteriorKit,x:number,z:number,w:number,d:number,name:string,y=0,mat?:T.Material){
  const slab=box(parent,mat??kit.stone,x,y-.09,z,w,.18,d);
  slab.name=name;slab.userData.floorHeight=y;
  return slab;
}

/** Solid wall running along z (`alongZ=true`, w = x extent) or along x (w = z extent). */
export function wall(parent:T.Object3D,kit:InteriorKit,x:number,z:number,w:number,h:number,d:number,alongZ:boolean,name:string,mat?:T.Material){
  const m=box(parent,mat??kit.plaster,x,h/2,z,alongZ?w:d,h,alongZ?d:w);
  m.name=name;m.userData.solid=name;
  if(h>1.2)box(parent,kit.woodLight,x,.5,z,alongZ?w:d,1.0,alongZ?d+.02:w+.02);
  box(parent,kit.ivory,x,.1,z,alongZ?w:d,.2,alongZ?d+.03:w+.03);
  box(parent,kit.gilding,x,h-.18,z,alongZ?w:d,.24,alongZ?d+.01:w+.01);
  return m;
}

export function ceiling(parent:T.Object3D,kit:InteriorKit,x:number,y:number,z:number,w:number,d:number,name:string){
  const slab=box(parent,kit.ivory,x,y,z,w,.2,d);
  slab.name=name;return slab;
}

/** Arched doorway: a pierced wall, a gilded frame and a flush threshold. */
export function doorway(parent:T.Object3D,kit:InteriorKit,x:number,z:number,width:number,height:number,rotation=0,name:string){
  const wallMesh=mesh(parent,archWallGeo(width+1.2,height+.6,width,height,.3),kit.archPlaster,x,0,z);
  wallMesh.rotation.y=rotation;wallMesh.name=name;wallMesh.userData.solid=name;
  const frame=mesh(parent,archFrameGeo(width,height,.1,.12),kit.gilding,x,0,z);
  frame.rotation.y=rotation;
  const threshold=box(parent,kit.ivory,x,.02,z,width+.5,.04,.8);
  threshold.rotation.y=rotation;threshold.userData.floorHeight=0;
  return {wall:wallMesh,frame};
}

export function chandelier(parent:T.Object3D,kit:InteriorKit,x:number,y:number,z:number,radius=1.6){
  const g=new T.Group();g.name='Interior chandelier';g.position.set(x,y,z);parent.add(g);
  cylinder(g,kit.gilding,0,0,0,.03,.6);
  const ring=mesh(g,chandelierRingGeo,kit.gilding,0,-.3,0,radius,radius,radius);
  ring.rotation.x=Math.PI/2;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,lx=Math.cos(a)*radius,lz=Math.sin(a)*radius;
    cylinder(g,kit.gilding,lx,-.3,lz,.02,.3);
    ball(g,kit.warmGlow,lx,-.52,lz,.09,.13,.09);
  }
  ball(g,kit.warmGlow,0,-.62,0,.12,.16,.12);
  return g;
}

export function curtain(parent:T.Object3D,kit:InteriorKit,x:number,y:number,z:number,span:number,alongZ:boolean):T.Group{
  const g=new T.Group();g.position.set(x,y,z);g.name='Interior curtain';parent.add(g);
  if(alongZ){
    box(g,kit.wood,0,.9,0,.05,.05,span);
    for(let px=-span/2+.15;px<=span/2-.15;px+=.26)box(g,kit.velvet,0,0,px,.07,1.8,.24);
  }else{
    box(g,kit.wood,0,.9,0,span,.05,.05);
    for(let pz=-span/2+.15;pz<=span/2-.15;pz+=.26)box(g,kit.velvet,pz,0,0,.24,1.8,.07);
  }
  return g;
}

export function column(parent:T.Object3D,kit:InteriorKit,x:number,z:number,h:number){
  const g=new T.Group();g.position.set(x,0,z);g.name='Interior column';parent.add(g);
  box(g,kit.stone,0,.35,0,1.1,.7,1.1);
  cylinder(g,kit.ivory,0,h/2+.35,0,.42,h);
  box(g,kit.gilding,0,h+.35,0,1.0,.2,1.0);
  box(g,kit.gilding,0,.1,0,1.2,.2,1.2);
  return g;
}

export function sconce(parent:T.Object3D,kit:InteriorKit,x:number,y:number,z:number,rotation=0){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;g.name='Interior sconce';parent.add(g);
  box(g,kit.gilding,0,0,.06,.3,.12,.12);
  cylinder(g,kit.gilding,0,.03,-.02,.14,.05);
  ball(g,kit.warmGlow,0,-.02,.13,.07,.1,.07);
  return g;
}

export function painting(parent:T.Object3D,kit:InteriorKit,x:number,y:number,z:number,w:number,h:number,rotation=0){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;g.name='Interior painting';parent.add(g);
  box(g,kit.gilding,0,0,.05,w+.16,h+.16,.1);
  box(g,kit.ebony,0,0,.1,w,h,.04);
  ball(g,kit.warmGlow,0,0,.13,w*.12,h*.12,.02);
  return g;
}

export function medallion(parent:T.Object3D,kit:InteriorKit,x:number,z:number,r=1.4){
  const ring=mesh(parent,new T.TorusGeometry(r,.12,6,20),kit.gilding,x,.012,z);
  ring.rotation.x=Math.PI/2;
  const inner=mesh(parent,new T.TorusGeometry(r*.6,.08,6,18),kit.ivory,x,.013,z);
  inner.rotation.x=Math.PI/2;
}

/** A shadow-less room light. Interiors never add shadow-casting lights. */
export function roomLight(parent:T.Object3D,x:number,y:number,z:number,intensity=14,distance=22,color='#ffd6a4',name:string){
  const light=new T.PointLight(color,intensity,distance,1.4);
  light.name=name;light.castShadow=false;light.position.set(x,y,z);
  parent.add(light);
  return light;
}

// ------------------------------------------------------------- room life ----
export type InteriorRole='clap'|'look'|'conduct'|'piano'|'sing'|'dance'|'usher'|'stagehand'|'librarian'|'reader'|'teacher'|'student'|'barkeep'|'player';

export interface InteriorActor{
  rig:EverydayResident;
  role:InteriorRole;
  phase:number;
  attention:ReturnType<typeof createResidentAttention>;
  floor:number;
}

const actorColors=(p:Palette)=>[p.teal,p.rose,p.ochre,p.paperTeal,p.blue,p.green,p.purple,p.pink];

/** Place an articulated rig in the dynamic root; rigs are batched per bone on creation. */
export function addActor(dynamic:T.Group,p:Palette,actors:InteriorActor[],spec:{x:number;z:number;floor?:number;yaw?:number;role:InteriorRole;variant?:number;color?:T.Material}){
  const floor=spec.floor??0;
  const rig=createEverydayResident(p,spec.color??actorColors(p)[(spec.variant??0)%8],spec.variant??0,{skirt:spec.role!=='player'});
  rig.group.name=`Interior ${spec.role} ${actors.length}`;
  rig.group.userData.interiorRole=spec.role;
  rig.group.userData.floorHeight=floor;
  rig.group.position.set(spec.x,floor-.03,spec.z);
  rig.group.rotation.y=spec.yaw??0;
  dynamic.add(rig.group);
  const actor:InteriorActor={rig,role:spec.role,phase:spec.variant??0*1.7,attention:createResidentAttention([spec.x,floor,spec.z],spec.yaw??0,spec.variant??0),floor};
  actors.push(actor);
  return actor;
}

/**
 * Per-role animation. Everything is sine-driven and cheap: no per-frame
 * allocations, no buffer uploads (rigs are rigid-bone batches, not instanced
 * props, so animating them never touches a GPU buffer).
 */
export function animateActors(actors:InteriorActor[],time:number,motion:boolean){
  if(!motion)return;
  const t=time;
  for(const actor of actors){
    const {rig,role,phase}=actor;
    const sin=(f:number,a:number)=>Math.sin(t*f+phase)*a;
    const cos=(f:number,a:number)=>Math.cos(t*f+phase)*a;
    switch(role){
      case 'clap':
        rig.arms[0].rotation.x=-1.5+Math.abs(sin(7,.11));
        rig.arms[1].rotation.x=-1.5+Math.abs(sin(7,.11));
        rig.torso.rotation.z=sin(3.5,.03);
        break;
      case 'look':
        rig.head.rotation.y=sin(.8,.35);
        rig.head.rotation.x=.05+sin(1.2,.05);
        rig.torso.rotation.z=sin(.6,.02);
        break;
      case 'conduct':
        rig.arms[0].rotation.x=-2.3+sin(6,.9);
        rig.arms[1].rotation.x=-1.9+sin(6,.5);
        rig.torso.rotation.z=sin(3,.04);
        rig.head.rotation.x=.1+sin(2,.06);
        break;
      case 'piano':
        rig.arms[0].rotation.x=-1.1+sin(10,.18);
        rig.arms[1].rotation.x=-1.2+sin(10+1,.18);
        rig.torso.rotation.x=.1;
        rig.head.rotation.x=.25;
        break;
      case 'sing':
        rig.torso.rotation.z=sin(2.5,.05);
        rig.head.rotation.y=sin(1.5,.2);
        rig.arms[1].rotation.x=-.8+sin(3,.2);
        break;
      case 'dance':
        rig.torso.rotation.z=sin(4,.12);
        rig.torso.rotation.y=sin(2,.1);
        rig.arms[0].rotation.x=-1.6+sin(4,.5);
        rig.arms[1].rotation.x=-1.6-sin(4,.5);
        rig.head.rotation.y=sin(4,.3);
        break;
      case 'usher':
        rig.arms[0].rotation.x=-.6+sin(2.5,.5);
        rig.head.rotation.y=sin(1.2,.25);
        rig.torso.rotation.z=sin(1.5,.03);
        break;
      case 'stagehand':
        rig.arms[0].rotation.x=-.8+sin(2,.5);
        rig.arms[1].rotation.x=-.9-sin(2+1,.5);
        rig.torso.rotation.x=.1+sin(2,.06);
        break;
      case 'librarian':
        rig.arms[0].rotation.x=-.7+sin(1.5,.25);
        rig.head.rotation.x=.2+sin(1,.08);
        break;
      case 'reader':
        rig.head.rotation.x=.35+sin(1.5,.05);
        rig.arms[0].rotation.x=-.9+sin(2,.1);
        break;
      case 'teacher':
        rig.arms[0].rotation.x=-.9+sin(3,.5);
        rig.head.rotation.y=sin(1.5,.3);
        break;
      case 'student':
        rig.head.rotation.x=.2+sin(2,.12);
        rig.torso.rotation.z=sin(3,.04);
        break;
      case 'barkeep':
        rig.arms[0].rotation.x=-.7+sin(4,.4);
        rig.head.rotation.y=sin(2,.15);
        break;
      case 'player':
        rig.torso.rotation.x=.2;
        rig.arms[0].rotation.x=-1.2+sin(2.5,.25);
        rig.arms[1].rotation.x=-1.1+sin(2.5+1,.25);
        rig.head.rotation.x=.2;
        break;
    }
    // Every actor also tracks the room with a light head turn.
    const state=actor.attention.update(1/60,new T.Vector3(0,actor.floor+1.75,0));
    rig.head.rotation.y+=state.headYaw*.5;
    rig.head.rotation.x+=state.headPitch*.4;
  }
}
