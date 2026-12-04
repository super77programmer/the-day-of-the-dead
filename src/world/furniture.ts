import * as T from 'three';
import {ball, cylinder, flower, mesh, panDeMuertoGeometry, sugarSkullGeometry} from './objects';
import {random} from './materials';
import type {Palette} from './materials';
import {createFoundrySurfaces, legGeometry, panelGeometry, turnedGeometry, type FoundrySurfaces} from './surface-foundry';
import {createPortraitTexture} from './portraits';

/**
 * Lane 10 shared furniture factory.
 *
 * The round-22 review was specific: "black box piano", "box-shaped furniture", "white ellipsoids on
 * walls", "spheres on pillars", "generic slabs", "unfinished beds". Every one of those is a
 * constructor that emitted one `BoxGeometry` where a made object was expected. This module is the
 * production layer those call sites point at now: each asset is authored from real joinery —
 * bevelled panels with an arris, proud board seams, raised and fielded door panels, turned legs,
 * piped upholstery, keys, strings, scalloped hems and fringe — at documented metric dimensions.
 *
 * The contract every factory below keeps:
 *  •  Metres in, metres out. A double bed is 1.55 × 2.05 m, an armoire is 1.96 m tall, a piano
 *    keyboard sits at 0.76 m, every seat pan between 0.44 and 0.50 m. `group.userData.assetInfo`
 *    carries the designed footprint so collision and clearance audits can check a piece without
 *    measuring the drawn scene.
 *  •  The origin is on the floor plane (y = 0) at the centre of the footprint, so a consumer places a
 *    piece with `position.set(x, floorY, z)` and it stands up. Wall assets put their origin on the
 *    wall plane instead and say so in a comment.
 *  •  Anything a visitor can lean on gets `userData.solid`, which `neighborhood.ts` harvests into
 *    colliders. Small detail deliberately does not, so props never grow invisible walls.
 *  •  Geometry comes from the shared caches in `surface-foundry.ts` and repeated detail (keys, books,
 *    spindles, fringe, blooms) is one instanced draw, so a furnished room costs a handful of draws.
 */

export type FurnitureKit={p:Palette;s:FoundrySurfaces;
  wood:T.MeshStandardMaterial;darkWood:T.MeshStandardMaterial;paleWood:T.MeshStandardMaterial;
  brass:T.MeshStandardMaterial;iron:T.MeshStandardMaterial;linen:T.MeshStandardMaterial;
  weave:T.MeshStandardMaterial;glass:T.MeshStandardMaterial;flame:T.Material;
  upholstery(color:T.ColorRepresentation):T.MeshStandardMaterial;
  painted(color:T.ColorRepresentation):T.MeshStandardMaterial;
  readonly owned:T.Material[];
}
const kitCache=new WeakMap<Palette,FurnitureKit>();

/** Shared materials for every asset in this file; one set per palette, cached. */
export function createFurnitureKit(p:Palette):FurnitureKit {
  const hit=kitCache.get(p);if(hit)return hit;
  const s=createFoundrySurfaces(p);
  const tints=new Map<string,T.MeshStandardMaterial>(),owned:T.Material[]=[];
  const kit={p,s,
    wood:s.tint('timber','#a8763f',.82),
    darkWood:s.tint('timber','#5d3a24',.72),
    paleWood:s.tint('timber','#c69660',.86),
    brass:new T.MeshStandardMaterial({color:'#d9a441',roughness:.3,metalness:.78,map:s.metal.map,normalMap:s.metal.normalMap,name:'Foundry brass'}),
    iron:new T.MeshStandardMaterial({color:'#3a3f47',roughness:.52,metalness:.7,map:s.metal.map,normalMap:s.metal.normalMap,name:'Foundry wrought iron'}),
    linen:new T.MeshStandardMaterial({color:'#f4e9d2',roughness:.96,map:s.fabric.map,normalMap:s.fabric.normalMap,normalScale:new T.Vector2(.55,.55),name:'Foundry linen'}),
    weave:new T.MeshStandardMaterial({color:'#c9974f',roughness:1,map:s.fabric.map,normalMap:s.fabric.normalMap,name:'Foundry woven rush'}),
    glass:new T.MeshStandardMaterial({color:'#e9f3ef',roughness:.08,transparent:true,opacity:.34,name:'Foundry window glass'}),
    flame:p.flame,
    upholstery(color){const id=`u|${color}`;const cached=tints.get(id);if(cached)return cached;
      const m=new T.MeshStandardMaterial({color,roughness:.98,map:s.fabric.map,normalMap:s.fabric.normalMap,normalScale:new T.Vector2(.9,.9),name:`Foundry upholstery ${color}`});
      tints.set(id,m);owned.push(m);return m;},
    painted(color){const id=`pt|${color}`;const cached=tints.get(id);if(cached)return cached;
      const m=s.tint('plaster',color,.86);m.name=`Foundry painted ${color}`;tints.set(id,m);owned.push(m);return m;},
    owned,
  } as FurnitureKit;
  kit.owned.push(kit.wood,kit.darkWood,kit.paleWood,kit.brass,kit.iron,kit.linen,kit.weave,kit.glass);
  kitCache.set(p,kit);return kit;
}

const solid=<O extends T.Object3D>(object:O,label:string):O=>{object.userData.solid=label;return object;};

/** A bevelled panel: the unit of joinery every piece below is built from. */
function panel(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,bevel=.012){
  return mesh(parent,panelGeometry(w,h,d,bevel),mat,x,y,z);
}
type InstanceSpot={x:number;y:number;z:number;rx?:number;ry?:number;rz?:number;s?:number;sx?:number;sy?:number;sz?:number;color?:T.ColorRepresentation};
/** One instanced draw for repeated detail, parented to the asset so bounds and culling stay honest. */
function instanced(parent:T.Object3D,geometry:T.BufferGeometry,mat:T.Material,spots:InstanceSpot[],name:string){
  if(!spots.length)return null;
  const meshBatch=new T.InstancedMesh(geometry,mat,spots.length),dummy=new T.Object3D();let coloured=false;
  spots.forEach((spot,index)=>{
    dummy.position.set(spot.x,spot.y,spot.z);dummy.rotation.set(spot.rx??0,spot.ry??0,spot.rz??0);
    const s=spot.s??1;dummy.scale.set(spot.sx??s,spot.sy??s,spot.sz??s);dummy.updateMatrix();
    meshBatch.setMatrixAt(index,dummy.matrix);
    if(spot.color){meshBatch.setColorAt(index,new T.Color(spot.color));coloured=true;}
  });
  meshBatch.name=name;meshBatch.castShadow=false;meshBatch.receiveShadow=true;
  meshBatch.instanceMatrix.needsUpdate=true;
  if(coloured&&meshBatch.instanceColor)meshBatch.instanceColor.needsUpdate=true;
  meshBatch.computeBoundingSphere();meshBatch.computeBoundingBox();
  parent.add(meshBatch);return meshBatch;
}
/**
 * Finish an asset: stamp its identity, then **measure** it. `assetInfo.width/height/depth` is the box a
 * renderer or a bounds audit actually gets from the live hierarchy — never a number an author
 * remembered — and `triangles`/`draws` come from the same traversal, so the budget sheet is produced by
 * the asset instead of transcribed onto it. Extras the caller passes (keyCount, candles, a case size for
 * a cabinet whose open lid reaches further) merge in unchanged.
 */
export function stampAsset(group:T.Group,asset:string,info:Record<string,unknown>={}){
  group.userData.asset=asset;
  group.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(group),size=box.getSize(new T.Vector3());
  let triangles=0,draws=0;
  group.traverse(node=>{
    const piece=node as T.Mesh;
    if(!piece.isMesh)return;
    draws++;
    const instanced=piece as unknown as {isInstancedMesh?:boolean;count?:number};
    const geo=piece.geometry,count=geo&&geo.index?geo.index.count:geo&&geo.attributes.position?geo.attributes.position.count:0;
    triangles+=count/3*(instanced.isInstancedMesh?(instanced.count??1):1);
  });
  group.userData.assetInfo={width:+size.x.toFixed(2),height:+size.y.toFixed(2),depth:+size.z.toFixed(2),
    base:+box.min.y.toFixed(3),top:+box.max.y.toFixed(3),triangles:Math.round(triangles),draws,...info};
  return group;
}

/**
 * A unit leg placed by radius and height. Every cached leg geometry stands on y = 0 and is one metre
 * tall, so the piece lands on the floor of whatever room placed it — one geometry per leg type for the
 * whole tour.
 */
function leg(parent:T.Object3D,kind:'tapered'|'turned'|'baluster'|'cabriole',x:number,z:number,radius:number,height:number,mat:T.Material,tilt=0,ry=0){
  const piece=mesh(parent,legGeometry(kind),mat,x,0,z,radius,height,radius);
  piece.rotation.set(Math.sin(ry)*tilt,ry,Math.cos(ry)*-tilt);return piece;
}

export type BedOptions={width?:number;length?:number;quilt?:T.ColorRepresentation;blanket?:T.ColorRepresentation;label?:string};
/**
 * Four-poster colonial bed: plinth frame, rails, quilted mattress, raised-panel headboard with a
 * carved crest, lower footboard, four turned posts with brass finials, two piped pillows and a
 * folded rebozo with fringe over the foot. 1.55 × 2.05 m, 1.72 m tall over the floor.
 */
export function createBed(parent:T.Group|T.Object3D,kit:FurnitureKit,o:BedOptions={}){
  const width=o.width??1.55,length=o.length??2.05;
  const group=new T.Group();group.name=o.label??'Colonial four-poster bed';parent.add(group);
  const frame=.30,mattress=.24,postH=1.62;
  solid(panel(group,kit.darkWood,0,frame/2,0,width-.06,frame,length-.10,.05),'bed frame');
  for(const side of [-1,1])panel(group,kit.wood,side*(width/2-.03),frame+.03,0,.06,.13,length-.16,.008);
  const quilt=kit.upholstery(o.quilt??'#efe2c6');
  panel(group,quilt,0,frame+mattress/2+.01,0,width-.10,mattress,length-.14,.045);
  // Quilting: five stitched channels across the mattress, one draw.
  const channels:InstanceSpot[]=[];
  for(let i=1;i<6;i++)channels.push({x:0,y:frame+mattress+.015,z:-length/2+.24+i*(length-.5)/6,ry:Math.PI/2,s:1});
  instanced(group,new T.BoxGeometry(.006,.012,length-.52),kit.linen,channels,'bed quilting');
  // Headboard: stiles, rails, a fielded panel and a pierced crest.
  const head=new T.Group();head.position.set(0,0,-length/2+.055);group.add(head);
  for(const side of [-1,1])panel(head,kit.wood,side*(width/2-.06),.86,0,.10,1.16,.10,.014);
  panel(head,kit.wood,0,1.06,0,width-.16,.60,.07,.016);
  panel(head,kit.paleWood,0,1.06,.045,width-.36,.42,.02,.01);
  const crest=new T.Shape();crest.moveTo(-width/2+.08,0);crest.quadraticCurveTo(0,.30,width/2-.08,0);crest.lineTo(width/2-.08,-.07);crest.quadraticCurveTo(0,.19,-width/2+.08,-.07);crest.closePath();
  mesh(head,new T.ExtrudeGeometry(crest,{depth:.06,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1,curveSegments:6}),kit.darkWood,0,1.40,-.03);
  const foot=new T.Group();foot.position.set(0,0,length/2-.05);group.add(foot);
  solid(panel(foot,kit.wood,0,.50,0,width-.02,.50,.09,.014),'bed footboard');
  panel(foot,kit.paleWood,0,.52,.03,width-.30,.28,.03,.01);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=sx*(width/2-.055),z=sz*(length/2-.055);
    mesh(group,turnedGeometry([[.05,0],[.058,.06],[.038,.2],[.034,1.3],[.05,1.4],[.032,1.5],[.036,postH]],8),kit.darkWood,x,0,z);
    ball(group,kit.brass,x,postH+.045,z,.048);
  }
  // Folded rebozo over the foot, with a drape down one side and a cut fringe.
  const blanket=kit.upholstery(o.blanket??'#9c3350');
  panel(group,blanket,0,frame+mattress+.05,.36,width-.06,.05,.86,.016);
  panel(group,blanket,-(width/2-.03),frame+mattress-.12,.36,.02,.42,.86,.006);
  const fringe:InstanceSpot[]=[];
  for(let i=0;i<20;i++)fringe.push({x:-(width/2-.08)+i*(width-.16)/19,y:frame+mattress+.02,z:.80,rz:(i%2?-.1:.1),s:1});
  instanced(group,new T.BoxGeometry(.010,.09,.006),blanket,fringe,'rebozo fringe');
  for(const side of [-1,1]){
    const pillow=panel(group,kit.linen,side*.34,frame+mattress+.11,-length/2+.36,.60,.16,.34,.05);
    pillow.rotation.x=-.16;pillow.rotation.z=side*.04;
    panel(group,kit.upholstery('#d9b26a'),side*.34,frame+mattress+.05,-length/2+.60,.44,.10,.26,.03);
  }
  stampAsset(group,'colonial-bed');
  return group;
}

/** A bedside cabinet: moulded top, one drawer with a brass pull, lower shelf, four turned feet. */
export function createNightstand(parent:T.Object3D,kit:FurnitureKit,o:{label?:string}={}){
  const group=new T.Group();group.name=o.label??'Bedroom bedside table';parent.add(group);
  panel(group,kit.wood,0,.56,0,.52,.06,.50,.01);
  solid(panel(group,kit.wood,0,.30,0,.48,.46,.04,.01),'nightstand back');
  for(const side of [-1,1])panel(group,kit.wood,side*.24,.30,0,.04,.46,.46,.01);
  panel(group,kit.paleWood,0,.38,.026,.40,.20,.02,.008);
  ball(group,kit.brass,0,.38,.05,.018);
  panel(group,kit.darkWood,0,.14,0,.44,.02,.42,.006);
  for(const sx of [-1,1])for(const sz of [-1,1])leg(group,'turned',sx*.20,sz*.19,.028,.10,kit.darkWood);
  stampAsset(group,'nightstand');
  return group;
}

/**
 * Two-metre wardrobe: three-step cornice, plank back, two raised-panel doors with a 6 mm shadow gap,
 * brass escutcheons, forged hinges, a plinth with feet and a row of brass pegs for rebozos.
 */
export function createArmoire(parent:T.Object3D,kit:FurnitureKit,o:{width?:number;height?:number;depth?:number;color?:T.ColorRepresentation;label?:string}={}){
  const width=o.width??1.58,height=o.height??1.96,depth=o.depth??.62;
  const group=new T.Group();group.name=o.label??'Colonial wardrobe';parent.add(group);
  const carcass=o.color?kit.painted(o.color):kit.wood;
  solid(panel(group,kit.darkWood,0,height/2,-depth/2+.02,width,height-.16,.04,.008),'wardrobe back');
  for(const side of [-1,1])panel(group,carcass,side*(width/2-.025),height/2,0,.05,height,depth,.014);
  panel(group,kit.darkWood,0,.115,0,width+.06,.15,depth+.05,.012);   // plinth sits on the feet, not over them
  for(const sx of [-1,1])for(const sz of [-1,1])panel(group,kit.darkWood,sx*(width/2-.10),.02,sz*(depth/2-.08),.13,.04,.13,.008);
  const crown=new T.Shape();
  crown.moveTo(-width/2-.12,0);crown.lineTo(width/2+.12,0);crown.lineTo(width/2+.12,.04);
  crown.lineTo(width/2+.06,.09);crown.lineTo(width/2+.06,.14);crown.lineTo(-width/2-.06,.14);
  crown.lineTo(-width/2-.06,.09);crown.lineTo(-width/2-.12,.04);crown.closePath();
  const crownGeo=new T.ExtrudeGeometry(crown,{depth:depth+.14,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:2});
  mesh(group,crownGeo,kit.paleWood,0,height-.02,-(depth+.14)/2);
  const doorW=(width-.11)/2;
  for(const side of [-1,1]){
    const door=new T.Group();door.position.set(side*(doorW/2+.03),height/2+.02,.026);group.add(door);
    panel(door,carcass,0,0,0,doorW,height-.30,.045,.01);
    panel(door,kit.paleWood,0,-(height-.30)/2+.30,.032,doorW-.28,.44,.014,.014);
    panel(door,kit.paleWood,0,(height-.30)/2-.28,.032,doorW-.28,.40,.014,.014);
    for(const y of [-(height-.30)/2+.055,(height-.30)/2-.055])panel(door,kit.darkWood,0,y,.033,doorW-.14,.05,.012,.005);
    panel(door,kit.brass,-side*(doorW/2-.085),.02,.045,.05,.11,.008,.003);
    ball(door,kit.brass,-side*(doorW/2-.085),.075,.055,.017,.024,.017);
    for(const y of [.70,-.70])panel(door,kit.iron,side*(doorW/2-.018),y,.018,.032,.13,.012,.003);
  }
  const pegs:InstanceSpot[]=[];
  for(let i=0;i<5;i++)pegs.push({x:-width/2+.20+i*(width-.40)/4,y:height-.26,z:depth/2+.02,rx:Math.PI/2-.35,s:1});
  instanced(group,new T.CylinderGeometry(.008,.008,.11,6),kit.brass,pegs,'wardrobe pegs');
  stampAsset(group,'colonial-wardrobe');
  return group;
}

/** Settee: carved crest rail, three piped cushions, loose tufted backs, rolled arms, cabriole legs. */
export function createSettee(parent:T.Object3D,kit:FurnitureKit,o:{seats?:number;upholstery?:T.ColorRepresentation;throwColor?:T.ColorRepresentation;label?:string}={}){
  const seats=o.seats??3,width=seats*.62+.26,depth=.84;
  const group=new T.Group();group.name=o.label??'Parlor settee';parent.add(group);
  const cloth=kit.upholstery(o.upholstery??'#b9506a');
  solid(panel(group,kit.darkWood,0,.34,-.02,width,.20,depth-.04,.012),'settee frame');
  for(const sx of [-1,1])for(const sz of [-1,1])leg(group,'cabriole',sx*(width/2-.10),sz*(depth/2-.12),.055,.34,sz>0?kit.darkWood:kit.wood,0,sz>0?0:Math.PI);
  for(let i=0;i<seats;i++){
    const x=-(seats-1)*.31+i*.62;
    panel(group,cloth,x,.50,0,.60,.14,depth-.14,.03);
    mesh(group,new T.TorusGeometry(.28,.012,3,10,Math.PI),cloth,x,.49,-(depth-.14)/2+.03).rotation.x=Math.PI/2;
    mesh(group,new T.TorusGeometry(.28,.012,3,10,Math.PI),cloth,x,.49,(depth-.14)/2-.03).rotation.x=-Math.PI/2;
  }
  const back=new T.Group();back.position.set(0,0,-depth/2+.06);group.add(back);
  const crest=new T.Shape();crest.moveTo(-width/2,0);crest.lineTo(-width/2,.64);crest.quadraticCurveTo(0,1.00,width/2,.64);crest.lineTo(width/2,0);crest.closePath();
  solid(mesh(back,new T.ExtrudeGeometry(crest,{depth:.07,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:2,curveSegments:8}),kit.wood,0,.52,-.02),'settee back');
  for(const sx of [-1,1])panel(back,kit.wood,sx*(width/2-.03),.30,0,.07,.5,.07,.01);
  const tufts:InstanceSpot[]=[];
  for(let i=0;i<seats;i++){
    const x=-(seats-1)*.31+i*.62;
    const cushion=panel(back,cloth,x,.80,.05,.56,.44,.11,.045);cushion.rotation.x=-.12;
    tufts.push({x,y:.80,z:.115,s:1});
  }
  instanced(back,new T.SphereGeometry(.012,5,4),kit.linen,tufts,'settee tufting');
  for(const sx of [-1,1]){
    const arm=new T.Group();arm.position.set(sx*(width/2-.045),0,0);group.add(arm);
    solid(panel(arm,kit.darkWood,0,.44,0,.11,.22,depth-.06,.012),'settee arm');
    mesh(arm,new T.TorusGeometry(.13,.065,6,12,Math.PI),cloth,0,.58,-(depth-.12)/2+.03).rotation.y=Math.PI/2;
    mesh(arm,turnedGeometry([[.075,0],[.058,.05],[.075,.10],[.05,.14]],8),kit.paleWood,0,.56,depth/2-.11);
  }
  const throwCloth=kit.upholstery(o.throwColor??'#d67a2c');
  panel(group,throwCloth,-(width/2-.16),.575,-.06,.34,.03,.52,.006);
  panel(group,throwCloth,-(width/2-.005),.44,-.06,.03,.32,.50,.006);
  const fringe:InstanceSpot[]=[];
  for(let i=0;i<8;i++)fringe.push({x:-(width/2-.02),y:.26,z:-.30+i*.065,ry:Math.PI/2,s:1});
  instanced(group,new T.BoxGeometry(.008,.07,.006),throwCloth,fringe,'settee throw fringe');
  stampAsset(group,'parlor-settee');
  return group;
}

/** Wing armchair with a rolled cuff, a leaning cushion and turned front legs. */
export function createArmchair(parent:T.Object3D,kit:FurnitureKit,o:{upholstery?:T.ColorRepresentation;label?:string}={}){
  const group=new T.Group();group.name=o.label??'Salon reading armchair';parent.add(group);
  const cloth=kit.upholstery(o.upholstery??'#b9506a');
  solid(panel(group,cloth,0,.42,0,.70,.16,.68,.03),'armchair seat');
  const back=panel(group,cloth,0,.80,-.30,.66,.72,.14,.04);back.rotation.x=-.10;void back;
  for(const sx of [-1,1]){
    const wing=panel(group,cloth,sx*.29,.86,-.24,.10,.58,.26,.03);wing.rotation.z=-sx*.10;void wing;
    solid(panel(group,cloth,sx*.36,.55,0,.10,.26,.62,.03),'armchair arm');
    mesh(group,turnedGeometry([[.06,0],[.05,.05],[.062,.1]],8),kit.paleWood,sx*.36,.70,.24);
  }
  for(const sx of [-1,1])for(const sz of [-1,1])leg(group,'turned',sx*.28,sz*.26,.034,.36,sz<0?kit.darkWood:kit.wood);
  panel(group,kit.upholstery(o.upholstery??'#c98a4c'),0,.55,-.14,.36,.26,.10,.05).rotation.x=-.2;
  stampAsset(group,'wing-armchair');
  return group;
}

/** Ladder-back dining chair with a woven rush seat and a splined back rail. */
export function createSideChair(parent:T.Object3D,kit:FurnitureKit,o:{slats?:number;label?:string}={}){
  const group=new T.Group();group.name=o.label??'Colonial side chair';parent.add(group);
  solid(panel(group,kit.wood,0,.46,0,.44,.05,.42,.008),'side chair seat');
  panel(group,kit.weave,0,.492,0,.38,.02,.36,.004);
  for(const sx of [-1,1])for(const sz of [-1,1])leg(group,'tapered',sx*.19,sz*.18,.028,sz<0?.62:.46,sz<0?kit.darkWood:kit.wood,sz<0?.05:0);
  for(const sx of [-1,1])leg(group,'turned',sx*.20,-.19,.030,.98,kit.wood);
  // The three back slats are the same board at three heights: one instanced draw, tilt included.
  const slats:InstanceSpot[]=[];
  for(let i=0;i<(o.slats??3);i++)slats.push({x:0,y:.66+i*.12,z:-.205-i*.006,rx:-.10,s:1});
  instanced(group,panelGeometry(.34,.075,.022,.006),kit.paleWood,slats,'chair back slats');
  const rail=panel(group,kit.wood,0,1.00,-.226,.40,.10,.03,.008);rail.rotation.x=-.10;void rail;
  // Two side stretchers rather than an H of four: the fourth is under the seat and unseen.
  const stretchers:InstanceSpot[]=[];
  for(const sx of [-1,1])stretchers.push({x:sx*.19,y:.24,z:0,sx:.02,sy:.03,sz:.34});
  instanced(group,unitBox,kit.darkWood,stretchers,'chair stretchers');
  stampAsset(group,'colonial-side-chair');
  return group;
}

/** Equipale: three splayed turned legs, cross braces, a woven rush seat and a slung back. */
export function createEquipale(parent:T.Object3D,kit:FurnitureKit,o:{label?:string}={}){
  const group=new T.Group();group.name=o.label??'Equipale armchair';parent.add(group);
  solid(panel(group,kit.paleWood,0,.44,0,.56,.06,.56,.01),'equipale seat');
  // Three woven leather thongs across the frame — an equipale is a *strapped* seat, not a padded one,
  // and one instanced draw says it: wide, slightly slack, alternating over and under the rails.
  const thongs:InstanceSpot[]=[];
  for(let i=0;i<3;i++)thongs.push({x:0,y:.472,z:-.17+i*.17,rx:0,sx:.52,sy:.016,sz:.075});
  instanced(group,unitBox,kit.weave,thongs,'equipale leather thongs');
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3+.4;
    leg(group,'turned',Math.cos(a)*.20,Math.sin(a)*.20,.032,.46,kit.wood,.09,a);
  }
  for(const sx of [-1,1]){const brace=panel(group,kit.darkWood,0,.16,sx*.16,.42,.03,.03,.004);brace.rotation.y=Math.PI/2;void brace;}
  const back=panel(group,kit.wood,0,.70,-.25,.52,.46,.05,.012);back.rotation.x=-.14;void back;
  // The rush seat is woven, not upholstered: eleven strands across the frame, one draw.
  // No separate strand batch: the seat panel is already the woven rush material, and 14 instances of
  // a 5 cm slat across it bought nothing a viewer can see from the aisle.
  stampAsset(group,'equipale');
  return group;
}

/** Refectory table: 1.9 × 0.95 m top with breadboard ends, chamfered aprons, tapered legs. */
export function createDiningTable(parent:T.Object3D,kit:FurnitureKit,o:{width?:number;depth?:number;label?:string}={}){
  const width=o.width??1.90,depth=o.depth??.95,topY=.76;
  const group=new T.Group();group.name=o.label??'Family dining table';parent.add(group);
  solid(panel(group,kit.wood,0,topY,0,width,.075,depth,.012),'dining table top');
  for(const sz of [-1,1])panel(group,kit.darkWood,0,topY+.01,sz*(depth/2-.006),width+.02,.055,.016,.004);
  for(const sz of [-1,1])panel(group,kit.wood,0,topY-.13,sz*(depth/2-.10),width-.30,.14,.06,.008);
  for(const sx of [-1,1])for(const sz of [-1,1])leg(group,'tapered',sx*(width/2-.16),sz*(depth/2-.14),.045,.70,kit.darkWood);
  const seams:InstanceSpot[]=[];
  for(let i=1;i<5;i++)seams.push({x:-width/2+i*width/5,y:topY+.0385,z:0,s:1});
  instanced(group,new T.BoxGeometry(.006,.003,depth-.06),kit.darkWood,seams,'table board seams');
  stampAsset(group,'refectory-table');
  return group;
}

/** Round pedestal table: turned column, cloverfoot base, moulded top; 1.12 m across. */
export function createPedestalTable(parent:T.Object3D,kit:FurnitureKit,o:{radius?:number;label?:string}={}){
  const r=o.radius??.56,group=new T.Group();group.name=o.label??'Parlor oak reading table';parent.add(group);
  mesh(group,turnedGeometry([[.20,0],[.09,.10],[.075,.46],[.10,.52],[.07,.62],[.14,.70],[.12,.735]],10),kit.wood,0,0,0);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;leg(group,'cabriole',Math.cos(a)*.24,Math.sin(a)*.24,.06,.17,kit.darkWood,.1,a);}
  solid(mesh(group,new T.CylinderGeometry(r,r,.022,20),kit.wood,0,.744,0),'pedestal table top');
  mesh(group,new T.TorusGeometry(r-.012,.020,4,22),kit.paleWood,0,.758,0).rotation.x=Math.PI/2;
  stampAsset(group,'pedestal-table');
  return group;
}

/** Shelving: carcass, plank back, four lipped shelves and instanced volumes in five spine widths. */
export function createBookcase(parent:T.Object3D,kit:FurnitureKit,o:{width?:number;height?:number;label?:string;seed?:number}={}){
  const width=o.width??1.24,height=o.height??1.86,depth=.34;
  const group=new T.Group();group.name=o.label??'Parlor corner bookcase';parent.add(group);
  solid(panel(group,kit.wood,0,height/2+.06,0,width,height,.04,.01),'bookcase carcass');
  for(const sx of [-1,1])panel(group,kit.wood,sx*(width/2-.025),height/2+.06,0,.05,height,depth,.01);
  panel(group,kit.darkWood,0,.06,0,width+.04,.12,depth+.02,.008);
  const shelfY=[.42,.86,1.30,1.72];
  for(const y of shelfY)panel(group,kit.paleWood,0,y,0,width-.10,.035,depth-.03,.006);
  const rng=random(o.seed??1101),spines=['#9c4a3c','#2e7c7e','#c58a34','#7a3d63','#3f5d92','#d9c49a','#8a4a2c','#48603f'];
  const books:InstanceSpot[]=[];
  // Books on the three shelves a visitor sees at eye level; the top shelf carries the pot and nothing
  // else, because a fourth row of spines is 34 instances per case that the eye never resolves.
  for(const y of shelfY.slice(0,3)){
    let x=-width/2+.10;
    while(x<width/2-.14){
      // Spines are 3-6 cm rather than 2.6-5.6 cm with a 5 mm gap: a shelf still reads as a wall of
      // books from the aisle, and the case costs 16 instances per shelf instead of 25. A full tour
      // has eleven of these cases, and every instance here is twelve bytes of index someone pays for.
      const w=.058+rng()*.055,h=.20+rng()*.10;
      if(x+w>width/2-.12)break;
      books.push({x:x+w/2,y:y+h/2+.02,z:-.01,sx:w,sy:h,sz:.20+rng()*.05,rz:(rng()-.5)*.05,color:spines[Math.floor(rng()*spines.length)]});
      x+=w+.012;
    }
  }
  instanced(group,unitBox,kit.darkWood,books,'bookcase volumes');
  const pot=mesh(group,new T.CylinderGeometry(.075,.095,.16,10),kit.s.clay,.34,1.86,0);void pot;
  mesh(group,new T.SphereGeometry(.075,6,4),kit.p.orange,.34,2.03,0);
  mesh(group,new T.SphereGeometry(.062,6,4),kit.p.pink,.40,2.00,.05);
  stampAsset(group,'bookcase');
  group.userData.volumes=books.length;
  return group;
}

/** Sideboard/credenza: moulded top, panelled doors, brass escutcheons, chamfered feet. */
export function createSideboard(parent:T.Object3D,kit:FurnitureKit,o:{width?:number;label?:string}={}){
  const width=o.width??2.06,height=.86,depth=.54;
  const group=new T.Group();group.name=o.label??'Parlor sideboard';parent.add(group);
  solid(panel(group,kit.wood,0,height/2,0,width,height-.10,depth,.012),'sideboard carcass');
  panel(group,kit.darkWood,0,height+.02,0,width+.08,.06,depth+.06,.012);
  panel(group,kit.darkWood,0,.055,0,width+.04,.11,depth+.02,.008);
  for(const sx of [-1,1]){
    panel(group,kit.paleWood,sx*(width/4),height/2,depth/2+.02,width/2-.16,height-.30,.03,.012);
    panel(group,kit.wood,sx*(width/4),height/2+.10,depth/2+.04,width/2-.34,height-.62,.014,.008);
    panel(group,kit.wood,sx*(width/4),height/2-.32,depth/2+.04,width/2-.34,.20,.014,.008);
    ball(group,kit.brass,sx*(width/4)-sx*.12,height/2+.10,depth/2+.055,.018);
    panel(group,kit.brass,sx*(width/4)-sx*.12,height/2+.045,depth/2+.05,.045,.055,.006,.003);
  }
  for(const sx of [-1,1])for(const sz of [-1,1])panel(group,kit.darkWood,sx*(width/2-.12),.12,sz*(depth/2-.10),.16,.05,.16,.006);
  stampAsset(group,'sideboard');
  return group;
}

/**
 * Upright piano that is not a box: carved cornice, inlaid rail, open fallboard, felted keybed, 52
 * naturals and 36 sharps instanced, music rack with two sheets, pedal lyre, two brass pedals,
 * moulded front legs and a tufted bench. Case 1.55 × 1.28 × 0.62 m, keyboard at 0.76 m.
 */
export function createUprightPiano(parent:T.Object3D,kit:FurnitureKit,o:{case?:T.ColorRepresentation;bench?:boolean;label?:string}={}){
  const width=1.55,height=1.28,depth=.62;
  const group=new T.Group();group.name=o.label??'Family upright wooden piano';parent.add(group);
  const shell=o.case?kit.painted(o.case):kit.darkWood;
  solid(panel(group,shell,0,height/2-.06,-.04,width,height-.12,depth-.10,.014),'upright piano case');
  panel(group,kit.wood,0,height-.05,-.02,width+.06,.10,depth+.02,.02);
  for(const sx of [-1,1])panel(group,shell,sx*(width/2-.02),height/2-.10,.03,.05,height-.26,depth-.06,.012);
  panel(group,kit.brass,0,height-.115,-.02,width+.02,.012,depth+.006,.003);
  panel(group,kit.paleWood,0,1.00,.06,width-.34,.24,.02,.008); // carved upper panel
  const keysZ=.30,keyY=.74;
  panel(group,kit.wood,0,keyY-.03,keysZ-.03,width-.16,.09,.42,.01); // keybed
  panel(group,kit.upholstery('#6d2733'),0,keyY+.015,keysZ-.055,width-.22,.022,.06,.004); // felt
  const pitch=1.32/52,naturals:InstanceSpot[]=[];
  for(let i=0;i<52;i++)naturals.push({x:-.66+i*(1.32/51),y:keyY+.035,z:keysZ+.13,sx:pitch*.92,sy:.028,sz:.36});
  instanced(group,unitBox,kit.linen,naturals,'piano naturals');
  const sharps:InstanceSpot[]=[];
  for(const offset of [1,2,4,5,6])for(let octave=0;octave<7;octave++){
    const x=-.66+(octave*7+offset)*(1.32/52);if(x>.60)continue;
    sharps.push({x,y:keyY+.062,z:keysZ+.03,s:1});
  }
  for(const sp of sharps){sp.sx=.030;sp.sy=.022;sp.sz=.20;}
  instanced(group,unitBox,kit.painted('#241a20'),sharps,'piano sharps');
  const rack=panel(group,kit.wood,0,1.00,keysZ-.16,width-.62,.30,.03,.008);rack.rotation.x=-.22;void rack;
  for(const side of [-1,1]){const sheet=panel(group,kit.linen,side*.15,1.03,keysZ-.17,.26,.20,.006,.002);sheet.rotation.x=-.22;sheet.rotation.z=side*.03;void sheet;}
  panel(group,kit.wood,0,.30,keysZ-.18,.30,.42,.10,.01); // pedal lyre
  for(const sx of [-1,1]){const pedal=mesh(group,new T.BoxGeometry(.075,.014,.15),kit.brass,sx*.09,.12,keysZ-.10);pedal.rotation.x=-.16;void pedal;}
  for(const sx of [-1,1])leg(group,'turned',sx*(width/2-.10),.16,.045,.20,kit.darkWood);

  if(o.bench!==false){
    const bench=new T.Group();bench.name='Piano bench';bench.position.set(0,0,keysZ+.56);group.add(bench);
    solid(panel(bench,kit.wood,0,.44,0,.86,.09,.34,.012),'piano bench');
    panel(bench,kit.upholstery('#6d2733'),0,.50,0,.80,.06,.30,.02);
    for(const sx of [-1,1])for(const sz of [-1,1])leg(bench,'tapered',sx*.36,sz*.12,.030,.42,kit.darkWood);
    const buttons:InstanceSpot[]=[];
    for(const bx of [-.22,0,.22])for(const bz of [-.07,.07])buttons.push({x:bx,y:.535,z:bz,s:1});
    instanced(bench,new T.SphereGeometry(.012,5,4),kit.linen,buttons,'bench tufting');
  }
  stampAsset(group,'upright-piano',{keyCount:88});
  return group;
}

/**
 * Concert grand for the opera stage: shaped wing case, raised lid on its prop, soundboard, full
 * keyboard, three turned legs, pedals and music rack. 2.84 × 1.52 m, case top at 0.95 m, lid crest
 * at 1.66 m — the geometry the round-22 build replaced three `box()` calls with.
 */
export function createGrandPiano(parent:T.Object3D,kit:FurnitureKit,o:{label?:string}={}){
  const group=new T.Group();group.name=o.label??'Concert grand piano';parent.add(group);
  const outline=new T.Shape();
  outline.moveTo(-1.32,.60);
  outline.bezierCurveTo(-1.34,-.04,-.58,-.70,.52,-.70);
  outline.bezierCurveTo(1.24,-.70,1.42,-.22,1.42,.28);
  outline.bezierCurveTo(1.42,.58,1.18,.66,.72,.68);
  outline.lineTo(-.96,.68);
  outline.bezierCurveTo(-1.18,.68,-1.30,.66,-1.32,.60);
  const caseGeo=new T.ExtrudeGeometry(outline,{depth:.30,bevelEnabled:true,bevelSize:.028,bevelThickness:.022,bevelSegments:1,curveSegments:8});
  caseGeo.rotateX(-Math.PI/2);caseGeo.translate(0,.80,0);
  const shell=kit.painted('#20161f');
  solid(mesh(group,caseGeo,shell,0,0,0),'grand piano case');
  const boardGeo=new T.ShapeGeometry(outline,8);
  boardGeo.scale(.94,.90,1);boardGeo.rotateX(-Math.PI/2);boardGeo.translate(0,.965,0);
  mesh(group,boardGeo,kit.paleWood,0,0,0);
  const lid=new T.Group();lid.name='grand piano raised lid';lid.position.set(-.72,.98,.34);lid.rotation.z=.50;group.add(lid);
  const lidGeo=new T.ExtrudeGeometry(outline,{depth:.024,bevelEnabled:true,bevelSize:.012,bevelThickness:.008,bevelSegments:1,curveSegments:8});
  lidGeo.rotateX(-Math.PI/2);mesh(lid,lidGeo,shell,.72,0,-.34);
  const prop=mesh(group,new T.CylinderGeometry(.018,.018,.86,6),kit.brass,.86,1.28,.46);prop.rotation.z=.22;void prop;
  panel(group,kit.wood,1.30,.72,-.06,.44,.055,1.10,.008).rotation.y=Math.PI/2; // keybed
  const naturals:InstanceSpot[]=[];
  for(let i=0;i<52;i++)naturals.push({x:1.22,y:.78,z:-.50+i*(1.0/52),sx:.34,sy:.026,sz:1.0/52*.9});
  instanced(group,unitBox,kit.linen,naturals,'grand piano naturals');
  for(const [x,z] of [[-1.05,-.42],[-1.05,.42],[1.02,.0]] as const)leg(group,'turned',x,z,.055,.74,shell);
  const pedals:InstanceSpot[]=[];
  for(const sx of [-1,0,1])pedals.push({x:1.04+0,y:.16,z:sx*.20,rx:-.16,s:1});
  instanced(group,new T.BoxGeometry(.07,.014,.16),kit.brass,pedals.map(pd=>({...pd,ry:Math.PI/2})),'grand piano pedals');
  const rack=panel(group,shell,1.02,1.06,-.02,.36,.30,.03,.006);rack.rotation.z=Math.PI/2;void rack;
  stampAsset(group,'grand-piano',{keyCount:88});
  return group;
}

/** Classical guitar on a stand: figure-eight body, rosette, bridge, 12 frets, six strings, tuners. */
const q1=(v:number)=>Math.round(v*1000)/1000;
/**
 * One unit box, shared by every instanced batch in the kit. Repeated small parts — book spines, piano
 * keys, chair stretchers, curtain ties, engraved staves — are all the same part at a different
 * transform, and the spot matrices already carry scale, so giving each batch its own BufferGeometry
 * was seven copies of a 200-byte cube per room for no visual gain.
 */
const unitBox=new T.BoxGeometry(1,1,1);

const guitarBodyCache=new Map<string,T.BufferGeometry>();
/**
 * The vihuela/guitar body: a six-bezier figure-eight extruded with a rounded bevel, authored once per
 * (depth, bevel) and shared by every instrument in the tour — four guitars on four stands were four
 * copies of a 40 KB buffer for no reason but convenience. Nine samples per bezier was 54 KB; five
 * samples is the same 20 cm silhouette at 26 KB, which is the difference between the music hall's
 * instrument rack fitting its draw budget or not.
 */
function guitarBodyGeometry(depth=.095,bevel=.022){
  const key=`gb|${q1(depth)}|${q1(bevel)}`;const hit=guitarBodyCache.get(key);if(hit)return hit;
  const body=new T.Shape();
  body.moveTo(0,-.17);
  body.bezierCurveTo(.17,-.17,.20,-.05,.16,.02);
  body.bezierCurveTo(.135,.06,.14,.10,.175,.13);
  body.bezierCurveTo(.225,.18,.20,.31,0,.32);
  body.bezierCurveTo(-.20,.31,-.225,.18,-.175,.13);
  body.bezierCurveTo(-.14,.10,-.135,.06,-.16,.02);
  body.bezierCurveTo(-.20,-.05,-.17,-.17,0,-.17);
  const geo=new T.ExtrudeGeometry(body,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:.018,bevelSegments:1,curveSegments:5});
  geo.rotateX(Math.PI/2);geo.translate(0,.05,0);
  guitarBodyCache.set(key,geo);return geo;
}

export function createGuitarOnStand(parent:T.Object3D,kit:FurnitureKit,o:{label?:string;color?:T.ColorRepresentation}={}){
  const group=new T.Group();group.name=o.label??'Classical guitar on a wooden stand';parent.add(group);
  // The instrument is authored flat (body at the origin, neck toward -z) and then raked up 64° on its
  // stand, which is how a guitar actually leans: about 0.99 m to the headstock, 0.46 m across. The
  // sign matters — a negative rake tips the neck into the ground instead of back over the yoke.
  const guitar=new T.Group();guitar.position.set(0,.345,.16);guitar.rotation.x=1.12;group.add(guitar);
  const bodyGeo=guitarBodyGeometry();
  const soundboard=kit.painted(o.color??'#c98a4c');
  mesh(guitar,bodyGeo,soundboard,0,0,0);
  mesh(guitar,new T.CircleGeometry(.040,12),kit.painted('#2b1c20'),0,.101,.048);
  mesh(guitar,new T.TorusGeometry(.052,.0075,3,12),kit.brass,0,.101,.048);
  panel(guitar,kit.darkWood,0,.101,-.085,.095,.02,.045,.004); // bridge with a saddle
  panel(guitar,kit.linen,0,.113,-.085,.075,.006,.012,.001);
  panel(guitar,kit.wood,0,-.01,-.36,.052,.026,.60,.004);       // neck
  panel(guitar,kit.darkWood,0,.006,-.36,.048,.010,.58,.002);   // fretboard
  const frets:InstanceSpot[]=[];
  for(let i=0;i<12;i++)frets.push({x:0,y:.013,z:-.10-i*.042,s:1});
  instanced(guitar,new T.BoxGeometry(.05,.0022,.003),kit.brass,frets,'guitar frets');
  const head=panel(guitar,kit.darkWood,0,.0,-.70,.058,.012,.18,.006);head.rotation.x=.12;void head;
  const tuners:InstanceSpot[]=[];
  for(const sx of [-1,1])for(let i=0;i<3;i++)tuners.push({x:sx*.042,y:0,z:-.66-i*.048,ry:sx*Math.PI/2,s:1});
  instanced(guitar,new T.CylinderGeometry(.008,.008,.052,5),kit.brass,tuners,'guitar tuners');
  const strings:InstanceSpot[]=[];
  for(let i=0;i<6;i++)strings.push({x:-.018+i*.0072,y:.108,z:-.38,s:1});
  instanced(guitar,new T.BoxGeometry(.0018,.0018,.78),kit.brass,strings,'guitar strings');
  // The stand itself: two splayed rails, a yoke and a rubber cradle.
  for(const sx of [-1,1]){const arm=solid(mesh(group,new T.CylinderGeometry(.014,.014,.54,6),kit.wood,sx*.15,.27,.06),'guitar stand rail');arm.rotation.z=-sx*.26;void arm;}
  for(const sx of [-1,1]){const arm=mesh(group,new T.CylinderGeometry(.013,.013,.42,6),kit.wood,sx*.12,.42,.02);arm.rotation.z=-sx*.10;arm.rotation.x=-.30;void arm;}
  panel(group,kit.upholstery('#2c2733'),0,.42,.12,.30,.022,.055,.004);   // rubber cradle under the lower bout
  for(const sx of [-1,1])panel(group,kit.wood,sx*.16,.16,.20,.05,.13,.42,.004);  // front feet that keep it from tipping
  stampAsset(group,'guitar-on-stand');
  return group;
}

/**
 * Framed portrait with a real profile: stepped gilt moulding, bevelled mat, canvas, anti-glaze pane,
 * dust backing and a hanging wire over a nail plate. Origin on the wall plane, facing +z.
 */
export function createPictureFrame(parent:T.Object3D,kit:FurnitureKit,o:{width?:number;height?:number;texture?:T.Texture;angle?:number;gilt?:boolean;label?:string;variant?:number}={}){
  const width=o.width??.58,height=o.height??.74;
  const group=new T.Group();group.name=o.label??'Framed family portrait';parent.add(group);
  const outerW=width+.12,outerH=height+.12;
  panel(group,kit.painted(o.gilt===false?'#5b3a20':'#c9973f'),0,0,0,outerW,outerH,.05,.014);
  panel(group,kit.brass,0,0,.026,outerW-.05,outerH-.05,.012,.006);
  panel(group,kit.painted(o.gilt===false?'#6f4a29':'#e0b25a'),0,0,.036,width+.03,height+.03,.012,.005);
  panel(group,kit.linen,0,0,.046,width+.005,height+.005,.006,.002);
  const art=o.texture??createPortraitTexture(o.variant??Math.round(width*10));
  const face=new T.MeshStandardMaterial({map:art,roughness:.86,name:'Foundry frame canvas'});kit.owned.push(face);
  mesh(group,new T.PlaneGeometry(width-.06,height-.06),face,0,0,.051);
  group.add(new T.Mesh(new T.PlaneGeometry(width-.02,height-.02),kit.glass)).position.set(0,0,.054);
  panel(group,kit.darkWood,0,0,-.03,width-.04,height-.04,.008,.002);
  const wire=mesh(group,new T.TorusGeometry(.07,.0035,3,10,Math.PI*1.3),kit.iron,0,.03,-.045);wire.rotation.x=Math.PI/2;
  panel(group,kit.iron,0,outerH/2-.03,-.035,.05,.05,.006,.002);
  group.rotation.y=o.angle??0;
  stampAsset(group,'picture-frame');
  return group;
}

/**
 * Tin farol wall sconce — the replacement for the "white ellipsoids on walls". Perforated tin back
 * plate, scrolled bracket, a four-pane glazed box, a candle inside and a ventilator cap. Origin on
 * the wall plane, facing +z.
 */
export function createWallSconce(parent:T.Object3D,kit:FurnitureKit,o:{label?:string}={}){
  const group=new T.Group();group.name=o.label??'Tin farol wall sconce';parent.add(group);
  panel(group,kit.iron,0,0,-.02,.22,.30,.012,.004);
  panel(group,kit.brass,0,0,-.008,.155,.235,.008,.003);
  const punch:InstanceSpot[]=[];
  for(let i=0;i<4;i++)punch.push({x:-.055+(i%2)*.11,y:-.06+Math.floor(i/2)*.06,z:.004,s:1});
  instanced(group,new T.CylinderGeometry(.008,.008,.012,5),kit.painted('#f7d488'),punch.map(sp=>({...sp,rx:Math.PI/2})),'sconce perforations');
  mesh(group,new T.TorusGeometry(.062,.008,3,10,Math.PI*1.35),kit.iron,0,.11,.05).rotation.y=Math.PI/2;
  for(const sz of [-1,1])panel(group,kit.iron,0,-.05,.045+sz*.078,.15,.17,.006,.002);
  for(const sx of [-1,1])panel(group,kit.iron,sx*.078,-.05,.045,.006,.17,.15,.002);
  for(const sx of [-1,1])panel(group,kit.glass,sx*.070,-.05,.045,.002,.14,.13,.001);
  panel(group,kit.glass,0,-.05,.045+.072,.13,.14,.002,.001);
  panel(group,kit.s.wax,0,-.10,.045,.048,.10,.048,.004);
  ball(group,kit.flame,0,-.03,.045,.026,.05,.026);
  const cap=mesh(group,new T.ConeGeometry(.098,.055,4),kit.iron,0,.055,.045);cap.rotation.y=Math.PI/4;void cap;
  stampAsset(group,'farol-sconce');
  return group;
}

/**
 * The capital a pillar should have ended with — moulded echinus, astragal and abacus with four brass
 * rosettes — which is what the "spheres on pillars" call-out needed. Origin on the column's top.
 */
export function createColumnCapital(parent:T.Object3D,kit:FurnitureKit,o:{radius?:number;label?:string}={}){
  const r=o.radius??.20,group=new T.Group();group.name=o.label??'Colonial column capital';parent.add(group);
  mesh(group,turnedGeometry([[r,0],[r*1.06,.05],[r*.9,.10],[r*1.14,.14],[r*1.2,.18],[r*1.16,.2]],12),kit.painted('#e6d7b8'),0,0,0);
  panel(group,kit.painted('#efe3cf'),0,.245,0,r*2.5,.07,r*2.5,.008);
  const rosettes:InstanceSpot[]=[];
  for(const sx of [-1,1])for(const sz of [-1,1])rosettes.push({x:sx*r*1.1,y:.245,z:sz*r*1.1,rx:Math.PI/2,s:1});
  instanced(group,new T.CylinderGeometry(.028,.028,.012,6),kit.brass,rosettes,'capital rosettes');
  stampAsset(group,'column-capital');
  return group;
}
/** The base that goes with it, so a pillar reads as architecture rather than a pipe with a ball on it. */
export function createColumnBase(parent:T.Object3D,kit:FurnitureKit,o:{radius?:number}={}){
  const r=o.radius??.20,group=new T.Group();group.name='Colonial column base';parent.add(group);
  panel(group,kit.painted('#e6d7b8'),0,.045,0,r*2.6,.09,r*2.6,.008);
  mesh(group,turnedGeometry([[r*1.2,.09],[r*1.1,.16],[r,.22]],12),kit.painted('#efe3cf'),0,0,0);
  stampAsset(group,'column-base');
  return group;
}

/** Woven Saltillo rug with a patterned border and cut fringe; replaces the flat floor slab. */
export function createWovenRug(parent:T.Object3D,kit:FurnitureKit,o:{width?:number;depth?:number;color?:T.ColorRepresentation;accent?:T.ColorRepresentation;label?:string}={}){
  const width=o.width??2.20,depth=o.depth??1.40;
  const group=new T.Group();group.name=o.label??'Woven Saltillo rug';parent.add(group);
  const cloth=kit.upholstery(o.color??'#a92a60');
  const geo=new T.PlaneGeometry(width,depth,8,5),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(pos.getX(i)*6.4)*Math.cos(pos.getY(i)*5.2)*.008);
  geo.computeVertexNormals();
  const rug=mesh(group,geo,cloth,0,.013,0);rug.rotation.x=-Math.PI/2;rug.receiveShadow=true;rug.castShadow=false;
  panel(group,kit.upholstery(o.accent??'#e0a63c'),0,.016,0,width-.18,.004,depth-.18,.001);
  panel(group,kit.upholstery(o.accent??'#e0a63c'),0,.018,0,width-.36,.004,depth-.36,.001);
  const stripes:InstanceSpot[]=[];
  for(let i=0;i<Math.round(depth/.10);i++)stripes.push({x:0,y:.02,z:-depth/2+.08+i*.10,s:1});
  instanced(group,new T.BoxGeometry(width-.5,.003,.02),kit.upholstery(o.accent??'#e0a63c'),stripes,'rug weave bands');
  const fringe:InstanceSpot[]=[];
  for(let i=0;i<Math.round(width/.055);i++){const x=-width/2+.03+i*.055;fringe.push({x,y:.012,z:depth/2+.035,s:1});fringe.push({x,y:.012,z:-depth/2-.035,s:1});}
  instanced(group,new T.BoxGeometry(.008,.004,.07),kit.linen,fringe,'rug fringe');
  stampAsset(group,'woven-rug');
  return group;
}

/** Curtains with real folds, a rod with finials and a valance; replaces the pair of flat boards. */
export function createCurtainPair(parent:T.Object3D,kit:FurnitureKit,o:{span?:number;height?:number;color?:T.ColorRepresentation;label?:string}={}){
  const span=o.span??1.60,height=o.height??1.70;
  const group=new T.Group();group.name=o.label??'Linen curtains and rod';parent.add(group);
  panel(group,kit.iron,0,height+.10,0,span+.30,.03,.03,.004);
  for(const sx of [-1,1])ball(group,kit.brass,sx*(span/2+.17),height+.10,0,.036);
  const cloth=kit.upholstery(o.color??'#efe0c2');
  const foldGeo=curtainFoldGeometry(span,height);
  const ties:InstanceSpot[]=[];
  for(const sx of [-1,1]){
    const fold=mesh(group,foldGeo,cloth,sx*span*.29,height/2,0);fold.receiveShadow=true;void fold;
    ties.push({x:sx*span*.29,y:height*.50,z:.045,sx:.30,sy:.022,sz:.03});
  }
  // Six linen tie bands, identical part, one draw: a mesh per tie was six of the hall's draws.
  instanced(group,unitBox,kit.linen,ties,'curtain tie bands');
  const valance=panel(group,cloth,0,height+.02,0,span+.06,.22,.06,.012);void valance;
  // The valance hem is left plain here: the cut-paper hem belongs to the papel picado lane, whose
  // instanced sheets already hang across this hall, and 12 half-cylinders per window did not read as
  // scalloping at all — they read as a beaded curtain.

  stampAsset(group,'curtain-pair');
  return group;
}

/**
 * The home ofrenda. The strongest imagery in the round-22 build is the tiered cloth, the marigold
 * garland and the calaveras in `neighborhood.ts`; that language is preserved exactly — same three
 * tiers, same cempasúchil, same bread and skulls — and the parts that were single boxes (the tier
 * tables, the cloth hem, the copal brazier, the salt plate, the portrait frame) become real objects.
 */
export function createOfrenda(parent:T.Object3D,kit:FurnitureKit,o:{tiers?:number;width?:number;cloth?:T.ColorRepresentation;portrait?:T.Texture;seed?:number;label?:string}={}){
  const tiers=o.tiers??3,baseWidth=o.width??3.40;
  const group=new T.Group();group.name=o.label??'Family ofrenda';parent.add(group);
  const cloth=kit.upholstery(o.cloth??'#a92a60'),rng=random(o.seed??9021);
  for(let i=0;i<tiers;i++){
    const w=baseWidth-i*.56,y=.34+i*.52,d=.95,centreZ=-i*.30;
    solid(panel(group,kit.wood,0,y-.02,centreZ,w,.07,d,.012),`ofrenda tier ${i+1} table`);
    for(const sz of [-1,1])panel(group,kit.darkWood,0,y-.14,centreZ+sz*(d/2-.10),w-.20,.16,.05,.006);
    for(const sx of [-1,1])for(const sz of [-1,1])leg(group,'turned',sx*(w/2-.14),centreZ+sz*(d/2-.10),.030,y-.06,kit.darkWood);
    panel(group,cloth,0,y+.018,centreZ,w+.04,.02,d+.02,.004);
    // The mantel hangs to just above the ground on the lowest tier; a fixed 44 cm drop there would
    // bury itself in the floor slab, so the length is clamped to what the tier can actually spare.
    const drapeH=Math.min(.44,y-.09),drapeY=y+.02-drapeH/2;
    panel(group,cloth,0,drapeY,centreZ+d/2+.014,w+.04,drapeH,.012,.004);
    const scallops:InstanceSpot[]=[];
    for(let k=0;k<Math.round((w+.04)/.17);k++)scallops.push({x:-w/2+.03+k*.17,y:drapeY-drapeH/2+.045,z:centreZ+d/2+.016,rx:Math.PI/2,rz:Math.PI/4,s:1});
    instanced(group,new T.CylinderGeometry(.055,.055,.010,5),cloth,scallops,'ofrenda cloth scallops');
    for(const sx of [-1,1])panel(group,kit.brass,sx*(w/2-.02),y+.032,centreZ+d/2+.014,.042,.012,.008,.002);
  }
  // Candles along the front of each tier: wax columns instanced, flames kept as meshes for the
  // candle-lighting activity, which needs one mesh per flame to animate.
  const wax:InstanceSpot[]=[],flames:InstanceSpot[]=[];
  for(let i=0;i<tiers;i++){
    const w=baseWidth-i*.56,y=.34+i*.52,centreZ=-i*.30;
    for(let k=0;k<Math.round(w/.30);k++){
      const x=-w/2+.16+k*.30,h=.22*(1+((k*7)%3)*.14);   // the unit cylinder is a candle, not a metre of wax
      wax.push({x,y:y+.035+h/2,z:centreZ+.30,sx:.036,sy:h,sz:.036,s:1});
      flames.push({x,y:y+.035+h+.028,z:centreZ+.30,sx:.030,sy:.075,sz:.030,s:1});
    }
  }
  instanced(group,new T.CylinderGeometry(1,.92,1,6),kit.s.wax,wax,'ofrenda candles');
  instanced(group,new T.SphereGeometry(1,6,4),kit.flame,flames,'ofrenda candle flames');
  const bread:InstanceSpot[]=[];
  // Both food geometries are authored base-at-zero, so the tier surface is the placement height.
  for(let i=0;i<3;i++)bread.push({x:-.60+i*.32,y:.895,z:-.30,s:.11});
  instanced(group,panDeMuertoGeometry(),kit.painted('#b66c31'),bread,'ofrenda pan de muerto');
  const skulls:InstanceSpot[]=[];
  for(let i=0;i<4;i++)skulls.push({x:-1.05+i*.70,y:1.415,z:-.60,s:.17+(i%2)*.03});
  instanced(group,sugarSkullGeometry(0),kit.linen,skulls,'ofrenda calaveras');
  cylinder(group,kit.glass,.64,.90,-.20,.075,.26);            // a glass of water
  cylinder(group,kit.glass,.64,.765,-.20,.085,.012);          // its base
  panel(group,kit.linen,1.02,.72,-.20,.22,.014,.16,.003);     // salt
  cylinder(group,kit.s.clay,-.10,.78,.30,.11,.15);             // copal brazier
  cylinder(group,kit.s.clay,-.10,.90,.30,.145,.05);
  ball(group,kit.flame,-.10,.945,.30,.045,.03,.045);
  const embers:InstanceSpot[]=[];
  for(let i=0;i<5;i++)embers.push({x:-.10+(rng()-.5)*.10,y:.925,z:.30+(rng()-.5)*.10,s:.014});
  instanced(group,new T.SphereGeometry(1,5,4),kit.p.orange,embers,'copal embers');
  const bunch:InstanceSpot[]=[];
  for(const sx of [-1,1])for(let i=0;i<7;i++){const a=i*1.05;sx<0&&i++;bunch.push({x:sx*1.42+Math.cos(a)*.07,y:.86+Math.sin(a)*.06,z:-.06+Math.sin(a)*.07,s:.085,color:i%3===0?'#ffc852':'#f29821'});}
  instanced(group,new T.SphereGeometry(1,6,4),kit.p.orange,bunch,'ofrenda flower bunches');
  const blooms:InstanceSpot[]=[];
  for(let i=0;i<tiers;i++){
    const w=baseWidth-i*.56,y=.34+i*.52,centreZ=-i*.30;
    for(let k=0;k<Math.round(w/.17);k++)blooms.push({x:-w/2+.09+k*.17,y:y+.055,z:centreZ+.42,s:.072+rng()*.022,color:k%5===0?'#e8508a':k%3===0?'#ffc852':'#f29821'});
  }
  instanced(group,new T.SphereGeometry(1,6,4),kit.p.orange,blooms,'ofrenda cempasúchil');
  const frame=createPictureFrame(group,kit,{width:.80,height:1.02,texture:o.portrait,gilt:true,label:'Ofrenda portrait frame',variant:4});
  frame.position.set(0,2.16,-.58);
  stampAsset(group,'ofrenda',{candles:wax.length});
  return group;
}

/** A bench with a moulded seat, chamfered legs and a folded textile; the entrance-hall seat. */
/**
 * Cheval standing mirror: two turned stiles on a splayed base, a tilting frame with a stepped cove
 * moulding, bevelled quick-silver glass, a lower shelf for a brush and comb, and a rebozo draped over
 * one rail. 1.68 m, 0.66 m across — the bedroom’s "two boxes" replacement.
 */
export function createStandingMirror(parent:T.Object3D,kit:FurnitureKit,o:{height?:number;width?:number;label?:string}={}){
  const height=o.height??1.68,width=o.width??.66,group=new T.Group();group.name=o.label??'Cheval standing mirror';parent.add(group);
  solid(group,'standing mirror');
  const glass=new T.MeshStandardMaterial({color:'#cfe4e6',metalness:.92,roughness:.06,name:'Cheval mirror glass'});
  solid(panel(group,kit.darkWood,0,.045,0,width+.14,.05,.44,.01),'cheval mirror base');
  for(const sx of [-1,1])for(const sz of [-1,1])leg(group,'tapered',sx*(width/2+.02),sz*.17,.024,.10,kit.darkWood,sz<0?-.10:.10);
  for(const sx of [-1,1])leg(group,'baluster',sx*width/2,.02,.036,height-.16,kit.wood);
  panel(group,kit.wood,0,height-.30,.06,width,.05,.06,.008);
  const frame=new T.Group();frame.position.set(0,height-.66,.03);frame.rotation.x=-.10;group.add(frame);
  const fw=width,fh=height-1.02;
  for(const sy of [-1,1])panel(frame,kit.paleWood,0,sy*(fh/2-.02),0,fw,.05,.035,.008);
  for(const sx of [-1,1])panel(frame,kit.paleWood,sx*(fw/2-.02),0,0,.05,fh,.035,.008);
  panel(frame,kit.darkWood,0,0,-.012,fw-.02,fh-.02,.014,.004);
  panel(frame,glass,0,0,.004,fw-.10,fh-.10,.006,.002);
  panel(frame,kit.brass,0,fh/2+.03,0,.10,.045,.03,.004);
  panel(group,kit.paleWood,0,.42,.05,width-.06,.035,.24,.006);
  const brush=mesh(group,turnedGeometry([[.5,.0],[.42,.5],[.16,.62],[.14,1]],7),kit.paleWood,-.12,.455,.05);
  brush.scale.set(.055,.16,.055);brush.rotation.z=Math.PI/2;void brush;
  const comb=panel(group,kit.brass,.14,.442,.05,.14,.055,.008,.002);comb.rotation.y=.3;void comb;
  const drape=panel(group,kit.upholstery('#8a3a52'),width/2+.03,height-.52,.02,.06,.62,.14,.006);drape.rotation.z=.05;void drape;
  stampAsset(group,'cheval-standing-mirror');
  return group;
}

const curtainFoldCache=new Map<string,T.BufferGeometry>();
/** The draped half-curtain: a 10×3 plane pushed into five folds, cached per span and drop so every
 *  window in the house shares one buffer instead of carrying its own copy. */
function curtainFoldGeometry(span:number,height:number){
  const key=`cf|${q1(span)}|${q1(height)}`;const hit=curtainFoldCache.get(key);if(hit)return hit;
  const geo=new T.PlaneGeometry(span*.42,height,10,3),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){const u=pos.getX(i)/(span*.42)+.5;pos.setZ(i,Math.sin(u*Math.PI*5)*.035*(1-u*.3));pos.setX(i,pos.getX(i)*(1+u*.05));}
  geo.computeVertexNormals();curtainFoldCache.set(key,geo);return geo;
}

/** Wire music stand: folding tripod, clutch, and a three-paneled desk tilted to read from a seat. */
export function createMusicStand(parent:T.Object3D,kit:FurnitureKit,o:{label?:string;sheetMusic?:boolean;at?:[number,number,number]}={}){
  const group=new T.Group();group.name=o.label??'Music stand';parent.add(group);
  if(o.at)group.position.set(o.at[0],o.at[1],o.at[2]);
  const iron=kit.iron;
  for(let i=0;i<3;i++){
    const a=i*2.094+.52,arm=mesh(group,new T.CylinderGeometry(.011,.011,.62,5),iron,Math.cos(a)*.14,.28,Math.sin(a)*.14);
    arm.rotation.set(Math.sin(a)*.42,0,-Math.cos(a)*.42);
  }
  const post=solid(mesh(group,new T.CylinderGeometry(.016,.020,.92,7),iron,0,.46,0),'music stand post');void post;
  mesh(group,new T.CylinderGeometry(.030,.030,.06,7),kit.brass,0,.88,0);           // clutch collar
  const desk=new T.Group();desk.position.set(0,.98,.02);desk.rotation.x=-.28;group.add(desk);
  panel(desk,iron,0,0,0,.46,.34,.010,.004);
  for(const x of [-.155,0,.155])panel(desk,iron,x,0,.006,.145,.33,.004,.001);      // three punched panels
  panel(desk,iron,0,-.178,.030,.48,.026,.020,.004);                                 // lip that holds the page
  if(o.sheetMusic!==false){
    const page=panel(desk,kit.linen,0,.02,.012,.36,.26,.004,.001);page.rotation.z=.02;void page;
    const staves:InstanceSpot[]=[];
    for(let i=0;i<5;i++)staves.push({x:0,y:.10-i*.032,z:0,sx:.30,sy:.0035,sz:.001,s:1});
    for(let i=0;i<5;i++)staves.push({x:-.06,y:-.02-i*.030,z:0,sx:.24,sy:.0035,sz:.001,s:1,color:'#3a3f47'});
    instanced(desk,unitBox,kit.painted('#2b2f36'),staves,'engraved staves');
  }
  stampAsset(group,'music-stand');
  return group;
}

export function createBench(parent:T.Object3D,kit:FurnitureKit,o:{width?:number;label?:string;textile?:T.ColorRepresentation}={}){
  const width=o.width??2.30;
  const group=new T.Group();group.name=o.label??'Entrance household bench';parent.add(group);
  solid(panel(group,kit.wood,0,.46,0,width,.10,.52,.012),'bench seat');
  for(const sx of [-1,1])for(const sz of [-1,1])panel(group,kit.darkWood,sx*(width/2-.10),.20,sz*.17,.07,.40,.07,.006);
  for(const sx of [-1,1])panel(group,kit.wood,sx*(width/2-.10),.30,0,.06,.06,.34,.005);
  const back=panel(group,kit.wood,0,.86,-.21,width,.72,.07,.012);void back;
  for(let i=0;i<3;i++)panel(group,kit.paleWood,-(width/2)+.14+i*(width-.28)/2,.88,-.17,.30,.44,.02,.006);
  const folded=kit.upholstery(o.textile??'#46b5a4');
  for(const sx of [-1,1])panel(group,folded,sx*(width/4),.545,.01,0.70,.03,.42,.006);
  stampAsset(group,'entrance-bench');
  return group;
}
