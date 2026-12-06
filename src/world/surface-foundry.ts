import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {random, type Palette} from './materials';

/**
 * Lane 10 shared surface foundry.
 *
 * Six household material families — plaster, timber, ceramic, stone, fabric and metal — are
 * authored here once as deterministic canvas maps so that every room, prop and decoration in the
 * tour can share them. The rejected look ("flat coloured slab with a bevel") came from one colour
 * value per material; these maps carry board seams, trowel joins, glaze pooling, weave and wear,
 * and each colour map is turned into a matching normal and roughness map so the same geometry
 * reads as a made object rather than a painted box.
 *
 * Cost rules the lane has to keep:
 *  • 256–512 px maps, never one texture per object;
 *  • one material per surface family, cached against the palette (WeakMap), so a district that
 *    builds forty chairs still owns six materials;
 *  • no DOM/WebGL required: when `document` is missing (headless geometry tests) the materials are
 *    returned untextured with identical parameters, so triangle and bounds audits match the browser.
 */

export type FoundryKey='plaster'|'timber'|'ceramic'|'stone'|'fabric'|'metal'|'wax'|'clay';
export type FoundrySurfaces=Record<FoundryKey,T.MeshStandardMaterial>&{
  /** Palette-tinted clones: same maps, different colour, so a red chair and a teal chair share geometry. */
  tint(key:FoundryKey,color:T.ColorRepresentation,roughness?:number):T.MeshStandardMaterial;
  /** Every material this foundry owns, for the disposal pass. */
  readonly owned:T.Material[];
  readonly mapSize:number;
};

type Plate={size:number;repeat:[number,number];draw:(c:CanvasRenderingContext2D,size:number,rng:()=>number)=>void;roughness:number;metalness?:number;base:string;heightBoost?:number};

const plates:Record<FoundryKey,Plate>={
  // Trowel-finished lime plaster: joins, hairline cracking, warm patches. 512 px over ~2.4 m of wall.
  plaster:{size:512,repeat:[3,1.5],roughness:.94,base:'#e6d6b6',draw(c,s,rng){
    c.fillStyle='#e9dabd';c.fillRect(0,0,s,s);
    for(let i=0;i<190;i++){ // trowel arcs
      const x=rng()*s,y=rng()*s,r=s*(.04+rng()*.11);
      c.strokeStyle=rng()>.5?'rgba(255,246,224,.16)':'rgba(126,96,66,.09)';
      c.lineWidth=1+rng()*3;c.beginPath();c.arc(x,y,r,rng()*6.28,rng()*6.28+2.1);c.stroke();
    }
    for(let i=0;i<26;i++){ // hairline cracks
      let x=rng()*s,y=rng()*s;c.strokeStyle='rgba(96,68,46,.14)';c.lineWidth=1;c.beginPath();c.moveTo(x,y);
      for(let k=0;k<7;k++){x+=(rng()-.5)*s*.05;y+=rng()*s*.03;c.lineTo(x,y);}c.stroke();
    }
    for(let i=0;i<9;i++){const x=rng()*s,y=rng()*s,r=s*(.10+rng()*.16);const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(150,116,78,.08)');g.addColorStop(1,'rgba(150,116,78,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,6.283);c.fill();}
    // A worked edge where the plaster meets the next day's batch.
    c.strokeStyle='rgba(112,84,56,.16)';c.lineWidth=2;for(const x of [s*.28,s*.71]){c.beginPath();c.moveTo(x,0);c.lineTo(x+s*.02,s);c.stroke();}
  }},
  // Tongue-and-groove spruce: board seams proud, closed grain, cut ends. 512 px over ~1.2 m.
  timber:{size:512,repeat:[2,2],roughness:.8,base:'#a2703f',draw(c,s,rng){
    c.fillStyle='#b98551';c.fillRect(0,0,s,s);
    const boards=4,bh=s/boards;
    for(let b=0;b<boards;b++){
      const y=b*bh,shade=.86+rng()*.22;
      c.fillStyle=`rgba(${Math.round(196*shade)},${Math.round(142*shade)},${Math.round(88*shade)},1)`;c.fillRect(0,y,s,bh);
      for(let i=0;i<70;i++){ // grain: long, tight, occasionally knotty
        const gy=y+rng()*bh;c.strokeStyle=i%4===0?'rgba(74,42,18,.20)':'rgba(255,232,196,.16)';c.lineWidth=rng()>.8?1.6:.8;
        c.beginPath();c.moveTo(0,gy);
        if(i%11===0){const kx=rng()*s,ky=y+bh*(.25+rng()*.5);c.bezierCurveTo(kx*.6,ky+2,kx*.9,ky-4,s,gy+rng()*3-1.5);c.stroke();c.beginPath();c.ellipse(kx,ky,4.5,3,0,0,6.283);c.fillStyle='rgba(78,44,20,.34)';c.fill();c.stroke();}
        else{c.bezierCurveTo(s*.3,gy+Math.sin(b+i)*1.6,s*.7,gy-Math.cos(b+i)*1.6,s,gy+rng()*2-1);c.stroke();}
      }
      // Chamfered shadow line at the seam plus a bright arris under it.
      c.fillStyle='rgba(52,30,14,.42)';c.fillRect(0,y+bh-1.6,s,1.6);
      c.fillStyle='rgba(255,236,200,.22)';c.fillRect(0,y+.6,s,1);
    }
    for(let i=0;i<5;i++){c.fillStyle='rgba(60,34,16,.10)';c.fillRect(rng()*s,y0(rng,bh)*1,rng()*40+12,2);} // worn patches
    function y0(rng:()=>number,bh:number){return Math.floor(rng()*4)*bh+rng()*bh;}
  }},
  // Talavera-style glazed ceramic: brushy cobalt motif, pooled glaze at the edges, crackle.
  ceramic:{size:256,repeat:[2,2],roughness:.34,base:'#f4ecd8',draw(c,s,rng){
    c.fillStyle='#f6efdd';c.fillRect(0,0,s,s);
    for(let i=0;i<7;i++)for(let k=0;k<7;k++){ // fine crackle
      const x=rng()*s,y=rng()*s;c.strokeStyle='rgba(122,110,92,.13)';c.lineWidth=.6;c.beginPath();c.moveTo(x,y);c.lineTo(x+(rng()-.5)*26,y+(rng()-.5)*26);c.stroke();
    }
    const tile=s/2;
    for(let tx=0;tx<2;tx++)for(let ty=0;ty<2;ty++){
      const ox=tx*tile,oy=ty*tile;
      c.fillStyle='#1f5a94';c.save();c.translate(ox+tile/2,oy+tile/2);
      for(let p=0;p<6;p++){c.rotate(Math.PI/3);c.beginPath();c.ellipse(0,-tile*.26,tile*.07,tile*.16,0,0,6.283);c.fill();}
      c.restore();
      c.fillStyle='#d9762c';c.beginPath();c.arc(ox+tile/2,oy+tile/2,tile*.09,0,6.283);c.fill();
      c.strokeStyle='rgba(31,90,148,.75)';c.lineWidth=2;c.strokeRect(ox+3,oy+3,tile-6,tile-6);
      // glaze pools thick and dark at the tile edge
      const g=c.createLinearGradient(ox,oy,ox,oy+tile);g.addColorStop(0,'rgba(210,196,166,.0)');g.addColorStop(1,'rgba(160,140,104,.30)');c.fillStyle=g;c.fillRect(ox,oy,tile,tile);
    }
  }},
  // Quarried stone with pointed mortar joints — for thresholds, hearths, fountain rims.
  stone:{size:512,repeat:[2,2],roughness:.9,base:'#9c9083',draw(c,s,rng){
    c.fillStyle='#6c6259';c.fillRect(0,0,s,s);
    const rows=6;
    for(let r=0;r<rows;r++){
      const y=r*s/rows,h=s/rows,offset=r%2?s*.12:0;
      for(let x=-s*.2;x<s;x+=s*.3){
        const w=s*.3-s*.02,shade=118+rng()*46;
        c.fillStyle=`rgb(${Math.round(shade+12)},${Math.round(shade+4)},${Math.round(shade-6)})`;
        const px=x+offset+2,py=y+2;
        c.beginPath();c.moveTo(px+5,py);c.lineTo(px+w-5,py);c.lineTo(px+w,py+h*.5);c.lineTo(px+w-5,py+h-2);c.lineTo(px+5,py+h-2);c.lineTo(px,py+h*.5);c.closePath();c.fill();
        // picked-face highlight and a shadow at the joint
        c.strokeStyle='rgba(246,232,206,.20)';c.lineWidth=2;c.beginPath();c.moveTo(px+6,py+2);c.lineTo(px+w-6,py+2);c.stroke();
        c.strokeStyle='rgba(28,22,18,.30)';c.beginPath();c.moveTo(px+2,py+h-3);c.lineTo(px+w-2,py+h-3);c.stroke();
        for(let i=0;i<14;i++){c.fillStyle='rgba(40,32,26,.06)';c.fillRect(px+rng()*w,py+rng()*h,2,2);}
      }
    }
  }},
  // Backstrap-loom cotton: warp/weft ribs, dyed stripe bands, fringe at the ends.
  fabric:{size:256,repeat:[4,4],roughness:1,base:'#a83a5c',draw(c,s,rng){
    c.fillStyle='#efe4cc';c.fillRect(0,0,s,s);
    for(let y=0;y<s;y+=2){c.fillStyle=`rgba(140,120,96,${.05+rng()*.05})`;c.fillRect(0,y,s,1);}
    for(let x=0;x<s;x+=2){c.fillStyle=`rgba(255,250,236,${.05+rng()*.06})`;c.fillRect(x,0,1,s);}
    for(const band of [0.16,0.22,0.72,0.80]){ // dyed bands weave in and out of the ground
      const y=Math.round(s*band);c.fillStyle='rgba(96,40,54,.55)';c.fillRect(0,y,s,3);
      for(let x=0;x<s;x+=6)c.fillRect(x,y+3,3,2);
    }
    for(let i=0;i<2;i++){const y=i?s-6:0;c.fillStyle='rgba(232,220,196,.9)';for(let x=0;x<s;x+=4)c.fillRect(x,y,2,6);} // fringe rows
  }},
  // Forged and painted metal: hammer facets, wear at the arrises, rust bloom.
  metal:{size:256,repeat:[1,1],roughness:.46,metalness:.72,base:'#4a4f58',draw(c,s,rng){
    c.fillStyle='#8b8f96';c.fillRect(0,0,s,s);
    for(let i=0;i<220;i++){ // hammer facets
      const x=rng()*s,y=rng()*s,r=6+rng()*16;c.strokeStyle=rng()>.5?'rgba(255,255,255,.14)':'rgba(30,32,36,.16)';c.lineWidth=1;c.beginPath();c.arc(x,y,r,rng()*6.28,rng()*6.28+1.4);c.stroke();
    }
    for(let i=0;i<40;i++){const x=rng()*s,y=rng()*s;c.fillStyle='rgba(126,72,40,.22)';c.beginPath();c.ellipse(x,y,2+rng()*5,1+rng()*3,rng()*3,0,6.283);c.fill();}
    c.fillStyle='rgba(255,250,232,.18)';for(const y of [2,s-3])c.fillRect(0,y,s,2);
  }},
  // Beeswax: translucent, hand-dripped, off-white.
  wax:{size:256,repeat:[1,2],roughness:.52,base:'#f2d89a',draw(c,s,rng){
    c.fillStyle='#f6e6bc';c.fillRect(0,0,s,s);
    for(let i=0;i<70;i++){const x=rng()*s;c.strokeStyle='rgba(206,178,124,.18)';c.lineWidth=1+rng()*2;c.beginPath();c.moveTo(x,0);c.lineTo(x+(rng()-.5)*8,s);c.stroke();}
    for(let i=0;i<18;i++){const x=rng()*s,y=rng()*s;c.fillStyle='rgba(255,248,226,.5)';c.beginPath();c.ellipse(x,y,3+rng()*5,6+rng()*12,0,0,6.283);c.fill();}
  }},
  // Fired clay: throwing rings, ash from the kiln, iron in the paste.
  clay:{size:256,repeat:[1,1],roughness:.86,base:'#a95039',draw(c,s,rng){
    c.fillStyle='#b1603c';c.fillRect(0,0,s,s);
    for(let y=0;y<s;y+=5){c.strokeStyle=`rgba(${y%10?40:230},${y%10?22:200},${y%10?14:170},.10)`;c.lineWidth=2;c.beginPath();c.moveTo(0,y+rng()*2);c.lineTo(s,y+rng()*2);c.stroke();}
    for(let i=0;i<26;i++){const x=rng()*s,y=rng()*s;c.fillStyle='rgba(52,26,16,.18)';c.beginPath();c.ellipse(x,y,4+rng()*14,2+rng()*6,rng()*3,0,6.283);c.fill();}
    for(let i=0;i<14;i++){const x=rng()*s,y=rng()*s;c.fillStyle='rgba(240,222,190,.16)';c.beginPath();c.ellipse(x,y,3+rng()*9,2+rng()*4,rng()*3,0,6.283);c.fill();}
  }},
};

const cache=new WeakMap<Palette,FoundrySurfaces>();

function bake(plate:Plate){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=plate.size;
  const context=canvas.getContext('2d')!;
  // Headless geometry tests stub the canvas with a no-op proxy. Reading pixels back is the only
  // thing this module cannot do without a real 2D context, so the whole plate is skipped when
  // getImageData is missing or empty and the materials stay untextured but identical in parameters.
  if(typeof context.getImageData!=='function'||!context.getImageData(0,0,1,1)?.data)throw new Error('no readable canvas');
  plate.draw(context,plate.size,random(plate.size*7+plate.base.charCodeAt(1)*13));
  const colour=new T.CanvasTexture(canvas);colour.colorSpace=T.SRGBColorSpace;
  colour.wrapS=colour.wrapT=T.RepeatWrapping;colour.repeat.set(plate.repeat[0],plate.repeat[1]);colour.anisotropy=8;
  // One pass over the colour plate gives both maps: luminance is the height field, and its
  // gradient is the normal. Re-deriving beats authoring a second texture per surface.
  const size=plate.size,image=context.getImageData(0,0,size,size).data;
  const height=new Float32Array(size*size);
  for(let i=0;i<size*size;i++)height[i]=(image[i*4]*.3+image[i*4+1]*.59+image[i*4+2]*.11)/255;
  const normalCanvas=document.createElement('canvas');normalCanvas.width=normalCanvas.height=size;
  const nctx=normalCanvas.getContext('2d')!,out=nctx.createImageData(size,size),boost=plate.heightBoost??2.4;
  const at=(x:number,y:number)=>height[((y+size)%size)*size+((x+size)%size)];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(at(x+1,y)-at(x-1,y))*boost,dy=(at(x,y+1)-at(x,y-1))*boost;
    const len=Math.hypot(-dx,-dy,1),i=(y*size+x)*4;
    out.data[i]=(-dx/len*.5+.5)*255;out.data[i+1]=(-dy/len*.5+.5)*255;out.data[i+2]=(1/len*.5+.5)*255;out.data[i+3]=255;
  }
  nctx.putImageData(out,0,0);
  const normal=new T.CanvasTexture(normalCanvas);normal.wrapS=normal.wrapT=T.RepeatWrapping;normal.repeat.set(plate.repeat[0],plate.repeat[1]);
  // Roughness follows the height field: glaze pools in the low places, arrises polish up high.
  const roughCanvas=document.createElement('canvas');roughCanvas.width=roughCanvas.height=size;
  const rctx=roughCanvas.getContext('2d')!,rout=rctx.createImageData(size,size);
  for(let i=0;i<size*size;i++){const v=Math.max(0,Math.min(255,Math.round(255*(plate.roughness+(at(i%size,Math.floor(i/size))-.5)*.26))));const k=i*4;rout.data[k]=v;rout.data[k+1]=v;rout.data[k+2]=v;rout.data[k+3]=255;}
  rctx.putImageData(rout,0,0);
  const rough=new T.CanvasTexture(roughCanvas);rough.wrapS=rough.wrapT=T.RepeatWrapping;rough.repeat.set(plate.repeat[0],plate.repeat[1]);
  return {colour,normal,rough};
}

/**
 * Build (or reuse) the shared household surface set for a palette. Materials are clones of the
 * palette where a tint is wanted, so a consumer can recolour one chair without touching the map.
 */
export function createFoundrySurfaces(p:Palette):FoundrySurfaces {
  const build=buildFoundrySurfaceSteps(p);
  for(;;){const step=build.next();if(step.done)return step.value;}
}

export function* buildFoundrySurfaceSteps(p:Palette):Generator<{name:string},FoundrySurfaces,void> {
  const cached=cache.get(p);if(cached)return cached;
  const dom=typeof document!=='undefined'&&!!document.createElement('canvas').getContext('2d');
  const owned:T.Material[]=[],maps=new Map<FoundryKey,{colour:T.Texture;normal:T.Texture;rough:T.Texture}>();
  const surfaces={} as Record<FoundryKey,T.MeshStandardMaterial>&{tint:FoundrySurfaces['tint'];owned:T.Material[];mapSize:number};
  const tintCache=new Map<string,T.MeshStandardMaterial>();
  for(const key of Object.keys(plates) as FoundryKey[]){
    yield {name:'Household texture: '+key};
    const plate=plates[key];
    const material=new T.MeshStandardMaterial({color:plate.base,roughness:plate.roughness,metalness:plate.metalness??0,name:`Foundry ${key}`});
    if(dom){
      try{
        let plateMaps=maps.get(key);
        if(!plateMaps){plateMaps=bake(plate);maps.set(key,plateMaps);}
        material.map=plateMaps.colour;material.normalMap=plateMaps.normal;material.normalScale=new T.Vector2(.7,.7);
        material.roughnessMap=plateMaps.rough;
        if(key==='ceramic'||key==='wax')material.roughnessMap=null; // a glaze that varies reads wet, not gritty
      }catch{material.map=material.normalMap=material.roughnessMap=null;}
    }
    surfaces[key]=material;owned.push(material);
  }
  // A tinted clone keeps the plate's maps, so a red chair and a teal chair share one texture upload.
  surfaces.tint=(k:FoundryKey,color:T.ColorRepresentation,roughness?:number)=>{
    const id=`${k}|${color}|${roughness??''}`;
    const hit=tintCache.get(id);if(hit)return hit;
    const source=plates[k],base=surfaces[k];
    const params:T.MeshStandardMaterialParameters={color,roughness:roughness??source.roughness,metalness:source.metalness??0,
      map:base.map,normalMap:base.normalMap,roughnessMap:base.roughnessMap,name:`Foundry ${k} · ${color}`};
    if(base.normalMap)params.normalScale=new T.Vector2(.6,.6);
    const tinted=new T.MeshStandardMaterial(params);
    tintCache.set(id,tinted);owned.push(tinted);return tinted;
  };
  surfaces.owned=owned;surfaces.mapSize=512;
  cache.set(p,surfaces as FoundrySurfaces);
  return surfaces as FoundrySurfaces;
}

/**
 * Deterministic bevelled panel geometry, shared by every piece of furniture that asks for it.
 * The bevel is clamped to a third of the thinnest axis, so a 2 mm inlay and a 40 mm door stile both
 * get an arris instead of a self-intersecting extrusion; under 3 mm a panel is a plain box, which is
 * what a veneer is anyway.
 */
const q=(v:number)=>Math.round(v*1000)/1000;
const panelCache=new Map<string,T.BufferGeometry>();
export function panelGeometry(width:number,height:number,depth:number,bevel=.012,segments=1){
  const key=`p|${q(width)}|${q(height)}|${q(depth)}|${q(bevel)}|${segments}`;
  const cached=panelCache.get(key);
  if(cached)return cached;
  const inset=Math.min(bevel*1.15,width*.2,height*.2,depth*.3);
  let geo:T.BufferGeometry;
  if(inset<.0016){
    geo=new T.BoxGeometry(width,height,depth);
  }else{
    const shape=new T.Shape();
    const w=width/2-inset,h=height/2-inset,r=Math.min(inset*1.6,Math.min(w,h)*.34);
    shape.moveTo(-w+r,-h);
    shape.lineTo(w-r,-h);shape.quadraticCurveTo(w,-h,w,-h+r);
    shape.lineTo(w,h-r);shape.quadraticCurveTo(w,h,w-r,h);
    shape.lineTo(-w+r,h);shape.quadraticCurveTo(-w,h,-w,h-r);
    shape.lineTo(-w,-h+r);shape.quadraticCurveTo(-w,-h,-w+r,-h);
    geo=new T.ExtrudeGeometry(shape,{depth:depth-inset*2,bevelEnabled:true,bevelSize:inset,bevelThickness:inset,bevelSegments:segments,curveSegments:2,steps:1});
    geo.translate(0,0,-(depth-inset*2)/2);
    geo.computeVertexNormals();
    // Reuse vertices only where position, normal and UV agree, retaining bevel seams.
    const indexed=mergeVertices(geo,1e-7);
    geo.dispose();
    geo=indexed;
  }
  panelCache.set(key,geo);return geo;
}
/** How many distinct panel geometries the whole tour shares — the reuse figure for the report. */
export function panelCacheSize(){return panelCache.size;}
export function latheCacheSize(){return latheCache.size;}

/** A turned (lathe) part from a profile in metres: legs, finials, balusters, table pedestals. */
const latheCache=new Map<string,T.BufferGeometry>();
export function turnedGeometry(profile:[number,number][],segments=8){
  // A 3 cm spindle reads as round at six sides and its buffer is a third smaller; anything with a
  // visible radius (pedestals, finials, newel posts) keeps the segments the caller asked for.
  const maxRadius=Math.max(...profile.map(([r])=>r));
  const steps=maxRadius<.07?Math.min(segments,6):segments;
  const key=`t|${profile.map(([r,y])=>`${q(r)},${q(y)}`).join(';')}|${steps}`;
  const cached=latheCache.get(key);
  if(cached)return cached;
  const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(Math.max(.0008,r),y)),steps);
  geo.computeVertexNormals();
  latheCache.set(key,geo);return geo;
}
/**
 * A unit leg: one metre tall, standing on y = 0, at most one unit wide. Callers place it with
 * `mesh(parent, legGeometry(kind), mat, x, floorY, z, radius, height, radius)`, so every table,
 * chair, bed and piano in the tour shares these four cached geometries — a bead, a taper, a foot.
 */
export function legGeometry(kind:'tapered'|'turned'|'baluster'|'cabriole'){
  const key=`leg|${kind}`;
  const cached=latheCache.get(key);
  if(cached)return cached;
  let geo:T.BufferGeometry;
  if(kind==='tapered')geo=new T.CylinderGeometry(.55,.85,1,6,1);
  else if(kind==='turned')geo=new T.LatheGeometry([[.52,0],[.5,.05],[.32,.12],[.3,.42],[.46,.5],[.3,.58],[.26,.9],[.4,1]].map(([r,y])=>new T.Vector2(r,y)),8);
  else if(kind==='baluster')geo=new T.LatheGeometry([[.5,0],[.44,.14],[.22,.4],[.5,.62],[.2,.8],[.34,1]].map(([r,y])=>new T.Vector2(r,y)),8);
  else {
    // A cabriole leg is an extruded S-profile: knee forward, foot back out. Three centimetres of
    // walnut, not a cube.
    const shape=new T.Shape();
    shape.moveTo(-.5,0);shape.bezierCurveTo(-.68,.30,-.26,.58,-.44,1);
    shape.lineTo(.44,1);shape.bezierCurveTo(.26,.58,.68,.30,.5,0);shape.closePath();
    geo=new T.ExtrudeGeometry(shape,{depth:.72,bevelEnabled:true,bevelSize:.10,bevelThickness:.10,bevelSegments:1,curveSegments:4,steps:1});
    geo.translate(0,0,-.36);
  }
  // One rule for every kind: the profile occupies y = 0 (floor) to y = 1 (top). The cylinder arrives
  // centred from its constructor and the extruded cabriole overshoots both ends by its bevel, so
  // normalise instead of hand-patching one of them — a caller that scales a leg by its height then
  // gets exactly that height, resting on the floor, with nothing clipping through it.
  geo.computeBoundingBox();
  const floor=geo.boundingBox?.min.y??0,span=(geo.boundingBox?.max.y??1)-floor;
  geo.translate(0,-floor,0);
  if(span>0&&Math.abs(span-1)>1e-6)geo.scale(1,1/span,1);
  geo.computeVertexNormals();
  latheCache.set(key,geo);return geo;
}
