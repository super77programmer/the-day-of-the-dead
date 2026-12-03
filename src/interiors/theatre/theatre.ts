/**
 * R35 INTERIORS D — the Theatre of Memories interior.
 *
 * A fully built, enterable interior for the tour's theatre stop: a grand
 * lobby (marble hall with columns, chandeliers, medallions, paintings and
 * an usher), the auditorium hall (instanced tiered seating with a seated
 * audience), the stage (proscenium, main curtain, piano, conductor and
 * performers), the backstage (workshop with stagehands) and the balcony
 * (tier above the hall with railing, seats and lookers).
 *
 * Perf: static geometry is merged per material with a local batch pass,
 * seats and seated guests are single InstancedMeshes on static draw usage,
 * lights are shadow-less and bounded, and the animated cast is a handful of
 * rigid-bone rigs driven by `animateActors`.
 *
 * Layout (local to the returned group):
 *   lobby     x ∈ [-17,17], z ∈ [ 0,20], h 14   (entrance at z = +20)
 *   hall      x ∈ [-17,17], z ∈ [-27, 0], h 16   (seating faces -z)
 *   stage     x ∈ [-13,13], z ∈ [-44,-27], h 12  (performers face +z)
 *   backstage x ∈ [-13,13], z ∈ [-55,-44], h 6
 *   balcony   x ∈ [-17,17], z ∈ [-26,-14], floor y 9, h 5 (railing at z = -14)
 */
import * as T from 'three';
import {createFurnitureKit,createGrandPiano,createBench,createMusicStand} from '../../world/furniture';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from '../../world/materials';
import {box, cylinder, ball, mesh, ensureIndexed} from '../../world/objects';
import {archFrameGeo, archWallGeo} from '../../world/architecture';
import {InstancedProps} from '../../world/prop-instancing';
import {
  createInteriorKit,type InteriorKit,floorSlab,wall,ceiling,doorway,chandelier,
  curtain,column,sconce,painting,medallion,roomLight,seatTemplate,guestTemplate,
  type PropSpot,flushProps,addActor,animateActors,type InteriorActor,
} from './shared';

export interface TheatreInterior{
  group:T.Group;
  rooms:{lobby:T.Group;hall:T.Group;stage:T.Group;backstage:T.Group;balcony:T.Group};
  actors:InteriorActor[];
  update(time:number,motion:boolean):void;
  dispose():void;
}

export function buildTheatreInterior(staticRoot:T.Group,dynamicRoot:T.Group,p:Palette):TheatreInterior{
  const kit=createInteriorKit(p);
  const group=new T.Group();group.name='Theatre of Memories interior';
  staticRoot.add(group);

  const lobby=new T.Group();lobby.name='Theatre lobby';
  const hall=new T.Group();hall.name='Theatre auditorium hall';
  const stage=new T.Group();stage.name='Theatre stage';
  const backstage=new T.Group();backstage.name='Theatre backstage';
  const balcony=new T.Group();balcony.name='Theatre balcony';
  group.add(lobby,hall,stage,backstage,balcony);

  const ownedGeometry:T.BufferGeometry[]=[];
  const ownGeo=<G extends T.BufferGeometry>(g:G)=>{ownedGeometry.push(g);return g;};
  const seatGeo=seatTemplate(),guestGeo=guestTemplate();
  const audienceProps=new InstancedProps(hall);
  const balconyProps=new InstancedProps(balcony);
  const chandeliers:T.Group[]=[];
  const curtains:T.Group[]=[];

  // ───────────────────────────── LOBBY (marble hall, 34 × 20 × 14 m) ─────
  floorSlab(lobby,kit,0,10,34,20,'Theatre lobby marble floor',0,kit.stone);
  for(let x=-16;x<=16;x+=2){
    box(lobby,kit.ivory,x,-.001,10,1,.02,20);
    if(x%4===0)box(lobby,kit.ebony,x+1,-.001,10,1,.02,20);
  }
  medallion(lobby,kit,0,10,2.2);
  box(lobby,kit.carpet,0,.012,10,3.2,.024,16);
  wall(lobby,kit,-17,10,34,14,.3,true,'Theatre lobby west wall');
  wall(lobby,kit,17,10,34,14,.3,true,'Theatre lobby east wall');
  wall(lobby,kit,0,20,34,14,.3,true,'Theatre lobby entrance wall');
  const hallDoor=doorway(lobby,kit,0,0,5,6.5,0,'Theatre lobby to hall doorway');
  box(lobby,kit.plaster,-5.6,7,0,11.2,4,.3);
  box(lobby,kit.plaster,5.6,7,0,11.2,4,.3);
  for(const cx of [-10,-5,5,10])column(lobby,kit,cx,10,13);
  chandeliers.push(chandelier(lobby,kit,-7.5,11.5,8,1.7));
  chandeliers.push(chandelier(lobby,kit,7.5,11.5,8,1.7));
  chandeliers.push(chandelier(lobby,kit,0,11.5,13,1.9));
  for(const sx of [-15,15])for(const sz of [4,10,16])sconce(lobby,kit,sx,5.5,sz,sx<0?Math.PI/2:-Math.PI/2);
  painting(lobby,kit,-15,5.5,9.7,.9,1.2,Math.PI/2);
  painting(lobby,kit,15,5.5,9.7,.9,1.2,-Math.PI/2);
  painting(lobby,kit,0,5.5,19.6,2.2,1.5,Math.PI);
  box(lobby,kit.ebony,-12.4,.75,16,1.6,1.5,1.2).name='Theatre lobby ticket podium';
  box(lobby,kit.gilding,-12.4,1.55,16,1.7,.08,1.3);
  box(lobby,kit.ivory,-12.4,1.62,16,.6,.04,.4);
  for(const [sx,sz] of [[-6,16],[6,16],[-6,4],[6,4]]){
    box(lobby,kit.velvet,sx,.5,sz,2.4,.5,1.0).name='Theatre lobby settee';
    box(lobby,kit.gilding,sx,.28,sz,2.3,.36,.9);
  }
  roomLight(lobby,0,10.5,10,16,26,'#ffd6a4','Theatre lobby light');
  roomLight(lobby,-10,10,8,10,18,'#ffd6a4','Theatre lobby side light');
  roomLight(lobby,10,10,8,10,18,'#ffd6a4','Theatre lobby side light 2');
  const lobbyActors:InteriorActor[]=[];
  addActor(dynamicRoot,p,lobbyActors,{x:-3.5,z:14,yaw:0,role:'usher',variant:2});
  addActor(dynamicRoot,p,lobbyActors,{x:3.5,z:14,yaw:Math.PI,role:'look',variant:5});

  // ───────────────────────────── HALL (auditorium, 34 × 27 × 16 m) ──────
  floorSlab(hall,kit,0,-13.5,34,27,'Theatre hall floor',0,kit.wood);
  box(hall,kit.carpet,0,.012,-13.5,3.0,.024,27);
  wall(hall,kit,-17,-13.5,27,16,.3,true,'Theatre hall west wall');
  wall(hall,kit,17,-13.5,27,16,.3,true,'Theatre hall east wall');
  // Rear wall with the proscenium arch opening (x ∈ [-12,12]).
  wall(hall,kit,-14.5,-27,5,16,.3,true,'Theatre hall rear wall west');
  wall(hall,kit,14.5,-27,5,16,.3,true,'Theatre hall rear wall east');
  const prosceniumWall=mesh(hall,archWallGeo(24,16,22,12),kit.archPlaster,0,0,-27);
  prosceniumWall.name='Theatre hall proscenium wall';prosceniumWall.userData.solid='Theatre hall proscenium wall';
  const prosceniumFrame=mesh(hall,archFrameGeo(22,12,.12,.14),kit.gilding,0,0,-27);
  // Door back to the lobby and two side exits.
  doorway(hall,kit,0,0,4.5,6,0,'Theatre hall to lobby doorway');
  doorway(hall,kit,-16.5,-13.5,3,5,Math.PI/2,'Theatre hall west exit');
  doorway(hall,kit,16.5,-13.5,3,5,-Math.PI/2,'Theatre hall east exit');
  // Tiered seating: 8 rows × 12 seats, instanced, rising toward the rear.
  const ROWS=8,SEATS_PER_ROW=12;
  const seatSpots:PropSpot[]=[];
  for(let row=0;row<ROWS;row++){
    const rowY=.12+row*.18;
    const rowZ=-3-row*2.4;
    for(let seat=0;seat<SEATS_PER_ROW;seat++){
      const x=-5.4+seat*1.08;
      seatSpots.push({x,y:rowY,z:rowZ});
    }
  }
  for(const spot of seatSpots)audienceProps.addOn(hall,'interior-seat',spot);
  const guestSpots:PropSpot[]=[];
  for(let i=0;i<seatSpots.length;i+=3){
    const spot=seatSpots[i];
    guestSpots.push({x:spot.x,y:spot.y+.4,z:spot.z});
  }
  for(const spot of guestSpots)audienceProps.addOn(hall,'interior-guest',spot);
  chandeliers.push(chandelier(hall,kit,0,13,-15,2.0));
  for(const sz of [-24,-12])for(const sx of [-16,16])sconce(hall,kit,sx,6,sz,sx<0?Math.PI/2:-Math.PI/2);
  painting(hall,kit,-16,7,-26.7,1.4,1.8,Math.PI/2);
  painting(hall,kit,16,7,-26.7,1.4,1.8,-Math.PI/2);
  roomLight(hall,0,12.5,-15,18,30,'#ffd6a4','Theatre hall light');
  roomLight(hall,-13,9,-18,10,20,'#ffd6a4','Theatre hall side light');
  roomLight(hall,13,9,-18,10,20,'#ffd6a4','Theatre hall side light 2');
  const hallActors:InteriorActor[]=[];
  addActor(dynamicRoot,p,hallActors,{x:-3.2,z:-3.5,yaw:Math.PI,role:'clap',variant:1});
  addActor(dynamicRoot,p,hallActors,{x:1.2,z:-3.5,yaw:Math.PI,role:'look',variant:4});
  addActor(dynamicRoot,p,hallActors,{x:-4,z:-6,yaw:Math.PI,role:'look',variant:6});
  addActor(dynamicRoot,p,hallActors,{x:2.6,z:-6,yaw:Math.PI,role:'clap',variant:3});
  const hallBatches=flushProps(audienceProps);

  // ───────────────────────────── STAGE (26 × 17 × 12 m) ─────────────────
  floorSlab(stage,kit,0,-35.5,26,17,'Theatre stage floor',0,kit.wood);
  box(stage,kit.carpet,0,.012,-35.5,3.0,.024,17);
  wall(stage,kit,-13,-35.5,17,12,.3,false,'Theatre stage west wall');
  wall(stage,kit,13,-35.5,17,12,.3,false,'Theatre stage east wall');
  wall(stage,kit,0,-44,26,12,.3,true,'Theatre stage back wall');
  doorway(stage,kit,0,-44,4,5,0,'Theatre stage to backstage doorway');
  // Proscenium trim and the main curtain, just behind the arch.
  box(stage,kit.gilding,-12.6,6,-27,.4,12,.4).name='Theatre proscenium trim west';
  box(stage,kit.gilding,12.6,6,-27,.4,12,.4).name='Theatre proscenium trim east';
  curtains.push(curtain(stage,kit,0,5.2,-27.6,24,false));
  box(stage,new T.MeshBasicMaterial({color:'#ffb060',toneMapped:false}),0,5.2,-27.8,20,6,.1).name='Theatre curtain glow';
  // Stage props: a concert grand with its lid on a stick so the sound board faces the hall, three
  // wire music stands with engraved pages, and the podium the conductor uses as a mark.
  const stageFurniture=createFurnitureKit(p);
  const stagePiano=createGrandPiano(stage,stageFurniture,{label:'Theatre stage grand piano'});
  stagePiano.position.set(-5,0,-36.2);stagePiano.rotation.y=Math.PI;
  const stageBench=createBench(stage,stageFurniture,{width:1.10,label:'Theatre stage piano bench'});
  stageBench.position.set(-5,0,-34.6);stageBench.rotation.y=Math.PI/2;
  for(const [sx,sz] of [[3,-37],[5,-36],[-3,-37]])createMusicStand(stage,stageFurniture,{label:'Theatre stage music stand',at:[sx,0,sz]});
  cylinder(stage,kit.gilding,0,1.0,-36.4,.5,1.0).name='Theatre conductor podium';
  box(stage,kit.gilding,0,1.6,-36.4,.9,.08,.9);
  roomLight(stage,-6,10,-35.5,14,22,'#ffe0b0','Theatre stage light left');
  roomLight(stage,6,10,-35.5,14,22,'#ffe0b0','Theatre stage light right');
  roomLight(stage,0,9,-42,10,18,'#ffd6a4','Theatre stage back light');
  for(const sx of [-12,12])sconce(stage,kit,sx,6,-35.5,sx<0?Math.PI/2:-Math.PI/2);
  painting(stage,kit,0,6,-43.6,4,2.4,Math.PI);
  // Performers face the audience (+z).
  const stageActors:InteriorActor[]=[];
  addActor(dynamicRoot,p,stageActors,{x:0,z:-34.6,yaw:0,role:'conduct',variant:0});
  addActor(dynamicRoot,p,stageActors,{x:-5,z:-34.4,yaw:.3,role:'piano',variant:1});
  addActor(dynamicRoot,p,stageActors,{x:3,z:-36.5,yaw:0,role:'sing',variant:2});
  addActor(dynamicRoot,p,stageActors,{x:5,z:-36.5,yaw:0,role:'sing',variant:7});
  addActor(dynamicRoot,p,stageActors,{x:-2.5,z:-37,yaw:0,role:'dance',variant:4});
  addActor(dynamicRoot,p,stageActors,{x:0.5,z:-37,yaw:0,role:'dance',variant:5});

  // ──────────────────────────── BACKSTAGE (workshop, 26 × 11 × 6 m) ─────
  floorSlab(backstage,kit,0,-49.5,26,11,'Theatre backstage floor',0,kit.wood);
  wall(backstage,kit,-13,-49.5,11,6,.3,false,'Theatre backstage west wall');
  wall(backstage,kit,13,-49.5,11,6,.3,false,'Theatre backstage east wall');
  wall(backstage,kit,0,-55,26,6,.3,true,'Theatre backstage rear wall');
  for(const rx of [-6,0,6]){
    const rope=new T.Group();rope.name='Theatre backstage fly rope';rope.position.set(rx,0,-49.5);
    backstage.add(rope);
    cylinder(rope,kit.wood,0,3,0,.02,6);
    ball(rope,kit.gilding,0,.1,0,.1,.1,.1);
    ball(rope,kit.gilding,0,5.9,0,.1,.1,.1);
  }
  box(backstage,kit.woodLight,-5,1.0,-51,2.4,.08,1.2).name='Theatre backstage prop table';
  box(backstage,kit.wood,-5,.6,-51,.1,1.2,1.2);
  box(backstage,kit.woodLight,4,1.0,-51,2.0,.08,1.0).name='Theatre backstage workbench';
  for(const [px,pz] of [[-5.5,-52.5],[4.5,-52.5]]){
    box(backstage,kit.wood,px,.3,pz,.12,1.4,.12).name='Theatre backstage costume rack';
    for(let i=0;i<4;i++)box(backstage,kit.cloth,px,1.0+i*.4,pz,.02,.7,.5);
  }
  roomLight(backstage,0,5,-49.5,12,16,'#ffd6a4','Theatre backstage light');
  sconce(backstage,kit,-12.6,4,-49.5,Math.PI/2);
  sconce(backstage,kit,12.6,4,-49.5,-Math.PI/2);
  const backstageActors:InteriorActor[]=[];
  addActor(dynamicRoot,p,backstageActors,{x:-3,z:-48,yaw:.6,role:'stagehand',variant:0});
  addActor(dynamicRoot,p,backstageActors,{x:2.5,z:-48.5,yaw:-.5,role:'stagehand',variant:3});

  // ───────────────────────────── BALCONY (tier above the hall) ──────────
  floorSlab(balcony,kit,0,-20,34,12,'Theatre balcony floor',9,kit.wood);
  box(balcony,kit.plaster,-17,11.5,-20,.3,5,12).name='Theatre balcony west wall';
  box(balcony,kit.plaster,17,11.5,-20,.3,5,12).name='Theatre balcony east wall';
  box(balcony,kit.plaster,0,11.5,-26,34,5,.3).name='Theatre balcony rear wall';
  box(balcony,kit.gilding,0,9.5,-14,34,.1,.12).name='Theatre balcony railing';
  for(let x=-16;x<=16;x+=2)box(balcony,kit.gilding,x,9.5,-14,.1,1.0,.12);
  box(balcony,kit.velvet,0,9.2,-13.9,34,.4,.08);
  const balconySeats:PropSpot[]=[];
  for(let row=0;row<3;row++)for(let seat=0;seat<8;seat++){
    balconySeats.push({x:-3.15+seat*1.05,y:9+row*.18,z:-16-row*1.6});
  }
  for(const spot of balconySeats)balconyProps.addOn(balcony,'interior-seat',spot);
  const balconyGuests:PropSpot[]=[];
  for(let i=0;i<balconySeats.length;i+=4){
    const spot=balconySeats[i];
    balconyGuests.push({x:spot.x,y:spot.y+.4,z:spot.z});
  }
  for(const spot of balconyGuests)balconyProps.addOn(balcony,'interior-guest',spot);
  chandeliers.push(chandelier(balcony,kit,0,12.5,-20,1.5));
  roomLight(balcony,0,11.5,-20,12,18,'#ffd6a4','Theatre balcony light');
  sconce(balcony,kit,-16.6,11.5,-20,Math.PI/2);
  sconce(balcony,kit,16.6,11.5,-20,-Math.PI/2);
  const balconyActors:InteriorActor[]=[];
  addActor(dynamicRoot,p,balconyActors,{x:-6,z:-15,yaw:Math.PI,role:'look',variant:2,floor:9});
  addActor(dynamicRoot,p,balconyActors,{x:6,z:-15,yaw:Math.PI,role:'look',variant:5,floor:9});
  const balconyBatches=flushProps(balconyProps);

  // Merge every room's static furniture per material, skipping instanced
  // batches (one draw per material per rigid group).
  const skip=new Set<T.Object3D>([...hallBatches,...balconyBatches]);
  for(const room of [lobby,hall,stage,backstage,balcony])batchRoom(room,skip);

  const actors=[...lobbyActors,...hallActors,...stageActors,...backstageActors,...balconyActors];
  let previous=0;
  const update=(time:number,motion:boolean)=>{
    const dt=motion?Math.max(0,Math.min(.08,time-previous)):0;previous=time;
    if(!motion)return;
    animateActors(actors,time,motion);
    for(const c of chandeliers)c.rotation.y=Math.sin(time*.4+c.position.x)*.03;
    for(const c of curtains)c.rotation.z=Math.sin(time*.6)*.008;
  };
  update(0,false);
  return {
    group,rooms:{lobby,hall,stage,backstage,balcony},actors,
    update,
    dispose(){
      ownedGeometry.forEach(g=>g.dispose());
      kit.dispose();
      actors.forEach(actor=>actor.rig.group.removeFromParent());
      group.removeFromParent();
    },
  };
}

/** Merge static meshes within a room group, skipping instanced batches. */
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
