import * as T from 'three';
import {random} from './materials';

/**
 * Surfaces and grounding for the remembrance ground.
 *
 * Two things the owner's report found missing in these rooms, in one place:
 *
 *   1. Walls, floors, tombstones and cloth were a single flat colour. Every surface here
 *      is a procedural canvas - tile, tadelakt plaster, weathered limestone, timber,
 *      brocade - tinted toward the same marigold / indigo / candle palette so the three
 *      views still read as one place.
 *   2. Nothing sat on the ground. `shadowQuad` lays a soft contact shadow under a prop,
 *      which is what makes a grave, a table or a person look placed rather than floating.
 *
 * Textures are built once per map and shared: the cemetery has thousands of graves, so a
 * per-grave canvas would be a memory leak that looks like a frame-rate bug.
 */

const PAINT_SIZE=1024;
const TILE_TEXTURE_SIZE=768;

type Painter=(c:CanvasRenderingContext2D,rng:()=>number,size:number)=>void;

function canvasTexture(paint:Painter,{seed=1,repeat=1,size=TILE_TEXTURE_SIZE}:{seed?:number;repeat?:number;size?:number}={}){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d')!;
  const rng=random(seed);
  // Paint in the original coordinates to preserve grout, veining and grain proportions.
  c.scale(size/PAINT_SIZE,size/PAINT_SIZE);
  paint(c,rng,PAINT_SIZE);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.repeat.set(repeat,repeat);
  tex.anisotropy=8;
  return tex;
}

/** Fine grain over everything, so no surface is mathematically flat under a light. */
function grain(c:CanvasRenderingContext2D,rng:()=>number,size:number,amount=.05,count=16000){
  for(let i=0;i<count;i++){
    const light=rng()>.5;
    c.fillStyle=`rgba(${light?'255,244,222':'46,30,26'},${rng()*amount})`;
    const s=rng()*2.6+.4;
    c.fillRect(rng()*size,rng()*size,s,s);
  }
}

/** Talavera-style floor and wall tile, glazed, with a slight unevenness per tile. */
const TILE=(base:string,grout:string,decor:string,seed:number)=>canvasTexture((c,rng,size)=>{
  c.fillStyle=grout;c.fillRect(0,0,size,size);
  const n=8,step=size/n;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    c.fillStyle=base;c.fillRect(x*step+3,y*step+3,step-6,step-6);
    // Glaze unevenness: a lighter patch toward one corner, as fired clay does.
    c.fillStyle=`rgba(255,248,226,${.10+rng()*.12})`;
    c.fillRect(x*step+3,y*step+3,step-6,(step-6)*.34);
    c.fillStyle=`rgba(0,0,0,${.06+rng()*.06})`;
    c.fillRect(x*step+3,y*step+3+(step-6)*.72,step-6,(step-6)*.28);
    // Four-petal motif in the middle of every tile.
    if((x+y+seed)%3===0){
      c.strokeStyle=decor;c.lineWidth=2.4;
      const cx=x*step+step/2,cy=y*step+step/2,r=step*.22;
      for(let k=0;k<4;k++){const a=k*Math.PI/2;c.beginPath();c.ellipse(cx+Math.cos(a)*r*.55,cy+Math.sin(a)*r*.55,r*.5,r*.26,a,0,Math.PI*2);c.stroke();}
      c.beginPath();c.arc(cx,cy,r*.16,0,Math.PI*2);c.stroke();
    }
    c.strokeStyle=`rgba(58,38,28,${.18+rng()*.12})`;c.lineWidth=2;c.strokeRect(x*step+3,y*step+3,step-6,step-6);
  }
  grain(c,rng,size,.035);
},{seed:7,repeat:6});

/** Lime plaster, trowelled: broad trowel sweeps plus fine crazing. */
const PLASTER=(base:string,seed:number)=>canvasTexture((c,rng,size)=>{
  c.fillStyle=base;c.fillRect(0,0,size,size);
  for(let i=0;i<260;i++){
    const x=rng()*size,y=rng()*size,r=20+rng()*90;
    c.fillStyle=`rgba(${rng()>.5?'255,246,224':'70,46,34'},${rng()*.05})`;
    c.beginPath();c.ellipse(x,y,r,r*(.3+rng()*.5),rng()*Math.PI,0,Math.PI*2);c.fill();
  }
  // Trowel arcs: long, low-contrast strokes.
  for(let i=0;i<70;i++){
    c.strokeStyle=`rgba(${rng()>.5?'255,250,232':'52,34,26'},${.03+rng()*.05})`;
    c.lineWidth=1+rng()*7;c.beginPath();
    const x=rng()*size,y=rng()*size,w=60+rng()*220;
    c.arc(x,y,w,-.6+rng()*.9,.5+rng()*.9);c.stroke();
  }
  // Crazing: hairline cracks that branch.
  for(let i=0;i<46;i++){
    c.strokeStyle=`rgba(44,28,22,${.05+rng()*.07})`;c.lineWidth=.8+rng()*.8;
    let x=rng()*size,y=rng()*size;c.beginPath();c.moveTo(x,y);
    for(let j=0;j<5;j++){x+=rng()*30-15;y+=rng()*34-12;c.lineTo(x,y);}
    c.stroke();
  }
  grain(c,rng,size,.05);
},{seed});

/** Weathered limestone: rubble courses with pale mortar and lichen. */
const STONE=(base:string,seed:number)=>canvasTexture((c,rng,size)=>{
  c.fillStyle='#6d655c';c.fillRect(0,0,size,size);
  const rows=11;
  for(let row=0;row<rows;row++){
    const h=size/rows,y=row*h,offset=(row%2)*size/14;
    for(let col=-1;col<7;col++){
      const w=size/6.4,x=col*w+offset;
      const tone=.82+rng()*.3;
      c.fillStyle=shadeTint(base,tone);
      c.beginPath();
      c.roundRect(x+3,y+3,w-7,h-7,4+rng()*6);
      c.fill();
      c.strokeStyle='rgba(240,226,196,.20)';c.lineWidth=1.6;c.stroke();
      // Pitting and a lichen bloom on a few stones.
      for(let k=0;k<9;k++){c.fillStyle=`rgba(30,24,22,${rng()*.16})`;c.fillRect(x+6+rng()*(w-14),y+6+rng()*(h-14),rng()*4+1,rng()*3+1);}
      if(rng()>.72){c.fillStyle=`rgba(150,166,104,${.06+rng()*.10})`;c.beginPath();c.arc(x+10+rng()*(w-20),y+8+rng()*(h-16),4+rng()*9,0,Math.PI*2);c.fill();}
    }
  }
  grain(c,rng,size,.06);
},{seed,repeat:3});

/** Seasoned timber: cathedral grain with knots, the table and cross material. */
const TIMBER=(base:string,seed:number)=>canvasTexture((c,rng,size)=>{
  c.fillStyle=base;c.fillRect(0,0,size,size);
  for(let i=0;i<150;i++){
    const y=rng()*size;
    c.strokeStyle=`rgba(${rng()>.5?'255,236,206':'48,26,18'},${.04+rng()*.09})`;
    c.lineWidth=.8+rng()*3.4;
    c.beginPath();c.moveTo(0,y);
    let yy=y;
    for(let x=0;x<=size;x+=24){yy+=Math.sin(x*.02+rng())*2.2;c.lineTo(x,yy);}
    c.stroke();
  }
  for(let i=0;i<9;i++){
    const x=rng()*size,y=rng()*size,r=6+rng()*13;
    c.strokeStyle='rgba(40,22,16,.30)';c.lineWidth=2;
    for(let k=0;k<4;k++){c.beginPath();c.ellipse(x,y,r*(1-k*.2),r*(.55-k*.1),.4,0,Math.PI*2);c.stroke();}
  }
  grain(c,rng,size,.045);
},{seed,repeat:2});

/** Embroidered cloth for table coverings: running stitch and a woven warp. */
const CLOTH=(base:string,seed:number)=>canvasTexture((c,rng,size)=>{
  c.fillStyle=base;c.fillRect(0,0,size,size);
  for(let y=0;y<size;y+=3){c.fillStyle=`rgba(30,12,18,${.05+rng()*.05})`;c.fillRect(0,y,size,1);}
  for(let x=0;x<size;x+=3){c.fillStyle=`rgba(255,220,190,${.03+rng()*.04})`;c.fillRect(x,0,1,size);}
  // Border band with a diamond motif, the way an ofrenda cloth is finished.
  c.strokeStyle='rgba(255,214,140,.55)';c.lineWidth=3;
  for(const y of [36,size-36]){c.beginPath();c.moveTo(0,y);c.lineTo(size,y);c.stroke();}
  c.fillStyle='rgba(255,214,140,.42)';
  for(let x=24;x<size;x+=48)for(const y of [70,size-70]){c.beginPath();c.moveTo(x,y-16);c.lineTo(x+14,y);c.lineTo(x,y+16);c.lineTo(x-14,y);c.closePath();c.fill();}
  grain(c,rng,size,.05);
},{seed,repeat:2});

/** Cut marble for headstones: veining over a pale ground, polished, not flat. */
const MARBLE=(base:string,vein:string,seed:number)=>canvasTexture((c,rng,size)=>{
  c.fillStyle=base;c.fillRect(0,0,size,size);
  for(let v=0;v<26;v++){
    c.strokeStyle=`rgba(${vein},${.05+rng()*.10})`;
    c.lineWidth=.6+rng()*2.6;
    let x=rng()*size,y=rng()*size;
    c.beginPath();c.moveTo(x,y);
    for(let i=0;i<9;i++){x+=rng()*70-20;y+=rng()*46-14;c.lineTo(x,y);}
    c.stroke();
  }
  for(let i=0;i<12;i++){
    c.fillStyle=`rgba(90,74,64,${rng()*.05})`;
    c.beginPath();c.ellipse(rng()*size,rng()*size,10+rng()*50,6+rng()*26,rng()*Math.PI,0,Math.PI*2);c.fill();
  }
  grain(c,rng,size,.035,9000);
},{seed,repeat:2});

/** Worn paving: irregular flags with sand in the joints and a trodden polish. */
const PAVING=(base:string,seed:number)=>canvasTexture((c,rng,size)=>{
  c.fillStyle='#8e7f6c';c.fillRect(0,0,size,size);
  const cols=6,rows=6,cw=size/cols,ch=size/rows;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const inset=3+rng()*3;
    c.fillStyle=shadeTint(base,.82+rng()*.34);
    c.beginPath();
    c.moveTo(x*cw+inset+rng()*4,y*ch+inset);
    c.lineTo((x+1)*cw-inset,y*ch+inset+rng()*4);
    c.lineTo((x+1)*cw-inset-rng()*5,(y+1)*ch-inset);
    c.lineTo(x*cw+inset,(y+1)*ch-inset-rng()*4);
    c.closePath();c.fill();
    // Trodden sheen in the middle of each flag.
    c.fillStyle=`rgba(255,244,218,${.02+rng()*.04})`;
    c.beginPath();c.ellipse(x*cw+cw*.5,y*ch+ch*.5,cw*.3,ch*.24,0,0,Math.PI*2);c.fill();
    for(let k=0;k<6;k++){c.fillStyle=`rgba(40,32,26,${rng()*.12})`;c.fillRect(x*cw+rng()*cw,y*ch+rng()*ch,rng()*3+1,rng()*3+1);}
  }
  grain(c,rng,size,.05);
},{seed,repeat:5});

function shadeTint(hex:string,k:number){
  const n=parseInt(hex.slice(1),16);
  const r=Math.min(255,Math.round(((n>>16)&255)*k)),g=Math.min(255,Math.round(((n>>8)&255)*k)),b=Math.min(255,Math.round((n&255)*k));
  return `rgb(${r},${g},${b})`;
}

/** Soft radial alpha for contact shadows; shared by every quad. */
function shadowAlpha(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const c=canvas.getContext('2d')!;
  // Headless stubs may not implement radial gradients; fall back to a flat wash so the
  // texture still builds (it is never rendered there) instead of throwing.
  const grd=typeof c.createRadialGradient==='function'?c.createRadialGradient(64,64,4,64,64,62):null;
  if(grd&&typeof grd.addColorStop==='function'){
    grd.addColorStop(0,'rgba(0,0,0,.62)');
    grd.addColorStop(.55,'rgba(0,0,0,.30)');
    grd.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=grd;
  }else{
    c.fillStyle='rgba(0,0,0,.4)';
  }
  c.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

const shadowGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);

export type RemembranceSkin={
  tileFloor:T.Material;tileWall:T.Material;plaster:T.Material;plasterWarm:T.Material;
  marble:T.Material;marblePale:T.Material;paving:T.Material;
  limestone:T.Material;limestonePale:T.Material;timber:T.Material;timberDark:T.Material;
  cloth:T.Material;clothTeal:T.Material;indigo:T.Material;marigold:T.Material;candleGlow:T.Material;
  shadow:T.Material;
  box(width:number,depth:number,strength?:number):T.Mesh;
  under(parent:T.Object3D,x:number,y:number,z:number,width:number,depth:number,strength?:number):T.Mesh;
};

/**
 * Both regions use the same seeded canvas maps. Yield between maps and share only
 * textures inside one living realm. Keep separate region materials and disposal.
 */
export function* buildRemembranceTextureSteps(){
  yield {name:'Remembrance texture: tileFloor'};
  const tileFloorMap=TILE('#c2743f','#7d4a2c','#2a4a72',1);
  yield {name:'Remembrance texture: tileWall'};
  const tileWallMap=TILE('#d9a75c','#8a6034','#8f3b56',2);
  yield {name:'Remembrance texture: plaster'};
  const plasterMap=PLASTER('#d9c2a0',11);
  yield {name:'Remembrance texture: plasterWarm'};
  const plasterWarmMap=PLASTER('#e2c188',12);
  yield {name:'Remembrance texture: marble'};
  const marbleMap=MARBLE('#cdc6ba','70,62,58',51);
  yield {name:'Remembrance texture: paleMarble'};
  const paleMarbleMap=MARBLE('#e2dbcd','92,80,74',52);
  yield {name:'Remembrance texture: paving'};
  const pavingMap=PAVING('#a9967c',61);
  yield {name:'Remembrance texture: limestone'};
  const limestoneMap=STONE('#b8ac9c',21);
  yield {name:'Remembrance texture: pale'};
  const paleMap=STONE('#d6caba',22);
  yield {name:'Remembrance texture: timber'};
  const timberMap=TIMBER('#6b4130',31);
  yield {name:'Remembrance texture: darkTimber'};
  const darkTimberMap=TIMBER('#412a22',32);
  yield {name:'Remembrance texture: cloth'};
  const clothMap=CLOTH('#8e2d52',41);
  yield {name:'Remembrance texture: tealCloth'};
  const tealClothMap=CLOTH('#1f5f74',42);
  yield {name:'Remembrance texture: alpha'};
  const alpha=shadowAlpha();
  return {tileFloorMap, tileWallMap, plasterMap, plasterWarmMap, marbleMap, paleMarbleMap, pavingMap, limestoneMap, paleMap, timberMap, darkTimberMap, clothMap, tealClothMap, alpha};
}

export type RemembranceTextures=ReturnType<typeof buildRemembranceTextureSteps> extends Generator<unknown,infer Textures>?Textures:never;
function createRemembranceTextures():RemembranceTextures{
  const build=buildRemembranceTextureSteps();
  for(;;){const step=build.next();if(step.done)return step.value;}
}
export function createRemembranceSkin(textures:RemembranceTextures=createRemembranceTextures()):RemembranceSkin {
  const {tileFloorMap, tileWallMap, plasterMap, plasterWarmMap, marbleMap, paleMarbleMap, pavingMap, limestoneMap, paleMap, timberMap, darkTimberMap, clothMap, tealClothMap, alpha}=textures;

  const standard=(color:T.ColorRepresentation,map:T.Texture,roughness=.9,extra:T.MeshStandardMaterialParameters={})=>
    new T.MeshStandardMaterial({color,map,roughness,...extra});
  const shadow=new T.MeshBasicMaterial({map:alpha,transparent:true,depthWrite:false,opacity:.55,toneMapped:false});
  shadow.name='contact shadow';
  const shadowByStrength=new Map([[shadow.opacity,shadow]]);

  return {
    tileFloor:standard('#ffffff',tileFloorMap,.72),
    tileWall:standard('#ffffff',tileWallMap,.78),
    plaster:standard('#ffffff',plasterMap,.95),
    plasterWarm:standard('#ffe6bd',plasterWarmMap,.93),
    marble:standard('#ffffff',marbleMap,.52),
    marblePale:standard('#fff8ea',paleMarbleMap,.6),
    paving:standard('#ffffff',pavingMap,.88),
    limestone:standard('#ffffff',limestoneMap,.94),
    limestonePale:standard('#f6ead6',paleMap,.9),
    timber:standard('#ffffff',timberMap,.62),
    timberDark:standard('#e6cdb4',darkTimberMap,.68),
    cloth:standard('#ffffff',clothMap,.98,{side:T.DoubleSide}),
    clothTeal:standard('#d8f0ef',tealClothMap,.98,{side:T.DoubleSide}),
    indigo:standard('#2b3566',plasterMap,.94),
    marigold:new T.MeshStandardMaterial({color:'#f29821',roughness:.74,emissive:'#f26a08',emissiveIntensity:.34,map:plasterMap}),
    candleGlow:new T.MeshStandardMaterial({color:'#ffdc9a',roughness:.5,emissive:'#ffb54e',emissiveIntensity:.9}),
    shadow,
    box(width,depth,strength=.55){return this.under(new T.Group(),0,0,0,width,depth,strength);},
    under(parent,x,y,z,width,depth,strength=.55){
      let material=shadowByStrength.get(strength);
      if(!material){
        material=shadow.clone();
        material.opacity=strength;
        shadowByStrength.set(strength,material);
      }
      const m=new T.Mesh(shadowGeo,material);
      m.name='contact shadow';
      m.position.set(x,y+.012,z);
      m.scale.set(width,depth,1);
      m.renderOrder=1;
      m.userData.spread=Math.max(width,depth);
      parent.add(m);
      return m;
    },
  };
}
