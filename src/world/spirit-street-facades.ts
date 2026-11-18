import * as T from 'three';
import type {Palette} from './materials';
import type {ArchitectureKit} from './architecture';
import {archWallGeo,archFrameGeo,archPanelGeo,ringGeo} from './architecture';
import {ball,box,cylinder,mesh} from './objects';
import {createDomesticSurfaces} from './domestic-surfaces';

/**
 * Architectural upper-storey elevations and roofs for all ten Spirit Street shops.
 * Each replaces the upper-storey plaster box and roof of the shared shop shell in
 * `afterlife-districts.ts` while leaving the ground floor, doorway arch, portico columns,
 * colliders, and marigold trails unchanged.
 *
 * Every upper window and doorway sets its glass back in the 0.30 m wall thickness
 * (`BACK + 0.015 = 3.855 <= 3.89`, well inside `FACE = 4.14`), and all side-wall tile
 * panels stay 8 mm proud of the plaster so walking clearance is unaffected.
 */
export const spiritStreetFacadeIds:readonly string[]=[
 'customs','bakery','flower-shop','alebrije-gallery','cafe',
 'market','cantina','workshop','music-hall','candle-maker',
];
/** Backwards-compatible alias retained for tools/tests referencing the original two-shop trial. */
export const spiritStreetPrototypeIds=spiritStreetFacadeIds;
export function isSpiritStreetFacade(id:string){return spiritStreetFacadeIds.includes(id);}
export const isSpiritStreetPrototype=isSpiritStreetFacade;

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
function casement(c:Context,parent:T.Object3D,o:Opening,options:{transoms?:number;shutters?:boolean;lintelMat?:T.Material}={}){
 const {kit,p}=c,h=o.y1-o.y0,mid=(o.y0+o.y1)/2,z=BACK+.05;
 box(parent,p.window,o.x,mid,BACK+.015,o.w+.06,h+.06,.03);
 for(const x of [-o.w/2+.03,0,o.w/2-.03])box(parent,kit.wood,o.x+x,mid,z,x?.06:.05,h,.04);
 for(const y of [o.y0+.03,o.y1-.03])box(parent,kit.wood,o.x,y,z,o.w,.06,.04);
 const transoms=options.transoms??1;for(let k=1;k<=transoms;k++)box(parent,kit.wood,o.x,o.y0+h*k/(transoms+1),z,o.w,.04,.04);
 box(parent,options.lintelMat??kit.wood,o.x,o.y1+.1,FACE-.01,o.w+.44,.2,.1);
 if(o.y0>BASE+.001)box(parent,kit.stone,o.x,o.y0-.05,FACE-.11,o.w+.3,.1,.42);
 if(options.shutters)for(const side of [-1,1]){const leaf=box(parent,kit.wood,o.x+side*(o.w/2+.21),mid,FACE+.06,.4,h,.05);leaf.rotation.y=side*.3;}
}
/** Three round-headed arched bays recessed into the full 0.30 m wall thickness. */
function archedElevation(c:Context,parent:T.Object3D,length:number,mat:T.Material,trim:T.Material,options:{sill?:number;archW?:number;archH?:number;aprons?:boolean;frieze?:boolean}={}){
 const {kit,p,tile}=c,sill=options.sill??.6,archW=options.archW??.95,archH=options.archH??1.75,bay=length/3;
 for(let i=0;i<3;i++){
  const x=(i-1)*bay;
  block(parent,mat,x,BASE+sill/2,BACK+THICK/2,bay,sill,THICK);
  mesh(parent,plasterArchWall(bay,TOP-BASE-sill,archW,archH,THICK),mat,x,BASE+sill,BACK);
  mesh(parent,archPanelGeo(archW+.06,archH+.03),p.window,x,BASE+sill-.02,BACK+.012);
  box(parent,kit.wood,x,BASE+sill+archH/2,BACK+.05,.05,archH,.04);
  box(parent,kit.wood,x,BASE+sill+archH*.72,BACK+.05,archW,.045,.04);
  box(parent,kit.wood,x,BASE+sill+archH*.36,BACK+.05,archW,.04,.04);
  mesh(parent,archFrameGeo(archW,archH,.12,.06),trim,x,BASE+sill,FACE);
  box(parent,kit.stone,x,BASE+sill-.05,FACE-.1,archW+.42,.1,.44);
  if(options.aprons)tilePanel(parent,tile,x,BASE+sill*.45,FACE+.008,archW+.28,.4,0,.2);
 }
 if(options.frieze)tilePanel(parent,tile,0,7.8,FACE+.008,length,.36,0,.18);
}
/** A timber balustrade along local x: two rails and square balusters. Boxes only, so a long run stays cheap. */
function timberRail(parent:T.Object3D,wood:T.Material,x:number,y:number,z:number,length:number,alongZ=false){
 const bar=(offset:number,by:number,w:number,h:number,d:number)=>alongZ?box(parent,wood,x,y+by,z+offset,d,h,w):box(parent,wood,x+offset,y+by,z,w,h,d);
 bar(0,.95,length,.07,.09);bar(0,.12,length,.05,.06);
 const count=Math.max(1,Math.round(length/.27));for(let i=0;i<=count;i++)bar(-length/2+i*length/count,.535,.05,.78,.05);
}
/** Tile above the limestone base of both ground-floor side walls. Flat panels only: nothing here reaches into the walkway. */
function sideDado(c:Context,parent:T.Object3D){for(const side of [-1,1])tilePanel(parent,c.tile,side*(FACE+.008),1.27,-.1,7.6,.5,side*Math.PI/2);}

/** Shared tiled parapet around a flat azotea roof, keeping corners clean. */
function parapetRoof(f:T.Group,c:Context,wallMat:T.Material,height=.68,merlons=false){
 const {kit}=c,top=8.19+height,inner=FACE-.24;
 box(f,kit.roof,0,8.24,0,8.2,.14,8.2);
 block(f,wallMat,0,(8.19+top)/2,FACE-.13,FACE*2,height,.26);kit.eave(f,0,top+.11,inner,FACE*2,0,.46);
 block(f,wallMat,0,(8.19+top)/2,-FACE+.13,FACE*2,height,.26);kit.eave(f,0,top+.11,-inner,FACE*2,Math.PI,.46);
 for(const side of [-1,1]){
  block(f,wallMat,side*(FACE-.13),(8.19+top)/2,0,.26,height,inner*2);
  kit.eave(f,side*inner,top+.11,0,inner*2,side*Math.PI/2,.46);
 }
 if(merlons){
  const cap=cached('merlon',()=>new T.ConeGeometry(.34,.32,4).rotateY(Math.PI/4));
  for(const sx of [-1,1])for(const sz of [-1,1]){
   block(f,wallMat,sx*(FACE-.21),8.19+height*.72,sz*(FACE-.21),.42,height*1.15,.42);
   mesh(f,cap,kit.stone,sx*(FACE-.21),8.19+height*1.38,sz*(FACE-.21));
  }
 }
}

/** Shared open timber pergola carrying either hanging lanterns or potted marigolds on the roof. */
function timberPergola(f:T.Group,c:Context,mode:'lanterns'|'pots'){
 const {kit}=c;
 for(const x of [-3.4,3.4])for(const z of [-3.4,3.4])box(f,kit.wood,x,9.4,z,.16,2.2,.16);
 for(const z of [-3.4,-1.7,0,1.7,3.4])box(f,kit.wood,0,10.55,z,7.2,.12,.14);
 for(const x of [-3.4,3.4])box(f,kit.wood,x,10.45,0,.14,.14,7.2);
 if(mode==='lanterns')for(const x of [-2,0,2])kit.lantern(f,x,10.15,0,.2);
 else for(const z of [-2.6,0,2.6])kit.pots(f,0,8.3,z,5.5);
}

function buildCantina(g:T.Group,c:Context){
 const {kit,p,lime,avenue}=c,f=new T.Group();f.name='Cantina de los Sueños · timber corredor under a clay gable';g.add(f);
 const front=elevation(f,0),street=elevation(f,avenue*Math.PI/2),outer=elevation(f,-avenue*Math.PI/2),rear=elevation(f,Math.PI);
 const windows=(xs:number[]):Opening[]=>xs.map(x=>({x,w:.95,y0:5.7,y1:7.3})),doors:Opening[]=[-2.56,0,2.56].map(x=>({x,w:1.1,y0:BASE,y1:7.3}));
 piercedWall(front,lime,FACE*2,windows([-2.6,0,2.6]));for(const o of windows([-2.6,0,2.6]))casement(c,front,o,{shutters:o.x!==0});
 piercedWall(street,lime,BACK*2,doors);for(const o of doors)casement(c,street,o,{transoms:3});
 piercedWall(outer,lime,BACK*2,windows([-1.7,1.7]));for(const o of windows([-1.7,1.7]))casement(c,outer,o,{shutters:true});
 block(rear,lime,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);
 const edge=FACE+.72;
 box(street,kit.wood,0,5.06,FACE+.41,7.9,.12,.82);
 for(let i=0;i<8;i++){const x=-3.78+i*1.08;box(street,kit.wood,x,4.9,FACE+.4,.12,.2,.86);box(street,kit.wood,x,4.73,FACE+.2,.12,.16,.46);}
 for(const x of [-3.85,-1.28,1.28,3.85]){box(street,kit.wood,x,6.52,edge,.13,2.8,.13);box(street,kit.wood,x,7.85,edge,.72,.11,.13);}
 box(street,kit.wood,0,7.98,edge,7.9,.16,.16);
 timberRail(street,kit.wood,0,5.12,edge,7.6);for(const x of [-3.85,3.85])timberRail(street,kit.wood,x,5.12,FACE+.36,.6,true);
 for(const x of [-2.56,0,2.56]){box(street,kit.iron,x,7.76,edge,.02,.3,.02);kit.lantern(street,x,7.42,edge,.2);}
 timberRail(front,kit.wood,0,5.17,5.05,7.7);for(const x of [-3.87,3.87])timberRail(front,kit.wood,x,5.17,4.6,.8,true);
 const ridge=9.75,pitch=1.5/4.64,angle=Math.atan(pitch),length=8.98;
 for(const side of [-1,1]){
  const run=side===avenue?5.12:4.64,drop=run*pitch,hyp=Math.hypot(run,drop);
  const tiles=mesh(f,tileSlopeGeo(length,run,drop),kit.roof,0,ridge,0);tiles.rotation.y=side*Math.PI/2;
  const deck=box(f,kit.wood,side*run/2,ridge-drop/2-.05,0,hyp,.06,length-.06);deck.rotation.z=-side*angle;
  for(let z=-4.08;z<=4.09;z+=.68){const tail=box(f,kit.wood,side*(run-.5),ridge-(run-.5)*pitch-.15,z,1.1,.12,.09);tail.rotation.z=-side*angle;}
  block(f,lime,side*(FACE-.12),8.275,0,.24,.17,FACE*2);
  const barge=side===avenue?5.12:4.64;for(const z of [-length/2+.03,length/2-.03]){const board=box(f,kit.wood,side*barge/2,ridge-barge*pitch/2-.02,z,Math.hypot(barge,barge*pitch),.2,.05);board.rotation.z=-side*angle;}
 }
 const cap=cylinder(f,kit.roof,0,ridge+.04,0,.14,length+.04);cap.rotation.x=Math.PI/2;
 const pediment=cached('cantina-pediment',()=>{const s=new T.Shape(),eave=ridge-.09-pitch*FACE;s.moveTo(-FACE,8.19);s.lineTo(FACE,8.19);s.lineTo(FACE,eave);s.lineTo(0,ridge-.09);s.lineTo(-FACE,eave);s.closePath();return scaleUV(new T.ShapeGeometry(s),1/UV_U,1/UV_V);});
 mesh(f,pediment,lime,0,0,FACE);mesh(f,pediment,lime,0,0,-FACE).rotation.y=Math.PI;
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
 const SILL=.6,arched=(parent:T.Object3D,length:number,masks:boolean)=>{
  archedElevation(c,parent,length,wall,lime,{sill:SILL,archW:.95,archH:1.75,aprons:true,frieze:true});
  const bay=length/3;
  if(masks)for(const [i,x] of [-bay/2,bay/2].entries())carvedMask(parent,p,faces[(i+(length>8?2:0))%faces.length],x,6.75,FACE+.03,1.15);
 };
 arched(elevation(f,0),FACE*2,true);arched(elevation(f,avenue*Math.PI/2),BACK*2,true);arched(elevation(f,-avenue*Math.PI/2),BACK*2,false);
 const rear=elevation(f,Math.PI);block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);tilePanel(rear,tile,0,7.8,FACE+.008,FACE*2,.36,0,.18);
 box(f,kit.roof,0,8.24,0,8.2,.14,8.2);
 const top=8.89,inner=FACE-.26,tower=1.94,cap=(x:number,z:number,width:number,yaw:number)=>kit.eave(f,x,top+.11,z,width,yaw,.5);
 block(f,lime,-avenue*(FACE-tower)/2,(8.19+top)/2,FACE-.13,FACE+tower,top-8.19,.26);cap(-avenue*(FACE-tower)/2,inner,FACE+tower,0);
 block(f,lime,0,(8.19+top)/2,-FACE+.13,FACE*2,top-8.19,.26);cap(0,-inner,FACE*2,Math.PI);
 block(f,lime,avenue*(FACE-.13),(8.19+top)/2,(tower-inner)/2,.26,top-8.19,tower+inner);cap(avenue*inner,(tower-inner)/2,tower+inner,avenue*Math.PI/2);
 block(f,lime,-avenue*(FACE-.13),(8.19+top)/2,0,.26,top-8.19,inner*2);cap(-avenue*inner,0,inner*2,-avenue*Math.PI/2);
 const merlonCap=cached('merlon',()=>new T.ConeGeometry(.36,.34,4).rotateY(Math.PI/4));
 for(const [x,z] of [[-avenue,1],[-avenue,-1],[avenue,-1]]){block(f,lime,x*(FACE-.21),8.74,z*(FACE-.21),.44,1.1,.44);mesh(f,merlonCap,kit.stone,x*(FACE-.21),9.46,z*(FACE-.21));}
 for(const z of [-2.75,-.65]){const spout=cylinder(f,kit.roof,avenue*(FACE+.28),8.36,z,.075,.6);spout.rotation.z=Math.PI/2;}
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
 for(const x of [-1.25,1.25])box(f,kit.wood,x,8.96,-2.3,.09,1.3,.09);for(const y of [9.0,9.55])box(f,kit.wood,0,y,-2.3,2.7,.07,.07);
 for(let i=0;i<4;i++)carvedMask(f,p,faces[i%faces.length],-.9+i*.6,9.27,-2.25,1.05);
 sideDado(c,f);for(const side of [-1,1])tilePanel(f,tile,side*(FACE+.008),4.7,-.1,7.6,.4,side*Math.PI/2,.2);
 return f;
}

function buildCustoms(g:T.Group,c:Context){
 const {kit,p,wall,lime,tile,avenue}=c,f=new T.Group();f.name='Pabellón de los Recuerdos · colonial arched loggia and stone drum below the tiled dome';g.add(f);
 archedElevation(c,elevation(f,0),FACE*2,wall,kit.stone,{sill:.58,archW:1.05,archH:1.8,aprons:true,frieze:true});
 archedElevation(c,elevation(f,avenue*Math.PI/2),BACK*2,wall,kit.stone,{sill:.58,archW:1.0,archH:1.75,aprons:true,frieze:true});
 archedElevation(c,elevation(f,-avenue*Math.PI/2),BACK*2,wall,kit.stone,{sill:.58,archW:.92,archH:1.65,frieze:true});
 const rear=elevation(f,Math.PI);block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);tilePanel(rear,tile,0,7.8,FACE+.008,FACE*2,.36,0,.18);
 for(const sx of [-1,1])for(const sz of [-1,1])box(f,kit.stone,sx*(FACE-.08),(BASE+TOP)/2,sz*(FACE-.08),.34,TOP-BASE,.34);
 parapetRoof(f,c,lime,.48,false);
 // Tiled octagonal drum supporting the teal dome above the roof slab
 cylinder(f,lime,0,8.32,0,2.6,.28);
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;tilePanel(f,tile,Math.cos(a)*2.62,8.32,Math.sin(a)*2.62,.65,.26,Math.atan2(Math.cos(a),Math.sin(a)),.22);}
 kit.dome(f,0,8.42,0,2.45,p.teal);
 sideDado(c,f);
 return f;
}

function buildBakery(g:T.Group,c:Context){
 const {kit,p,wall,lime,tile,avenue}=c,f=new T.Group();f.name='Panadería del Más Allá · clay awning and hearth chimney';g.add(f);
 const front=elevation(f,0),street=elevation(f,avenue*Math.PI/2),outer=elevation(f,-avenue*Math.PI/2),rear=elevation(f,Math.PI);
 const wins=(xs:number[]):Opening[]=>xs.map(x=>({x,w:.95,y0:5.65,y1:7.3}));
 piercedWall(front,wall,FACE*2,wins([-2.55,0,2.55]));for(const o of wins([-2.55,0,2.55]))casement(c,front,o,{shutters:o.x!==0,transoms:2});
 piercedWall(street,wall,BACK*2,wins([-2.2,0,2.2]));for(const o of wins([-2.2,0,2.2]))casement(c,street,o,{shutters:true,transoms:2});
 piercedWall(outer,wall,BACK*2,wins([-1.7,1.7]));for(const o of wins([-1.7,1.7]))casement(c,outer,o,{shutters:true});
 block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);
 tilePanel(front,tile,0,7.8,FACE+.008,FACE*2,.36,0,.2);
 tilePanel(street,tile,0,7.8,FACE+.008,BACK*2,.36,0,.2);
 // Clay barrel-tile awning hood over the avenue upper frieze & front balcony rail
 const hood=mesh(street,tileSlopeGeo(7.8,.75,.34),kit.roof,0,8.24,FACE);hood.rotation.y=0;
 for(const x of [-3.4,-1.7,0,1.7,3.4])box(street,kit.wood,x,7.96,FACE+.26,.12,.22,.56);
 timberRail(front,kit.wood,0,5.17,5.05,7.7);
 parapetRoof(f,c,lime,.54,false);
 // Brick/masonry baker's hearth chimney & clay flues + terracotta pots
 box(f,wall,2.2,9.2,-2.1,1.15,1.8,1.15);box(f,kit.stone,2.2,10.16,-2.1,1.4,.18,1.4);
 for(const cx of [-.3,.3])box(f,kit.roof,2.2+cx,10.42,-2.1,.32,.34,1.1);
 for(const x of [-2.6,-1.3])kit.pots(f,x,8.3,2.6,1);
 sideDado(c,f);
 return f;
}

function buildFlowerShop(g:T.Group,c:Context){
 const {kit,p,wall,lime,avenue}=c,f=new T.Group();f.name='Florería Cempasúchil · flower-box bays and blossom pergola';g.add(f);
 const front=elevation(f,0),street=elevation(f,avenue*Math.PI/2),outer=elevation(f,-avenue*Math.PI/2),rear=elevation(f,Math.PI);
 archedElevation(c,front,FACE*2,wall,lime,{sill:.62,archW:.96,archH:1.72,aprons:true,frieze:true});
 archedElevation(c,street,BACK*2,wall,lime,{sill:.62,archW:.94,archH:1.72,aprons:true,frieze:true});
 const outerWins:Opening[]=[-1.7,1.7].map(x=>({x,w:.92,y0:5.65,y1:7.25}));
 piercedWall(outer,wall,BACK*2,outerWins);for(const o of outerWins)casement(c,outer,o,{shutters:true});
 block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);
 // Bloom-filled flower boxes on the front and street upper stone sills using compact faceted blooms
 const bloomGeo=cached('flower-box-bloom',()=>new T.OctahedronGeometry(.13,0));
 for(const el of [front,street])for(const x of [-2.4,0,2.4]){
  box(el,kit.wood,x,5.76,FACE+.12,.92,.18,.26);
  for(let k=-1;k<=1;k++)mesh(el,bloomGeo,k===0?p.pink:p.orange,x+k*.26,5.92,FACE+.12);
 }
 parapetRoof(f,c,lime,.52,false);
 for(const x of [-3.4,3.4])for(const z of [-3.4,3.4])box(f,kit.wood,x,9.4,z,.16,2.2,.16);
 for(const z of [-3.4,-1.7,0,1.7,3.4])box(f,kit.wood,0,10.55,z,7.2,.12,.14);
 for(const x of [-3.4,3.4])box(f,kit.wood,x,10.45,0,.14,.14,7.2);
 const potGeo=cached('flower-roof-pot',()=>new T.CylinderGeometry(.24,.17,.36,8));
 for(const z of [-2.4,0,2.4]){
  box(f,kit.wood,0,8.42,z,4.8,.2,.38);
  for(const x of [-1.8,-.9,0,.9,1.8]){
   if(z===0)mesh(f,potGeo,kit.roof,x,8.68,z);
   mesh(f,bloomGeo,Math.abs(x)===.9?p.pink:p.orange,x,z===0?8.92:8.62,z);
  }
 }
 sideDado(c,f);
 return f;
}

function buildGallery(g:T.Group,c:Context){
 const {kit,p,wall,lime,tile,avenue}=c,f=new T.Group();f.name='Galería de Alebrijes · stepped parapet and rooftop espadaña';g.add(f);
 const front=elevation(f,0),street=elevation(f,avenue*Math.PI/2),outer=elevation(f,-avenue*Math.PI/2),rear=elevation(f,Math.PI);
 archedElevation(c,front,FACE*2,wall,lime,{sill:.58,archW:1.0,archH:1.78,aprons:true,frieze:true});
 archedElevation(c,street,BACK*2,wall,lime,{sill:.58,archW:.98,archH:1.75,aprons:true,frieze:true});
 const outerWins:Opening[]=[-1.7,1.7].map(x=>({x,w:.95,y0:5.65,y1:7.28}));
 piercedWall(outer,wall,BACK*2,outerWins);for(const o of outerWins)casement(c,outer,o,{shutters:true});
 block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);
 tilePanel(rear,tile,0,7.8,FACE+.008,FACE*2,.36,0,.18);
 parapetRoof(f,c,lime,.62,true);
 // Oaxaca-style scalloped rooftop arch (espadaña) with finial orb
 mesh(f,plasterArchWall(4.2,2.7,1.15,1.85,.45),wall,0,8.25,2.95);
 mesh(f,archFrameGeo(1.15,1.85,.12,.06),lime,0,8.25,3.4);
 const cap=mesh(f,cached('gallery-espadana',()=>new T.CylinderGeometry(2.1,2.1,.45,16,1,false,-Math.PI/2,Math.PI)),wall,0,10.95,3.17);cap.rotation.x=Math.PI/2;
 ball(f,p.gold,0,9.55,3.2,.32,.36,.32);box(f,kit.wood,0,9.95,3.2,.9,.08,.08);
 sideDado(c,f);
 return f;
}

function buildCafe(g:T.Group,c:Context){
 const {kit,wall,lime,tile,avenue}=c,f=new T.Group();f.name='Café & Canto Nocturno · wrought balcony and lantern pergola';g.add(f);
 const front=elevation(f,0),street=elevation(f,avenue*Math.PI/2),outer=elevation(f,-avenue*Math.PI/2),rear=elevation(f,Math.PI);
 const wins=(xs:number[]):Opening[]=>xs.map(x=>({x,w:.95,y0:5.68,y1:7.3})),doors:Opening[]=[-2.4,0,2.4].map(x=>({x,w:1.05,y0:BASE,y1:7.32}));
 piercedWall(front,wall,FACE*2,wins([-2.55,0,2.55]));for(const o of windowsList(wins([-2.55,0,2.55])))casement(c,front,o,{shutters:o.x!==0,transoms:2});
 piercedWall(street,wall,BACK*2,doors);for(const o of doors)casement(c,street,o,{transoms:3});
 piercedWall(outer,wall,BACK*2,wins([-1.7,1.7]));for(const o of wins([-1.7,1.7]))casement(c,outer,o,{shutters:true});
 block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);
 tilePanel(front,tile,0,7.8,FACE+.008,FACE*2,.36,0,.18);
 tilePanel(street,tile,0,7.8,FACE+.008,BACK*2,.36,0,.18);
 // Narrow street balcony supported on timber corbels with warm lanterns
 box(street,kit.wood,0,5.08,FACE+.34,7.6,.12,.68);
 for(let i=0;i<7;i++)box(street,kit.wood,-3.45+i*1.15,4.9,FACE+.28,.12,.22,.6);
 timberRail(street,kit.iron,0,5.14,FACE+.62,7.4);
 for(const x of [-2.4,2.4]){box(street,kit.iron,x,7.78,FACE+.52,.02,.32,.02);kit.lantern(street,x,7.44,FACE+.52,.19);}
 timberRail(front,kit.wood,0,5.17,5.05,7.7);
 parapetRoof(f,c,lime,.48,false);
 timberPergola(f,c,'lanterns');
 sideDado(c,f);
 return f;
}
function windowsList(xs:Opening[]){return xs;}

function buildMarket(g:T.Group,c:Context){
 const {kit,wall,lime,tile,avenue}=c,f=new T.Group();f.name='Mercado de las Ofrendas · arched clerestory and clay-tile eaves';g.add(f);
 const front=elevation(f,0),street=elevation(f,avenue*Math.PI/2),outer=elevation(f,-avenue*Math.PI/2),rear=elevation(f,Math.PI);
 archedElevation(c,front,FACE*2,wall,lime,{sill:.62,archW:1.1,archH:1.72,aprons:true,frieze:true});
 archedElevation(c,street,BACK*2,wall,lime,{sill:.62,archW:1.08,archH:1.72,aprons:true,frieze:true});
 const outerWins:Opening[]=[-1.7,1.7].map(x=>({x,w:1.05,y0:5.75,y1:7.28}));
 piercedWall(outer,wall,BACK*2,outerWins);for(const o of outerWins)casement(c,outer,o,{transoms:2,shutters:true});
 block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);
 tilePanel(rear,tile,0,7.8,FACE+.008,FACE*2,.36,0,.18);
 // Clay barrel-tile eaves projecting along both avenue and front faces over timber brackets
 for(const el of [front,street]){
  mesh(el,tileSlopeGeo(8.4,.88,.38),kit.roof,0,8.32,FACE);
  for(const x of [-3.4,-1.7,0,1.7,3.4])box(el,kit.wood,x,8.02,FACE+.26,.12,.22,.6);
 }
 parapetRoof(f,c,lime,.58,false);
 timberPergola(f,c,'pots');
 sideDado(c,f);
 return f;
}

function buildMusicHall(g:T.Group,c:Context){
 const {kit,p,wall,lime,tile,avenue}=c,f=new T.Group();f.name='Sala de los Acordes · tall acoustic arches and roof pergola';g.add(f);
 const front=elevation(f,0),street=elevation(f,avenue*Math.PI/2),outer=elevation(f,-avenue*Math.PI/2),rear=elevation(f,Math.PI);
 archedElevation(c,front,FACE*2,wall,p.gold,{sill:.52,archW:1.02,archH:1.86,aprons:true,frieze:true});
 archedElevation(c,street,BACK*2,wall,p.gold,{sill:.52,archW:1.02,archH:1.86,aprons:true,frieze:true});
 archedElevation(c,outer,BACK*2,wall,kit.stone,{sill:.58,archW:.9,archH:1.68,frieze:true});
 block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);
 tilePanel(rear,tile,0,7.8,FACE+.008,FACE*2,.36,0,.18);
 // Pilasters flanking the acoustic bays on front and avenue facades
 for(const el of [front,street])for(const x of [-3.8,-1.35,1.35,3.8])box(el,kit.stone,x,(BASE+TOP)/2,FACE-.02,.22,TOP-BASE,.14);
 parapetRoof(f,c,lime,.64,true);
 timberPergola(f,c,'lanterns');
 sideDado(c,f);
 return f;
}

function buildCandleMaker(g:T.Group,c:Context){
 const {kit,p,wall,lime,tile,avenue}=c,f=new T.Group();f.name='Fábrica de Velas · tall casements, canales and clerestory cupola';g.add(f);
 const front=elevation(f,0),street=elevation(f,avenue*Math.PI/2),outer=elevation(f,-avenue*Math.PI/2),rear=elevation(f,Math.PI);
 const wins=(xs:number[]):Opening[]=>xs.map(x=>({x,w:.88,y0:5.55,y1:7.38}));
 piercedWall(front,wall,FACE*2,wins([-2.55,0,2.55]));for(const o of wins([-2.55,0,2.55]))casement(c,front,o,{shutters:o.x!==0,transoms:3});
 piercedWall(street,wall,BACK*2,wins([-2.2,0,2.2]));for(const o of wins([-2.2,0,2.2]))casement(c,street,o,{shutters:true,transoms:3});
 piercedWall(outer,wall,BACK*2,wins([-1.7,1.7]));for(const o of wins([-1.7,1.7]))casement(c,outer,o,{transoms:2});
 block(rear,wall,0,(BASE+TOP)/2,BACK+THICK/2,FACE*2,TOP-BASE,THICK);
 tilePanel(front,tile,0,7.8,FACE+.008,FACE*2,.36,0,.18);
 tilePanel(street,tile,0,7.8,FACE+.008,BACK*2,.36,0,.18);
 parapetRoof(f,c,lime,.64,true);
 for(const z of [-2.3,0,2.3]){const spout=cylinder(f,kit.roof,avenue*(FACE+.26),8.36,z,.07,.56);spout.rotation.z=Math.PI/2;}
 // Warm clerestory lantern cupola above the wax workshop roof
 const cup=new T.Group();cup.position.set(0,8.3,0);f.add(cup);
 for(let k=0;k<4;k++){
  const side=elevation(cup,k*Math.PI/2);
  mesh(side,plasterArchWall(2.6,1.6,1.2,1.15,.22),lime,0,0,1.08);
  mesh(side,archPanelGeo(1.24,1.18),p.window,0,-.02,1.09);
  mesh(side,archFrameGeo(1.2,1.15,.1,.05),kit.stone,0,0,1.3);
 }
 kit.eaveRing(f,0,9.9,0,2.6,2.6);
 mesh(f,cached('cupola-roof',()=>new T.ConeGeometry(1.45*Math.SQRT2,1.05,4).rotateY(Math.PI/4)),kit.roof,0,10.42,0);
 ball(f,p.gold,0,11.05,0,.16,.2,.16);
 sideDado(c,f);
 return f;
}

const builders:Record<string,(g:T.Group,c:Context)=>T.Group>={
 cantina:buildCantina,
 workshop:buildWorkshop,
 customs:buildCustoms,
 bakery:buildBakery,
 'flower-shop':buildFlowerShop,
 'alebrije-gallery':buildGallery,
 cafe:buildCafe,
 market:buildMarket,
 'music-hall':buildMusicHall,
 'candle-maker':buildCandleMaker,
};

/**
 * Build the upper storey, roof and tile of one Spirit Street shop into its district group `g`.
 * `wall` is the shop's own plaster colour, `lime` the pale limewash every shop already uses for its
 * ceiling, and `streetSide` is +1 when the avenue lies on the shop's local +x side and -1 otherwise.
 */
export function buildSpiritStreetFacade(g:T.Group,kit:ArchitectureKit,p:Palette,id:string,wall:T.Material,lime:T.Material,streetSide:number){
 const context:Context={kit,p,wall,lime,tile:createDomesticSurfaces(p).talavera,avenue:streetSide};
 const builder=builders[id]??buildMarket;
 const facade=builder(g,context);
 facade.userData.spiritStreetFacade=id;
 facade.userData.spiritStreetPrototype=id;
 return facade;
}
export const buildSpiritStreetPrototype=buildSpiritStreetFacade;
