import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cloneGeometry,ensureIndexed} from './objects';
import type {Palette} from './materials';

/**
 * Furniture and props library for the Day of the Dead town.
 *
 * Every template is a single merged, vertex-coloured geometry: a whole room of
 * repeated chairs, books or candles draws as ONE InstancedMesh. Pieces are
 * modelled (bevels, trims, piling details) at correct domestic scale so a
 * wardrobe fits a room and a chair meets a table seat. Nothing here is textured
 * with an external image; colour rides on vertices and the shared palette, so
 * the whole library is one draw call per template and works headlessly.
 *
 * `catalogue()` exposes every builder keyed by name so rooms can dress
 * themselves without importing individual builders.
 */

/** One shared material for every prop in the library: vertex coloured, no per-prop texture. */
const propMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.02,side:T.DoubleSide});
propMat.name='Props library vertex colour';

/** Reuse MeshStandardMaterials created from plain colours so the library never proliferates materials. */
const colourMatCache=new Map<string,T.MeshStandardMaterial>();
function colourMat(color:T.ColorRepresentation):T.MeshStandardMaterial{
  const key=new T.Color(color).getHexString();
  let m=colourMatCache.get(key);
  if(!m){m=new T.MeshStandardMaterial({color});colourMatCache.set(key,m);}
  return m;
}

/** Accept a material or a plain colour; plain colours are cached as materials. */
function asMaterial(mat:T.Material|T.ColorRepresentation):T.Material{
  if(mat instanceof T.Color||typeof mat==='string'||typeof mat==='number')return colourMat(mat as T.ColorRepresentation);
  return mat as T.Material;
}

/** A bevelled box so edges never read as a flat card. */
function bevelBox(w:number,h:number,d:number,bw=.04){
  const shape=new T.Shape();
  shape.moveTo(-w/2+bw,-h/2+bw);
  shape.lineTo(w/2-bw,-h/2+bw);
  shape.lineTo(w/2-bw,h/2-bw);
  shape.lineTo(-w/2+bw,h/2-bw);
  shape.closePath();
  const settings={depth:d,bevelEnabled:true,bevelThickness:bw,bevelSize:bw,bevelSegments:3,curveSegments:12};
  return new T.ExtrudeGeometry(shape,settings);
}

/** Paint every vertex of a geometry a single colour. */
function tint(geo:T.BufferGeometry,color:T.ColorRepresentation){
  const c=new T.Color(color),n=geo.attributes.position.count,arr=new Float32Array(n*3);
  for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b;}
  geo.setAttribute('color',new T.BufferAttribute(arr,3));return geo;
}

/** Add a tinted mesh to a group at a position. */
function addMesh(g:T.Group,geo:T.BufferGeometry,mat:T.Material|T.ColorRepresentation,x:number,y:number,z:number){
  const m=new T.Mesh(geo,asMaterial(mat));m.position.set(x,y,z);g.add(m);return m;
}

/** Merge a list of parts into one template geometry. */
function merge(parts:T.BufferGeometry[]){
  const out=mergeGeometries(parts.map(p=>{ensureIndexed(p);p.deleteAttribute('uv');return p;}),false);
  parts.forEach(p=>p.dispose());
  if(!out)throw new Error('props template did not merge');
  return out;
}

/** Batch rigid children of a group into one static mesh. */
function batchRigid(group:T.Group){
  group.updateMatrixWorld(true);
  const meshes:T.Mesh[]=[];group.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material))meshes.push(o);});
  if(meshes.length<2)return;
  const inverse=new T.Matrix4().copy(group.matrixWorld).invert(),parts:T.BufferGeometry[]=[];
  for(const m of meshes){
    const geo=ensureIndexed(cloneGeometry(m.geometry));
    m.updateWorldMatrix(true,false);
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld));
    parts.push(tint(geo,(m.material as T.MeshStandardMaterial).color));
    m.parent?.remove(m);
  }
  const merged=merge(parts);
  const result=new T.Mesh(merged,propMat);result.castShadow=false;result.receiveShadow=true;group.add(result);
}

interface ChairOpts{seatH?:number;seatW?:number;seatD?:number;backH?:number;legW?:number;color?:T.Material}
/** A dining chair with a curved back rail, solid seat and four tapered legs. */
export function createChair(p:Palette,o:ChairOpts={}):T.Group{
  const g=new T.Group();g.name='modelled chair';
  const seatH=o.seatH?? .46,seatW=o.seatW?? .5,seatD=o.seatD?? .5,backH=o.backH?? .9,legW=o.legW?? .055;
  const color=o.color?? p.wood;
  addMesh(g,bevelBox(seatW,.07,seatD,.03),color.clone(),0,seatH,0);
  addMesh(g,bevelBox(seatW*.92,backH-seatH,.05,.03),color.clone(),0,(seatH+backH)/2,seatD/2-.025);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    addMesh(g,bevelBox(legW,seatH,legW,.02),color.clone(),sx*(seatW/2-legW/2),seatH/2,sz*(seatD/2-legW/2));
  }
  batchRigid(g);
  return g;
}

interface TableOpts{w?:number;h?:number;d?:number;topT?:number;legW?:number;color?:T.Material}
/** A dining table: thick top, apron and four square legs. */
export function createTable(p:Palette,o:TableOpts={}):T.Group{
  const g=new T.Group();g.name='modelled table';
  const w=o.w?? 1.6,h=o.h?? .78,d=o.d?? .9,topT=o.topT?? .045,legW=o.legW?? .055;
  const color=o.color?? p.wood;
  addMesh(g,bevelBox(w,topT,d,.03),color.clone(),0,h,0);
  const legH=h-topT;
  addMesh(g,bevelBox(w-.12,.07,d-.12,.03),color.clone(),0,h-topT-.035,0);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    addMesh(g,bevelBox(legW,legH,legW,.02),color.clone(),sx*(w/2-legW/2),legH/2,sz*(d/2-legW/2));
  }
  batchRigid(g);
  return g;
}

interface WardrobeOpts{w?:number;h?:number;d?:number;color?:T.Material}
/** A tall wardrobe / armoire with two doors, plinth, cornice and brass knobs. ~2.1 m tall. */
export function createWardrobe(p:Palette,o:WardrobeOpts={}):T.Group{
  const g=new T.Group();g.name='modelled wardrobe';
  const w=o.w?? 1.1,h=o.h?? 2.1,d=o.d?? .62;
  const color=o.color?? p.wood;
  addMesh(g,bevelBox(w+.08,.09,d+.08,.03),color.clone(),0,.045,0);
  addMesh(g,bevelBox(w,h-.22,d,.03),color.clone(),0,.135+(h-.22)/2,0);
  addMesh(g,bevelBox(w+.14,.1,d+.14,.03),color.clone(),0,h-.1,0);
  for(const sx of [-1,1]){
    addMesh(g,bevelBox(w/2-.09,h-.32,d-.02,.02),color.clone(),sx*(w/4-.045),(h-.32)/2+.135,d/2-.012);
    addMesh(g,new T.SphereGeometry(.016,8,6),p.gold,sx*(w/4-.135),.135+(h-.32)/2,d/2+.006);
  }
  batchRigid(g);
  return g;
}

interface BedOpts{w?:number;d?:number;mattressH?:number;color?:T.Material;duvet?:T.Material}
/** A double bed: four turned posts, headboard, mattress, duvet and pillows. */
export function createBed(p:Palette,o:BedOpts={}):T.Group{
  const g=new T.Group();g.name='modelled bed';
  const w=o.w?? 1.5,d=o.d?? 2.0,mattressH=o.mattressH?? .22;
  const color=o.color?? p.wood,duvet=o.duvet?? p.rose;
  const postH=1.55,postR=.14;
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const post=new T.Group();
    post.add(new T.Mesh(new T.CylinderGeometry(postR,postR,postH,12),color.clone()));
    post.add(new T.Mesh(new T.SphereGeometry(postR*1.5,10,8),p.gold));
    post.position.set(sx*(w/2+postR),postH/2,sz*(d/2+postR));
    g.add(post);
  }
  addMesh(g,bevelBox(w,.10,d,.03),color.clone(),0,mattressH/2,0);
  addMesh(g,bevelBox(w-.1,mattressH,d-.1,.03),duvet.clone(),0,mattressH+mattressH/2,0);
  addMesh(g,bevelBox(w*.95,.45,.05,.03),color.clone(),0,mattressH+mattressH+.225,-d/2+.027);
  addMesh(g,bevelBox(w*.8,.14,d*.75,.02),p.cream.clone(),0,mattressH+mattressH+.16,-d/2+.38);
  batchRigid(g);
  return g;
}

interface FloorLampOpts{h?:number;poleW?:number;shadeR?:number;color?:T.Material;glow?:T.Material}
/** A floor lamp: slim pole, shade and warm bulb. */
export function createFloorLamp(p:Palette,o:FloorLampOpts={}):T.Group{
  const g=new T.Group();g.name='modelled floor lamp';
  const h=o.h?? 1.7,poleW=o.poleW?? .025,shadeR=o.shadeR?? .22;
  const color=o.color?? p.iron,glow=o.glow?? p.flame;
  addMesh(g,new T.CylinderGeometry(poleW,poleW,h,12),color.clone(),0,h/2,0);
  addMesh(g,new T.CylinderGeometry(shadeR,shadeR*.75,.28,16),p.ochre.clone(),0,h+.14,0);
  const bulb=new T.Mesh(new T.SphereGeometry(.05,10,8),glow.clone());bulb.position.set(0,h+.14,0);g.add(bulb);
  return g;
}

interface TableLampOpts{h?:number;baseR?:number;shadeR?:number;color?:T.Material;glow?:T.Material}
/** A table lamp: base, stem and shade. */
export function createTableLamp(p:Palette,o:TableLampOpts={}):T.Group{
  const g=new T.Group();g.name='modelled table lamp';
  const h=o.h?? .45,baseR=o.baseR?? .09,shadeR=o.shadeR?? .14;
  const color=o.color?? p.terra,glow=o.glow?? p.flame;
  addMesh(g,new T.CylinderGeometry(baseR,baseR,h*.5,12),color.clone(),0,h*.25,0);
  addMesh(g,new T.CylinderGeometry(baseR*.5,baseR*.5,h*.5,12),p.gold.clone(),0,h*.75,0);
  addMesh(g,new T.CylinderGeometry(shadeR,shadeR*.65,.22,16),p.cream.clone(),0,h+.11,0);
  const bulb=new T.Mesh(new T.SphereGeometry(.04,10,8),glow.clone());bulb.position.set(0,h+.11,0);g.add(bulb);
  return g;
}

interface PlantOpts{h?:number;potR?:number;potH?:number;stemR?:number;foliage?:T.Material}
/** A potted plant: terracotta pot, soil, stem and leafy head. */
export function createPlant(p:Palette,o:PlantOpts={}):T.Group{
  const g=new T.Group();g.name='modelled potted plant';
  const h=o.h?? .7,potR=o.potR?? .16,potH=o.potH?? .26,stemR=o.stemR?? .012;
  const foliage=o.foliage?? p.green;
  addMesh(g,new T.CylinderGeometry(potR,potR,potH,14),p.terra.clone(),0,potH/2,0);
  addMesh(g,new T.CylinderGeometry(potR*1.08,potR*1.08,.04,14),p.dark.clone(),0,potH+.02,0);
  addMesh(g,new T.CylinderGeometry(stemR,stemR,h-potH-.3,8),p.wood.clone(),0,potH+(h-potH-.3)/2,0);
  addMesh(g,new T.SphereGeometry(.24,10,8),foliage.clone(),0,h-.12,0);
  addMesh(g,new T.SphereGeometry(.2,10,8),p.leaf.clone(),0,h,0);
  batchRigid(g);
  return g;
}

interface BookcaseOpts{w?:number;h?:number;d?:number;color?:T.Material;shelfCount?:number}
/** A bookcase / shelf with fixed shelves and a row of coloured book spines. */
export function createBookcase(p:Palette,o:BookcaseOpts={}):T.Group{
  const g=new T.Group();g.name='modelled bookcase';
  const w=o.w?? .95,h=o.h?? 1.7,d=o.d?? .3,shelfCount=o.shelfCount?? 4;
  const color=o.color?? p.wood;
  const shelfD=d-.05;
  addMesh(g,bevelBox(w,h,.04,.03),color.clone(),0,h/2,d/2-.02);
  addMesh(g,bevelBox(w,h,.015,.01),p.cream.clone(),0,h/2,d-.008);
  const shelfH=(h-.1)/shelfCount;
  for(let i=0;i<shelfCount;i++){
    addMesh(g,bevelBox(w,.035,shelfD,.02),color.clone(),0,.1+i*shelfH,d/2-.025);
    addMesh(g,bevelBox(.03,shelfH,.02,.01),color.clone(),-w/2+.015,.1+i*shelfH+shelfH/2,d/2-.025);
    addMesh(g,bevelBox(.03,shelfH,.02,.01),color.clone(),w/2-.015,.1+i*shelfH+shelfH/2,d/2-.025);
  }
  const spineColors=[p.terra.color,p.teal.color,p.rose.color,p.ochre.color,p.cream.color,p.blue.color,p.pink.color,p.purple.color];
  let bi=0;
  for(let i=0;i<shelfCount;i++){
    const y=.1+i*shelfH+.02;
    const spineCount=Math.floor(w/.075);
    for(let j=0;j<spineCount;j++){
      const x=-w/2+.04+j*.075;
      addMesh(g,bevelBox(.06,shelfH-.04,.028,.01),spineColors[bi%spineColors.length],x,y+.01,d-.03);
      bi++;
    }
  }
  batchRigid(g);
  return g;
}

interface RugOpts{w?:number;d?:number;color?:T.Material;border?:T.Material}
/** A woven rug with a repeating border pattern, flat on the floor. */
export function createRug(p:Palette,o:RugOpts={}):T.Group{
  const g=new T.Group();g.name='modelled rug';
  const w=o.w?? 2.2,d=o.d?? 1.6;
  const color=o.color?? p.cloth,border=o.border?? p.gold;
  addMesh(g,bevelBox(w,.01,d,.005),color.clone(),0,.005,0);
  for(const s of [-1,1]){
    addMesh(g,bevelBox(w,.01,.18,.005),border.clone(),0,.006,s*(d/2-.09));
    addMesh(g,bevelBox(.18,.01,d,.005),border.clone(),s*(w/2-.09),.006,0);
  }
  batchRigid(g);
  return g;
}

interface FrameOpts{w?:number;h?:number;frameColor?:T.Material;mat?:T.Material}
/** A picture frame with a moulding profile and a canvas/mat. */
export function createFrame(p:Palette,o:FrameOpts={}):T.Group{
  const g=new T.Group();g.name='modelled frame';
  const w=o.w?? .7,h=o.h?? .9;
  const frameColor=o.frameColor?? p.wood,mat=o.mat?? p.cream;
  addMesh(g,bevelBox(w+.1,h+.1,.03,.03),frameColor.clone(),0,0,.016);
  addMesh(g,bevelBox(w,h,.008,.005),mat.clone(),0,0,.017);
  addMesh(g,bevelBox(w-.06,h-.06,.002,.002),p.white.clone(),0,0,.0175);
  batchRigid(g);
  return g;
}

interface CurtainOpts{span?:number;h?:number;rodY?:number;color?:T.Material}
/** Window curtains: a rod plus two fabric panels. */
export function createCurtains(p:Palette,o:CurtainOpts={}):T.Group{
  const g=new T.Group();g.name='modelled curtains';
  const span=o.span?? 1.4,h=o.h?? 1.7,rodY=o.rodY?? 2.6;
  const color=o.color?? p.cloth;
  addMesh(g,new T.CylinderGeometry(.03,.03,span,10),p.wood.clone(),0,rodY,span/2);
  g.children[g.children.length-1].rotation.z=Math.PI/2;
  const panelW=.22;
  for(const s of [-1,1]){
    addMesh(g,bevelBox(panelW,h,.03,.02),color.clone(),s*(span/2-panelW/2),rodY-h/2,span/2);
    g.children[g.children.length-1].rotation.z=Math.PI/2;
  }
  batchRigid(g);
  return g;
}

interface PanDeMuertoOpts{s?:number}
/** Pan de muerto loaf with the characteristic crossed bones. */
export function createPanDeMuerto(p:Palette,o:PanDeMuertoOpts={}):T.Group{
  const g=new T.Group();g.name='modelled pan de muerto';
  const s=o.s?? 1;
  const loaf=new T.Mesh(new T.SphereGeometry(.28*s,.8*s,.62*s,10,8,0,Math.PI/2),p.bread.clone());
  loaf.position.set(0,.34*s,0);g.add(loaf);
  const knob=new T.Mesh(new T.SphereGeometry(.08*s,.7*s,.5*s,8,6),p.bread.clone());knob.position.set(0,.66*s,0);g.add(knob);
  const bone1=bevelBox(.55*s,.04*s,.08*s,.015);tint(bone1,p.icing.color);const b1=new T.Mesh(bone1,propMat);b1.position.set(0,.66*s,0);g.add(b1);
  const bone2=bevelBox(.08*s,.04*s,.55*s,.015);tint(bone2,p.icing.color);const b2=new T.Mesh(bone2,propMat);b2.position.set(0,.66*s,0);g.add(b2);
  batchRigid(g);
  return g;
}

interface OfrendaOpts{w?:number;d?:number;h?:number}
/** A small ofrenda altar: table, candles, marigold blooms, sugar skull, photo frame. */
export function createOfrenda(p:Palette,o:OfrendaOpts={}):T.Group{
  const g=new T.Group();g.name='modelled ofrenda';
  const w=o.w?? .9,d=o.d?? .55,h=o.h?? .75;
  addMesh(g,bevelBox(w,.05,d,.03),p.wood.clone(),0,h,0);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    addMesh(g,bevelBox(.05,h-.1,.05,.02),p.wood.clone(),sx*(w/2-.06),h/2-.05,sz*(d/2-.06));
  }
  for(let i=0;i<3;i++){
    const a=(i/3)*Math.PI*2,r=.22;
    const candle=new T.Group();
    const cyl=new T.Mesh(new T.CylinderGeometry(.035,.035,.22,10),p.wax.clone());cyl.position.set(0,.11,0);candle.add(cyl);
    const fl=new T.Mesh(new T.SphereGeometry(.018,8,6),p.flame.clone());fl.position.set(0,.245,0);candle.add(fl);
    candle.position.set(Math.cos(a)*r,h+.02,Math.sin(a)*r);
    g.add(candle);
  }
  const skull=new T.Mesh(new T.SphereGeometry(.11,10,8),p.icing.clone());skull.position.set(0,h+.18,.05);g.add(skull);
  for(let i=0;i<4;i++){
    const a=(i/4)*Math.PI*2,r=.16;
    const bloom=new T.Mesh(new T.SphereGeometry(.045,8,6),p.orange.clone());
    bloom.position.set(Math.cos(a)*r,h+.09,Math.sin(a)*r);g.add(bloom);
  }
  batchRigid(g);
  return g;
}

interface PapelPicadoOpts{count?:number;flagW?:number;flagH?:number;spacing?:number;h?:number}
/** Papel picado banner: a string of folded tissue flags. */
export function createPapelPicado(p:Palette,o:PapelPicadoOpts={}):T.Group{
  const g=new T.Group();g.name='modelled papel picado';
  const count=o.count?? 6,flagW=o.flagW?? .45,flagH=o.flagH?? .34,spacing=o.spacing?? .42,h=o.h?? 2.6;
  const colors=[p.pink,p.orange,p.paperTeal,p.purple,p.ochre,p.rose];
  const flag=new T.Shape();flag.moveTo(0,0);flag.lineTo(flagW,0);flag.lineTo(flagW*.55,flagH);flag.closePath();
  const flagGeo=new T.ShapeGeometry(flag);
  for(let i=0;i<count;i++){
    const x=-((count-1)*spacing/2)+i*spacing;
    const mat=colors[i%colors.length].clone();mat.side=T.DoubleSide;
    const flagM=new T.Mesh(flagGeo,mat);flagM.position.set(x,h+Math.sin(i*.7)*.06,0);flagM.rotation.z=-.05+i*.02;g.add(flagM);
  }
  const string=new T.Mesh(new T.CylinderGeometry(.006,.006,(count-1)*spacing,8),p.iron.clone());string.position.set(0,h,0);string.rotation.z=Math.PI/2;g.add(string);
  return g;
}

interface BooksOpts{w?:number;d?:number;count?:number}
/** A set of books: coloured spines of varying heights. */
export function createBooks(p:Palette,o:BooksOpts={}):T.Group{
  const g=new T.Group();g.name='modelled books';
  const w=o.w?? .7,d=o.d?? .22,count=o.count?? 8;
  const colors=[p.terra.color,p.teal.color,p.rose.color,p.ochre.color,p.cream.color,p.blue.color,p.pink.color,p.purple.color];
  for(let i=0;i<count;i++){
    const hh=.16+((((i*2654435761)|0)>>>0)/4294967296)*.22;
    const spine=bevelBox(.05,hh,.16,.015);tint(spine,colors[i%colors.length]);
    const x=-w/2+.03+i*(w/count);
    addMesh(g,spine,p.wood.clone(),x,hh/2+.02,d/2-.09);
  }
  batchRigid(g);
  return g;
}

/**
 * Bake a group into ONE template geometry. Returns a reusable `place(root, spots)`
 * that instances the template under `root`.
 */
export function defineProp(group:T.Group){
  group.updateMatrixWorld(true);
  const inverse=new T.Matrix4().copy(group.matrixWorld).invert(),parts:T.BufferGeometry[]=[];
  group.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material))parts.push(ensureIndexed(cloneGeometry(o.geometry).applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))));});
  const geo=merge(parts);
  return {geometry:geo,material:propMat};
}

/**
 * Place `count` instances of a baked template under `root` from local-space spots.
 */
export function placeProp(root:T.Object3D,geometry:T.BufferGeometry,material:T.Material,spots:{x:number;y:number;z:number;ry?:number;s?:number}[]){
  const im=new T.InstancedMesh(geometry,material,Math.max(1,spots.length)),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3();
  spots.forEach((spot,i)=>{e.set(0,spot.ry??0,0);q.setFromEuler(e);p.set(spot.x,spot.y,spot.z);const k=spot.s??1;s.set(k,k,k);m.compose(p,q,s);im.setMatrixAt(i,m);});
  im.name=`Instanced prop`;
  im.castShadow=false;im.receiveShadow=true;im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.computeBoundingBox();
  root.add(im);return im;
}

/** The full catalogue keyed by name. */
export function catalogue(p:Palette){
  return {
    chair:()=>createChair(p),
    table:()=>createTable(p),
    wardrobe:()=>createWardrobe(p),
    bed:()=>createBed(p),
    floorLamp:()=>createFloorLamp(p),
    tableLamp:()=>createTableLamp(p),
    plant:()=>createPlant(p),
    bookcase:()=>createBookcase(p),
    rug:()=>createRug(p),
    frame:()=>createFrame(p),
    curtains:()=>createCurtains(p),
    panDeMuerto:()=>createPanDeMuerto(p),
    ofrenda:()=>createOfrenda(p),
    papelPicado:()=>createPapelPicado(p),
    books:()=>createBooks(p),
  };
}

export {propMat as propsMaterial};
