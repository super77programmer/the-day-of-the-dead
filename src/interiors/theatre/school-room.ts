/**
 * R35 INTERIORS D — the school room interior.
 *
 * A fully built classroom the tour enters: rows of instanced desks facing
 * a blackboard, a teacher's desk, a globe, maps on the walls, hanging
 * lamps and a chalk tray. The teacher and students are animated rigid-bone
 * rigs (the teacher writes, the students look up and take notes).
 *
 * Perf: desks are a single InstancedMesh, static furniture is merged per
 * material, and lights are shadow-less and bounded.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from '../../world/materials';
import {box, cylinder, ball, mesh, ensureIndexed} from '../../world/objects';
import {InstancedProps} from '../../world/prop-instancing';
import {
  createInteriorKit,type InteriorKit,floorSlab,wall,doorway,sconce,roomLight,
  deskTemplate,type PropSpot,flushProps,addActor,animateActors,type InteriorActor,
} from './shared';

export interface SchoolRoomInterior{
  group:T.Group;
  room:T.Group;
  actors:InteriorActor[];
  update(time:number,motion:boolean):void;
  dispose():void;
}

/**
 * Build the school room. Local layout: 24 × 16 × 7 m, entrance at z = +8.
 * Desks face the blackboard at z = -8.
 */
export function buildSchoolRoom(staticRoot:T.Group,dynamicRoot:T.Group,p:Palette):SchoolRoomInterior{
  const kit=createInteriorKit(p);
  const group=new T.Group();group.name='School room interior';
  staticRoot.add(group);
  const room=new T.Group();room.name='School room';
  group.add(room);

  const deskGeo=deskTemplate();
  const desks=new InstancedProps(room);

  floorSlab(room,kit,0,0,24,16,'School room floor',0,kit.wood);
  box(room,kit.carpet,0,.012,0,24,.024,4);
  wall(room,kit,-12,0,16,7,.3,true,'School room west wall');
  wall(room,kit,12,0,16,7,.3,true,'School room east wall');
  wall(room,kit,0,8,24,7,.3,true,'School room entrance wall');
  wall(room,kit,0,-8,24,7,.3,true,'School room blackboard wall');
  doorway(room,kit,0,8,4,6,0,'School room entrance doorway');

  // ── Blackboard with a chalk tray and a world map beside it ──────────
  box(room,kit.ebony,0,3.5,-7.8,8,3,.1).name='School room blackboard';
  box(room,kit.wood,0,2.2,-7.72,8.2,.16,.2).name='School room blackboard frame';
  box(room,kit.woodLight,0,2.0,-7.6,8.4,.08,.3).name='School room chalk tray';
  for(let i=0;i<4;i++)box(room,kit.ivory,-2.6+i*1.2,2.0,-7.55,.12,.04,.1);
  // Map beside the blackboard.
  box(room,kit.wood,6,4.5,-7.7,2.4,1.8,.06).name='School room map frame';
  box(room,kit.ivory,6,4.5,-7.66,2.2,1.6,.02).name='School room map';

  // ── Teacher's desk in front of the blackboard ───────────────────────
  box(room,kit.woodLight,0,.75,-5.5,2.4,.5,1.2).name='School room teacher desk';
  box(room,kit.wood,0,1.02,-5.5,2.2,.04,1.0).name='School room teacher desk top';
  box(room,kit.wood,0,.4,-5.5,.1,.8,1.0).name='School room teacher desk leg';
  // Chalk box and a stack of papers on the desk.
  box(room,kit.ivory,-.6,1.12,-5.3,.3,.08,.2);
  for(let i=0;i<3;i++)box(room,kit.ivory,.5,1.1+i*.06,-5.3,.4,.04,.3);

  // ── Rows of instanced desks facing the blackboard ──────────────────
  const deskSpots:PropSpot[]=[];
  for(let row=0;row<4;row++){
    const rowZ=-1+row*2.4;
    for(let d=0;d<6;d++){
      const x=-4.5+d*1.8;
      deskSpots.push({x,y:0,z:rowZ});
    }
  }
  for(const spot of deskSpots)desks.addOn(room,'interior-desk',spot);

  // ── Storage cabinets along the west wall ────────────────────────────
  for(let c=0;c<3;c++){
    const cz=-5+c*4;
    box(room,kit.woodLight,-11.3,1.2,cz,.4,2.4,2.4).name='School room storage cabinet';
    box(room,kit.wood,-11.3,1.2,cz+1.2,.42,.04,.04);
    box(room,kit.gilding,-11.1,1.2,cz,.04,.04,2.4);
  }
  // A window of warm light on the east wall.
  box(room,new T.MeshStandardMaterial({color:'#ffc876',emissive:'#ff9a2e',emissiveIntensity:.8,roughness:.6}),11.3,3.5,-2,.06,2.4,3).name='School room window';
  box(room,kit.wood,11.3,3.5,-3.5,.08,2.6,.2).name='School room window frame';
  box(room,kit.wood,11.3,3.5,-.5,.08,2.6,.2).name='School room window frame 2';

  // ── Hanging lamps and wall sconces ──────────────────────────────────
  for(const lx of [-6,0,6]){
    const lamp=new T.Group();lamp.name='School room hanging lamp';lamp.position.set(lx,5.5,-3);
    room.add(lamp);
    cylinder(lamp,kit.gilding,0,0,0,.02,.5);
    const shade=mesh(lamp,new T.ConeGeometry(.4,.35,12,1,true),kit.gilding,0,-.25,0);
    shade.material.side=T.DoubleSide;
    ball(lamp,kit.warmGlow,0,-.45,0,.16,.16,.16);
  }
  roomLight(room,0,4.5,-3,14,22,'#ffd6a4','School room light');
  roomLight(room,0,3.5,-5.5,10,16,'#ffd6a4','School room blackboard light');
  sconce(room,kit,-11.4,4,4,Math.PI/2);
  sconce(room,kit,11.4,4,4,-Math.PI/2);

  // The teacher and four students.
  const actors:InteriorActor[]=[];
  addActor(dynamicRoot,p,actors,{x:0,z:-4.4,yaw:Math.PI,role:'teacher',variant:0});
  addActor(dynamicRoot,p,actors,{x:-1.5,z:-1.2,yaw:Math.PI,role:'student',variant:1});
  addActor(dynamicRoot,p,actors,{x:1.5,z:-1.2,yaw:Math.PI,role:'student',variant:3});
  addActor(dynamicRoot,p,actors,{x:-3.3,z:1.2,yaw:Math.PI,role:'student',variant:5});
  addActor(dynamicRoot,p,actors,{x:3.3,z:1.2,yaw:Math.PI,role:'student',variant:7});

  const batches=flushProps(desks);
  const skip=new Set<T.Object3D>(batches);
  batchRoom(room,skip);

  let previous=0;
  const update=(time:number,motion:boolean)=>{
    const dt=motion?Math.max(0,Math.min(.08,time-previous)):0;previous=time;
    if(!motion)return;
    animateActors(actors,time,motion);
  };
  update(0,false);
  return {
    group,room,actors,update,
    dispose(){
      kit.dispose();
      actors.forEach(actor=>actor.rig.group.removeFromParent());
      group.removeFromParent();
    },
  };
}

/** Merge static meshes within the room, skipping instanced batches. */
function batchRoom(room:T.Group,skip:Set<T.Object3D>){
  for(const child of room.children){
    if(skip.has(child))continue;
    if(child instanceof T.Group)batchRoom(child,skip);
  }
  const meshes=room.children.filter((o):o is T.Mesh=>o instanceof T.Mesh&&!skip.has(o)&&o.userData.floorHeight===undefined&&o.userData.solid===undefined);
  if(meshes.length<2)return;
  const byMaterial=new Map<T.Material,T.Mesh[]>();
  for(const m of meshes){const list=byMaterial.get(m.material as T.Material)??[];list.push(m);byMaterial.set(m.material as T.Material,list);}
  for(const [material,list] of byMaterial){
    if(list.length<2)continue;
    const geos=list.map(m=>{m.updateMatrix();return ensureIndexed(m.geometry.clone().applyMatrix4(m.matrix));});
    const merged=mergeGeometries(geos,false);
    if(!merged)continue;
    list.forEach(m=>room.remove(m));
    const result=new T.Mesh(merged,material);
    result.name=`${room.name} merged ${material.name||'static'}`;
    result.castShadow=true;result.receiveShadow=true;
    room.add(result);
    geos.forEach(g=>g.dispose());
  }
}
