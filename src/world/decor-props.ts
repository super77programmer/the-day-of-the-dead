import * as T from 'three';
import {InstancedProps,propGeometry,propPiece,propTemplate} from './prop-instancing';
import {panDeMuertoBatch} from './objects';
import {ball,box,cylinder,mesh} from './objects';
import {random} from './materials';
import {stampAsset} from './furniture';
import type {FurnitureKit} from './furniture';

/**
 * Lane 10 decoration and workshop props.
 *
 * Round 22's banners were `box(parent, colour, x, y, z, .52, .36, .012)` — a coloured brick where a
 * sheet of cut paper should be — and several "lanterns" on walls and pillars were spheres or glowing
 * cubes. Those four families become real objects here, authored once and shared:
 *
 *  •  **Papel picado** — the sheet is a `Shape` with punched holes and a scalloped hem, so light
 *     passes *through* the cut-outs. No alpha test and no second material; the same silhouette is
 *     available as an instanced template for strung rows across a street.
 *  •  **Farol** — a tin frame, four glazed panes, a candle inside, ventilator slots and a hanging
 *     ring; the instanced variant is one merged geometry for repeated street lanterns.
 *  •  **Cempasúchil** — garlands and swags strung on a catenary, instanced as blooms plus buds, so a
 *     6 m swag costs two draws instead of 60 flower groups.
 *  •  **Workshop props** — potter's wheel, adobe kiln, carving bench and glaze shelf for the artisan
 *     quarter and the flower-and-chemistry workshop, all at working height.
 *
 * Carryable shop goods are at the bottom. Rule 6: "provide carryable shop items with correct
 * attachment origins" — the origin of every item is the **grip point**, the point a hand closes on,
 * with `userData.carry = {grip, mount, radius, mass, size, hand}`. A consumer parents the item to a
 * hand bone, applies `mount`, and the grip lands in the palm instead of the object floating beside
 * the wrist or sinking through it.
 *
 * Every placement is deterministic: a seeded LCG, never `Math.random()`.
 */

const q=(v:number)=>Math.round(v*1000)/1000;
const solid=<O extends T.Object3D>(object:O,label:string):O=>{object.userData.solid=label;return object;};
type Spot={x:number;y:number;z:number;rx?:number;ry?:number;rz?:number;s?:number;sx?:number;sy?:number;sz?:number;color?:T.ColorRepresentation};

/** One instanced draw for a list of spots, with optional per-instance tint. */
function batch(parent:T.Object3D,geometry:T.BufferGeometry,mat:T.Material,spots:Spot[],name:string,seed=1):T.InstancedMesh|null{
  if(!spots.length)return null;
  const im=new T.InstancedMesh(geometry,mat,spots.length),dummy=new T.Object3D(),rng=random(seed);
  let coloured=false;
  spots.forEach((spot,index)=>{
    dummy.position.set(spot.x,spot.y,spot.z);
    dummy.rotation.set(spot.rx??(rng()-.5)*.3,spot.ry??rng()*6.283,spot.rz??(rng()-.5)*.3);
    const s=spot.s??1;dummy.scale.set(spot.sx??s,spot.sy??s,spot.sz??s);
    dummy.updateMatrix();im.setMatrixAt(index,dummy.matrix);
    if(spot.color){im.setColorAt(index,new T.Color(spot.color));coloured=true;}
  });
  im.name=name;im.castShadow=false;im.receiveShadow=true;
  im.instanceMatrix.needsUpdate=true;
  if(coloured&&im.instanceColor)im.instanceColor.needsUpdate=true;
  im.computeBoundingSphere();im.computeBoundingBox();
  parent.add(im);return im;
}

/** The punched pattern every picado sheet shares: courses of diamonds and flowers over a scalloped hem. */
function picadoShape(span:number,drop:number,rows:number,columns:number,seed=3){
  const shape=new T.Shape();
  const steps=Math.max(3,Math.round(span/.22));
  shape.moveTo(-span/2,0);
  shape.lineTo(span/2,0);
  shape.lineTo(span/2,-drop);
  for(let i=steps;i>=0;i--){ // scalloped hem: the sheet dips between the cuts
    const x=-span/2+i*span/steps;
    shape.quadraticCurveTo(x,-drop-drop*.06,x-span/(steps*2),-drop*.985);
  }
  shape.closePath();
  const rng=random(seed),cellW=span/(columns+1),cellH=drop/(rows+1);
  for(let r=0;r<rows;r++)for(let c=0;c<columns;c++){
    const cx=-span/2+cellW*(c+1),cy=-cellH*(r+1)-drop*.02,size=Math.min(cellW,cellH)*(.28+rng()*.10);
    if(size<=.004)continue;
    const hole=new T.Path();
    if((r+c)%3===0){ // a four-petal flower, cut rather than printed
      hole.moveTo(cx,cy+size);
      for(let k=0;k<4;k++){
        const a=k*Math.PI/2;
        hole.lineTo(cx+Math.cos(a)*size*.45,cy+Math.sin(a)*size*.45);
        hole.lineTo(cx+Math.cos(a+.785)*size,cy+Math.sin(a+.785)*size);
      }
      hole.closePath();
    }else{
      hole.moveTo(cx,cy+size);hole.lineTo(cx+size*.72,cy);hole.lineTo(cx,cy-size);hole.lineTo(cx-size*.72,cy);hole.closePath();
    }
    shape.holes.push(hole);
  }
  return shape;
}
const picadoCache=new Map<string,T.BufferGeometry>();
/** A sheet of cut paper as real geometry: holes are holes, not painted dots. */
export function papelPicadoGeometry(span:number,drop:number,rows=3,columns=6,seed=3){
  const key=`pic|${q(span)}|${q(drop)}|${rows}|${columns}|${seed}`;
  const cached=picadoCache.get(key);if(cached)return cached;
  const geo=new T.ShapeGeometry(picadoShape(span,drop,rows,columns,seed),3);
  picadoCache.set(key,geo);return geo;
}

export type PicadoOptions={span?:number;drop?:number;rows?:number;columns?:number;sag?:number;cord?:boolean;seed?:number;label?:string;facing?:'x'|'z'};
/**
 * A strung banner: the sheet hangs from a cord that sags between two nails. Geometry only — the
 * colour comes from the caller so a whole street shares four materials, and the sway animation stays
 * with the lanes that own motion.
 */
export function createPapelPicadoBanner(parent:T.Object3D,material:T.Material,o:PicadoOptions={}){
  const span=o.span??1.20,drop=o.drop??.42,sag=o.sag??.10;
  const group=new T.Group();group.name=o.label??'Papel picado banner';parent.add(group);
  const sheet=new T.Mesh(papelPicadoGeometry(span,drop,o.rows??3,o.columns??6,o.seed??3),material.clone());
  (sheet.material as T.MeshStandardMaterial).side=T.DoubleSide;
  sheet.material.name='Papel picado sheet';
  sheet.position.y=-sag*.5;sheet.castShadow=false;sheet.receiveShadow=false;
  group.add(sheet);
  if(o.cord!==false){
    const pts:T.Vector3[]=[];
    for(let i=0;i<=8;i++){
      const t=i/8;
      pts.push(new T.Vector3(-span/2-.66+t*(span+1.32),Math.sin(t*Math.PI)*sag,sheet.position.y*.02));
    }
    const cord=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.008,4,false),new T.MeshStandardMaterial({color:'#6a5138',roughness:.95}));
    cord.castShadow=false;group.add(cord);
    for(const sx of [-1,1])group.add(new T.Mesh(new T.SphereGeometry(.014,5,4),new T.MeshStandardMaterial({color:'#3a3f47',roughness:.5,metalness:.6}))).position.set(sx*(span/2+.66),0,0);
  }
  if(o.facing==='z')group.rotation.y=Math.PI/2;
  stampAsset(group,'papel-picado');
  return group;
}

/** Instanced picado template per colour: one merged, vertex-coloured geometry per sheet size. */
export function preparePicadoTemplates(variants:{span:number;drop:number;color:T.ColorRepresentation;rows?:number;columns?:number}[]){
  const keys:string[]=[];
  variants.forEach((variant,index)=>{
    const key=`picado ${index}`;
    propTemplate(key,()=>{
      const geo=papelPicadoGeometry(variant.span,variant.drop,variant.rows??3,variant.columns??6,7+index);
      const tinted=geo.clone();tinted.deleteAttribute('uv');
      const c=new T.Color(variant.color),colours=new Float32Array(tinted.attributes.position.count*3);
      for(let i=0;i<tinted.attributes.position.count;i++){colours[i*3]=c.r;colours[i*3+1]=c.g;colours[i*3+2]=c.b;}
      tinted.setAttribute('color',new T.BufferAttribute(colours,3));
      return [tinted];
    });
    keys.push(key);
  });
  return keys;
}
/**
 * Hang an instanced row of picado sheets along a line: `count` sheets between `from` and `to`, each
 * dipping on the same catenary the hero banner uses. One InstancedMesh per colour when the caller
 * flushes the shared `InstancedProps`.
 */
export function hangPapelPicadoRow(props:InstancedProps,parent:T.Object3D,from:[number,number,number],to:[number,number,number],count:number,keys:string[],yaw=0,sag=.28){
  const rng=random(Math.round((from[0]+to[0])*37)+count);
  for(let i=0;i<count;i++){
    const t=(i+.5)/count;
    props.addOn(parent,keys[i%keys.length],{
      x:from[0]+(to[0]-from[0])*t,
      y:from[1]+(to[1]-from[1])*t-Math.sin(t*Math.PI)*sag,
      z:from[2]+(to[2]-from[2])*t,
      ry:yaw,rz:(rng()-.5)*.10,
    });
  }
  return count;
}

/** A farol: tin frame, four panes, a candle, ventilator slots and a hanging ring. 40 cm tall. */
export function createFarolLantern(parent:T.Object3D,kit:FurnitureKit,o:{height?:number;hung?:boolean;tin?:T.ColorRepresentation;label?:string}={}){
  const h=o.height??.34,group=new T.Group();group.name=o.label??'Tin farol lantern';parent.add(group);
  const tin=o.tin?kit.painted(o.tin):kit.iron,pane=h*.42,body=h*.62;
  const add=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);group.add(m);return m;
  };
  add(new T.BoxGeometry(pane*2.1,.014,pane*2.1),tin,0,-h/2,0);                       // base plate
  add(new T.BoxGeometry(pane*2.3,.014,pane*2.3),tin,0,h/2-.02,0);                    // hood
  for(const sx of [-1,1])for(const sz of [-1,1])add(new T.BoxGeometry(.012,body,.012),tin,sx*pane,-h/2+body/2+.01,sz*pane);
  for(const sz of [-1,1])add(new T.BoxGeometry(pane*2,body*.9,.004),kit.glass,0,0,sz*(pane+.004));
  for(const sx of [-1,1])add(new T.BoxGeometry(.004,body*.9,pane*2),kit.glass,sx*(pane+.004),0,0);
  add(new T.BoxGeometry(.045,body*.42,.045),kit.s.wax,0,-body*.30,0);                 // the candle inside
  add(new T.SphereGeometry(1,6,4),kit.flame,0,-body*.05,0).scale.set(.028,.075,.028);
  const slots:Spot[]=[];
  for(const sx of [-1,1])for(const sz of [-1,1])slots.push({x:sx*pane*.72,y:h/2-.02,z:sz*pane*.72,ry:Math.atan2(sx,sz),s:1});
  batch(group,new T.BoxGeometry(.05,.014,.006),kit.painted('#f7d488'),slots,'farol ventilator slots');
  if(o.hung!==false)add(new T.TorusGeometry(.045,.007,3,10),tin,0,h/2+.05,0,Math.PI/2);
  stampAsset(group,'farol-lantern',{hang:[0,q(h/2+.09),0]});
  return group;
}

/** One merged farol geometry for repeated street lanterns: place the returned key through `InstancedProps`. */
export function prepareFarolTemplate(colour='#3a3f47',glass='#ffd9a0'){
  propTemplate('farol',()=>{
    const pieces:T.BufferGeometry[]=[],dummy=new T.Object3D();
    const add=(geo:T.BufferGeometry,color:T.ColorRepresentation,x:number,y:number,z:number,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
      geo.applyMatrix4(dummy.matrix);
      const c=new T.Color(color),colours=new Float32Array(geo.attributes.position.count*3);
      for(let i=0;i<geo.attributes.position.count;i++){colours[i*3]=c.r;colours[i*3+1]=c.g;colours[i*3+2]=c.b;}
      geo.setAttribute('color',new T.BufferAttribute(colours,3));
      pieces.push(geo);
    };
    const box=(w:number,h:number,d:number)=>new T.BoxGeometry(w,h,d);
    add(box(.10,.014,.10),colour,0,-.11,0);
    add(box(.11,.014,.11),colour,0,.11,0);
    for(const sx of [-1,1])for(const sz of [-1,1])add(box(.012,.22,.012),colour,sx*.048,0,sz*.048);
    add(box(.086,.20,.006),glass,0,0,.05);add(box(.086,.20,.006),glass,0,0,-.05);
    add(box(.006,.20,.086),glass,.05,0,0);add(box(.006,.20,.086),glass,-.05,0,0);
    add(box(.045,.09,.045),'#f2d89a',0,-.055,0);
    add(new T.SphereGeometry(1,6,4),'#ffe29a',0,.02,0,.028,.062,.028);
    add(new T.ConeGeometry(.062,.05,4),colour,0,.145,0,1,1,1,0,Math.PI/4);
    add(new T.TorusGeometry(.028,.006,3,8),colour,0,.185,0,1,1,1,Math.PI/2);
    return pieces;
  });
  return 'farol';
}

/**
 * A cempasúchil garland strung between two points: blooms and buds instanced along a catenary over a
 * twine tube. Two draws, deterministic scatter, real dimensions in `userData.assetInfo`.
 */
export type GarlandOptions={from?:[number,number,number];to?:[number,number,number];sag?:number;count?:number;seed?:number;name?:string};
export function createMarigoldGarland(parent:T.Object3D,kit:FurnitureKit,o:GarlandOptions={}){
  const from=o.from??[-1,0,0],to=o.to??[1,0,0],sag=o.sag??.24,count=o.count??14;
  const group=new T.Group();group.name=o.name??'Marigold garland';parent.add(group);
  const rng=random(o.seed??4021),points:T.Vector3[]=[];
  for(let i=0;i<=count;i++){
    const t=i/count;
    points.push(new T.Vector3(
      from[0]+(to[0]-from[0])*t,
      from[1]+(to[1]-from[1])*t-Math.sin(t*Math.PI)*sag,
      from[2]+(to[2]-from[2])*t,
    ));
  }
  const twine=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(8,count),.011,4,false),kit.painted('#6a5138'));
  twine.castShadow=false;group.add(twine);
  const blooms:Spot[]=[],buds:Spot[]=[];
  for(let i=0;i<count;i++){
    const p=points[Math.min(points.length-1,i+.5|0)]??points[i];
    blooms.push({x:p.x,y:p.y-.035,z:p.z,s:.072+rng()*.03,color:i%7===0?'#e8508a':i%3===0?'#ffc852':'#f29821'});
    if(i%2===0)buds.push({x:p.x+(rng()-.5)*.06,y:p.y-.09,z:p.z+(rng()-.5)*.06,s:.028+rng()*.014,color:'#465e3c'});
  }
  batch(group,new T.SphereGeometry(1,6,4),kit.p.orange,blooms,'garland cempasúchil blooms',o.seed??4021);
  batch(group,new T.IcosahedronGeometry(1,0),kit.p.green,buds,'garland marigold buds',(o.seed??4021)+1);
  const length=points[0].distanceTo(points[points.length-1]);
  stampAsset(group,'marigold-garland',{blooms:count});
  return group;
}

/** Petal strands hanging below a garland — what a swag of marigolds actually does at its hem. */
export function createPetalFringe(parent:T.Object3D,kit:FurnitureKit,o:{span?:number;count?:number;seed?:number;label?:string}={}){
  const span=o.span??2.2,count=o.count??Math.round(span/.16);
  const group=new T.Group();group.name=o.label??'Marigold petal fringe';parent.add(group);
  const rng=random(o.seed??55),petals:Spot[]=[];
  for(let i=0;i<count;i++){
    const x=-span/2+i*span/count+(rng()-.5)*.05;
    for(let k=0;k<3;k++)petals.push({x,y:-.05-k*.055,z:(rng()-.5)*.04,sx:.030+rng()*.012,sy:.010,sz:.026,color:k===1?'#ffc852':'#f29821'});
  }
  batch(group,new T.SphereGeometry(1,5,3),kit.p.orange,petals,'petal fringe',o.seed??55);
  stampAsset(group,'petal-fringe');
  return group;
}

/**
 * The alebrije as one merged, vertex-coloured template: a Fantrelli-style creature silhouette —
 * barrel body, block snout, two ears, four legs, a curled tail, a crest and painted spots — that
 * `InstancedProps` can scatter on a shelf or a pedestal in a single draw. The carryable version at
 * the bottom of this file is the same creature authored as a group, because a hand-held one needs a
 * grip and a name; a shelf of eighteen needs one draw.
 */
export function alebrijeTemplateGeometry(key='alebrije',body:T.ColorRepresentation='#2c6f78',crests:[T.ColorRepresentation,T.ColorRepresentation]=['#ffc852','#f29821']){
  return propTemplate(key,()=>{
    const base=new T.Color(body),light=base.clone().offsetHSL(0,0,.14);
    const parts=[
      propPiece(new T.SphereGeometry(1,9,6),base,0,0,0,.62,.44,.40),
      propPiece(new T.SphereGeometry(1,7,5),light,.52,.16,0,.30,.28,.30),                    // head
      propPiece(new T.BoxGeometry(.34,.16,.30),base,.78,.08,0,1,1,1,0,0,0),                    // snout
      propPiece(new T.ConeGeometry(.10,.22,4),crests[0],.52,.42,0,1,1,1,0,0,0),                // crest
      propPiece(new T.ConeGeometry(.07,.16,4),crests[1],.44,.30,.20,1,1,1,-.5,0,0),
      propPiece(new T.ConeGeometry(.07,.16,4),crests[1],.44,.30,-.20,1,1,1,.5,0,0),            // ears
      propPiece(new T.CylinderGeometry(.07,.06,.30,5),base,.30,-.44,.18),
      propPiece(new T.CylinderGeometry(.07,.06,.30,5),base,.30,-.44,-.18),
      propPiece(new T.CylinderGeometry(.07,.06,.30,5),base,-.30,-.44,.18),
      propPiece(new T.CylinderGeometry(.07,.06,.30,5),base,-.30,-.44,-.18),                    // legs
      propPiece(new T.TorusGeometry(.14,.045,3,7,4.2),crests[0],-.66,.10,0,1,1,1,0,Math.PI/2,0), // curled tail
      propPiece(new T.SphereGeometry(1,5,3),crests[0],.10,.22,.24,.10,.10,.06),                // painted spots
      propPiece(new T.SphereGeometry(1,5,3),crests[1],-.18,.16,-.24,.08,.08,.06),
      propPiece(new T.SphereGeometry(1,5,3),crests[0],-.42,.06,.20,.07,.07,.05),
      propPiece(new T.BoxGeometry(.46,.05,.72),crests[1],0,.30,0,1,1,1,.10,0,0),               // wing plate
    ];
    return parts;
  });
}
let sharedPropMat:T.MeshStandardMaterial|undefined;
/**
 * One real mesh of a registered template, for the single figure on a pedestal or a gallery landing
 * where an instanced district batch is the wrong tool. Geometry and material stay shared, so five of
 * these cost five draws and no extra buffers.
 */
export function propInstance(key:string,material?:T.Material){
  const mesh2=new T.Mesh(propGeometry(key),material??(sharedPropMat??=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.02,side:T.DoubleSide})));
  mesh2.name=`Detail lane ${key}`;mesh2.castShadow=false;mesh2.receiveShadow=true;return mesh2;
}

/** Register the alebrije template under its paint variants and return the `InstancedProps` keys. */
export function prepareAlebrijeTemplates(variants:{key:string;body:T.ColorRepresentation;crest?:[T.ColorRepresentation,T.ColorRepresentation]}[]){
  variants.forEach(variant=>alebrijeTemplateGeometry(variant.key,variant.body,variant.crest??['#ffc852','#f29821']));
  return variants.map(variant=>variant.key);
}

// ---------------------------------------------------------------------------
// Workshop props
// ---------------------------------------------------------------------------

/** Potter's wheel: splash pan, bat, a vessel mid-throw, treadle wheel, tool row, 0.62 m high. */
export function createPotterWheel(parent:T.Object3D,kit:FurnitureKit,o:{label?:string}={}){
  const group=new T.Group();group.name=o.label??'Potter’s wheel';parent.add(group);
  // Two collider entries, because the world has two harvests: the street split reads the asset's own
  // box (so the group is flagged), while the shop integrity checks keep only *meshes* marked solid —
  // a group-only flag there means a visitor walks straight through the wheel.
  solid(group,'potter’s wheel');
  const add=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
    const m=mesh2(group,geo,mat,x,y,z);m.rotation.set(rx,ry,rz);return m;
  };
  solid(add(new T.BoxGeometry(.98,.08,.74),kit.wood,0,.42,0),'potter’s wheel frame');
  for(const sx of [-1,1])for(const sz of [-1,1])add(new T.BoxGeometry(.09,.38,.09),kit.darkWood,sx*.36,.19,sz*.28);
  add(new T.BoxGeometry(.72,.05,.56),kit.darkWood,0,.10,0);
  mesh2(group,new T.CylinderGeometry(.30,.26,.11,14,1,true),kit.s.clay,-.06,.515,.02);
  mesh2(group,new T.CylinderGeometry(.24,.24,.03,14),kit.s.stone,-.06,.49,.02);      // throwing bat
  mesh2(group,new T.LatheGeometry([[.10,0],[.135,.05],[.115,.13],[.13,.19],[.10,.23]].map(([r,y])=>new T.Vector2(r,y)),12),kit.s.clay,-.06,.505,.02); // the vessel
  const ring=mesh2(group,new T.TorusGeometry(.28,.028,4,14),kit.iron,-.06,.455,.02);ring.rotation.x=Math.PI/2;
  const wheel=mesh2(group,new T.CylinderGeometry(.20,.20,.03,12),kit.darkWood,.30,.20,-.18);wheel.rotation.x=Math.PI/2;
  const axle=mesh2(group,new T.CylinderGeometry(.012,.012,.30,6),kit.iron,.30,.30,-.18);axle.rotation.z=Math.PI/2;void wheel;
  const tools:Spot[]=[];
  for(let i=0;i<5;i++)tools.push({x:.20+i*.06,y:.485,z:.20,ry:(i-2)*.22,s:1,color:i%2?'#c9974f':'#8a4a2c'});
  batch(group,new T.BoxGeometry(.05,.012,.11),kit.paleWood,tools,'wheel tools',17);
  stampAsset(group,'potters-wheel');
  return group;
}
function mesh2(parent:T.Object3D,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
}

/** Adobe kiln: domed chamber, stoke mouth, bisque ware inside, flue and a stacked fuel pile. */
/**
 * Backhouse adobe kiln / bread horno: a swept dome on a stone hearth pad, a brick-lined stoke mouth
 * under a five-voussoir arch with a keystone, a clay flue collar, fuel stacked at the cheek, and the
 * load inside — bisque pots (`ware:'bisque'`) or loaves (`ware:'bread'`, the tour's own pan de muerto
 * template, one instanced draw).
 *
 * `fire` is a parameter on purpose: a room that owns an emissive flame material must hand it over so
 * the glow joins the district's flicker batch instead of sitting steady beside it.
 */
export function createKiln(parent:T.Object3D,kit:FurnitureKit,o:{
  label?:string;loading?:boolean;ware?:'bisque'|'bread';fire?:T.Material;
}={}){
  const group=new T.Group();group.name=o.label??'Backhouse clay kiln';parent.add(group);
  const adobe=kit.painted('#9d6b48');
  solid(group,'kiln');
  // A hearth pad on the floor is what the shop harvests read as the kiln's collider: they keep only
  // *meshes* flagged solid, so a group-level flag alone means a visitor walks through the dome.
  solid(mesh2(group,new T.BoxGeometry(2.36,.07,1.86),kit.s.stone,0,.035,0),'kiln hearth pad');
  mesh2(group,new T.BoxGeometry(1.72,.30,1.54),adobe,0,.14,0);
  mesh2(group,new T.SphereGeometry(1,12,7,0,Math.PI*2,0,Math.PI/2),adobe,0,.30,0).scale.set(.86,.62,.78);
  mesh2(group,new T.CylinderGeometry(.15,.17,.34,8),adobe,.10,.86,-.10);
  mesh2(group,new T.BoxGeometry(.44,.26,.10),kit.darkWood,0,.15,.78);
  // The mouth is laid up, not punched: five voussoirs and a keystone over the opening, one draw.
  const arch:Spot[]=[];
  for(let i=0;i<5;i++){const a=Math.PI*(.16+.17*i);arch.push({x:Math.cos(a)*.30,y:.20+Math.sin(a)*.22,z:.80,s:1,color:i===2?'#8d5a3c':'#7c4a30'});}
  batch(group,new T.BoxGeometry(.12,.09,.05),kit.painted('#7c4a30'),arch,'kiln mouth arch',29);
  mesh2(group,new T.CircleGeometry(.16,10),kit.painted('#2b1c20'),0,.18,.771);
  mesh2(group,new T.SphereGeometry(1,6,4),o.fire??kit.flame,0,.14,.74).scale.set(.13,.07,.10);
  if(o.loading!==false){
    const ware:Spot[]=[],glazes=['#b3502f','#d07b3e','#e6d3b0','#8a3a52','#2c6f78','#3a5a86'];
    const rng=random(303);
    for(let i=0;i<5;i++){const a=i/5*6.283;ware.push({x:Math.cos(a)*.44,y:.36+(i%2)*.22,z:Math.sin(a)*.38,s:.12+rng()*.03,color:glazes[i%glazes.length]});}
    batch(group,new T.LatheGeometry([[.62,0],[.95,.35],[.78,.72],[.5,.9],[.55,1]].map(([r,y])=>new T.Vector2(r,y)),8),kit.s.clay,ware,'kiln bisque ware',313);
  }
  // A bread horno loads with loaves on the sole, not pots on shelves.
  if(o.ware==='bread'){
    const loaves:Spot[]=[];
    for(let i=0;i<4;i++)loaves.push({x:-.30+i*.20,y:.30,z:.30+(i%2)*.14,s:.15,ry:(i-1.5)*.14});
    panDeMuertoBatch(group,loaves,'kiln loaves baking',group);
  }
  const fuel:Spot[]=[];
  for(let i=0;i<6;i++)fuel.push({x:-.94+(i%3)*.13,y:.052+Math.floor(i/3)*.13,z:.70,rx:Math.PI/2,ry:0,rz:(i%2?.9:0)+i*.06,s:1});
  batch(group,new T.CylinderGeometry(.038,.044,.46,6),kit.darkWood,fuel,'kiln firewood',71);
  stampAsset(group,'kiln',{caseWidth:1.72,caseHeight:.94,caseDepth:1.54,ware:o.ware==='bread'?'bread':'bisque'});
  return group;
}

/**
 * Shop kiln for a pottery *store* room: a masonry case with a glazed viewing mouth, three fire slabs
 * and three embers standing proud of the aperture, a cornice, a coping and a soot-stained flue.
 *
 * The mouth, the pane, the fire and the embers are reproduced at the exact dimensions the pottery
 * quarter's own integrity tests pin down (`tests/living-shop-integrity.test.mjs` measures the fire in
 * the kiln's own frame, and compares its parts by material identity): the fire has to read as the
 * room's brightest surface, proud of the aperture plane, never as a decal beside it. Everything else
 * is modelled rather than painted — brick courses up both cheeks, an iron lintel over the mouth, tie
 * plates at the corners, a soot wash under the flue — and none of it crosses the mouth plane beyond
 * the fire itself, so nothing new can stand between a visitor and the flame or protrude onto floor a
 * visitor can walk.
 *
 * The materials are passed in, not invented: the room owns its limestone, its glazed tile, its dark
 * recess and its emissive flame, and the tests compare them by identity. One recess mesh, at least
 * five flame meshes, of which exactly three are small enough for the world's flame pose to treat as
 * candles — that is the contract, and it is the contract *because* the fire must not flap.
 */
export function createShopKiln(parent:T.Object3D,kit:FurnitureKit,o:{
  label?:string;shell?:T.Material;cornice?:T.Material;coping?:T.Material;glass?:T.Material;
  recess?:T.Material;fire?:T.Material;ember?:T.Material;iron?:T.Material;
}={}){
  const group=new T.Group();group.name=o.label??'Pottery kiln with a glowing mouth';parent.add(group);
  const shell=o.shell??kit.s.stone,cornice=o.cornice??kit.painted('#d9cbb4'),coping=o.coping??kit.paleWood;
  const glass=o.glass??kit.painted('#9fb4b8'),recess=o.recess??kit.darkWood,fire=o.fire??kit.flame;
  const ember=o.ember??kit.painted('#e07a2c'),iron=o.iron??kit.iron;
  const brick=kit.painted('#8a5138'),soot=kit.painted('#3a2a26');
  solid(box(group,shell,0,.62,0,1.9,1.24,1.7),'pottery kiln body');
  solid(box(group,cornice,0,1.42,0,2.02,.42,1.82),'pottery kiln cornice');
  box(group,coping,0,1.66,0,1.7,.14,1.5);
  cylinder(group,iron,-.55,2.28,-.45,.20,1.0);
  cylinder(group,iron,-.55,2.86,-.45,.24,.16);
  // The mouth: exactly one dark recess, a glazed pane, and the fire proud of both.
  box(group,recess,0,.66,.86,1.06,.78,.08);
  box(group,glass,0,.62,.90,.92,.60,.04);
  solid(box(group,fire,0,.52,.92,.78,.34,.06),'pottery kiln fire');
  solid(box(group,fire,-.22,.44,.94,.26,.18,.05),'pottery kiln fire');
  solid(box(group,fire,.24,.46,.94,.22,.22,.05),'pottery kiln fire');
  for(const cx of [-.3,0,.32])solid(ball(group,fire,cx,.36,.94,.09,.07,.09),'pottery kiln fire');
  for(const cx of [-.16,.18])solid(ball(group,ember,cx,.30,.95,.06,.05,.06),'pottery kiln fire');
  // Modelled masonry, kept inside the case's own front plane so the fire stays the only protrusion.
  // Eight brick courses, two tie plates and the lintel over the mouth share one instanced draw: they
  // are the same part (a small relief block) in the same material, which is exactly what a batch is for.
  const relief:Spot[]=[];
  for(const sx of [-1,1])for(let i=0;i<4;i++)relief.push({x:sx*.955,y:.34+i*.24,z:0,sx:.03,sy:.10,sz:1.44});
  batch(group,new T.BoxGeometry(1,1,1),brick,relief,'kiln brick courses',13);
  // The lintel and the two tie plates stay individual meshes: the room's walkability test measures the
  // forward reach of every part of the kiln, and an InstancedMesh reports one box spanning all of its
  // spots — a batched lintel would be measured as a metre-deep band crossing the whole facade.
  box(group,iron,0,1.10,.845,1.14,.07,.05);
  for(const sx of [-1,1])box(group,iron,sx*.60,1.24,.845,.06,.34,.05);
  box(group,soot,0,1.94,-.45,1.30,.12,.06);
  // Kindling stacked on the pad at the case's side: a stick's centre sits at its half-height so
  // nothing is drawn below the floor the visitor walks.
  // No kindling batch on the shop kiln: this is a showroom case set on a finished floor, and the
  // room's own walkability test measures every part's forward reach, so a stick pile beside it would
  // be one more thing between a visitor and the fire. The backhouse horno in the bakery keeps its.

  stampAsset(group,'shop-kiln');
  return group;
}

/** Carving bench: bench top, vice, chisels, an alebrije blank mid-carve, mallet and shavings. */
export function createCarvingBench(parent:T.Object3D,kit:FurnitureKit,o:{label?:string}={}){
  const group=new T.Group();group.name=o.label??'Alebrije carving bench';parent.add(group);
  solid(group,'carving bench');
  const add=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
    const m=mesh2(group,geo,mat,x,y,z);m.rotation.set(rx,ry,rz);return m;
  };
  solid(add(new T.BoxGeometry(1.72,.09,.72),kit.wood,0,.86,0),'carving bench top');
  for(const sx of [-1,1]){
    add(new T.BoxGeometry(.10,.86,.60),kit.darkWood,sx*.78,.42,0);
    add(new T.BoxGeometry(.09,.07,.56),kit.darkWood,sx*.78,.30,0);
  }
  add(new T.BoxGeometry(1.50,.05,.52),kit.paleWood,0,.52,0);
  add(new T.BoxGeometry(.14,.16,.05),kit.iron,-.74,.90,.10);            // vice jaw
  add(new T.CylinderGeometry(.014,.014,.16,6),kit.brass,-.74,.88,.16,Math.PI/2);
  const blank=add(new T.LatheGeometry([[.10,0],[.16,.10],[.13,.26],[.09,.34],[.11,.40]].map(([r,y])=>new T.Vector2(r,y)),10),kit.paleWood,.30,.905,-.04);
  blank.scale.set(1,1,.55);
  const chisels:Spot[]=[];
  for(let i=0;i<6;i++)chisels.push({x:-.30+i*.09,y:.905,z:.20,ry:(i-2.5)*.10,s:1,color:i%2?'#b3502f':'#d9c49a'});
  batch(group,new T.BoxGeometry(.030,.014,.24),kit.paleWood,chisels,'chisels and gouges',19);
  add(new T.CylinderGeometry(.028,.028,.20,7),kit.paleWood,.06,.94,.16,0,0,Math.PI/2); // mallet head
  add(new T.CylinderGeometry(.012,.014,.16,6),kit.wood,-.02,.93,.16,Math.PI/2);
  const shavings:Spot[]=[],rng=random(31);
  for(let i=0;i<12;i++)shavings.push({x:.20+(rng()-.5)*.6,y:.905,z:.05+(rng()-.5)*.4,sx:.042+rng()*.03,sy:.008,sz:.036,color:'#e6d2a8'});
  batch(group,new T.SphereGeometry(1,5,3),kit.painted('#e6d2a8'),shavings,'wood shavings',37);
  stampAsset(group,'carving-bench');
  return group;
}
/** Glaze shelf: a rack of fired ware with dipped rims, one draw for all the pots. */
export function createGlazeShelf(parent:T.Object3D,kit:FurnitureKit,o:{rows?:number;label?:string}={}){
  const rows=o.rows??3,group=new T.Group();group.name=o.label??'Glazed ware shelf';parent.add(group);
  const height=rows*.42+.16;
  solid(group,'glaze shelf');
  for(const sx of [-1,1])mesh2(group,new T.BoxGeometry(.07,height,.34),kit.wood,sx*.66,height/2,0);
  for(let r=0;r<rows;r++)mesh2(group,new T.BoxGeometry(1.40,.045,.32),kit.paleWood,0,.14+r*.42,0);
  solid(mesh2(group,new T.BoxGeometry(1.44,.10,.36),kit.darkWood,0,.05,0),'glaze shelf plinth');
  const ware:Spot[]=[],glazes=['#b3502f','#2c6f78','#e6d3b0','#8a3a52','#3a5a86','#d07b3e'],rng=random(77);
  for(let r=0;r<rows;r++)for(let i=0;i<4;i++)ware.push({x:-.50+i*.33,y:.165+r*.42,z:(rng()-.5)*.06,s:.12+rng()*.06,color:glazes[(r*4+i)%glazes.length]});
  batch(group,new T.LatheGeometry([[.62,0],[.95,.35],[.78,.72],[.5,.9],[.55,1]].map(([r,y])=>new T.Vector2(r,y)),8),kit.s.clay,ware,'glazed ware',91);
  stampAsset(group,'glaze-shelf');
  return group;
}

// ---------------------------------------------------------------------------
// Carryable shop goods
// ---------------------------------------------------------------------------

export type CarryableId='breadBasket'|'marigoldBunch'|'clayOlla'|'candleBundle'|'alebrijeFigure'|'copalBag'|'sugarSkullBox';
/** Real mass and size per item, and the offset a hand bone needs so the grip lands in the palm. */
export const CARRYABLE:Record<CarryableId,{label:string;mass:number;radius:number;size:[number,number,number];mount:[number,number,number];hand:'left'|'right'|'either'}>={
  breadBasket:{label:'Pan de muerto basket',mass:1.4,radius:.19,size:[.29,.43,.31],mount:[0,-.02,.02],hand:'left'},
  marigoldBunch:{label:'Cempasúchil bunch',mass:.4,radius:.17,size:[.20,.40,.26],mount:[0,.02,.02],hand:'right'},
  clayOlla:{label:'Clay olla',mass:2.2,radius:.14,size:[.24,.24,.24],mount:[0,.10,0],hand:'left'},
  candleBundle:{label:'Beeswax candle pair',mass:.5,radius:.09,size:[.10,.31,.08],mount:[0,.04,0],hand:'right'},
  alebrijeFigure:{label:'Painted alebrije',mass:.3,radius:.16,size:[.32,.18,.13],mount:[0,.02,0],hand:'right'},
  copalBag:{label:'Copal incense bag',mass:.8,radius:.12,size:[.16,.26,.17],mount:[0,.06,0],hand:'left'},
  sugarSkullBox:{label:'Calavera box',mass:.6,radius:.14,size:[.23,.17,.23],mount:[0,.09,0],hand:'either'},
};

/**
 * One shop item built for carrying. `group.position` **is** the grip point, so hanging a basket from
 * `rig.elbows[0]` at `[0,-.25,.04]` puts the handle in the hand and lets the body hang below it; an
 * olla is gripped at the neck with the belly under the forearm; a box is pinched at the lid.
 */
export function createCarryable(parent:T.Object3D,kit:FurnitureKit,id:CarryableId,o:{label?:string}={}){
  const spec=CARRYABLE[id],group=new T.Group();
  group.name=o.label??spec.label;
  parent.add(group);
  group.userData.carry={grip:[0,0,0] as [number,number,number],mount:spec.mount,radius:spec.radius,mass:spec.mass,size:spec.size,hand:spec.hand};
  group.userData.asset=`carryable-${id}`;
  const add=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
    const m=mesh2(group,geo,mat,x,y,z);m.rotation.set(rx,ry,rz);return m;
  };
  if(id==='breadBasket'){
    add(new T.TorusGeometry(.09,.011,4,10,Math.PI),kit.weave,0,.015,0,0,Math.PI/2,0);          // handle over the grip
    add(new T.CylinderGeometry(.155,.115,.16,10,1,true),kit.weave,0,-.10,0);                     // woven drum
    add(new T.CylinderGeometry(.155,.155,.014,10),kit.weave,0,-.02,0,Math.PI/2);                // rim
    add(new T.CylinderGeometry(.118,.118,.012,10),kit.paleWood,0,-.178,0,Math.PI/2);            // base
    const bands:Spot[]=[];
    for(let i=0;i<4;i++)bands.push({x:0,y:-.045-i*.036,z:0,rx:Math.PI/2,s:1-i*.055});
    batch(group,new T.TorusGeometry(.150,.007,3,10),kit.darkWood,bands,'basket bands',3);
    const loaves:Spot[]=[];
    for(let i=0;i<4;i++){const a=i*1.7;loaves.push({x:Math.cos(a)*.06,y:-.03,z:Math.sin(a)*.06,sx:.058,sy:.034,sz:.050,color:i%2?'#b66c31':'#c98a4c'});}
    batch(group,new T.SphereGeometry(1,7,4),kit.painted('#b66c31'),loaves,'basket pan de muerto',5);
  }else if(id==='marigoldBunch'){
    const stems:Spot[]=[],rng=random(19);
    for(let i=0;i<9;i++){const a=i*.7;stems.push({x:Math.cos(a)*.022,y:-.10,z:Math.sin(a)*.022,rx:(rng()-.5)*.3,rz:(rng()-.5)*.3,s:1,color:'#465e3c'});}
    batch(group,new T.CylinderGeometry(.005,.006,.24,4),kit.p.green,stems,'bunch stems',11);
    add(new T.BoxGeometry(.05,.03,.05),kit.linen,0,-.02,0);                                       // twine binding
    const heads:Spot[]=[];
    for(let i=0;i<7;i++){const a=i*2.2,rr=.035+(i%3)*.018;heads.push({x:Math.cos(a)*rr,y:.10+(i%2)*.03,z:Math.sin(a)*rr,s:.050+i%3*.008,sy:.040,color:i%4===0?'#ffc852':i%3===0?'#e8508a':'#f29821'});}
    batch(group,new T.SphereGeometry(1,6,4),kit.p.orange,heads,'bunch cempasúchil',13);
  }else if(id==='clayOlla'){
    add(new T.LatheGeometry([[.02,.11],[.055,.09],[.045,.055],[.10,.02],[.115,-.06],[.075,-.12],[.06,-.125]].map(([r,y])=>new T.Vector2(r,y)),12),kit.s.clay,0,0,0);
    add(new T.TorusGeometry(.05,.008,3,10),kit.s.clay,0,.105,0,Math.PI/2);
    add(new T.TorusGeometry(.113,.006,3,12),kit.painted('#e6d3b0'),0,-.02,0,Math.PI/2);           // dipped glaze line
  }else if(id==='candleBundle'){
    for(const sx of [-1,1]){
      add(new T.CylinderGeometry(.021,.026,.28,7),kit.s.wax,sx*.026,0,0,sx*.04);
      add(new T.CylinderGeometry(.004,.004,.03,4),kit.iron,sx*.026,.155,0);
    }
    add(new T.BoxGeometry(.075,.035,.055),kit.linen,0,.01,0);
    add(new T.TorusGeometry(.032,.006,3,8),kit.painted('#d9c49a'),0,.01,0,Math.PI/2);
  }else if(id==='alebrijeFigure'){
    add(new T.SphereGeometry(1,8,6),kit.painted('#e83c78'),0,-.02,0).scale.set(.11,.07,.06);
    add(new T.SphereGeometry(1,7,5),kit.painted('#46b5a4'),.10,.03,0).scale.set(.05,.045,.045);
    for(const sz of [-1,1]){
      add(new T.ConeGeometry(.02,.035,5),kit.painted('#46b5a4'),.10,.075,sz*.026);
      add(new T.CylinderGeometry(.008,.008,.05,5),kit.painted('#ffc852'),.02,-.06,sz*.045);
    }
    add(new T.CylinderGeometry(.008,.014,.09,5),kit.painted('#813f8b'),-.13,0,0,0,0,.9);
    const spots:Spot[]=[];
    for(let i=0;i<8;i++)spots.push({x:-.06+i*.02,y:-.02+((i%3)-1)*.03,z:(i%2?1:-1)*.055,s:.011,color:i%2?'#ffc852':'#f29821'});
    batch(group,new T.SphereGeometry(1,5,3),kit.p.yellow,spots,'alebrije spots',23);
  }else if(id==='copalBag'){
    add(new T.LatheGeometry([[.005,.10],[.06,.06],[.085,-.02],[.075,-.11],[.05,-.13]].map(([r,y])=>new T.Vector2(r,y)),10),kit.upholstery('#b99a6a'),0,-.02,0);
    add(new T.BoxGeometry(.05,.05,.05),kit.upholstery('#8a6a44'),0,.085,0);
    add(new T.TorusGeometry(.03,.007,3,8),kit.linen,0,.06,0,Math.PI/2);
    const resin:Spot[]=[];
    for(let i=0;i<6;i++)resin.push({x:(i%3-1)*.03,y:.02,z:(i<3?.05:-.05),s:.013,color:'#e9dcc0'});
    batch(group,new T.SphereGeometry(1,5,3),kit.painted('#e9dcc0'),resin,'copal lumps',27);
  }else{
    add(new T.BoxGeometry(.22,.13,.22),kit.painted('#f7e7d2'),0,-.03,0);
    add(new T.BoxGeometry(.235,.03,.235),kit.painted('#e83c78'),0,.045,0);
    add(new T.TorusGeometry(.055,.008,3,10),kit.brass,0,.062,0,Math.PI/2);                        // lid knob
    const pip:Spot[]=[];
    for(let i=0;i<6;i++){const a=i*1.05;pip.push({x:Math.cos(a)*.07,y:.062,z:Math.sin(a)*.07,s:.014,color:i%2?'#ffc852':'#f29821'});}
    batch(group,new T.SphereGeometry(1,5,3),kit.p.orange,pip,'box piped flowers',29);
  }
  group.traverse(node=>{if(node instanceof T.Mesh){node.castShadow=false;node.receiveShadow=true;}});
  // `spec.size` is what the shelf tag promises; the measured bound is what the pickup test needs.
  return stampAsset(group,'carryable-'+id,{mass:spec.mass,radius:spec.radius,hand:spec.hand,declared:spec.size.join('x')});
}
