/**
 * R35 INTERIORS D — the library interior.
 *
 * A fully built reading room the tour enters: tall instanced bookshelves
 * along the walls, a reading lounge with armchairs and a long table,
 * a librarian's desk, hanging lamps, a globe and a window of warm light.
 * The librarian and readers are animated rigid-bone rigs.
 *
 * Perf: books are a single InstancedMesh per shelf row, static furniture
 * is merged per material, and lights are shadow-less and bounded.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from '../../world/materials';
import {box, cylinder, ball, mesh, ensureIndexed} from '../../world/objects';
import {InstancedProps} from '../../world/prop-instancing';
import {
  createInteriorKit,type InteriorKit,floorSlab,wall,doorway,sconce,roomLight,
  bookTemplate,type PropSpot,flushProps,addActor,animateActors,type InteriorActor,
} from './shared';

export interface LibraryInterior{
  group:T.Group;
  room:T.Group;
  actors:InteriorActor[];
  update(time:number,motion:boolean):void;
  dispose():void;
}

/**
 * Build the library. Local layout: 26 × 18 × 7 m, entrance at z = +9.
 * Shelves line the west and east walls; the reading area sits centered.
 */
export function buildLibrary(staticRoot:T.Group,dynamicRoot:T.Group,p:Palette):LibraryInterior{
  const kit=createInteriorKit(p);
  const group=new T.Group();group.name='Library interior';
  staticRoot.add(group);
  const room=new T.Group();room.name='Library';
  group.add(room);

  const bookGeo=bookTemplate();
  const books=new InstancedProps(room);

  floorSlab(room,kit,0,0,26,18,'Library floor',0,kit.wood);
  box(room,kit.carpet,0,.012,0,26,.024,10);
  wall(room,kit,-13,0,18,7,.3,true,'Library west wall');
  wall(room,kit,13,0,18,7,.3,true,'Library east wall');
  wall(room,kit,0,9,26,7,.3,true,'Library entrance wall');
  wall(room,kit,0,-9,26,7,.3,true,'Library north wall');
  doorway(room,kit,0,9,4,6,0,'Library entrance doorway');

  // ── Tall bookshelves along west and east walls ──────────────────────
  const shelfRows:{x:number;z:number;rotation:number}[]=[];
  for(const side of [-1,1]){
    for(let s=0;s<3;s++){
      const z=-6+s*6;
      shelfRows.push({x:side*12.3,z,rotation:side<0?Math.PI/2:-Math.PI/2});
    }
  }
  for(const row of shelfRows){
    // Shelf frame: two uprights, a top and a base, plus four shelves.
    const uprightH=6.2;
    box(room,kit.wood,row.x,uprightH/2,row.z,.12,uprightH,5.4).name='Library bookshelf upright';
    box(room,kit.wood,row.x,uprightH+.1,row.z,.14,.2,5.6).name='Library bookshelf top';
    box(room,kit.wood,row.x,.1,row.z,.14,.2,5.6).name='Library bookshelf base';
    for(let shelf=0;shelf<4;shelf++){
      const sy=1.2+shelf*1.2;
      box(room,kit.woodLight,row.x,sy,row.z,.1,.08,5.2).name='Library bookshelf shelf';
      // Instanced books on this shelf row (one InstancedMesh for all shelves).
      const count=16+shelf%3*2;
      for(let b=0;b<count;b++){
        const along=-2.5+b*(5/count);
        const spot:PropSpot={x:row.x+(row.rotation>0?-1:1)*.08,y:sy+.16,z:row.z+along,s:.8+((b*7)%5)/10,ry:row.rotation};
        books.addOn(room,'interior-book',spot);
      }
    }
  }

  // ── Reading lounge: long table, armchairs, floor lamp ───────────────
  box(room,kit.woodLight,0,.75,-2,6,.5,2.4).name='Library reading table';
  box(room,kit.wood,0,1.02,-2,5.8,.04,2.2).name='Library reading table top';
  for(const [sx,sz] of [[-2.6,-1],[-2.6,-3],[2.6,-1],[2.6,-3]]){
    box(room,kit.wood,sx,.4,sz,.1,.8,.1).name='Library reading table leg';
  }
  for(const [ax,az,rot] of [[-4.5,-2,Math.PI/2],[4.5,-2,-Math.PI/2],[-2,0,0],[2,0,Math.PI]]){
    box(room,kit.velvet,ax,.5,az,.9,.7,.9).name='Library armchair';
    box(room,kit.gilding,ax,.25,az,.8,.3,.8);
    const back=box(room,kit.velvet,ax,1.0,az+(rot===0?-.45:rot===Math.PI?.45:0),.9,.8,.15);
    back.rotation.y=rot;
  }
  // Floor lamp next to the lounge.
  const floorLamp=new T.Group();floorLamp.name='Library floor lamp';floorLamp.position.set(-5.5,0,-3.5);
  room.add(floorLamp);
  cylinder(floorLamp,kit.gilding,0,2.2,0,.04,4.4);
  const shade=mesh(floorLamp,new T.ConeGeometry(.45,.5,12,1,true),kit.gilding,0,4.5,0);
  shade.material.side=T.DoubleSide;
  ball(floorLamp,kit.warmGlow,0,4.2,0,.22,.22,.22);
  // Globe on a stand near the entrance.
  cylinder(room,kit.gilding,-6,1.4,7,.06,2.4).name='Library globe stand';
  ball(room,kit.teal,-6,2.6,7,.55,.55,.55).name='Library globe';
  ball(room,kit.ivory,-6,2.6,7,.58,.58,.58).name='Library globe land';

  // ── Librarian's desk ────────────────────────────────────────────────
  box(room,kit.woodLight,6,.75,6,2.4,.5,1.2).name='Library librarian desk';
  box(room,kit.wood,6,1.02,6,2.2,.04,1.0).name='Library librarian desk top';
  box(room,kit.wood,6,.4,6,.1,.8,1.0).name='Library librarian desk leg';
  box(room,kit.wood,6,.4,5.4,.1,.8,1.0).name='Library librarian desk leg';
  // A stack of books and a reading lamp on the desk.
  for(let i=0;i<3;i++)box(room,kit.ivory,5.8,1.15+i*.1,6.4,.5,.1,.4);
  cylinder(room,kit.gilding,7.2,1.4,6.4,.04,.8).name='Library desk lamp';
  ball(room,kit.warmGlow,7.2,1.85,6.4,.16,.16,.16);

  // Lights: warm reading lights and wall sconces.
  roomLight(room,0,5,-2,14,22,'#ffd6a4','Library reading light');
  roomLight(room,6,4.5,6,10,16,'#ffd6a4','Library desk light');
  roomLight(room,-5.5,4.5,-3.5,8,14,'#ffd6a4','Library floor lamp light');
  sconce(room,kit,-12.6,4,0,Math.PI/2);
  sconce(room,kit,12.6,4,0,-Math.PI/2);
  sconce(room,kit,0,4,-8.7,Math.PI);

  // The librarian and two readers.
  const actors:InteriorActor[]=[];
  addActor(dynamicRoot,p,actors,{x:6.5,z:7.2,yaw:-Math.PI/2,role:'librarian',variant:0});
  addActor(dynamicRoot,p,actors,{x:-2,z:0.6,yaw:0,role:'reader',variant:2});
  addActor(dynamicRoot,p,actors,{x:2,z:0.6,yaw:Math.PI,role:'reader',variant:5});

  const batches=flushProps(books);
  const skip=new Set<T.Object3D>(batches);
  batchRoom(room,skip);

  let previous=0;
  const update=(time:number,motion:boolean)=>{
    const dt=motion?Math.max(0,Math.min(.08,time-previous)):0;previous=time;
    if(!motion)return;
    animateActors(actors,time,motion);
    floorLamp.rotation.z=Math.sin(time*.9)*.015;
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
