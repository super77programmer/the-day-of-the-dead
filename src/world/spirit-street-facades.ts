import * as T from 'three';
import type {Palette} from './materials';
import type {ArchitectureKit} from './architecture';
import {archWallGeo,archFrameGeo,archPanelGeo,ringGeo} from './architecture';
import {box,cylinder,mesh} from './objects';
import {createDomesticSurfaces} from './domestic-surfaces';

/**
 * Prototype elevations for two Spirit Street shops. Both replace only the upper storey and the roof
 * of the shared shop shell in afterlife-districts.ts and add tile to the ground-floor side walls:
 *
 *  - Cantina de los Sueños: limewashed upper storey, a timber corredor (covered balcony) over the
 *    avenue with glazed doors set back in the wall, and a clay barrel-tile gable whose avenue slope
 *    runs on over the balcony.
 *  - Taller de Máscaras: round-headed windows set back in the full wall thickness with Talavera
 *    aprons and a tiled frieze, a flat azotea behind a tile-capped parapet with clay waterspouts,
 *    and a corner mirador under a small pyramid roof.
 *
 * What is deliberately left alone: the ground-floor walls, the arch, the portico columns and
 * everything else below 4.5 m apart from flat tile panels 8 mm proud of the wall. Colliders, doorway
 * positions and the petal trails are computed from afterlife-layout.mjs and never see this file.
 * Every part reuses a material the shop already draws, so the per-building batch count does not grow.
 */
export const spiritStreetPrototypeIds:readonly string[]=['cantina','workshop'];
export function isSpiritStreetPrototype(id:string){return spiritStreetPrototypeIds.includes(id);}

/** Upper storey: from the top of the first string course to the underside of the cornice band. */
const BASE=5.09,TOP=8.01,FACE=4.14,THICK=.3,BACK=FACE-THICK;
/** The shared plaster map repeats 3×2 over a unit UV square; this keeps its grain the size it has on the 8.28 × 3.2 m storey it replaces. */
const UV_U=8.28,UV_V=3.2;
type Opening={x:number;w:number;y0:number;y1:number};
type Context={kit:ArchitectureKit;p:Palette;wall:T.Material;lime:T.Material;tile:T.Material;avenue:number};

/** A plaster block whose UVs continue across neighbouring blocks, so a wall built from pieces still reads as one surface. */
function block(parent:T.Object3D,material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
 const geo=new T.BoxGeometry(w,h,d),pos=geo.attributes.position,normal=geo.attributes.normal,uv=geo.attributes.uv;
 for(let i=0;i<pos.count;i++){
  const px=pos.getX(i)+x,py=pos.getY(i)+y,pz=pos.getZ(i)+z;
  if(Math.abs(normal.getX(i))>.5)uv.setXY(i,pz/UV_U,py/UV_V);else if(Math.abs(normal.getY(i))>.5)uv.setXY(i,px/UV_U,pz/UV_U);else uv.setXY(i,px/UV_U,py/UV_V);
 }
 return mesh(parent,geo,material,x,y,z);
}
const geometries=new Map<string,T.BufferGeometry>();
function cached(key:string,make:()=>T.BufferGeometry){let geo=geometries.get(key);if(!geo){geo=make();geometries.set(key,geo);}return geo;}
function scaleUV(geo:T.BufferGeometry,u:number,v:number){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v);return geo;}
/** archWallGeo with its metre UVs brought to the same plaster scale as `block`. */
function plasterArchWall(W:number,H:number,w:number,h:number,depth:number){return cached(`arch|${W}|${H}|${w}|${h}|${depth}`,()=>scaleUV(new T.BufferGeometry().copy(archWallGeo(W,H,w,h,depth)),1/UV_U,1/UV_V));}
/**
 * A flat run of square Talavera tiles. The shared Talavera map holds 4×4 tiles and repeats 6×1, so
 * the UVs are set from the panel's size in metres: the tiles stay square at `size` whatever the run.
 */
function tilePanel(parent:T.Object3D,material:T.Material,x:number,y:number,z:number,w:number,h:number,yaw=0,size=.25){
 const panel=mesh(parent,cached(`tile|${w}|${h}|${size}`,()=>scaleUV(new T.PlaneGeometry(w,h),w/(size*24),h/(size*4))),material,x,y,z);panel.rotation.y=yaw;return panel;
}
/**
 * One slope of clay barrel tiles. Origin on the ridge; the slope falls `drop` over `run` towards +z
 * and is `length` long in x. Rounded caps every 0.32 m and three lapped courses are real geometry,
 * because the roof is seen in silhouette against the sky and a flat textured plane does not read.
 */
function tileSlopeGeo(length:number,run:number,drop:number){
 return cached(`slope|${length}|${run}|${drop}`,()=>{
  const courses=3,columns=Math.round(length/.32)*4,positions:number[]=[],uvs:number[]=[],indices:number[]=[];
  for(let course=0;course<courses;course++){
   const first=positions.length/3;
   for(let i=0;i<=columns;i++){
    const x=-length/2+i*length/columns,cap=Math.abs(Math.sin(i/4*Math.PI))*.075;
    // The lower edge of each course rides up over the course below it.
    for(const [v,lap] of [[course/courses,0],[(course+1)/courses,.045]]){positions.push(x,-drop*v+cap+lap,run*v);uvs.push(x/2,v*2);}
   }
   for(let i=0;i<columns;i++){const a=first+i*2,b=a+1,c=a+2,d=a+3;indices.push(a,b,c,c,b,d);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();return geo;
 });
}
/** A group whose local +z points out of the wall at `yaw`, so each elevation is written once, facing forward. */
function elevation(parent:T.Object3D,yaw:number){const group=new T.Group();group.rotation.y=yaw;parent.add(group);return group;}

/** A storey-high wall `length` long with rectangular openings left in it; the wall's own thickness forms the reveals. */
function piercedWall(parent:T.Object3D,material:T.Material,length:number,openings:Opening[]){
 let cursor=-length/2;const z=BACK+THICK/2,pier=(from:number,to:number)=>{if(to-from>.001)block(parent,material,(from+to)/2,(BASE+TOP)/2,z,to-from,TOP-BASE,THICK);};
 for(const o of [...openings].sort((a,b)=>a.x-b.x)){
  pier(cursor,o.x-o.w/2);
  if(o.y0>BASE+.001)block(parent,material,o.x,(BASE+o.y0)/2,z,o.w,o.y0-BASE,THICK);
  block(parent,material,o.x,(o.y1+TOP)/2,z,o.w,TOP-o.y1,THICK);
  cursor=o.x+o.w/2;
 }
 pier(cursor,length/2);
}
/** Lit glass at the back of a rectangular reveal, a timber casement in front of it, and a timber lintel on the wall face. */
function casement(c:Context,parent:T.Object3D,o:Opening,options:{transoms?:number;shutters?:boolean}={}){
 const {kit,p}=c,h=o.y1-o.y0,mid=(o.y0+o.y1)/2,z=BACK+.05;
 box(parent,p.window,o.x,mid,BACK+.015,o.w+.06,h+.06,.03);
 for(const x of [-o.w/2+.03,0,o.w/2-.03])box(parent,kit.wood,o.x+x,mid,z,x?.06:.05,h,.04);
 for(const y of [o.y0+.03,o.y1-.03])box(parent,kit.wood,o.x,y,z,o.w,.06,.04);
 const transoms=options.transoms??1;for(let k=1;k<=transoms;k++)box(parent,kit.wood,o.x,o.y0+h*k/(transoms+1),z,o.w,.04,.04);
 box(parent,kit.wood,o.x,o.y1+.1,FACE-.01,o.w+.44,.2,.1);
 if(o.y0>BASE+.001)box(parent,kit.stone,o.x,o.y0-.05,FACE-.11,o.w+.3,.1,.42);
 if(options.shutters)for(const side of [-1,1]){const leaf=box(parent,kit.wood,o.x+side*(o.w/2+.21),mid,FACE+.06,.4,h,.05);leaf.rotation.y=side*.3;}
}
/** A timber balustrade along local x: two rails and square balusters. Boxes only, so a long run stays cheap. */
function timberRail(parent:T.Object3D,wood:T.Material,x:number,y:number,z:number,length:number,alongZ=false){
 const bar=(offset:number,by:number,w:number,h:number,d:number)=>alongZ?box(parent,wood,x,y+by,z+offset,d,h,w):box(parent,wood,x+offset,y+by,z,w,h,d);
 bar(0,.95,length,.07,.09);bar(0,.12,length,.05,.06);
 const count=Math.max(1,Math.round(length/.27));for(let i=0;i<=count;i++)bar(-length/2+i*length/count,.535,.05,.78,.05);
}
/** Tile above the limestone base of both ground-floor side walls. Flat panels only: nothing here reaches into the walkway. */
function sideDado(c:Context,parent:T.Object3D){for(const side of [-1,1])tilePanel(parent,c.tile,side*(FACE+.008),1.27,-.1,7.6,.5,side*Math.PI/2);}

function buildCantina(g:T.Group,c:Context){
 const {kit,p,lime,avenue}=c,f=new T.Group();f.name='Cantina de los Sueños · timber corredor under a clay gable';g.add(f);
 const front=elevation(f,0),street=elevation(f,avenue*Math.PI/2),outer=elevation(f,-avenue*Math.PI/2),rear=elevation(f,Math.PI);
 // The front and rear walls run the full width; the side walls fit between them so no two faces share a plane at the corners.
 const windows=(xs:number[]):Opening[]=>xs.map(x=>({x,w:.95,y0:5.7,y1:7.3})),doors:Opening[]=[-2.56,0,2.56].map(x=>({x,w:1.1,y0:BASE,y1:7.3}));
 piercedWall(front,lime,FACE*2,windows([-2.6,0,2.6]));for(const o of windows([-2.6,0,2.6]))casement(c,front,o,{shutters:o.x!==0});
 piercedWall(street,lime,BACK*2,doors);for(const o of doors)casement(c,street,o,{transoms:3});
 piercedWall(outer,lime,BACK*2,windows([-1.7,1.7]));for(const o of windows([-1.7,1.7]))casement(c,outer,o,{shutters:true});
 block(rear,lime,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);
 // Corredor over the avenue: joists and corbels out of the wall, a plank deck, posts with bolsters under the eave plate.
 const edge=FACE+.72;
 box(street,kit.wood,0,5.06,FACE+.41,7.9,.12,.82);
 for(let i=0;i<8;i++){const x=-3.78+i*1.08;box(street,kit.wood,x,4.9,FACE+.4,.12,.2,.86);box(street,kit.wood,x,4.73,FACE+.2,.12,.16,.46);}
 for(const x of [-3.85,-1.28,1.28,3.85]){box(street,kit.wood,x,6.52,edge,.13,2.8,.13);box(street,kit.wood,x,7.85,edge,.72,.11,.13);}
 box(street,kit.wood,0,7.98,edge,7.9,.16,.16);
 timberRail(street,kit.wood,0,5.12,edge,7.6);for(const x of [-3.85,3.85])timberRail(street,kit.wood,x,5.12,FACE+.36,.6,true);
 for(const x of [-2.56,0,2.56]){box(street,kit.iron,x,7.76,edge,.02,.3,.02);kit.lantern(street,x,7.42,edge,.2);}
 // The stone slab over the shop arch becomes a second, shorter balcony with the same rail.
 timberRail(front,kit.wood,0,5.17,5.05,7.7);for(const x of [-3.87,3.87])timberRail(front,kit.wood,x,5.17,4.6,.8,true);
 // Gable roof, ridge front to back. Both slopes share one pitch; the avenue slope simply continues over the corredor.
 const ridge=9.75,pitch=1.5/4.64,angle=Math.atan(pitch),length=8.98;
 for(const side of [-1,1]){
  const run=side===avenue?5.12:4.64,drop=run*pitch,hyp=Math.hypot(run,drop);
  const tiles=mesh(f,tileSlopeGeo(length,run,drop),kit.roof,0,ridge,0);tiles.rotation.y=side*Math.PI/2;
  // Boarding under the tiles: the clay is single-sided, and the underside of the eave is what a walker sees.
  const deck=box(f,kit.wood,side*run/2,ridge-drop/2-.05,0,hyp,.06,length-.06);deck.rotation.z=-side*angle;
  for(let z=-4.08;z<=4.09;z+=.68){const tail=box(f,kit.wood,side*(run-.5),ridge-(run-.5)*pitch-.15,z,1.1,.12,.09);tail.rotation.z=-side*angle;}
  // Wall plate closing the gap between the cornice band and the underside of the roof.
  block(f,lime,side*(FACE-.12),8.275,0,.24,.17,FACE*2);
  const barge=side===avenue?5.12:4.64;for(const z of [-length/2+.03,length/2-.03]){const board=box(f,kit.wood,side*barge/2,ridge-barge*pitch/2-.02,z,Math.hypot(barge,barge*pitch),.2,.05);board.rotation.z=-side*angle;}
 }
 const cap=cylinder(f,kit.roof,0,ridge+.04,0,.14,length+.04);cap.rotation.x=Math.PI/2;
 const pediment=cached('cantina-pediment',()=>{const s=new T.Shape(),eave=ridge-.09-pitch*FACE;s.moveTo(-FACE,8.19);s.lineTo(FACE,8.19);s.lineTo(FACE,eave);s.lineTo(0,ridge-.09);s.lineTo(-FACE,eave);s.closePath();return scaleUV(new T.ShapeGeometry(s),1/UV_U,1/UV_V);});
 mesh(f,pediment,lime,0,0,FACE);mesh(f,pediment,lime,0,0,-FACE).rotation.y=Math.PI;
 // Round attic vent in the street gable, with a timber king post above it.
 mesh(f,ringGeo,kit.stone,0,8.82,FACE+.02,.3,.3,.3);mesh(f,cached('oculus',()=>new T.CircleGeometry(.29,14)),p.dark,0,8.82,FACE+.012);
 box(f,kit.wood,0,9.36,FACE+.03,.12,.5,.06);
 sideDado(c,f);
 return f;
}

const maskGeo=new T.SphereGeometry(1,8,5);
/** A carved mask hung flat against a wall that faces local +z. */
function carvedMask(parent:T.Object3D,p:Palette,face:T.Material,x:number,y:number,z:number,size=1){
 mesh(parent,maskGeo,face,x,y,z,.2*size,.27*size,.07*size);
 for(const side of [-1,1])box(parent,p.dark,x+side*.075*size,y+.06*size,z+.062*size,.07*size,.04*size,.03*size);
 box(parent,p.dark,x,y-.12*size,z+.055*size,.1*size,.03*size,.03*size);
}
function buildWorkshop(g:T.Group,c:Context){
 const {kit,p,wall,lime,tile,avenue}=c,f=new T.Group();f.name='Taller de Máscaras · tiled parapet and corner mirador';g.add(f);
 const faces=[p.pink,p.yellow,p.orange,lime];
 // Three round-headed bays per elevation. Each bay is a spandrel block under one wall panel pierced by its arch.
 const SILL=.6,arched=(parent:T.Object3D,length:number,masks:boolean)=>{
  const bay=length/3;
  for(let i=0;i<3;i++){
   const x=(i-1)*bay;
   block(parent,wall,x,BASE+SILL/2,BACK+THICK/2,bay,SILL,THICK);
   mesh(parent,plasterArchWall(bay,TOP-BASE-SILL,.95,1.75,THICK),wall,x,BASE+SILL,BACK);
   mesh(parent,archPanelGeo(1.01,1.78),p.window,x,BASE+SILL-.02,BACK+.012);
   box(parent,kit.wood,x,BASE+SILL+.875,BACK+.05,.05,1.75,.04);box(parent,kit.wood,x,BASE+SILL+1.27,BACK+.05,.95,.045,.04);box(parent,kit.wood,x,BASE+SILL+.64,BACK+.05,.95,.04,.04);
   mesh(parent,archFrameGeo(.95,1.75,.12,.06),lime,x,BASE+SILL,FACE);
   box(parent,kit.stone,x,BASE+SILL-.05,FACE-.1,1.4,.1,.44);
   tilePanel(parent,tile,x,BASE+.27,FACE+.008,1.25,.4,0,.2);
  }
  tilePanel(parent,tile,0,7.8,FACE+.008,length,.36,0,.18);
  if(masks)for(const [i,x] of [-bay/2,bay/2].entries())carvedMask(parent,p,faces[(i+(length>8?2:0))%faces.length],x,6.75,FACE+.03,1.15);
 };
 arched(elevation(f,0),FACE*2,true);arched(elevation(f,avenue*Math.PI/2),BACK*2,true);arched(elevation(f,-avenue*Math.PI/2),BACK*2,false);
 const rear=elevation(f,Math.PI);block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);tilePanel(rear,tile,0,7.8,FACE+.008,FACE*2,.36,0,.18);
 // Flat azotea behind a parapet. The parapet stops where the mirador stands so their faces never share a plane.
 box(f,kit.roof,0,8.24,0,8.2,.14,8.2);
 const top=8.89,inner=FACE-.26,tower=1.94,cap=(x:number,z:number,width:number,yaw:number)=>kit.eave(f,x,top+.11,z,width,yaw,.5);
 block(f,lime,-avenue*(FACE-tower)/2,(8.19+top)/2,FACE-.13,FACE+tower,top-8.19,.26);cap(-avenue*(FACE-tower)/2,inner,FACE+tower,0);
 block(f,lime,0,(8.19+top)/2,-FACE+.13,FACE*2,top-8.19,.26);cap(0,-inner,FACE*2,Math.PI);
 block(f,lime,avenue*(FACE-.13),(8.19+top)/2,(tower-inner)/2,.26,top-8.19,tower+inner);cap(avenue*inner,(tower-inner)/2,tower+inner,avenue*Math.PI/2);
 block(f,lime,-avenue*(FACE-.13),(8.19+top)/2,0,.26,top-8.19,inner*2);cap(-avenue*inner,0,inner*2,-avenue*Math.PI/2);
 const merlonCap=cached('merlon',()=>new T.ConeGeometry(.36,.34,4).rotateY(Math.PI/4));
 for(const [x,z] of [[-avenue,1],[-avenue,-1],[avenue,-1]]){block(f,lime,x*(FACE-.21),8.74,z*(FACE-.21),.44,1.1,.44);mesh(f,merlonCap,kit.stone,x*(FACE-.21),9.46,z*(FACE-.21));}
 // Clay canales carry rainwater from the azotea out over the avenue.
 for(const z of [-2.75,-.65]){const spout=cylinder(f,kit.roof,avenue*(FACE+.28),8.36,z,.075,.6);spout.rotation.z=Math.PI/2;}
 // Corner mirador over the avenue: four arched openings, a hanging lantern and a pyramid of clay tile.
 const tx=avenue*(FACE-1.1),tz=FACE-1.1,rise=2.5,sides=new T.Group();sides.position.set(tx,0,tz);f.add(sides);
 for(let k=0;k<4;k++){
  const side=elevation(sides,k*Math.PI/2),width=k%2?2.2-.52:2.2;
  mesh(side,plasterArchWall(width,rise,1.2,1.9,.26),lime,0,8.19,.84);
  mesh(side,archFrameGeo(1.2,1.9,.1,.05),kit.stone,0,8.19,1.1);
  block(side,lime,0,8.62,.98,1.2,.86,.18);box(side,kit.stone,0,9.08,.98,1.3,.07,.3);
 }
 box(f,kit.stone,tx,8.19+rise+.08,tz,2.5,.16,2.5);kit.eaveRing(f,tx,8.19+rise+.16,tz,2.2,2.2);
 mesh(f,cached('mirador-roof',()=>new T.ConeGeometry(1.2*Math.SQRT2,1.05,4).rotateY(Math.PI/4)),kit.roof,tx,8.19+rise+.16+.525,tz);
 cylinder(f,kit.stone,tx,8.19+rise+1.33,tz,.07,.3);mesh(f,maskGeo,p.gold,tx,8.19+rise+1.58,tz,.13,.13,.13);
 box(f,kit.iron,tx,10.3,tz,.025,.7,.025);kit.lantern(f,tx,9.75,tz,.3);
 // Masks drying on a timber rack on the roof, seen from the flight and from the taller terraces.
 for(const x of [-1.25,1.25])box(f,kit.wood,x,8.96,-2.3,.09,1.3,.09);for(const y of [9.0,9.55])box(f,kit.wood,0,y,-2.3,2.7,.07,.07);
 for(let i=0;i<4;i++)carvedMask(f,p,faces[i%faces.length],-.9+i*.6,9.27,-2.25,1.05);
 // Tile above the stone base and again under the string course on both side walls.
 sideDado(c,f);for(const side of [-1,1])tilePanel(f,tile,side*(FACE+.008),4.7,-.1,7.6,.4,side*Math.PI/2,.2);
 return f;
}

/**
 * Build the upper storey, roof and tile of one prototype shop into its district group `g`.
 * `wall` is the shop's own plaster colour, `lime` the pale limewash every shop already uses for its
 * ceiling, and `streetSide` is +1 when the avenue lies on the shop's local +x side and -1 otherwise.
 */
export function buildSpiritStreetPrototype(g:T.Group,kit:ArchitectureKit,p:Palette,id:string,wall:T.Material,lime:T.Material,streetSide:number){
 const context:Context={kit,p,wall,lime,tile:createDomesticSurfaces(p).talavera,avenue:streetSide};
 const facade=id==='cantina'?buildCantina(g,context):buildWorkshop(g,context);facade.userData.spiritStreetPrototype=id;return facade;
}
