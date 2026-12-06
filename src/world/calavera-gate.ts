import * as T from 'three';
import type {Palette} from './materials';
import {createTownMaterials} from './town-materials';
import {ball,line,mesh} from './objects';
import {batchRigid} from './objects';
import {InstancedProps} from './prop-instancing';
import {GATE_SKULL,GATE_BLOOM} from './gate-motifs';

/**
 * CALAVERA TOWN GATE — the ceremonial archway on the paving seam where the
 * approach road becomes Calle de las Flores, the town's main street.
 *
 * It stands across the full paved corridor (road plus both footpaths), so the
 * entire street stays open: the opening is 8.3 m wide at the springing and the
 * elliptical soffit clears 5.6 m over the outer car lane, leaving pedestrian and
 * vehicle clearance everywhere under the arch. The two pillars are the only new
 * colliders, set outside the footpaths in the planted strip just north of the
 * flanking street houses (which begin at ±6.3 m and ±2.8 m south along z).
 *
 * Composition: the town's threshold calavera (0, 2.3, 0) stands framed beneath
 * the arch; from the arrival view the arch shoulders and garlands close the top
 * corners of the frame, and the guided walk passes under the crown on its way
 * down the street. Desktop-first: verified against the 43° arrival frame at
 * 1366×768 and 1920×1080.
 *
 * Perf shape (round-20 rules):
 *  - masonry is beveled primitives (rounded-rect extrusions with real bevels),
 *    merged per material by batchRigid into a handful of draws;
 *  - skull medallions and marigold blooms are two detail-lane instanced templates
 *    (one InstancedMesh each, static draw usage, no shadow casting);
 *  - pillar lanterns are emissive-only meshes; their flame panes use p.flame so
 *    the existing flame sweep animates them and halo-sprites them — zero new lights.
 */

/** Authored metrics shared with tests: clearances, solid extents and motif spots. */
export const CALAVERA_GATE={
  x:0,z:-1.9,                // gate line on the paving seam where the main street begins
  pillarX:4.95,              // pillar centers, outside the ±4.3 footpaths
  pillarHalfX:.87,pillarHalfZ:.67, // plinth half-extents (widest ground masonry)
  springY:4.32,              // arch springs from the abacus tops
  openingHalfWidth:4.17,     // clear between pillar inner faces at the springing
  headRise:1.9,headHeight:2.18,headHalfWidth:5.85,headDepth:1.3,
  roadHalfWidth:2.9,footpathHalfWidth:4.3, // the supported street corridor
  pedestalTop:7.26,          // crown skull sits here
};

const roundedRect=(w:number,h:number,r:number)=>{
  const s=new T.Shape(),x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  return s;
};
const extrudeProfile=(w:number,h:number,d:number,bevel:number,segments=5)=>{
  const r=Math.min(.07,w/2-.01,h/2-.01);
  const geo=new T.ExtrudeGeometry(roundedRect(w-2*bevel,h-2*bevel,Math.max(.005,r-bevel)),{
    depth:Math.max(.01,d-2*bevel),bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:segments,
  });
  geo.translate(0,0,-(d-2*bevel)/2);
  return geo;
};
/** A beveled slab in the arch face plane: w × h profile, d deep along z. */
const bevelSlab=(w:number,h:number,d:number,bevel=.045)=>extrudeProfile(w,h,d,bevel);
/** A beveled upright block: w × d footprint, h tall. */
const bevelBlock=(w:number,d:number,h:number,bevel=.045)=>extrudeProfile(w,d,h,bevel).rotateX(-Math.PI/2);

function archHeadGeometry(g:typeof CALAVERA_GATE){
  const {headHalfWidth:hw,headHeight:h,openingHalfWidth:rx,headRise:ry,headDepth,}=g,bevel=.045;
  const s=new T.Shape();
  s.moveTo(-hw,0);s.lineTo(-hw,h);s.lineTo(hw,h);s.lineTo(hw,0);s.lineTo(rx,0);
  // Dips slightly past horizontal at both ends so the springing corner is a soft
  // bevel seat inside the abacus instead of a sharp concave extrusion corner.
  s.absellipse(0,0,rx,ry,-.06,Math.PI+.06,false);
  s.lineTo(-hw,0);
  const geo=new T.ExtrudeGeometry(s,{depth:headDepth-2*bevel,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:26});
  geo.translate(0,0,-(headDepth-2*bevel)/2);
  return geo;
}

function put(parent:T.Object3D,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,rz=0,ry=0){
  const m=mesh(parent,geo,mat,x,y,z);if(ry)m.rotation.y=ry;if(rz)m.rotation.z=rz;return m;
}

/** Open iron cage lantern on a pillar face: bracket, glowing pane, animated flame. */
function pillarLantern(parent:T.Object3D,m:ReturnType<typeof createTownMaterials>,p:Palette){
  const iron=m.iron;
  put(parent,bevelBlock(.18,.06,.34,.02),iron,0,0,.02);
  line(parent,iron,[new T.Vector3(0,.05,.04),new T.Vector3(0,.17,.26),new T.Vector3(0,.02,.46)],.018);
  const cap=put(parent,new T.ConeGeometry(.17,.13,4),iron,0,-.17,.46);cap.rotation.y=Math.PI/4;
  put(parent,new T.CylinderGeometry(.15,.15,.03,10),p.gold,0,-.255,.46);
  put(parent,new T.BoxGeometry(.22,.33,.20),m.window,0,-.42,.46);
  // Oversized pane keeps the flame sweep classifying this as a lantern (halo sprite), not a candle.
  put(parent,new T.BoxGeometry(.09,.22,.08),p.flame,0,-.44,.46);
  for(const xx of [-.105,.105])for(const zz of [-.095,.095])put(parent,new T.BoxGeometry(.02,.34,.02),iron,xx,-.42,.46+zz);
  put(parent,new T.BoxGeometry(.27,.03,.24),iron,0,-.60,.46);
  const tip=put(parent,new T.ConeGeometry(.07,.12,4),iron,0,-.67,.46);tip.rotation.x=Math.PI;
}

function sameGeometryData(a:T.BufferGeometry,b:T.BufferGeometry){
  const same=(x:T.TypedArray,y:T.TypedArray)=>x.constructor===y.constructor&&x.length===y.length&&x.every((v,i)=>v===y[i]);
  if(!!a.index!==!!b.index||a.index&&b.index&&!same(a.index.array,b.index.array))return false;
  const attrs=Object.keys(a.attributes);
  return attrs.length===Object.keys(b.attributes).length&&attrs.every(key=>{
    const x=a.attributes[key],y=b.attributes[key];
    return !!y&&x.itemSize===y.itemSize&&x.normalized===y.normalized&&same(x.array,y.array);
  });
}

export function buildCalaveraGate(parent:T.Object3D,p:Palette){
  const g=CALAVERA_GATE,m=createTownMaterials(p);
  const gate=new T.Group();gate.name='Calavera town gate';gate.position.set(g.x,0,g.z);parent.add(gate);

  // ---- Pillars: stacked beveled masonry, merged per material, then made solid.
  const pillars=new T.Group();pillars.name='Gate pillars';gate.add(pillars);
  const pillarTemplates=new Map<T.Material,T.BufferGeometry>();
  for(const side of [-1,1]){
    const pillar=new T.Group();pillar.name=(side<0?'West':'East')+' gate pillar';pillar.position.x=side*g.pillarX;pillars.add(pillar);
    put(pillar,bevelBlock(1.74,1.34,.52),m.limestone,0,.26,0);
    put(pillar,bevelBlock(1.62,1.26,.26,.02),p.terra,0,.65,0);
    put(pillar,bevelBlock(1.56,1.20,2.84),p.cream,0,2.20,0);
    put(pillar,bevelBlock(1.60,1.24,.06,.02),p.teal,0,3.655,0);
    put(pillar,bevelBlock(1.64,1.28,.06,.02),p.gold,0,3.725,0);
    put(pillar,bevelBlock(1.72,1.36,.32),p.terra,0,3.92,0);
    put(pillar,bevelBlock(1.86,1.50,.24),m.limestone,0,4.20,0);
    batchRigid(pillar);
    pillar.traverse(o=>{
      if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;
      o.userData.solid='calavera gate pillar';
      o.userData.reuseDenseStatic=true;
      const shared=pillarTemplates.get(o.material);
      if(side<0){pillarTemplates.set(o.material,o.geometry);return;}
      // Compare the baked data before sharing, so a future asymmetric edit
      // to just one pillar cannot replace its geometry with the other side.
      if(!shared||!sameGeometryData(shared,o.geometry)){delete o.userData.reuseDenseStatic;return;}
      const previous=o.geometry;
      o.geometry=shared;
      if(previous!==shared)previous.dispose();
    });
  }

  // ---- Arch head: one beveled extrusion (spandrels + elliptical opening in a single contour).
  const head=new T.Group();head.name='Gate arch head';gate.add(head);
  mesh(head,archHeadGeometry(g),p.cream,0,g.springY,0);
  // Radiating beveled voussoirs dress the band; the crown stone is gold.
  const voussoirs=9;
  const details=new T.Group();details.name='Matching arch stones';head.add(details);
  const stoneTemplates=new Map<number,T.BufferGeometry>();
  for(const face of [1,-1]){
    const midRx=(g.openingHalfWidth+g.headHalfWidth)/2,midRy=(g.headRise+g.headHeight)/2;
    for(let i=0;i<voussoirs;i++){
      const t=Math.PI*(.10+.80*i/(voussoirs-1)),crown=Math.abs(t-Math.PI/2)<Math.PI/voussoirs*.55;
      const px=midRx*Math.cos(t),py=midRy*Math.sin(t);
      const nx=Math.cos(t)/midRx,ny=Math.sin(t)/midRy,nl=Math.hypot(nx,ny),nxn=nx/nl,nyn=ny/nl;
      // Radial depth: where the outward ray leaves the head band (top plane or side wall).
      const toTop=nyn>.05?(g.headHeight-py)/nyn:Infinity,toSide=Math.abs(nxn)>.05?(g.headHalfWidth-px)/Math.abs(nxn):Infinity;
      const radial=Math.min(toTop,toSide)-(crown?.02:.10);
      const depth=crown?.16:.12;
      // The visible front and back really use the same stone. Bind both
      // placements to one unchanged shape instead of storing two baked copies.
      const template=Math.min(i,voussoirs-1-i);
      let geo=stoneTemplates.get(template);
      if(!geo){geo=bevelSlab(radial,crown?1.15:1.06,depth,.03);stoneTemplates.set(template,geo);}
      const stone=put(details,geo,crown?p.gold:i%2?p.terra:p.cream,px+nxn*.01,g.springY+py+nyn*.01,face*(g.headDepth/2+depth/2-.05),Math.atan2(nyn,nxn));
      stone.userData.reuseDenseStatic=true;
    }
  }
  put(head,bevelBlock(12.0,1.66,.28),m.limestone,0,6.64,0);           // cornice
  for(const side of [-1,1])put(head,bevelBlock(1.15,1.50,.22,.03),p.terra,side*2.35,6.89,0); // attic steps
  put(head,bevelBlock(2.30,1.52,.48,.04),p.cream,0,7.02,0);           // crown pedestal
  for(const side of [-1,1])ball(head,p.gold,side*.95,7.36,0,.10,.10,.10);
  for(const side of [-1,1])for(const face of [1,-1]){                // corner finials
    put(head,bevelBlock(.32,.32,.44,.03),m.limestone,side*5.5,7.00,face*.55);
    const cap=put(head,new T.ConeGeometry(.20,.26,4),p.gold,side*5.5,7.35,face*.55);cap.rotation.y=Math.PI/4;
  }
  batchRigid(head,new Set([details]));

  // ---- Lanterns: one per pillar on the approach face. Emissive only.
  for(const side of [-1,1]){
    const lantern=new T.Group();lantern.name=(side<0?'West':'East')+' gate pillar lantern';
    lantern.position.set(side*g.pillarX,3.05,.60);gate.add(lantern);
    pillarLantern(lantern,m,p);batchRigid(lantern);
  }

  // ---- Instanced motifs: sugar-skull medallions and marigold garlands.
  // The InstancedProps root is the identity-transform static root (the batching
  // pass re-parents instanced batches there), while every spot is authored in
  // gate-local space and baked through the gate's world transform.
  const props=new InstancedProps(parent);
  for(const side of [-1,1])for(const face of [1,-1])
    props.addOn(gate,GATE_SKULL,{x:side*g.pillarX,y:2.10,z:face*.72,ry:face>0?0:Math.PI});
  props.addOn(gate,GATE_SKULL,{x:0,y:g.pedestalTop+.66,z:0});
  for(const face of [1,-1])for(let i=0;i<11;i++){ // garlands strung along the arch lips
    const t=Math.PI*(.14+.72*i/10),x=g.openingHalfWidth*Math.cos(t),y=g.springY+g.headRise*Math.sin(t)+.16;
    props.addOn(gate,GATE_BLOOM,{x,y,z:face*(g.headDepth/2-.02),rx:face*Math.PI/2,s:1.6});
  }
  for(const side of [-1,1])for(let i=0;i<8;i++){ // bloom rings around the abacus tops
    const a=i/8*Math.PI*2;
    props.addOn(gate,GATE_BLOOM,{x:side*g.pillarX+Math.cos(a)*.80,y:4.32,z:Math.sin(a)*.72,s:1.3});
  }
  for(const side of [-1,1])for(let i=0;i<4;i++) // cornice blooms above the attic steps
    props.addOn(gate,GATE_BLOOM,{x:side*(2.0+i*.5),y:i<2?6.99:6.76,z:0,s:1.5});
  // Marigold reliefs now complete each pillar's lower field: a vertical floral cadence
  // below the skull medallions makes the gate read as a flower entrance at street level.
  for(const side of [-1,1])for(const face of [-1,1])for(const y of [1.12,3.05])
    props.addOn(gate,GATE_BLOOM,{x:side*5.02,y,z:face*.58,rx:face*Math.PI/2,s:1.05});
  props.flush();
  return gate;
}
