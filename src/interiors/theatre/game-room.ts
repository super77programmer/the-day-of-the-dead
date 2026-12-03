/**
 * R35 INTERIORS D — the game room interior.
 *
 * A fully built rec room the tour enters after the theatre: a pool table
 * with instanced balls, a card table with players, a dartboard, a bar
 * counter with bottle batches, hanging lamps, a scoreboard and a barkeep.
 *
 * Perf: the pool balls and bottles are single InstancedMeshes, static
 * furniture is merged per material, and the animated cast is rigid-bone
 * rigs driven by `animateActors`.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from '../../world/materials';
import {box, cylinder, ball, mesh, ensureIndexed} from '../../world/objects';
import {InstancedProps} from '../../world/prop-instancing';
import {
  createInteriorKit,type InteriorKit,floorSlab,wall,doorway,sconce,roomLight,
  ballTemplate,bottleTemplate,type PropSpot,flushProps,addActor,animateActors,
  type InteriorActor,
} from './shared';

export interface GameRoomInterior{
  group:T.Group;
  room:T.Group;
  actors:InteriorActor[];
  update(time:number,motion:boolean):void;
  dispose():void;
}

/**
 * Build the game room. Local layout: 28 × 20 × 7 m, entrance at z = +10.
 * The pool table sits centered; the card table and bar flank it.
 */
export function buildGameRoom(staticRoot:T.Group,dynamicRoot:T.Group,p:Palette):GameRoomInterior{
  const kit=createInteriorKit(p);
  const group=new T.Group();group.name='Game room interior';
  staticRoot.add(group);
  const room=new T.Group();room.name='Game room';
  group.add(room);

  const ballGeo=ballTemplate(),bottleGeo=bottleTemplate();
  const balls=new InstancedProps(room);
  const bottles=new InstancedProps(room);

  floorSlab(room,kit,0,0,28,20,'Game room floor',0,kit.wood);
  // Carpet border around the play area.
  box(room,kit.carpet,0,.012,0,28,.024,20);
  box(room,kit.woodLight,0,.013,0,20,.02,14);

  wall(room,kit,-14,0,20,7,.3,true,'Game room west wall');
  wall(room,kit,14,0,20,7,.3,true,'Game room east wall');
  wall(room,kit,0,10,28,7,.3,true,'Game room entrance wall');
  wall(room,kit,0,-10,28,7,.3,true,'Game room north wall');
  doorway(room,kit,0,10,4,6,0,'Game room entrance doorway');
  doorway(room,kit,-13,0,3,5,Math.PI/2,'Game room west side door');
  doorway(room,kit,13,0,3,5,-Math.PI/2,'Game room east side door');

  // ── Pool table (centered) with instanced balls ──────────────────────
  box(room,kit.ebony,0,.8,0,2.6,.4,1.4).name='Game room pool table body';
  box(room,kit.felt,0,1.02,0,2.4,.04,1.2).name='Game room pool table felt';
  for(const [sx,sz,w,d] of [[-1.35,0,.12,1.4],[1.35,0,.12,1.4],[0,-.65,2.6,.12],[0,.65,2.6,.12]]){
    box(room,kit.woodLight,sx,1.05,sz,w,.18,d).name='Game room pool table rail';
  }
  // Pockets at the corners and mid-rails.
  for(const [px,pz] of [[-1.2,-.55],[1.2,-.55],[-1.2,.55],[1.2,.55],[0,-.6],[0,.6]]){
    ball(room,kit.ebony,px,1.04,pz,.12,.12,.12).name='Game room pool pocket';
  }
  // Instanced balls racked at the foot spot.
  const ballSpots:PropSpot[]=[];
  let bi=0;
  for(let ring=0;ring<5;ring++){
    for(let i=0;i<=ring;i++){
      const x=(i-ring/2)*.22,z=-.45-ring*.2;
      ballSpots.push({x,y:1.06,z});
      if(++bi>=15)break;
    }
    if(bi>=15)break;
  }
  for(const spot of ballSpots)balls.addOn(room,'interior-ball',spot);
  // Cues leaning on the wall.
  for(const [cx,rot] of [[-10,.2],[-9.2,.15],[10,-.2],[9.2,-.15]]){
    const cue=new T.Group();cue.name='Game room pool cue';cue.position.set(cx,0,6);cue.rotation.y=rot;
    room.add(cue);
    cylinder(cue,kit.woodLight,0,1.0,0,.03,2.0).rotation.z=Math.PI/2;
    cylinder(cue,kit.ivory,0,1.0,.95,.035,.2).rotation.z=Math.PI/2;
  }

  // ── Card table (left) with players ───────────────────────────────────
  box(room,kit.woodLight,-7.5,.75,-4,2.2,.5,1.6).name='Game room card table';
  box(room,kit.felt,-7.5,1.02,-4,2.0,.04,1.4).name='Game room card table felt';
  for(const [sx,sz] of [[-8.6,-4],[-6.4,-4],[-7.5,-4.8],[-7.5,-3.2]]){
    box(room,kit.wood,sx,.5,sz,.1,1.0,.1).name='Game room card table leg';
  }
  for(const [px,pz,rot] of [[-7.5,-2.6,0],[-7.5,-5.4,Math.PI],[-9.4,-4,Math.PI/2],[-5.6,-4,-Math.PI/2]]){
    box(room,kit.woodLight,px,.5,pz,.5,.08,.5).name='Game room card chair';
    const seat=box(room,kit.woodLight,px,.85,pz,.5,.08,.5);seat.rotation.y=rot;
  }

  // ── Dartboard on the north wall ──────────────────────────────────────
  const dartboard=mesh(room,new T.CircleGeometry(.9,24),kit.ivory,0,3.2,-9.85);
  dartboard.name='Game room dartboard';
  for(let i=0;i<20;i++){
    const a=i/20*Math.PI*2;
    box(room,i%2?kit.teal:kit.rose,Math.cos(a)*.45,3.2+Math.sin(a)*.45,-9.86,.28,.28,.02);
  }
  ball(room,kit.ebony,0,3.2,-9.86,.08,.08,.02);
  // Chalkboard scoreboard beside it.
  box(room,kit.wood,-3,3.2,-9.82,2.2,1.4,.06).name='Game room scoreboard frame';
  box(room,kit.ivory,-3,3.2,-9.78,2.0,1.2,.02).name='Game room scoreboard';

  // ── Bar counter with instanced bottles ─────────────────────────────
  box(room,kit.woodLight,8,1.0,4,6,.6,1.2).name='Game room bar counter';
  box(room,kit.wood,8,1.35,4,6,.08,1.2).name='Game room bar counter top';
  for(const [bx,bz] of [[7,3.4],[8,3.4],[9,3.4],[7,4.6],[8,4.6],[9,4.6]]){
    box(room,kit.wood,bx,.7,bz,.1,1.4,.1).name='Game room bar stool';
  }
  const bottleSpots:PropSpot[]=[];
  for(let i=0;i<12;i++){
    const bx=6.2+(i%6)*.6,bz=3.2+Math.floor(i/6)*.5;
    bottleSpots.push({x:bx,y:1.6,z:bz,s:.9});
  }
  for(const spot of bottleSpots)bottles.addOn(room,'interior-bottle',spot);
  // Hanging lamp over the bar.
  const barLamp=new T.Group();barLamp.name='Game room bar lamp';barLamp.position.set(8,5.5,4);
  room.add(barLamp);
  cylinder(barLamp,kit.gilding,0,0,0,.02,.6);
  const shade=mesh(barLamp,new T.ConeGeometry(.5,.4,12,1,true),kit.gilding,0,-.3,0);
  shade.material.side=T.DoubleSide;
  ball(barLamp,kit.warmGlow,0,-.55,0,.18,.18,.18);

  // Lights: two warm room lights plus the bar lamp glow.
  roomLight(room,0,5.5,0,16,24,'#ffd6a4','Game room light');
  roomLight(room,-8,5,-4,10,18,'#ffd6a4','Game room card table light');
  roomLight(room,8,5,4,10,18,'#ffd6a4','Game room bar light');
  sconce(room,kit,-13.6,3.5,0,Math.PI/2);
  sconce(room,kit,13.6,3.5,0,-Math.PI/2);
  sconce(room,kit,0,3.5,-9.7,Math.PI);

  // Staff and players.
  const actors:InteriorActor[]=[];
  addActor(dynamicRoot,p,actors,{x:8.5,z:5.6,yaw:-Math.PI/2,role:'barkeep',variant:0});
  addActor(dynamicRoot,p,actors,{x:-7.5,z:-2.4,yaw:0,role:'player',variant:1});
  addActor(dynamicRoot,p,actors,{x:-7.5,z:-5.6,yaw:Math.PI,role:'player',variant:3});
  addActor(dynamicRoot,p,actors,{x:-9.2,z:-4,yaw:Math.PI/2,role:'player',variant:5});
  addActor(dynamicRoot,p,actors,{x:-5.8,z:-4,yaw:-Math.PI/2,role:'player',variant:7});
  addActor(dynamicRoot,p,actors,{x:0,z:2.4,yaw:Math.PI,role:'player',variant:2});
  addActor(dynamicRoot,p,actors,{x:1.6,z:1.6,yaw:Math.PI*.75,role:'look',variant:4});

  const batches=[...flushProps(balls),...flushProps(bottles)];
  const skip=new Set<T.Object3D>(batches);
  batchRoom(room,skip);

  let previous=0;
  const update=(time:number,motion:boolean)=>{
    const dt=motion?Math.max(0,Math.min(.08,time-previous)):0;previous=time;
    if(!motion)return;
    animateActors(actors,time,motion);
    barLamp.rotation.z=Math.sin(time*1.1)*.02;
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
