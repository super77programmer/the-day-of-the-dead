import * as T from 'three';

export function random(seed=7283) {return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};}
// Two shared palettes, both built once per process from the R3 library (no canvas per call).
//
// `createPalette()` is the world palette. Its materials are exactly the HEAD set: plaster, stone and
// cloth carry their canvas maps, and every other surface is flat, front-side and map-free. The sector
// bake (src/world/sector-bake.mjs) folds only flat, map-free, front-side meshes, so changing these
// surfaces to textures would silently raise the street draw count. Keep this palette as it is.
//
// `createRoomPalette()` is for the interiors (market shell, room furniture). Interiors are not baked,
// so their surfaces take the full texture families (wood, wax, tile, paper, fabric and plaster).
import {getMaterialLibrary} from '../remaster/materials/shared';

function buildWorldPalette() {
  const lib=getMaterialLibrary();
  const plaster=(color:string,roughness=.85)=>lib.material({family:'plaster',tint:color,roughness});
  const stone=(color:string,roughness=.92)=>lib.material({family:'stone',tint:color,roughness});
  const flat=(color:string,roughness=.9)=>lib.flatMaterial(color,roughness);
  return {
    cream:plaster('#f8e4bd',.72),ochre:plaster('#d18a41',.95),rose:plaster('#bf4f68',.95),teal:plaster('#268e91',.95),blue:plaster('#485b91',.95),terra:plaster('#a34e34',.95),
    wall:plaster('#c8a87c',.95),stone:stone('#9e9086',.92),floor:stone('#c1886d',.92),dark:flat('#291d29'),wood:flat('#693e30'),woodLight:flat('#af7548'),
    gold:new T.MeshStandardMaterial({color:'#f0bd63',roughness:.34,metalness:.5}),iron:new T.MeshStandardMaterial({color:'#292d36',roughness:.62,metalness:.18}),
    green:flat('#465e3c'),leaf:flat('#6a8249'),
    orange:new T.MeshStandardMaterial({color:'#f29821',roughness:.76,emissive:'#ff6a08',emissiveIntensity:.42}),
    yellow:new T.MeshStandardMaterial({color:'#ffc852',roughness:.74,emissive:'#ffae22',emissiveIntensity:.30}),
    pink:flat('#e83c78',.95),purple:flat('#813f8b',.95),paperTeal:flat('#46b5a4',.95),white:flat('#fff0cc',.6),
    bread:flat('#b66c31',.85),icing:flat('#fae7c3',.85),
    cloth:lib.material({family:'fabric',tint:'#a92a60',roughness:1,side:T.DoubleSide}),
    wax:flat('#f2d89a',.55),
    flame:new T.MeshBasicMaterial({color:'#ffe29a',toneMapped:false}),
    window:new T.MeshStandardMaterial({color:'#ffc876',emissive:'#ff9a2e',emissiveIntensity:.85,roughness:.62}),
    water:new T.MeshStandardMaterial({color:'#4a9aa8',emissive:'#0c2a35',emissiveIntensity:.28,metalness:.12,roughness:.18,transparent:true,opacity:.74}),
  };
}

function buildRoomPalette() {
  const lib=getMaterialLibrary();
  const plaster=(color:string,roughness=.85)=>lib.material({family:'plaster',tint:color,roughness});
  const wood=(color:string,roughness=.85)=>lib.material({family:'wood',tint:color,roughness});
  const world=buildWorldPalette();
  return {
    ...world,
    wood:wood('#693e30'),woodLight:wood('#af7548'),
    pink:plaster('#e83c78',.95),purple:plaster('#813f8b',.95),paperTeal:plaster('#46b5a4',.95),white:plaster('#fff0cc',.6),
    bread:lib.material({family:'tile',tint:'#b66c31',roughness:.85}),icing:plaster('#fae7c3',.85),
    wax:lib.material({family:'wax',tint:'#f2d89a',roughness:.55}),
  };
}

let sharedWorldPalette:ReturnType<typeof buildWorldPalette>|undefined;
let sharedRoomPalette:ReturnType<typeof buildRoomPalette>|undefined;
/** The world palette (street, town, neighbourhood). Shared; unchanged from HEAD in its bake eligibility. */
export function createPalette() {
  if(!sharedWorldPalette)sharedWorldPalette=buildWorldPalette();
  return sharedWorldPalette;
}
/** The interior palette (market shell and room furniture). Shared and textured; interiors are not baked. */
export function createRoomPalette() {
  if(!sharedRoomPalette)sharedRoomPalette=buildRoomPalette();
  return sharedRoomPalette;
}
export type Palette=ReturnType<typeof createPalette>;
export function labelTexture(text:string,options:{background?:string;color?:string;width?:number;height?:number;size?:number}={}) {
  const canvas=document.createElement('canvas');canvas.width=options.width??1024;canvas.height=options.height??340;
  const c=canvas.getContext('2d')!;c.fillStyle=options.background??'#2a2029';c.fillRect(0,0,canvas.width,canvas.height);
  c.strokeStyle=options.color??'#ffe3ae';c.lineWidth=4;c.strokeRect(18,18,canvas.width-36,canvas.height-36);
  c.fillStyle=options.color??'#ffe3ae';c.textAlign='center';c.textBaseline='middle';const px=Math.round((options.size??52)*(canvas.width/768));c.font=`500 ${px}px Fraunces, Georgia`;
  text.split('\n').forEach((line,i,lines)=>c.fillText(line,canvas.width/2,canvas.height/2+(i-(lines.length-1)/2)*(px+Math.round(18*(canvas.width/768))),canvas.width-90));
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
}
export function paperTexture() {
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=320;
  const c=canvas.getContext('2d')!;c.fillStyle='white';c.fillRect(0,0,256,290);
  for(let i=0;i<8;i++){c.beginPath();c.arc(16+i*32,290,16,0,Math.PI);c.fill();}
  c.globalCompositeOperation='destination-out';
  for(let y=22;y<290;y+=24)for(let x=16;x<256;x+=24){if(x<40||x>216||y<45||y>260){c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();}}
  c.beginPath();c.ellipse(128,125,49,60,0,0,Math.PI*2);c.fill();
  c.globalCompositeOperation='source-over';c.fillStyle='white';
  for(const x of [109,147]){c.beginPath();c.arc(x,120,14,0,Math.PI*2);c.fill();}
  c.fillRect(108,160,40,12);c.globalCompositeOperation='destination-out';
  for(let i=0;i<5;i++) {c.save();c.translate(128,220);c.rotate(i*Math.PI*2/5);c.beginPath();c.ellipse(0,-18,7,18,0,0,Math.PI*2);c.fill();c.restore();}
  for(const x of [53,203])for(const y of [84,170,230]){c.beginPath();c.moveTo(x,y-14);c.lineTo(x+10,y);c.lineTo(x,y+14);c.lineTo(x-10,y);c.closePath();c.fill();}
  const tex=new T.CanvasTexture(canvas);tex.anisotropy=8;return tex;
}
