import * as T from 'three';

export function random(seed=7283) {return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};}
import {tiledMap, logicalCanvas, cropToLogical, type TextureKind} from './texture-library';
export {textureSet, tiledMap, tiledBump, TEXTURE_KINDS, type TextureKind} from './texture-library';
export {surfaceMaterial, upgradeFlatMaterials, classifyFlat} from './material-factory';

/** Palette maps come from the shared texture library. Each kind is built once and shared. */
function surface(kind: TextureKind, repeat = 1): T.Texture {
  return tiledMap(kind, repeat, repeat);
}

export function createPalette() {
  const plaster = surface('plaster'), stone = surface('stone'), cloth = surface('fabric', 1), wood = surface('wood');
  const adobe = surface('adobe'), tile = surface('terracotta'), metal = surface('metal');
  const standard = (color: T.ColorRepresentation, roughness = .85, map?: T.Texture) => new T.MeshStandardMaterial({color, roughness, ...(map ? {map} : {})});
  return {
    cream: standard('#f8e4bd', .72, plaster), ochre: standard('#d18a41', .95, plaster), rose: standard('#bf4f68', .95, plaster), teal: standard('#268e91', .95, plaster), blue: standard('#485b91', .95, plaster), terra: standard('#a34e34', .95, adobe),
    wall: standard('#c8a87c', .95, adobe), stone: standard('#9e9086', .92, stone), floor: standard('#c1886d', .92, tile), dark: standard('#291d29', .85, wood), wood: standard('#693e30', .86, wood), woodLight: standard('#af7548', .84, wood),
    gold: new T.MeshStandardMaterial({color: '#f0bd63', roughness: .34, metalness: .5, map: metal}), iron: new T.MeshStandardMaterial({color: '#292d36', roughness: .62, metalness: .18, map: metal}),
    green: standard('#465e3c', .95, cloth), leaf: standard('#6a8249', .95, cloth), orange: new T.MeshStandardMaterial({color: '#f29821', roughness: .76, emissive: '#ff6a08', emissiveIntensity: .42}), yellow: new T.MeshStandardMaterial({color: '#ffc852', roughness: .74, emissive: '#ffae22', emissiveIntensity: .30}),
    pink: standard('#e83c78', .95, cloth), purple: standard('#813f8b', .95, cloth), paperTeal: standard('#46b5a4', .95, cloth), white: standard('#fff0cc', .6, plaster), bread: standard('#b66c31', .9, adobe), icing: standard('#fae7c3'),
    cloth: new T.MeshStandardMaterial({color: '#a92a60', roughness: 1, map: cloth, side: T.DoubleSide}),
    wax: standard('#f2d89a', .55), flame: new T.MeshBasicMaterial({color: '#ffe29a', toneMapped: false}), window: new T.MeshStandardMaterial({color: '#ffc876', emissive: '#ff9a2e', emissiveIntensity: .85, roughness: .62}),
    water: new T.MeshStandardMaterial({color: '#4a9aa8', emissive: '#0c2a35', emissiveIntensity: .28, metalness: .12, roughness: .18, transparent: true, opacity: .74}),
  };
}
export type Palette=ReturnType<typeof createPalette>;
/** Sign texel density. 0.75 keeps 1024x340 signs on a 1024x256 power-of-two canvas (was 1024x512). */
export const LABEL_RESOLUTION_SCALE = 0.75;

export function labelTexture(text:string,options:{background?:string;color?:string;width?:number;height?:number;size?:number}={}) {
  // Logical size is the authored label; the canvas is power-of-two and cropped to it, so the plane aspect is unchanged.
  // Signs are drawn at LABEL_RESOLUTION_SCALE of their authored size: same aspect, power-of-two canvas, less memory.
  const w=Math.round((options.width??1024)*LABEL_RESOLUTION_SCALE),h=Math.round((options.height??340)*LABEL_RESOLUTION_SCALE);
  const canvas=logicalCanvas(w,h);
  const c=canvas.getContext('2d')!;c.fillStyle=options.background??'#2a2029';c.fillRect(0,0,w,h);
  c.strokeStyle=options.color??'#ffe3ae';c.lineWidth=4;c.strokeRect(18,18,w-36,h-36);
  c.fillStyle=options.color??'#ffe3ae';c.textAlign='center';c.textBaseline='middle';const px=Math.round((options.size??52)*(w/768));c.font=`500 ${px}px Fraunces, Georgia`;
  text.split('\n').forEach((line,i,lines)=>c.fillText(line,w/2,h/2+(i-(lines.length-1)/2)*(px+Math.round(18*(w/768))),w-90));
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
  return cropToLogical(tex,w,h) as T.CanvasTexture;
}
let sharedPaper:T.CanvasTexture|null=null;
/** One shared paper sheet for every caller: the content is identical, so one canvas serves them all. */
export function paperTexture() {
  if(sharedPaper)return sharedPaper;
  const canvas=logicalCanvas(256,320);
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
  const tex=new T.CanvasTexture(canvas);tex.anisotropy=8;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;sharedPaper=cropToLogical(tex,256,320) as T.CanvasTexture;return sharedPaper;
}
